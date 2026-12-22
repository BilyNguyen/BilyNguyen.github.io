export interface AppConfig {
  supabaseUrl: string;
  supabaseKey: string;
}

function isSecretKey(key: string) {
  if (key.startsWith("sb_secret_")) return true;
  try {
    const payload = key.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).role === "service_role";
  } catch {
    return false;
  }
}

export function parseConfig(raw: unknown): AppConfig | null {
  const { supabaseUrl, supabaseKey } = (raw ?? {}) as Partial<AppConfig>;
  if (!supabaseUrl || !supabaseKey) return null;
  if (isSecretKey(supabaseKey)) throw new Error("config.json đang chứa khoá bí mật. Hãy thay bằng khoá công khai và đổi khoá bí mật đã lộ.");
  return { supabaseUrl, supabaseKey };
}

/** Cấu hình công khai, đọc lúc chạy nên đổi được mà không cần build lại. */
export async function loadConfig() {
  const res = await fetch(`${import.meta.env.BASE_URL}config.json`, { cache: "no-cache" });
  if (!res.ok) throw new Error("Không tải được cấu hình. Hãy kiểm tra mạng rồi thử lại.");
  return parseConfig(await res.json());
}
