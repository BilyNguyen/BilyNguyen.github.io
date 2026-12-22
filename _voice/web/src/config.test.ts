import { expect, it } from "vitest";
import { parseConfig } from "./config";

const jwt = (role: string) => `h.${btoa(JSON.stringify({ role }))}.s`;
const url = "https://abc.supabase.co";

it("nhận khoá công khai", () => {
  expect(parseConfig({ supabaseUrl: url, supabaseKey: "sb_publishable_x" })).toEqual({ supabaseUrl: url, supabaseKey: "sb_publishable_x" });
  expect(parseConfig({ supabaseUrl: url, supabaseKey: jwt("anon") })).not.toBeNull();
});
it("chưa điền thì coi như chưa cấu hình", () => {
  expect(parseConfig({ supabaseUrl: "", supabaseKey: "" })).toBeNull();
  expect(parseConfig(undefined)).toBeNull();
});
it.each(["sb_secret_x", jwt("service_role")])("từ chối khoá bí mật %s", (supabaseKey) => {
  expect(() => parseConfig({ supabaseUrl: url, supabaseKey })).toThrow("bí mật");
});
