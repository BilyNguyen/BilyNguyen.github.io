import type { FormEvent } from "react";
import { GAME_NAMES, type Api, type Game, type VoiceRoom } from "../api/client";
import { go } from "../router";
import { useAction, useLoad } from "./hooks";

export function GamePage({ api, game, code }: { api: Api; game: Game; code?: string }) {
  const rooms = useLoad(game, () => api.rooms(game));
  const create = useAction();
  const join = useAction();

  const submit = (action: ReturnType<typeof useAction>, enter: (value: string) => Promise<VoiceRoom>) => (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("value"));
    void action.run(async () => go(`/${game}/room/${(await enter(value)).id}`));
  };

  return (
    <main className={game}>
      <header>
        <a href="#/">← Chọn game</a>
        <h1>{GAME_NAMES[game]}</h1>
      </header>

      <h2>Phòng của bạn</h2>
      {rooms.error && <p role="alert" className="error">{rooms.error}</p>}
      {rooms.data?.length === 0 && <p>Bạn chưa vào phòng nào. Nhập mã mời hoặc tạo phòng mới.</p>}
      <ul className="list">
        {rooms.data?.map((room) => (
          <li key={room.id}>
            <a href={`#/${game}/room/${room.id}`}>{room.name}</a>
          </li>
        ))}
      </ul>

      <h2>Vào phòng bằng mã mời</h2>
      <form onSubmit={submit(join, (value) => api.joinRoom(game, value))}>
        <label htmlFor="code">Mã mời</label>
        <input id="code" name="value" key={code} defaultValue={code} required autoComplete="off" autoCapitalize="characters" />
        <button className="primary" disabled={join.busy}>Vào phòng</button>
      </form>
      {join.error && <p role="alert" className="error">{join.error}</p>}

      <h2>Tạo phòng mới</h2>
      <form onSubmit={submit(create, (value) => api.createRoom(game, value))}>
        <label htmlFor="room">Tên phòng, từ 3 đến 40 ký tự</label>
        <input id="room" name="value" minLength={3} maxLength={40} required autoComplete="off" />
        <button disabled={create.busy}>Tạo phòng</button>
      </form>
      {create.error && <p role="alert" className="error">{create.error}</p>}
    </main>
  );
}
