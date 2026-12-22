import { expect, it } from "vitest";
import { inviteLink, parseRoute } from "./router";

const id = "11111111-1111-4111-8111-111111111111";
it.each([
  ["", { page: "home" }],
  ["#/pvtk1", { page: "game", game: "pvtk1" }],
  ["#/pvtk2/join/ABC123", { page: "game", game: "pvtk2", code: "ABC123" }],
  [`#/pvtk1/room/${id}`, { page: "room", game: "pvtk1", roomId: id }],
  ["#/pvtk3", { page: "home" }],
  ["#/pvtk1/room/", { page: "game", game: "pvtk1" }],
])("%s", (hash, route) => expect(parseRoute(hash)).toEqual(route));

it("link mời mở lại đúng game và mã", () => {
  const link = inviteLink("https://bilynguyen.github.io/voice/?x=1#/a", "pvtk2", "ABC");
  expect(link).toBe("https://bilynguyen.github.io/voice/#/pvtk2/join/ABC");
  expect(parseRoute(new URL(link).hash)).toEqual({ page: "game", game: "pvtk2", code: "ABC" });
});
