import type { Api } from "../api/client";
import { useAction } from "./hooks";

const RETURN_KEY = "pvtk-voice-return";

/** Google trả về /voice/ nên phần sau dấu # bị mất: khôi phục để link mời vẫn dùng được. */
export function restoreRoute() {
  const hash = sessionStorage.getItem(RETURN_KEY);
  sessionStorage.removeItem(RETURN_KEY);
  if (hash && !location.hash) location.hash = hash;
}

export function Login({ api }: { api: Api }) {
  const { busy, error, run } = useAction();
  const failed = new URLSearchParams(location.search).has("error");

  const signIn = () =>
    run(async () => {
      sessionStorage.setItem(RETURN_KEY, location.hash);
      const { error } = await api.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL(import.meta.env.BASE_URL, location.origin).href },
      });
      if (error) throw new Error("Không mở được trang đăng nhập Google. Hãy thử lại.");
    });

  return (
    <main className="center">
      <h1>PVTK Voice</h1>
      <p>Phòng thoại cho người chơi Phong Vân Truyền Kỳ 1 và 2.</p>
      <button className="primary" disabled={busy} onClick={signIn}>Đăng nhập bằng Google</button>
      {(error || failed) && <p role="alert" className="error">{error || "Đăng nhập chưa thành công. Hãy thử lại."}</p>}
      <p className="hint">Người khác trong phòng chỉ thấy tên hiển thị do bạn đặt, không thấy email.</p>
    </main>
  );
}
