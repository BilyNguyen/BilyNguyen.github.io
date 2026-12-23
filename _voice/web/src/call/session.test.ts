import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { CallView } from "../api/client";
import { IDLE, type VoiceSession, type VoiceState } from "../livekit/session";
import type { DirectCall, DirectOptions } from "./direct";
import { CallSession, SYNC_MS, type CallApi } from "./session";

const peer = { userId: "ban", clientId: "may-ban", canSpeak: true };
const view = (change: Partial<CallView> = {}): CallView => ({ mode: "direct", canSpeak: true, peers: [], ...change });

let api: { [K in keyof CallApi]: ReturnType<typeof vi.fn> };
let server: { state: VoiceState; emit(s: Partial<VoiceState>): void } & Record<string, any>;
let direct: { options: DirectOptions } & Record<string, any>;
let session: CallSession, changed: () => void, signal: (from: string, to: string, data: unknown) => void, stop: ReturnType<typeof vi.fn>;
const settle = () => vi.advanceTimersByTimeAsync(0);
const me = () => api.join.mock.lastCall![0] as string;

beforeEach(() => {
  vi.useFakeTimers();
  stop = vi.fn();
  api = {
    join: vi.fn(async () => view()),
    sync: vi.fn(async () => view()),
    leave: vi.fn(async () => {}),
    useServer: vi.fn(async () => {}),
    signal: vi.fn(async () => {}),
    token: vi.fn(async () => ({ url: "", token: "", canSpeak: true })),
    listen: vi.fn(async (c, s) => ((changed = c), (signal = s), stop)),
  };
  const heard = new Set<() => void>();
  server = {
    state: IDLE,
    emit(s) {
      server.state = { ...server.state, ...s };
      heard.forEach((l) => l());
    },
    subscribe: vi.fn((l) => (heard.add(l), () => heard.delete(l))),
    join: vi.fn(async () => server.emit({ status: "connected" })),
    leave: vi.fn(async () => {}),
    setMic: vi.fn(async () => {}),
  };
  session = new CallSession("toi", api as unknown as CallApi, server as unknown as VoiceSession, (options) => {
    direct = { options, update: vi.fn(() => options.onChange({ ...IDLE, status: "connected" })), signal: vi.fn(async () => {}), setMic: vi.fn(async () => {}), close: vi.fn() };
    return direct as unknown as DirectCall;
  });
});
afterEach(() => vi.useRealTimers());

it("gọi trực tiếp thì không xin token LiveKit", async () => {
  await session.join();
  expect(session.state).toMatchObject({ status: "connected", route: "direct" });
  expect(direct.setMic).toHaveBeenCalledWith(true);
  expect(api.token).not.toHaveBeenCalled();
  expect(server.join).not.toHaveBeenCalled();
});
it("có người vào thì cập nhật đường nối", async () => {
  await session.join();
  api.sync.mockResolvedValue(view({ peers: [peer] }));
  changed();
  await settle();
  expect(direct.update).toHaveBeenLastCalledWith([peer], true);
});
it("tín hiệu tới trước khi biết người gửi thì hỏi máy chủ rồi mới xử lý", async () => {
  await session.join();
  api.sync.mockResolvedValue(view({ peers: [peer] }));
  signal("may-ban", me(), "x");
  signal("may-ban", "may-khac-cua-toi", "y");
  await settle();
  expect(direct.update).toHaveBeenLastCalledWith([peer], true);
  expect(direct.signal.mock.calls).toEqual([["may-ban", "x"]]);
});
it("thông báo tới lúc đang vào không làm hỏng cuộc gọi", async () => {
  let enter!: (v: CallView) => void;
  api.join.mockReturnValue(new Promise((r) => (enter = r)));
  api.sync.mockImplementation(async () => {
    expect(session.state.status).toBe("connected");
    return view();
  });
  const joining = session.join();
  await settle();
  changed();
  await settle();
  expect(api.sync).not.toHaveBeenCalled();
  enter(view());
  await joining;
  await settle();
  expect(api.sync).toHaveBeenCalledOnce();
  expect(session.state.status).toBe("connected");
});
it("máy không nối trực tiếp được thì chuyển sang LiveKit và giữ mic đang tắt", async () => {
  await session.join();
  direct.options.onChange({ ...IDLE, status: "connected", micOn: false });
  api.sync.mockResolvedValue(view({ mode: "server", peers: [peer] }));
  direct.options.onFail("may-ban");
  await settle();
  expect(api.useServer).toHaveBeenCalledWith(me(), "may-ban");
  expect(direct.close).toHaveBeenCalled();
  expect(server.join).toHaveBeenCalledWith(expect.any(Function), false);
  expect(session.state).toMatchObject({ status: "connected", route: "server" });
});
it("phòng đã dùng LiveKit thì vào thẳng LiveKit", async () => {
  api.join.mockResolvedValue(view({ mode: "server", peers: [peer] }));
  await session.join();
  expect(server.join).toHaveBeenCalledWith(expect.any(Function), true);
  expect(session.state.route).toBe("server");
});
it("LiveKit tự ngắt thì rời cuộc gọi và giữ lời báo", async () => {
  api.join.mockResolvedValue(view({ mode: "server" }));
  await session.join();
  server.emit({ ...IDLE, notice: "Bạn đã bị đưa khỏi phòng." });
  expect(session.state).toMatchObject({ status: "idle", route: null, notice: "Bạn đã bị đưa khỏi phòng." });
  expect(api.leave).toHaveBeenCalledWith(me());
});
it("LiveKit từ chối thì báo đúng lỗi", async () => {
  api.join.mockResolvedValue(view({ mode: "server" }));
  server.join.mockRejectedValue(new Error("Máy chủ thoại từ chối kết nối."));
  await session.join();
  expect(session.state).toMatchObject({ status: "idle", notice: "Máy chủ thoại từ chối kết nối." });
});
it("bị cấm thì ngắt ngay, mất mạng tạm thời thì không ngắt", async () => {
  await session.join();
  api.sync.mockRejectedValue(new Error("mạng"));
  await vi.advanceTimersByTimeAsync(SYNC_MS);
  expect(session.state.status).toBe("connected");
  api.sync.mockRejectedValue(Object.assign(new Error(), { code: "not_a_member" }));
  changed();
  await settle();
  expect(session.state).toMatchObject({ status: "idle", notice: "Bạn không còn ở trong phòng này." });
  expect(direct.close).toHaveBeenCalled();
});
it("rời thoại thì dọn sạch và không hỏi máy chủ nữa", async () => {
  await session.join();
  const id = me();
  await session.leave();
  expect(api.leave).toHaveBeenCalledWith(id);
  expect(stop).toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(SYNC_MS * 3);
  expect(api.sync).not.toHaveBeenCalled();
  expect(session.state).toMatchObject({ status: "idle", route: null });
});
it("không vào được thì trả lỗi và trở về trạng thái chưa vào", async () => {
  api.join.mockRejectedValue(new Error("not_a_member"));
  await expect(session.join()).rejects.toThrow("not_a_member");
  expect(session.state.status).toBe("idle");
  expect(stop).toHaveBeenCalled();
});
