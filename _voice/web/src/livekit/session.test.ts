import { EventEmitter } from "node:events";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ConnectionError, RoomEvent, type Room } from "livekit-client";
import { ALONE_LIMIT_MS, VoiceSession } from "./session";

class FakeRoom extends EventEmitter {
  remoteParticipants = new Map<string, object>();
  localParticipant = {
    identity: "me",
    isMicrophoneEnabled: false,
    isSpeaking: false,
    permissions: { canPublish: true },
    setMicrophoneEnabled: vi.fn(async (on: boolean) => void (this.localParticipant.isMicrophoneEnabled = on)),
  };
  canPlaybackAudio = true;
  connect = vi.fn(async () => {});
  startAudio = vi.fn(async () => {});
  disconnect = vi.fn(async () => void this.emit(RoomEvent.Disconnected, 1));
  add(id: string) {
    this.remoteParticipants.set(id, { identity: id, isSpeaking: false, isMicrophoneEnabled: true });
    this.emit(RoomEvent.ParticipantConnected);
  }
}

let room: FakeRoom, session: VoiceSession;
const token = { url: "wss://x", token: "t", canSpeak: true };
beforeEach(() => {
  vi.useFakeTimers();
  room = new FakeRoom();
  session = new VoiceSession(() => room as unknown as Room);
});
afterEach(() => vi.useRealTimers());

it("vào thoại thì bật mic và báo đã kết nối", async () => {
  await session.join(async () => token);
  expect(session.state).toMatchObject({ status: "connected", micOn: true, canSpeak: true });
});
it("người chỉ được nghe thì không xin mic", async () => {
  room.localParticipant.permissions.canPublish = false;
  await session.join(async () => ({ ...token, canSpeak: false }));
  expect(room.localParticipant.setMicrophoneEnabled).not.toHaveBeenCalled();
  expect(session.state).toMatchObject({ status: "connected", micOn: false, canSpeak: false });
});
it("từ chối mic thì vẫn nghe được và có thông báo", async () => {
  room.localParticipant.setMicrophoneEnabled.mockRejectedValue(new DOMException("", "NotAllowedError"));
  await session.join(async () => token);
  expect(session.state).toMatchObject({ status: "connected", micOn: false });
  expect(session.state.notice).toContain("micro");
});
it("không có token thì không báo đã kết nối", async () => {
  await expect(session.join(async () => { throw new Error("not_a_member"); })).rejects.toThrow("not_a_member");
  expect(session.state.status).toBe("idle");
  expect(room.connect).not.toHaveBeenCalled();
});
// livekit-client phát Disconnected trước rồi mới báo lỗi của connect().
it.each([
  ["máy chủ từ chối khoá", ConnectionError.notAllowed("invalid token", 401), "từ chối"],
  ["không tới được máy chủ", ConnectionError.serverUnreachable("could not establish signal connection"), "mạng"],
])("%s thì báo đúng lỗi, không báo mất kết nối", async (_, failure, message) => {
  room.connect.mockImplementation(async () => {
    room.emit(RoomEvent.Disconnected);
    throw failure;
  });
  await expect(session.join(async () => token)).rejects.toThrow(message);
  expect(session.state).toMatchObject({ status: "idle", notice: "" });
});
it("đang nói mà mất kết nối thì báo vào lại", async () => {
  await session.join(async () => token);
  room.emit(RoomEvent.Disconnected);
  expect(session.state).toMatchObject({ status: "idle", notice: "Mất kết nối thoại. Hãy vào lại." });
});
it("rời trong lúc đang chờ token thì không kết nối nữa", async () => {
  let give!: (t: typeof token) => void;
  const joining = session.join(() => new Promise((r) => (give = r)));
  await session.leave();
  give(token);
  await joining;
  expect(room.connect).not.toHaveBeenCalled();
  expect(session.state.status).toBe("idle");
});
it("ở một mình quá lâu thì tự rời để tiết kiệm phút", async () => {
  await session.join(async () => token);
  room.add("ban");
  vi.advanceTimersByTime(ALONE_LIMIT_MS * 2);
  expect(session.state.status).toBe("connected");
  room.remoteParticipants.clear();
  room.emit(RoomEvent.ParticipantDisconnected);
  await vi.advanceTimersByTimeAsync(ALONE_LIMIT_MS);
  expect(session.state.status).toBe("idle");
  expect(session.state.notice).toContain("một mình");
});
