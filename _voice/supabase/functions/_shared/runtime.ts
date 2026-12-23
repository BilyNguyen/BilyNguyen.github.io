import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import * as livekitSdk from "npm:livekit-server-sdk@2.21.0";
import { createLiveKit } from "./livekit.ts";
import { type Backend, createHandler, type Game, type Services } from "./voice.ts";

function env(name: string) {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Thiếu biến môi trường ${name}`);
  return value;
}

// Supabase cấp sẵn khoá công khai: tên mới là danh sách JSON, tên cũ là một chuỗi.
function publishableKey() {
  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const named = keys ? Object.values(JSON.parse(keys) as Record<string, string>)[0] : undefined;
  return named ?? env("SUPABASE_ANON_KEY");
}

/** Kết nối bằng phiên của người gọi, không dùng khoá quản trị nên không thể vượt RLS. */
function backendFor(authorization: string): Backend {
  const db = createClient(env("SUPABASE_URL"), publishableKey(), {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return {
    async rpc(name, args) {
      const { data, error } = await db.rpc(name, args);
      return error ? { error: error.message } : { data };
    },
    async gameOf(roomId) {
      const { data, error } = await db.from("rooms").select("game").eq("id", roomId).maybeSingle();
      if (error) throw new Error(error.message);
      return (data?.game as Game | undefined) ?? null;
    },
  };
}

export function serve(run: (services: Services, body: unknown) => Promise<unknown>) {
  const origins = (Deno.env.get("ALLOWED_ORIGINS") ?? "https://bilynguyen.github.io").split(",").map((origin) => origin.trim());
  Deno.serve(createHandler(origins, (authorization, body) => {
    // Đọc khi có yêu cầu, để thiếu secret thì báo lỗi rõ trong nhật ký thay vì hỏng cả hàm.
    const livekit = createLiveKit(livekitSdk, {
      url: env("LIVEKIT_URL"),
      key: env("LIVEKIT_API_KEY"),
      secret: env("LIVEKIT_API_SECRET"),
    });
    return run({ backend: backendFor(authorization), livekit }, body);
  }));
}
