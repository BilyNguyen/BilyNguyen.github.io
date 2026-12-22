import { describe, expect, it } from "vitest";
import { createRequire } from "node:module";
import { createHandler, issueToken, moderate, type Backend, type LiveKit } from "./voice.ts";
import { createLiveKit } from "./livekit.ts";

const require = createRequire(new URL("../../../web/package.json", import.meta.url));
const sdk = require("livekit-server-sdk");

const ROOM = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const grant = { livekit_room: `pvtk1_${ROOM}`, identity: USER, display_name: "Đệ tử", can_speak: true };

function setup(rpc: Backend["rpc"] = async () => ({ data: [grant] })) {
  const calls: unknown[][] = [];
  const backend: Backend = {
    rpc: async (name, args) => (calls.push([name, args]), rpc(name, args)),
    gameOf: async () => "pvtk1",
  };
  const livekit: LiveKit = {
    url: "wss://test.livekit.cloud",
    sign: async (g) => (calls.push(["sign", g]), "signed"),
    removeParticipant: async (...a) => void calls.push(["remove", ...a]),
    setCanSpeak: async (...a) => void calls.push(["speak", ...a]),
    deleteRoom: async (...a) => void calls.push(["deleteRoom", ...a]),
  };
  return { calls, backend, livekit };
}

describe("issueToken", () => {
  it("trả token cho đúng phòng mà cơ sở dữ liệu cho phép", async () => {
    const s = setup();
    expect(await issueToken(s, { game: "pvtk1", roomId: ROOM })).toEqual({ url: "wss://test.livekit.cloud", token: "signed", canSpeak: true });
    expect(s.calls).toEqual([["authorize_voice", { p_game: "pvtk1", p_room: ROOM }], ["sign", grant]]);
  });
  it("không ký token khi cơ sở dữ liệu từ chối", async () => {
    const s = setup(async () => ({ error: "not_a_member" }));
    await expect(issueToken(s, { game: "pvtk1", roomId: ROOM })).rejects.toMatchObject({ code: "not_a_member", status: 403 });
    expect(s.calls.map((c) => c[0])).not.toContain("sign");
  });
  it.each([{}, { game: "pvtk3", roomId: ROOM }, { game: "pvtk1", roomId: "x" }, null])("từ chối dữ liệu sai %j", async (body) => {
    await expect(issueToken(setup(), body)).rejects.toMatchObject({ code: "bad_request", status: 400 });
  });
});

describe("moderate", () => {
  const ok = async () => ({ data: null });
  it("cấm: ghi cơ sở dữ liệu trước rồi mới đưa khỏi cuộc thoại", async () => {
    const s = setup(ok);
    await moderate(s, { action: "ban", roomId: ROOM, userId: USER });
    expect(s.calls).toEqual([["ban_member", { p_room: ROOM, p_user: USER }], ["remove", `pvtk1_${ROOM}`, USER]]);
  });
  it("tắt quyền nói có hiệu lực ngay trong cuộc thoại", async () => {
    const s = setup(ok);
    await moderate(s, { action: "mute", roomId: ROOM, userId: USER });
    expect(s.calls).toEqual([["set_member_speak", { p_room: ROOM, p_user: USER, p_can_speak: false }], ["speak", `pvtk1_${ROOM}`, USER, false]]);
  });
  it("xoá phòng đóng luôn cuộc thoại", async () => {
    const s = setup(ok);
    await moderate(s, { action: "delete", roomId: ROOM });
    expect(s.calls).toEqual([["delete_room", { p_room: ROOM }], ["deleteRoom", `pvtk1_${ROOM}`]]);
  });
  it("không đụng tới LiveKit khi không có quyền", async () => {
    const s = setup(async () => ({ error: "forbidden" }));
    await expect(moderate(s, { action: "ban", roomId: ROOM, userId: USER })).rejects.toMatchObject({ status: 403 });
    expect(s.calls).toHaveLength(1);
  });
  it("từ chối hành động lạ hoặc thiếu người", async () => {
    await expect(moderate(setup(), { action: "promote", roomId: ROOM, userId: USER })).rejects.toMatchObject({ status: 400 });
    await expect(moderate(setup(), { action: "ban", roomId: ROOM })).rejects.toMatchObject({ status: 400 });
  });
});

describe("createHandler", () => {
  const origin = "https://bilynguyen.github.io";
  const handler = createHandler([origin], async (authorization, body) => ({ authorization, body }));
  const req = (init: RequestInit = {}) =>
    new Request("https://x/f", { method: "POST", body: "{}", ...init, headers: { origin, authorization: "Bearer a", ...(init.headers as object) } });

  it("chỉ cho phép CORS từ web của dự án", async () => {
    expect((await handler(req({ method: "OPTIONS", body: null }))).headers.get("access-control-allow-origin")).toBe(origin);
    const res = await handler(req({ headers: { origin: "https://evil.example" } }));
    expect(res.status).toBe(403);
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });
  it("bắt buộc có phiên đăng nhập", async () => {
    const res = await handler(req({ headers: { authorization: "" } }));
    expect([res.status, await res.json()]).toEqual([401, { error: "unauthenticated" }]);
  });
  it("trả lỗi JSON hỏng là 400", async () => {
    expect((await handler(req({ body: "{" }))).status).toBe(400);
  });
  it("không lộ chi tiết lỗi nội bộ", async () => {
    const boom = createHandler([origin], async () => { throw new Error("secret abc"); }, () => {});
    const res = await boom(req());
    expect([res.status, await res.text()]).toEqual([500, '{"error":"internal"}']);
  });
});

describe("createLiveKit", () => {
  const env = { url: "wss://test.livekit.cloud", key: "devkey", secret: "secret-for-tests-only-0123456789abcdef" };
  const verify = async (g: typeof grant) => new sdk.TokenVerifier(env.key, env.secret).verify(await createLiveKit(sdk, env).sign(g));
  it("token chỉ mở một phòng, chỉ phát mic, hết hạn sau 2 phút", async () => {
    const claims = await verify(grant);
    expect(claims).toMatchObject({ sub: USER, name: "Đệ tử" });
    expect(claims.video).toMatchObject({ room: `pvtk1_${ROOM}`, roomJoin: true, canPublish: true, canSubscribe: true, canPublishData: false, canPublishSources: ["microphone"] });
    expect(claims.video.roomAdmin).toBeFalsy();
    expect(claims.exp - Date.now() / 1000).toBeLessThanOrEqual(121);
  });
  it("người bị tắt quyền nói nhận token chỉ nghe", async () => {
    expect((await verify({ ...grant, can_speak: false })).video.canPublish).toBe(false);
  });
});
