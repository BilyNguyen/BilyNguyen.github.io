import { createClient, FunctionsHttpError, type SupabaseClient } from "@supabase/supabase-js";
import type { CallApi } from "../call/session";
import type { AppConfig } from "../config";

export type Game = "pvtk1" | "pvtk2";
export type Role = "owner" | "moderator" | "member";

export const GAME_NAMES: Record<Game, string> = {
  pvtk1: "Phong Vân Truyền Kỳ 1",
  pvtk2: "Phong Vân Truyền Kỳ 2",
};

export interface VoiceRoom {
  id: string;
  game: Game;
  name: string;
  invite_code: string;
  max_members: number;
}

export interface Member {
  user_id: string;
  role: Role;
  can_speak: boolean;
  profiles: { display_name: string };
}

export interface VoiceToken {
  url: string;
  token: string;
  canSpeak: boolean;
}

/** Một máy khác đang trong cuộc gọi. */
export interface Peer {
  userId: string;
  clientId: string;
  canSpeak: boolean;
}

export interface CallView {
  mode: "direct" | "server";
  canSpeak: boolean;
  peers: Peer[];
}

export type Moderation = { action: "ban" | "mute" | "unmute"; userId: string } | { action: "delete" };

const MESSAGES: Record<string, string> = {
  room_not_found: "Không tìm thấy phòng. Hãy kiểm tra mã mời và chọn đúng game.",
  room_full: "Phòng đã đủ người.",
  banned: "Bạn đã bị cấm vào phòng này.",
  forbidden: "Bạn không có quyền làm việc này.",
  not_a_member: "Bạn không còn là thành viên của phòng này.",
  rate_limited: "Bạn vào thoại quá nhiều lần. Hãy thử lại sau 10 phút.",
  too_many_rooms: "Mỗi người tạo được tối đa 3 phòng cho mỗi game.",
  invalid_name: "Tên quá ngắn hoặc quá dài.",
  unauthenticated: "Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.",
};

export class ApiError extends Error {
  constructor(readonly code: string) {
    super(MESSAGES[code] ?? "Không kết nối được máy chủ. Hãy thử lại.");
  }
}

export class Api {
  readonly auth: SupabaseClient["auth"];
  private readonly db: SupabaseClient;

  constructor(config: AppConfig) {
    this.db = createClient(config.supabaseUrl, config.supabaseKey, {
      // Web cũ dùng chung tên miền nên khoá lưu trữ có tiền tố riêng.
      auth: { flowType: "pkce", storageKey: "pvtk-voice-auth" },
      // Để lời báo rời thoại vẫn gửi đi được khi người dùng đóng trang.
      global: { fetch: (url, init) => fetch(url, { ...init, keepalive: String(url).endsWith("/rpc/leave_call") }) },
    });
    this.auth = this.db.auth;
  }

  async displayName(userId: string) {
    const { data, error } = await this.db.from("profiles").select("display_name").eq("id", userId).maybeSingle();
    if (error) throw new ApiError(error.message);
    return (data?.display_name as string | undefined) ?? null;
  }

  setDisplayName = (name: string) => this.rpc<void>("set_display_name", { p_name: name });

  async rooms(game: Game) {
    const { data, error } = await this.db.from("rooms").select("id, game, name, invite_code, max_members").eq("game", game).order("created_at");
    if (error) throw new ApiError(error.message);
    return data as VoiceRoom[];
  }

  async members(roomId: string) {
    const { data, error } = await this.db
      .from("room_members")
      .select("user_id, role, can_speak, profiles(display_name)")
      .eq("room_id", roomId)
      .order("role")
      .order("joined_at");
    if (error) throw new ApiError(error.message);
    return data as unknown as Member[];
  }

  createRoom = async (game: Game, name: string) => (await this.rpc<VoiceRoom[]>("create_room", { p_game: game, p_name: name }))[0];
  joinRoom = async (game: Game, code: string) => (await this.rpc<VoiceRoom[]>("join_room", { p_game: game, p_code: code }))[0];
  leaveRoom = (roomId: string) => this.rpc<void>("leave_room", { p_room: roomId });
  setRole = (roomId: string, userId: string, role: Role) => this.rpc<void>("set_member_role", { p_room: roomId, p_user: userId, p_role: role });

  voiceToken = (game: Game, roomId: string) => this.invoke<VoiceToken>("voice-token", { game, roomId });
  moderate = (roomId: string, change: Moderation) => this.invoke<void>("voice-moderate", { roomId, ...change });

  /** Các thao tác của một cuộc gọi, dùng cho CallSession. */
  call = (game: Game, roomId: string, userId: string): CallApi => ({
    join: (clientId) => this.rpc<CallView>("join_call", { p_game: game, p_room: roomId, p_client: clientId }),
    sync: (clientId) => this.rpc<CallView>("sync_call", { p_room: roomId, p_client: clientId }),
    leave: (clientId) => this.rpc<void>("leave_call", { p_room: roomId, p_client: clientId }),
    useServer: (clientId, toClient) => this.rpc<void>("use_server", { p_room: roomId, p_client: clientId, p_to_client: toClient }),
    signal: (clientId, toClient, data) =>
      this.rpc<void>("send_signal", { p_room: roomId, p_client: clientId, p_to_client: toClient, p_data: data }),
    token: () => this.voiceToken(game, roomId),
    listen: async (onChanged, onSignal) => {
      await this.db.realtime.setAuth();
      const channel = this.db
        .channel(`voice:${userId}`, { config: { private: true } })
        .on("broadcast", { event: "changed" }, ({ payload }) => payload.room === roomId && onChanged())
        .on("broadcast", { event: "signal" }, ({ payload }) => payload.room === roomId && onSignal(payload.from, payload.to, payload.data));
      const stop = () => void this.db.removeChannel(channel);
      let limit: ReturnType<typeof setTimeout> | undefined;
      await new Promise<void>((done, fail) => {
        // Supabase từ chối lần nối đầu sau một thời gian không ai dùng, rồi kênh tự nối lại sau khoảng 1 giây.
        // Vì vậy chỉ báo lỗi khi quá hạn, không báo ngay ở lần từ chối đầu tiên.
        limit = setTimeout(() => fail(new ApiError("realtime")), 15_000);
        channel.subscribe((status) => {
          // Mất mạng rồi nối lại thì hỏi lại trạng thái, vì có thể đã lỡ thông báo.
          // Lần nối đầu tiên thì chưa vào cuộc gọi nên CallSession bỏ qua.
          if (status === "SUBSCRIBED") (done(), onChanged());
        });
      })
        .catch((error) => {
          stop();
          throw error;
        })
        .finally(() => clearTimeout(limit));
      return stop;
    },
  });

  private async rpc<T>(name: string, args: Record<string, unknown>) {
    const { data, error } = await this.db.rpc(name, args);
    if (error) throw new ApiError(error.message);
    return data as T;
  }

  private async invoke<T>(name: string, body: Record<string, unknown>) {
    const { data, error } = await this.db.functions.invoke(name, { body });
    if (error instanceof FunctionsHttpError) {
      const detail = await error.context.json().catch(() => ({}));
      throw new ApiError(detail.error);
    }
    if (error) throw new ApiError(error.message);
    return data as T;
  }
}
