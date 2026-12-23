import { createClient, FunctionsHttpError, type SupabaseClient } from "@supabase/supabase-js";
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
  constructor(code: string) {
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
