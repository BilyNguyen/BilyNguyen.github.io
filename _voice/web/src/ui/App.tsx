import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import type { Api } from "../api/client";
import { useRoute } from "../router";
import { GamePage } from "./GamePage";
import { HomePage } from "./HomePage";
import { Login } from "./Login";
import { NameForm } from "./NameForm";
import { RoomPage } from "./RoomPage";
import { useLoad } from "./hooks";

export function App({ api }: { api: Api }) {
  const [session, setSession] = useState<Session | null>();

  useEffect(() => {
    // Sự kiện đầu tiên mang phiên đã lưu, hoặc phiên vừa đổi từ mã Google trả về.
    const { data } = api.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, [api]);

  if (session === undefined) return <p className="center">Đang mở…</p>;
  if (!session) return <Login api={api} />;
  return <SignedIn key={session.user.id} api={api} userId={session.user.id} />;
}

function SignedIn({ api, userId }: { api: Api; userId: string }) {
  const route = useRoute();
  const profile = useLoad(userId, () => api.displayName(userId));

  if (profile.error)
    return (
      <main className="center">
        <p role="alert" className="error">{profile.error}</p>
        <button onClick={() => void profile.reload()}>Thử lại</button>
      </main>
    );
  if (profile.data === undefined) return <p className="center">Đang mở…</p>;
  if (profile.data === null) return <NameForm api={api} onSaved={profile.reload} />;

  switch (route.page) {
    case "home":
      return <HomePage api={api} name={profile.data} onRenamed={profile.reload} />;
    case "game":
      return <GamePage key={route.game} api={api} game={route.game} code={route.code} />;
    case "room":
      return <RoomPage key={route.roomId} api={api} game={route.game} roomId={route.roomId} userId={userId} />;
  }
}
