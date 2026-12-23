import type { CallView, VoiceToken } from "../api/client";
import { IDLE, VoiceSession, type VoiceState } from "../livekit/session";
import { DirectCall, type DirectOptions } from "./direct";

export const SYNC_MS = 20_000;

/** Phần máy chủ của một cuộc gọi trong một phòng. */
export interface CallApi {
  join(clientId: string): Promise<CallView>;
  sync(clientId: string): Promise<CallView>;
  leave(clientId: string): Promise<void>;
  useServer(clientId: string, toClient: string): Promise<void>;
  signal(clientId: string, toClient: string, data: unknown): Promise<void>;
  token(): Promise<VoiceToken>;
  /** Nghe kênh riêng của mình. Trả về hàm ngừng nghe. */
  listen(onChanged: () => void, onSignal: (from: string, to: string, data: unknown) => void): Promise<() => void>;
}

export interface CallState extends VoiceState {
  /** Đường đi của âm thanh, null khi chưa vào thoại. */
  route: "direct" | "server" | null;
}

const OUT: CallState = { ...IDLE, route: null };

/** Vào thoại bằng gọi trực tiếp, tự chuyển sang LiveKit khi phòng đông hoặc có máy không nối được. */
export class CallSession {
  state = OUT;
  private listeners = new Set<() => void>();
  private clientId = "";
  private direct: DirectCall | null = null;
  private stopListening: (() => void) | null = null;
  private stopServer: (() => void) | null = null;
  private entered = false;
  /** Các máy khác theo lần hỏi máy chủ gần nhất. */
  private known = new Set<string>();
  private timer: ReturnType<typeof setInterval> | undefined;
  /** Xử lý lần lượt, vì tín hiệu và thay đổi danh sách phụ thuộc thứ tự. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly userId: string,
    private readonly api: CallApi,
    private readonly server = new VoiceSession(),
    private readonly newDirect = (options: DirectOptions) => new DirectCall(options),
  ) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getState = () => this.state;

  async join() {
    if (this.state.status !== "idle") return;
    const id = (this.clientId = crypto.randomUUID());
    this.set({ ...OUT, status: "connecting" });
    try {
      // Nghe trước khi vào để không lỡ tín hiệu đầu tiên.
      const stop = await this.api.listen(
        () => this.enqueue(id, () => this.sync(id)),
        (from, to, data) => to === id && this.enqueue(id, () => this.onSignal(id, from, data)),
      );
      if (this.clientId !== id) return stop();
      this.stopListening = stop;
      const joining = this.api.join(id);
      // Tín hiệu tới trong lúc đang vào thì đợi vào xong mới xử lý.
      this.entered = true;
      const applied = joining.then((view) => this.apply(id, view));
      this.queue = applied.catch(() => {});
      const view = await joining;
      if (this.clientId !== id) return void this.api.leave(id).catch(() => {});
      this.timer = setInterval(() => this.enqueue(id, () => this.sync(id)), SYNC_MS);
      await applied;
      if (this.clientId === id) await this.direct?.setMic(view.canSpeak);
    } catch (error) {
      if (this.clientId !== id) return;
      this.end();
      throw error;
    }
  }

  async leave(notice = "") {
    if (this.clientId) this.end(notice);
  }

  async setMic(on: boolean) {
    await (this.direct ?? this.server).setMic(on);
  }

  async unblockAudio() {
    await (this.direct ?? this.server).unblockAudio();
  }

  private enqueue(id: string, task: () => Promise<void>) {
    if (!this.entered) return;
    this.queue = this.queue.then(() => (this.clientId === id ? task() : undefined)).catch(() => {});
  }

  private async sync(id: string) {
    let view: CallView;
    try {
      view = await this.api.sync(id);
    } catch (error) {
      if (this.clientId !== id) return;
      const code = (error as { code?: string }).code;
      if (code === "not_a_member") this.end("Bạn không còn ở trong phòng này.");
      else if (code === "not_in_call") this.end("Cuộc thoại đã ngắt ở máy này. Có thể bạn vừa vào thoại trên thiết bị khác.");
      // Lỗi mạng thì lần sau hỏi lại.
      return;
    }
    await this.apply(id, view);
  }

  private async onSignal(id: string, from: string, data: unknown) {
    if (!this.direct) return;
    if (!this.known.has(from)) await this.sync(id);
    await this.direct?.signal(from, data);
  }

  private async apply(id: string, view: CallView) {
    if (this.clientId !== id) return;
    this.known = new Set(view.peers.map((p) => p.clientId));
    if (view.mode === "server") return this.goServer(id);
    if (this.stopServer) return;
    this.direct ??= this.newDirect({
      userId: this.userId,
      clientId: id,
      send: (to, data) => this.api.signal(id, to, data),
      onFail: (to) => this.enqueue(id, async () => (await this.api.useServer(id, to), await this.sync(id))),
      onChange: (state) => this.clientId === id && this.set({ ...state, route: "direct" }),
    });
    this.direct.update(view.peers, view.canSpeak);
  }

  private async goServer(id: string) {
    if (this.stopServer) return;
    const wantedMic = this.direct ? this.state.micOn : true;
    this.direct?.close();
    this.direct = null;
    this.set({ ...this.state, status: "connecting" });
    let joined = false;
    this.stopServer = this.server.subscribe(() => {
      if (this.clientId !== id) return;
      const { state } = this.server;
      if (state.status === "connected") joined = true;
      // Tự rời vì ở một mình, bị đưa ra, hoặc mất kết nối.
      if (joined && state.status === "idle") this.end(state.notice);
      else if (state.status !== "idle") this.set({ ...state, route: "server" });
    });
    try {
      await this.server.join(() => this.api.token(), wantedMic);
    } catch (error) {
      if (this.clientId !== id) return;
      this.end((error as Error).message);
    }
  }

  private end(notice = "") {
    const id = this.clientId;
    this.clientId = "";
    this.entered = false;
    clearInterval(this.timer);
    this.stopListening?.();
    this.stopServer?.();
    this.stopListening = this.stopServer = null;
    this.direct?.close();
    this.direct = null;
    void this.server.leave();
    void this.api.leave(id).catch(() => {});
    this.set({ ...OUT, notice });
  }

  private set(state: CallState) {
    this.state = state;
    for (const listener of this.listeners) listener();
  }
}
