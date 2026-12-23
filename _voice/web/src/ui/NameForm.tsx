import type { FormEvent } from "react";
import type { Api } from "../api/client";
import { useAction } from "./hooks";

export function NameForm({ api, initial = "", onSaved }: { api: Api; initial?: string; onSaved: () => unknown }) {
  const { busy, error, run } = useAction();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name"));
    void run(async () => {
      await api.setDisplayName(name);
      await onSaved();
    });
  };
  return (
    <main className="center">
      <h1>Tên hiển thị</h1>
      <p>Nên dùng tên nhân vật để đồng đội nhận ra bạn.</p>
      <form onSubmit={submit}>
        <label htmlFor="name">Tên, từ 2 đến 24 ký tự</label>
        <input id="name" name="name" defaultValue={initial} minLength={2} maxLength={24} required autoComplete="off" />
        <button className="primary" disabled={busy}>Lưu tên</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </main>
  );
}
