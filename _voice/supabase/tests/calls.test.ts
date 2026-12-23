import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDb } from "./db";

let t: Awaited<ReturnType<typeof createDb>>;
let users: string[], room: string;
const client = (n: number) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, "0")}`;

const joinCall = async (n: number, c = client(n), game = "pvtk1") =>
  (await t.as(users[n], "select join_call($1, $2, $3) v", [game, room, c]))[0].v;
const sync = async (n: number, c = client(n)) => (await t.as(users[n], "select sync_call($1, $2) v", [room, c]))[0].v;
const signal = (n: number, to: string, data: unknown = { sdp: "x" }) =>
  t.as(users[n], "select send_signal($1, $2, $3, $4)", [room, client(n), to, JSON.stringify(data)]);
/** Thông báo đã gửi, rồi xoá để lần sau chỉ thấy thông báo mới. */
const sent = async () => {
  const { rows } = await t.db.query("select topic, event, payload from realtime.messages order by n");
  await t.db.exec("delete from realtime.messages");
  return rows as { topic: string; event: string; payload: any }[];
};
const told = async () => [...new Set((await sent()).filter((m) => m.event === "changed").map((m) => users.indexOf(m.topic.slice(6))))].sort();

beforeAll(async () => {
  t = await createDb();
});
beforeEach(async () => {
  await t.db.exec("truncate auth.users cascade; delete from realtime.messages");
  users = [];
  for (let n = 0; n < 6; n++) users.push(await t.user(n + 1, `Người ${n}`));
  const [r] = await t.as(users[0], "select * from create_room('pvtk1', 'Bang chủ')");
  room = r.id;
  for (const n of [1, 2, 3, 4]) await t.as(users[n], "select * from join_room('pvtk1', $1)", [r.invite_code]);
});

describe("vào cuộc gọi", () => {
  it("bắt đầu bằng gọi trực tiếp và thấy nhau", async () => {
    expect(await joinCall(0)).toEqual({ mode: "direct", canSpeak: true, peers: [] });
    await sent();
    expect(await joinCall(1)).toEqual({ mode: "direct", canSpeak: true, peers: [{ userId: users[0], clientId: client(0), canSpeak: true }] });
    expect(await told()).toEqual([0, 1]);
  });
  it("người ngoài phòng hoặc sai game không vào được", async () => {
    await expect(joinCall(5)).rejects.toThrow("not_a_member");
    await expect(joinCall(0, client(0), "pvtk2")).rejects.toThrow("not_a_member");
  });
  it("người thứ 5 vào thì cả phòng chuyển sang LiveKit, phòng trống thì quay lại gọi trực tiếp", async () => {
    for (const n of [0, 1, 2, 3]) expect((await joinCall(n)).mode).toBe("direct");
    expect((await joinCall(4)).mode).toBe("server");
    expect((await sync(0)).mode).toBe("server");
    for (const n of [0, 1, 2, 3, 4]) await t.as(users[n], "select leave_call($1, $2)", [room, client(n)]);
    expect((await joinCall(0)).mode).toBe("direct");
  });
  it("vào bằng máy khác thì máy cũ bị thay", async () => {
    await joinCall(0);
    await joinCall(0, client(9));
    await expect(sync(0)).rejects.toThrow("not_in_call");
    await t.as(users[0], "select leave_call($1, $2)", [room, client(0)]);
    expect((await sync(0, client(9))).mode).toBe("direct");
  });
  it("máy tắt đột ngột thì được dọn sau 60 giây", async () => {
    await joinCall(0);
    await joinCall(1);
    await t.db.query("update call_participants set last_seen = now() - interval '61 seconds' where user_id = $1", [users[0]]);
    expect((await sync(1)).peers).toEqual([]);
  });
});

describe("quyền trong cuộc gọi", () => {
  beforeEach(async () => {
    for (const n of [0, 1, 2]) await joinCall(n);
    await sent();
  });
  it("tắt quyền nói thì mọi máy được báo và biết để không phát tiếng người đó", async () => {
    await t.as(users[0], "select set_member_speak($1, $2, false)", [room, users[1]]);
    expect(await told()).toEqual([0, 1, 2]);
    expect((await sync(1)).canSpeak).toBe(false);
    expect((await sync(2)).peers.find((p: any) => p.userId === users[1]).canSpeak).toBe(false);
  });
  it("cấm thì bị đưa ra khỏi cuộc gọi, không gửi tín hiệu được nữa", async () => {
    await t.as(users[0], "select ban_member($1, $2)", [room, users[1]]);
    expect(await told()).toEqual([0, 1, 2]);
    expect((await sync(0)).peers.map((p: any) => p.userId)).toEqual([users[2]]);
    await expect(sync(1)).rejects.toThrow("not_a_member");
    await expect(signal(1, client(0))).rejects.toThrow("not_a_member");
  });
  it("xoá phòng thì báo cho mọi người đang gọi", async () => {
    await t.as(users[0], "select delete_room($1)", [room]);
    expect(await told()).toEqual([0, 1, 2]);
    await expect(sync(1)).rejects.toThrow("not_a_member");
  });
  it("một máy không nối được thì cả phòng chuyển sang LiveKit, chỉ báo một lần", async () => {
    await t.as(users[1], "select use_server($1, $2, $3)", [room, client(1), client(0)]);
    expect(await told()).toEqual([0, 1, 2]);
    await t.as(users[2], "select use_server($1, $2, $3)", [room, client(2), client(0)]);
    expect(await told()).toEqual([]);
    expect((await sync(0)).mode).toBe("server");
  });
});

it("máy kia đã tắt thì không chuyển cả phòng sang LiveKit", async () => {
  await joinCall(0);
  await joinCall(1);
  await t.db.query("update call_participants set last_seen = now() - interval '25 seconds' where user_id = $1", [users[0]]);
  await t.as(users[1], "select use_server($1, $2, $3)", [room, client(1), client(0)]);
  expect((await sync(1)).mode).toBe("direct");
});

describe("tín hiệu kết nối", () => {
  beforeEach(async () => {
    await joinCall(0);
    await joinCall(1);
    await sent();
  });
  it("chỉ tới đúng người nhận, ghi rõ máy gửi", async () => {
    await signal(0, client(1));
    expect(await sent()).toEqual([
      { topic: `voice:${users[1]}`, event: "signal", payload: { room, from: client(0), to: client(1), data: { sdp: "x" } } },
    ]);
  });
  it("không gửi được khi chưa vào cuộc gọi, hoặc khi giả máy của người khác", async () => {
    await expect(signal(2, client(1))).rejects.toThrow("not_in_call");
    await expect(t.as(users[1], "select send_signal($1, $2, $3, '{}')", [room, client(0), client(1)])).rejects.toThrow("not_in_call");
  });
  it("từ chối dữ liệu quá lớn", async () => {
    await expect(signal(0, client(1), { sdp: "x".repeat(16000) })).rejects.toThrow("bad_request");
  });
  it("chỉ chủ kênh đọc được, không ai ghi thẳng vào kênh được", async () => {
    await signal(0, client(1));
    const read = (n: number, topic: string) =>
      t.as(users[n], "select m.event from (select set_config('realtime.topic', $1, true)) s, lateral (select * from realtime.messages where topic = $1 and s is not null) m", [topic]);
    expect(await read(1, `voice:${users[1]}`)).toEqual([{ event: "signal" }]);
    expect(await read(0, `voice:${users[1]}`)).toEqual([]);
    await expect(t.as(users[0], "select realtime.send('{}', 'signal', $1)", [`voice:${users[1]}`])).rejects.toThrow("row-level security");
  });
  it("không đọc thẳng được bảng cuộc gọi, khách chưa đăng nhập không gọi được hàm", async () => {
    await expect(t.as(users[0], "select * from call_participants")).rejects.toThrow("permission denied");
    await expect(t.as(users[0], "select private.drop_stale($1)", [room])).rejects.toThrow("permission denied");
    await expect(t.anon("select sync_call($1, $2)", [room, client(0)])).rejects.toThrow("permission denied");
  });
});
