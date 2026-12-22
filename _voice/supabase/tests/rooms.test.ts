import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDb } from "./db";

type Db = Awaited<ReturnType<typeof createDb>>;
let t: Db, owner: string, mod: string, member: string, outsider: string;
let room: { id: string; invite_code: string };

const create = async (uid: string, game: string, name = "Bang chủ") =>
  (await t.as(uid, "select * from create_room($1, $2)", [game, name]))[0];
const join = (uid: string, game: string, code: string) => t.as(uid, "select * from join_room($1, $2)", [game, code]);
const authorize = async (uid: string, game: string, id = room.id) =>
  (await t.as(uid, "select * from authorize_voice($1, $2)", [game, id]))[0];

beforeAll(async () => {
  t = await createDb();
});

beforeEach(async () => {
  await t.db.exec("truncate auth.users cascade");
  [owner, mod, member, outsider] = [await t.user(1, "Chủ phòng"), await t.user(2, "Quản lý"), await t.user(3, "Đệ tử"), await t.user(4, "Người lạ")];
  room = await create(owner, "pvtk1");
  await join(mod, "pvtk1", room.invite_code);
  await join(member, "pvtk1", room.invite_code);
  await t.as(owner, "select set_member_role($1, $2, 'moderator')", [room.id, mod]);
});

describe("tách PVTK1 và PVTK2", () => {
  it("mã mời của PVTK1 không vào được từ PVTK2", async () => {
    await expect(join(outsider, "pvtk2", room.invite_code)).rejects.toThrow("room_not_found");
  });
  it("không cấp quyền thoại khi sai game", async () => {
    await expect(authorize(member, "pvtk2")).rejects.toThrow("not_a_member");
  });
  it("tên phòng LiveKit có tiền tố của game", async () => {
    const other = await create(owner, "pvtk2");
    expect((await authorize(owner, "pvtk1")).livekit_room).toBe(`pvtk1_${room.id}`);
    expect((await authorize(owner, "pvtk2", other.id)).livekit_room).toBe(`pvtk2_${other.id}`);
  });
  it("cơ sở dữ liệu chặn thành viên lệch game với phòng", async () => {
    await expect(t.db.query("insert into room_members (room_id, user_id, game) values ($1, $2, 'pvtk2')", [room.id, outsider])).rejects.toThrow("foreign key");
  });
});

describe("quyền đọc", () => {
  it("người ngoài không thấy phòng, mã mời, thành viên", async () => {
    expect(await t.as(outsider, "select * from rooms")).toEqual([]);
    expect(await t.as(outsider, "select * from room_members")).toEqual([]);
    expect(await t.as(outsider, "select id from profiles")).toEqual([{ id: outsider }]);
  });
  it("thành viên thấy phòng và tên người cùng phòng", async () => {
    expect(await t.as(member, "select id from rooms")).toEqual([{ id: room.id }]);
    expect(await t.as(member, "select * from room_members")).toHaveLength(3);
    expect(await t.as(member, "select * from profiles")).toHaveLength(3);
  });
  it("khách chưa đăng nhập không đọc và không gọi được gì", async () => {
    for (const sql of ["select * from rooms", "select * from room_members", "select * from profiles", "select create_room('pvtk1', 'Phòng lậu')"])
      await expect(t.anon(sql)).rejects.toThrow("permission denied");
  });
});

describe("ghi trực tiếp bị chặn", () => {
  it.each([
    "update room_members set role = 'owner'",
    "update rooms set owner_id = auth.uid()",
    "insert into rooms (game, name, owner_id) values ('pvtk1', 'Lách luật', auth.uid())",
    "delete from room_members",
    "delete from token_grants",
    "select * from token_grants",
  ])("%s", async (sql) => {
    await expect(t.as(member, sql)).rejects.toThrow("permission denied");
  });
});

describe("quyền thoại", () => {
  it("thành viên được nói, người ngoài bị từ chối", async () => {
    expect(await authorize(member, "pvtk1")).toMatchObject({ identity: member, display_name: "Đệ tử", can_speak: true });
    await expect(authorize(outsider, "pvtk1")).rejects.toThrow("not_a_member");
  });
  it("người bị tắt quyền nói chỉ được nghe", async () => {
    await t.as(mod, "select set_member_speak($1, $2, false)", [room.id, member]);
    expect((await authorize(member, "pvtk1")).can_speak).toBe(false);
  });
  it("giới hạn 20 lần xin token trong 10 phút", async () => {
    for (let i = 0; i < 20; i++) await authorize(member, "pvtk1");
    await expect(authorize(member, "pvtk1")).rejects.toThrow("rate_limited");
    await t.db.exec("update token_grants set issued_at = now() - interval '11 minutes'");
    expect((await authorize(member, "pvtk1")).identity).toBe(member);
  });
});

describe("quản lý phòng", () => {
  it("thành viên thường không quản lý được ai", async () => {
    await expect(t.as(member, "select set_member_speak($1, $2, false)", [room.id, mod])).rejects.toThrow("forbidden");
    await expect(t.as(member, "select ban_member($1, $2)", [room.id, mod])).rejects.toThrow("forbidden");
    await expect(t.as(member, "select delete_room($1)", [room.id])).rejects.toThrow("forbidden");
  });
  it("quản lý không đụng được chủ phòng và không phong chức", async () => {
    await expect(t.as(mod, "select ban_member($1, $2)", [room.id, owner])).rejects.toThrow("forbidden");
    await expect(t.as(mod, "select set_member_role($1, $2, 'moderator')", [room.id, member])).rejects.toThrow("forbidden");
  });
  it("không ai phong thêm chủ phòng", async () => {
    await expect(t.as(owner, "select set_member_role($1, $2, 'owner')", [room.id, member])).rejects.toThrow("forbidden");
  });
  it("người bị cấm mất quyền thoại, không thấy phòng, không vào lại được", async () => {
    await t.as(mod, "select ban_member($1, $2)", [room.id, member]);
    await expect(authorize(member, "pvtk1")).rejects.toThrow("not_a_member");
    expect(await t.as(member, "select * from rooms")).toEqual([]);
    await expect(join(member, "pvtk1", room.invite_code)).rejects.toThrow("banned");
  });
  it("người bị cấm không xoá được lệnh cấm bằng cách rời phòng", async () => {
    await t.as(mod, "select ban_member($1, $2)", [room.id, member]);
    await t.as(member, "select leave_room($1)", [room.id]);
    await expect(join(member, "pvtk1", room.invite_code)).rejects.toThrow("banned");
  });
  it("người bị tắt quyền nói không lấy lại được bằng cách rời rồi vào lại", async () => {
    await t.as(mod, "select set_member_speak($1, $2, false)", [room.id, member]);
    await t.as(member, "select leave_room($1)", [room.id]);
    await expect(authorize(member, "pvtk1")).rejects.toThrow("not_a_member");
    await join(member, "pvtk1", room.invite_code);
    expect((await authorize(member, "pvtk1")).can_speak).toBe(false);
  });
  it("quản lý rời phòng rồi vào lại chỉ là thành viên", async () => {
    await t.as(mod, "select leave_room($1)", [room.id]);
    await join(mod, "pvtk1", room.invite_code);
    await expect(t.as(mod, "select ban_member($1, $2)", [room.id, member])).rejects.toThrow("forbidden");
  });
  it("chủ phòng không rời được, chỉ xoá phòng", async () => {
    await expect(t.as(owner, "select leave_room($1)", [room.id])).rejects.toThrow("owner_cannot_leave");
    await t.as(owner, "select delete_room($1)", [room.id]);
    expect(await t.as(owner, "select * from rooms")).toEqual([]);
  });
});

describe("giới hạn", () => {
  it("mỗi người tối đa 3 phòng mỗi game", async () => {
    await create(owner, "pvtk1");
    await create(owner, "pvtk1");
    await expect(create(owner, "pvtk1")).rejects.toThrow("too_many_rooms");
    await create(owner, "pvtk2");
  });
  it("phòng đầy thì không vào thêm được", async () => {
    await t.db.query("update rooms set max_members = 3 where id = $1", [room.id]);
    await expect(join(outsider, "pvtk1", room.invite_code)).rejects.toThrow("room_full");
  });
  it("mã mời không phân biệt hoa thường và khoảng trắng", async () => {
    expect(await join(outsider, "pvtk1", ` ${room.invite_code.toLowerCase()} `)).toHaveLength(1);
  });
  it("từ chối tên quá ngắn, quá dài", async () => {
    await expect(create(outsider, "pvtk1", " a ")).rejects.toThrow("invalid_name");
    await expect(t.as(outsider, "select set_display_name($1)", ["x".repeat(25)])).rejects.toThrow("invalid_name");
  });
  it("phải đặt tên hiển thị trước khi tạo hoặc vào phòng", async () => {
    const id = "00000000-0000-4000-8000-000000000099";
    await t.db.query("insert into auth.users (id) values ($1)", [id]);
    await expect(create(id, "pvtk1")).rejects.toThrow("profile_required");
    await expect(join(id, "pvtk1", room.invite_code)).rejects.toThrow("profile_required");
  });
});
