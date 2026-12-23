import type { Peer } from "../api/client";
import type { VoiceState } from "../livekit/session";

/** Quá thời gian này mà chưa nối được thì xin chuyển sang LiveKit. */
export const CONNECT_LIMIT_MS = 15_000;
/** Lâu hơn một nhịp báo còn sống, để máy chủ phân biệt được máy đã tắt với máy bị đứt đường nối. */
export const RECONNECT_LIMIT_MS = 25_000;

// Máy chủ STUN chỉ giúp máy biết địa chỉ của mình, không chuyển âm thanh nên không tốn phút.
const ICE_SERVERS = [{ urls: ["stun:stun.cloudflare.com:3478", "stun:stun.l.google.com:19302"] }];

export interface DirectOptions {
  userId: string;
  clientId: string;
  send(toClient: string, data: unknown): Promise<void>;
  /** Không nối trực tiếp được tới máy này. */
  onFail(toClient: string): void;
  onChange(state: VoiceState): void;
  createConnection?: () => RTCPeerConnection;
  getMic?: () => Promise<MediaStream>;
}

interface Link {
  peer: Peer;
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  control: RTCDataChannel;
  sender: RTCRtpSender | null;
  micOn: boolean;
  speaking: boolean;
  deadline: ReturnType<typeof setTimeout> | undefined;
  /** Địa chỉ mạng tới trước lời mời, phải đợi có lời mời mới dùng được. */
  waiting: RTCIceCandidateInit[];
}

interface Signal {
  description?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
}

const openMic = () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });

export function micNotice(error: unknown) {
  return (error as Error).name === "NotAllowedError"
    ? "Bạn chưa cho phép dùng micro. Hãy mở quyền micro cho trang này trong cài đặt trình duyệt."
    : "Không mở được micro. Hãy kiểm tra xem ứng dụng khác có đang dùng micro không.";
}

/** Cuộc gọi mà mỗi máy nối thẳng tới từng máy khác. */
export class DirectCall {
  private links = new Map<string, Link>();
  private mic: MediaStreamTrack | null = null;
  private micOn = false;
  private canSpeak = false;
  private audioBlocked = false;
  private speaking = false;
  private notice = "";
  private closed = false;
  private meter: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly options: DirectOptions) {
    this.meter = setInterval(() => void this.measure(), 400);
  }

  /** Khớp các đường nối với danh sách người đang gọi do máy chủ đưa. */
  update(peers: Peer[], canSpeak: boolean) {
    if (this.closed) return;
    const current = new Set(peers.map((p) => p.clientId));
    for (const id of [...this.links.keys()]) if (!current.has(id)) this.unlink(id);
    for (const peer of peers) {
      const link = this.links.get(peer.clientId);
      if (link) link.peer = peer;
      else this.link(peer);
      // Chính máy nghe chặn tiếng, nên người bị tắt quyền nói không tự lách được.
      this.links.get(peer.clientId)!.audio.muted = !peer.canSpeak;
    }
    const allowed = canSpeak && !this.canSpeak;
    this.canSpeak = canSpeak;
    if (!canSpeak && this.micOn) void this.setMic(false);
    else if (allowed && this.mic) this.applyMic();
    this.emit();
  }

  async setMic(on: boolean) {
    this.notice = "";
    if (on && this.canSpeak && !this.mic) {
      try {
        const stream = await (this.options.getMic ?? openMic)();
        const track = stream.getAudioTracks()[0];
        if (this.closed) return track.stop();
        this.mic = track;
        track.onended = () => {
          // iOS thu lại micro khi có cuộc gọi đến hoặc khi ứng dụng khác dùng.
          this.mic = null;
          this.micOn = false;
          this.notice = "Micro bị ngắt. Bấm Bật mic để nói tiếp.";
          this.applyMic();
          this.emit();
        };
      } catch (error) {
        this.notice = micNotice(error);
      }
    }
    if (this.closed) return;
    this.micOn = on && this.canSpeak && this.mic !== null;
    this.applyMic();
    this.emit();
  }

  async signal(from: string, data: unknown) {
    const link = this.links.get(from);
    if (!link) return;
    const { description, candidate } = data as Signal;
    const { pc } = link;
    if (description) {
      await pc.setRemoteDescription(description);
      if (description.type === "offer") {
        const transceiver = pc.getTransceivers()[0];
        transceiver.direction = "sendrecv";
        link.sender = transceiver.sender;
        await link.sender.replaceTrack(this.mic);
        await pc.setLocalDescription();
        await this.options.send(from, { description: pc.localDescription });
      }
      for (const early of link.waiting.splice(0)) await pc.addIceCandidate(early);
    } else if (candidate) {
      if (pc.remoteDescription) await pc.addIceCandidate(candidate);
      else link.waiting.push(candidate);
    }
  }

  async unblockAudio() {
    this.audioBlocked = false;
    await Promise.all([...this.links.values()].map((l) => this.play(l)));
    this.emit();
  }

  close() {
    this.closed = true;
    clearInterval(this.meter);
    for (const id of [...this.links.keys()]) this.unlink(id);
    if (this.mic) this.mic.onended = null;
    this.mic?.stop();
  }

  /** Hai bên cùng thấy nhau, nên bên có mã nhỏ hơn luôn là bên mời để không mời chéo. */
  private offers(peer: Peer) {
    return this.options.clientId < peer.clientId;
  }

  private link(peer: Peer) {
    const pc = this.options.createConnection?.() ?? new RTCPeerConnection({ iceServers: ICE_SERVERS });
    const audio = document.createElement("audio");
    audio.autoplay = true;
    document.body.append(audio);
    const control = pc.createDataChannel("control", { negotiated: true, id: 0 });
    const link: Link = { peer, pc, audio, control, sender: null, micOn: false, speaking: false, deadline: undefined, waiting: [] };
    this.links.set(peer.clientId, link);

    control.onopen = () => this.tell(link);
    control.onmessage = ({ data }) => {
      link.micOn = data === "mic-on";
      this.emit();
    };
    pc.onicecandidate = ({ candidate }) => candidate && this.trySend(peer.clientId, { candidate });
    pc.ontrack = ({ track }) => {
      audio.srcObject = new MediaStream([track]);
      void this.play(link);
    };
    pc.onconnectionstatechange = () => {
      if (this.links.get(peer.clientId) !== link) return;
      if (pc.connectionState === "connected") {
        clearTimeout(link.deadline);
        link.deadline = undefined;
      } else if (pc.connectionState === "disconnected" || pc.connectionState === "failed") {
        // Đổi giữa Wi-Fi và 4G làm đứt đường nối: thử nối lại trước khi chuyển sang LiveKit.
        if (link.deadline) return this.emit();
        this.startDeadline(link, RECONNECT_LIMIT_MS);
        if (this.offers(peer)) void this.offer(link, true);
      }
      this.emit();
    };
    this.startDeadline(link, CONNECT_LIMIT_MS);
    if (this.offers(peer)) {
      link.sender = pc.addTransceiver("audio", { direction: "sendrecv" }).sender;
      void link.sender.replaceTrack(this.mic).then(() => this.offer(link, false));
    }
  }

  private async offer(link: Link, restart: boolean) {
    try {
      if (restart) link.pc.restartIce();
      await link.pc.setLocalDescription();
      await this.options.send(link.peer.clientId, { description: link.pc.localDescription });
    } catch {
      // Hết hạn nối thì chuyển sang LiveKit.
    }
  }

  private startDeadline(link: Link, limit: number) {
    clearTimeout(link.deadline);
    link.deadline = setTimeout(() => {
      // Lặp lại, vì lúc này máy mình cũng có thể đang mất mạng.
      this.startDeadline(link, RECONNECT_LIMIT_MS);
      if (this.offers(link.peer)) void this.offer(link, true);
      this.options.onFail(link.peer.clientId);
    }, limit);
  }

  private trySend(to: string, data: Signal) {
    this.options.send(to, data).catch(() => {});
  }

  private unlink(id: string) {
    const link = this.links.get(id);
    if (!link) return;
    this.links.delete(id);
    clearTimeout(link.deadline);
    link.pc.close();
    link.audio.srcObject = null;
    link.audio.remove();
  }

  private applyMic() {
    if (this.mic) this.mic.enabled = this.micOn;
    for (const link of this.links.values()) {
      void link.sender?.replaceTrack(this.mic).catch(() => {});
      this.tell(link);
    }
  }

  private tell(link: Link) {
    if (link.control.readyState === "open") link.control.send(this.micOn ? "mic-on" : "mic-off");
  }

  private async play(link: Link) {
    try {
      await link.audio.play();
    } catch (error) {
      if ((error as Error).name !== "NotAllowedError") return;
      this.audioBlocked = true;
      this.emit();
    }
  }

  private async measure() {
    let mine = false;
    let changed = false;
    for (const link of this.links.values()) {
      const stats = await link.pc.getStats().catch(() => null);
      let theirs = false;
      stats?.forEach((s) => {
        if (s.type === "inbound-rtp") theirs ||= (s.audioLevel ?? 0) > 0.02;
        if (s.type === "media-source") mine ||= (s.audioLevel ?? 0) > 0.02;
      });
      theirs &&= link.micOn && link.peer.canSpeak;
      changed ||= link.speaking !== theirs;
      link.speaking = theirs;
    }
    mine &&= this.micOn;
    changed ||= this.speaking !== mine;
    this.speaking = mine;
    if (changed) this.emit();
  }

  private emit() {
    if (this.closed) return;
    const people: VoiceState["people"] = { [this.options.userId]: { speaking: this.speaking, micOn: this.micOn } };
    let broken = false;
    for (const { peer, pc, micOn, speaking } of this.links.values()) {
      people[peer.userId] = { speaking, micOn: micOn && peer.canSpeak };
      broken ||= pc.connectionState === "disconnected" || pc.connectionState === "failed";
    }
    this.options.onChange({
      status: broken ? "reconnecting" : "connected",
      micOn: this.micOn,
      canSpeak: this.canSpeak,
      audioBlocked: this.audioBlocked,
      people,
      notice: this.notice,
    });
  }
}
