import { useCallback, useEffect, useRef, useState } from "react";

/** Chạy một thao tác, khoá nút trong lúc chờ và giữ lại thông báo lỗi. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = useCallback(async (action: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, run };
}

/** Tải dữ liệu, tải lại khi `key` đổi hoặc khi người dùng quay lại ứng dụng. */
export function useLoad<T>(key: string, load: () => Promise<T>) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key });
  const latest = useRef({ key, load });
  latest.current = { key, load };

  const reload = useCallback(async () => {
    const { key, load } = latest.current;
    const next = await load().then((data) => ({ key, data }), (e: Error) => ({ key, error: e.message }));
    if (latest.current.key === key) setResult(next);
  }, []);

  useEffect(() => {
    void reload();
    const onVisible = () => document.visibilityState === "visible" && void reload();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [key, reload]);

  const current = result.key === key ? result : { data: undefined, error: undefined };
  return { data: current.data, error: current.error, reload };
}
