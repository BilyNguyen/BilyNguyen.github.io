import { AudioPresets, ConnectionError, ConnectionErrorReason, DisconnectReason, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import type { VoiceToken } from "../api/client";

/** Gói LiveKit miễn phí tính phút theo từng người, nên không để ai treo máy một mình. */
export const ALONE_LIMIT_MS = 10 * 60_000;

export interface Speaker {
  speaking: boolean;
  micOn: boolean;
}

export interface VoiceState {
  status: "idle" | "connecting" | "connected" | "reconnecting";
  micOn: boolean;
  canSpeak: boolean;
  /** Trình duyệt chặn phát âm thanh, cần người dùng chạm để mở. */
  audioBlocked: boolean;
  /** Người đang trong cuộc thoại, theo id tài khoản. */
  people: Record<string, Speaker>;
  notice: string;
}

const IDLE: VoiceState = { status: "idle", micOn: false, canSpeak: false, audioBlocked: false, people: {}, notice: "" };

const createRoom = () =>
  new Room({
    audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    publishDefaults: { audioPreset: AudioPresets.speech, dtx: true, red: true },
  });

const DISCONNECT_NOTICE: Partial<Record<DisconnectReason, string>> = {
  [DisconnectReason.PARTICIPANT_REMOVED]: "Bạn đã bị đưa khỏi phòng.",
  [DisconnectReason.ROOM_DELETED]: "Phòng đã bị xoá.",
  [DisconnectReason.DUPLICATE_IDENTITY]: "Bạn vừa vào thoại trên thiết bị khác.",
};

function connectMessage(error: unknown) {
  return error instanceof ConnectionError && error.reason === ConnectionErrorReason.NotAllowed
    ? "Máy chủ thoại từ chối kết nối. Đây là lỗi cấu hình, hãy báo người quản trị."
    : "Không kết nối được tới máy chủ thoại. Hãy kiểm tra mạng rồi thử lại.";
}

export class VoiceSession {
  state = IDLE;
  private room: Room | null = null;
  private attempt = 0;
  private aloneTimer: ReturnType<typeof setTimeout> | undefined;
  private listeners = new Set<() => void>();
  private audio = new Map<RemoteTrack, HTMLMediaElement>();

  constructor(private readonly newRoom: () => Room = createRoom) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getState = () => this.state;

  async join(getToken: () => Promise<VoiceToken>) {
    if (this.state.status !== "idle") return;
    const attempt = ++this.attempt;
    const cancelled = () => attempt !== this.attempt;
    this.set({ ...IDLE, status: "connecting" });
    try {
      const { url, token } = await getToken();
      if (cancelled()) return;
      const room = (this.room = this.newRoom());
      this.listen(room);
      await room.connect(url, token).catch((error) => {
        throw new Error(connectMessage(error), { cause: error });
      });
      if (cancelled()) return void (await room.disconnect());
      this.refresh("connected");
      // Gọi trong lượt chạm của người dùng để trình duyệt cho phát âm thanh.
      await room.startAudio().catch(() => {});
      if (cancelled()) return;
      this.refresh();
      if (this.state.canSpeak) await this.setMic(true);
    } catch (error) {
      if (cancelled()) return;
      this.reset();
      throw error;
    }
  }

  async leave(notice = "") {
    this.attempt++;
    const room = this.room;
    this.reset(notice);
    await room?.disconnect();
  }

  async setMic(on: boolean) {
    if (!this.room) return;
    let notice = "";
    try {
      await this.room.localParticipant.setMicrophoneEnabled(on);
    } catch (error) {
      notice =
        (error as Error).name === "NotAllowedError"
          ? "Bạn chưa cho phép dùng micro. Hãy mở quyền micro cho trang này trong cài đặt trình duyệt."
          : "Không mở được micro. Hãy kiểm tra xem ứng dụng khác có đang dùng micro không.";
    }
    this.refresh(undefined, notice);
  }

  async unblockAudio() {
    await this.room?.startAudio();
    this.refresh();
  }

  private listen(room: Room) {
    const refresh = () => this.room === room && this.refresh();
    room
      .on(RoomEvent.ParticipantConnected, refresh)
      .on(RoomEvent.ParticipantDisconnected, refresh)
      .on(RoomEvent.ActiveSpeakersChanged, refresh)
      .on(RoomEvent.TrackMuted, refresh)
      .on(RoomEvent.TrackUnmuted, refresh)
      .on(RoomEvent.TrackPublished, refresh)
      .on(RoomEvent.TrackUnpublished, refresh)
      .on(RoomEvent.LocalTrackUnpublished, refresh)
      .on(RoomEvent.ParticipantPermissionsChanged, refresh)
      .on(RoomEvent.AudioPlaybackStatusChanged, refresh)
      .on(RoomEvent.TrackSubscribed, (track) => {
        if (track.kind !== Track.Kind.Audio) return;
        const element = track.attach();
        this.audio.set(track, element);
        document.body.append(element);
      })
      .on(RoomEvent.TrackUnsubscribed, (track) => this.detach(track))
      .on(RoomEvent.Reconnecting, () => this.room === room && this.refresh("reconnecting"))
      .on(RoomEvent.Reconnected, () => this.room === room && this.refresh("connected"))
      .on(RoomEvent.Disconnected, (reason) => {
        // Khi đang kết nối, livekit-client phát sự kiện này ngay trước khi connect() báo lỗi. Để join() báo lỗi thật.
        if (this.room !== room || this.state.status === "connecting") return;
        const known = reason === undefined ? undefined : DISCONNECT_NOTICE[reason];
        this.attempt++;
        this.reset(known ?? "Mất kết nối thoại. Hãy vào lại.");
      });
  }

  private refresh(status = this.state.status, notice = this.state.notice) {
    const room = this.room;
    if (!room) return;
    const me = room.localParticipant;
    const people: VoiceState["people"] = {};
    for (const p of [me, ...room.remoteParticipants.values()]) people[p.identity] = { speaking: p.isSpeaking, micOn: p.isMicrophoneEnabled };
    this.watchAlone(status === "connected" && room.remoteParticipants.size === 0);
    this.set({
      status,
      micOn: me.isMicrophoneEnabled,
      canSpeak: me.permissions?.canPublish ?? false,
      audioBlocked: !room.canPlaybackAudio,
      people,
      notice,
    });
  }

  private watchAlone(alone: boolean) {
    if (!alone) {
      clearTimeout(this.aloneTimer);
      this.aloneTimer = undefined;
    } else {
      this.aloneTimer ??= setTimeout(() => void this.leave("Bạn ở một mình trong phòng quá 10 phút nên đã tự rời thoại."), ALONE_LIMIT_MS);
    }
  }

  private detach(track: RemoteTrack) {
    track.detach();
    this.audio.get(track)?.remove();
    this.audio.delete(track);
  }

  private reset(notice = "") {
    this.watchAlone(false);
    for (const track of [...this.audio.keys()]) this.detach(track);
    this.room = null;
    this.set({ ...IDLE, notice });
  }

  private set(state: VoiceState) {
    this.state = state;
    for (const listener of this.listeners) listener();
  }
}
