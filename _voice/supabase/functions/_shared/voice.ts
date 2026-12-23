// Nghiệp vụ thoại, không phụ thuộc Deno để kiểm thử được bằng vitest.

export type Game = "pvtk1" | "pvtk2";

export interface VoiceGrant {
  livekit_room: string;
  identity: string;
  display_name: string;
  can_speak: boolean;
}

/** Cơ sở dữ liệu, luôn gọi bằng phiên của người dùng để RLS và kiểm tra quyền có hiệu lực. */
export interface Backend {
  rpc(name: string, args: Record<string, unknown>): Promise<{ data?: unknown; error?: string }>;
  gameOf(roomId: string): Promise<Game | null>;
}

export interface LiveKit {
  url: string;
  sign(grant: VoiceGrant): Promise<string>;
  removeParticipant(room: string, identity: string): Promise<void>;
  setCanSpeak(room: string, identity: string, canSpeak: boolean): Promise<void>;
  deleteRoom(room: string): Promise<void>;
}

export interface Services {
  backend: Backend;
  livekit: LiveKit;
}

const STATUS: Record<string, number> = {
  bad_request: 400,
  unauthenticated: 401,
  forbidden: 403,
  not_a_member: 403,
  rate_limited: 429,
};

export class VoiceError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string) {
    super(code);
    this.code = code;
    this.status = STATUS[code] ?? 500;
  }
}

const UUID = /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const isUuid = (v: unknown): v is string => typeof v === "string" && UUID.test(v);

async function call(backend: Backend, name: string, args: Record<string, unknown>) {
  const { data, error } = await backend.rpc(name, args);
  if (error === undefined) return data;
  if (error in STATUS) throw new VoiceError(error);
  throw new Error(`${name}: ${error}`);
}

export async function issueToken({ backend, livekit }: Services, body: unknown) {
  const { game, roomId } = (body ?? {}) as Record<string, unknown>;
  if ((game !== "pvtk1" && game !== "pvtk2") || !isUuid(roomId)) throw new VoiceError("bad_request");
  const [grant] = (await call(backend, "authorize_voice", { p_game: game, p_room: roomId })) as VoiceGrant[];
  return { url: livekit.url, token: await livekit.sign(grant), canSpeak: grant.can_speak };
}

/** Đổi quyền trong cơ sở dữ liệu, rồi áp dụng ngay cho cuộc thoại đang diễn ra. */
export async function moderate({ backend, livekit }: Services, body: unknown) {
  const { action, roomId, userId } = (body ?? {}) as Record<string, unknown>;
  if (!isUuid(roomId)) throw new VoiceError("bad_request");

  // Đọc trước, vì sau khi xoá phòng thì không đọc được nữa.
  const room = async () => {
    const game = await backend.gameOf(roomId);
    if (!game) throw new VoiceError("forbidden");
    return `${game}_${roomId}`;
  };

  if (action === "delete") {
    const name = await room();
    await call(backend, "delete_room", { p_room: roomId });
    await livekit.deleteRoom(name);
    return { ok: true };
  }

  if (!isUuid(userId)) throw new VoiceError("bad_request");
  if (action === "ban") {
    const name = await room();
    await call(backend, "ban_member", { p_room: roomId, p_user: userId });
    await livekit.removeParticipant(name, userId);
  } else if (action === "mute" || action === "unmute") {
    const name = await room();
    const canSpeak = action === "unmute";
    await call(backend, "set_member_speak", { p_room: roomId, p_user: userId, p_can_speak: canSpeak });
    await livekit.setCanSpeak(name, userId, canSpeak);
  } else {
    throw new VoiceError("bad_request");
  }
  return { ok: true };
}

export function createHandler(
  allowedOrigins: string[],
  run: (authorization: string, body: unknown) => Promise<unknown>,
  log: (error: unknown) => void = console.error,
) {
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin");
    const allowed = origin !== null && allowedOrigins.includes(origin);
    const headers: Record<string, string> = { "content-type": "application/json", vary: "Origin" };
    if (allowed) {
      headers["access-control-allow-origin"] = origin;
      headers["access-control-allow-headers"] = "authorization, x-client-info, apikey, content-type";
      headers["access-control-allow-methods"] = "POST, OPTIONS";
    }
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

    if (!allowed) return reply(403, { error: "forbidden" });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST") return reply(405, { error: "bad_request" });

    const authorization = req.headers.get("authorization");
    if (!authorization?.startsWith("Bearer ")) return reply(401, { error: "unauthenticated" });

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return reply(400, { error: "bad_request" });
    }
    try {
      return reply(200, await run(authorization, body));
    } catch (error) {
      if (error instanceof VoiceError) return reply(error.status, { error: error.code });
      log(error);
      return reply(500, { error: "internal" });
    }
  };
}
