import { useState } from "react";
import { GAME_NAMES, type Api, type Game } from "../api/client";
import { NameForm } from "./NameForm";

export function HomePage({ api, name, onRenamed }: { api: Api; name: string; onRenamed: () => Promise<void> }) {
  const [renaming, setRenaming] = useState(false);
  if (renaming) return <NameForm api={api} initial={name} onSaved={() => onRenamed().then(() => setRenaming(false))} />;
  return (
    <main>
      <header>
        <h1>PVTK Voice</h1>
        <p>Xin chào, {name}</p>
      </header>
      <h2>Chọn game</h2>
      <nav className="games">
        {(Object.keys(GAME_NAMES) as Game[]).map((game) => (
          <a key={game} href={`#/${game}`} className={game}>
            <strong>{GAME_NAMES[game]}</strong>
            <span>Xem phòng thoại</span>
          </a>
        ))}
      </nav>
      <div className="row">
        <button onClick={() => setRenaming(true)}>Đổi tên</button>
        <button onClick={() => void api.auth.signOut({ scope: "local" })}>Đăng xuất</button>
      </div>
    </main>
  );
}
