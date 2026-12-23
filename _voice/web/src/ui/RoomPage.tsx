import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { GAME_NAMES, type Api, type Game, type Member, type Moderation, type Role } from "../api/client";
import { CallSession } from "../call/session";
import type { Speaker } from "../livekit/session";
import { go, inviteLink } from "../router";
import { useAction, useLoad } from "./hooks";

const ROLE_NAMES: Record<Role, string> = { owner: "Chủ phòng", moderator: "Quản lý", member: "Thành viên" };

export function RoomPage({ api, game, roomId, userId }: { api: Api; game: Game; roomId: string; userId: string }) {
  const [voice] = useState(() => new CallSession(userId, api.call(game, roomId, userId)));
  const state = useSyncExternalStore(voice.subscribe, voice.getState);
  const { busy, error, run } = useAction();
  const [invited, setInvited] = useState("");
  const confirmDelete = useRef<HTMLDialogElement>(null);

  // Tải lại khi có người vào, ra, hoặc khi quyền nói của mình thay đổi.
  const presence = Object.keys(state.people).sort().join() + state.canSpeak;
  const rooms = useLoad(game, () => api.rooms(game));
  const members = useLoad(roomId, () => api.members(roomId));
  const { reload } = members;
  useEffect(() => void reload(), [presence, reload]);
  useEffect(() => {
    const leave = () => void voice.leave();
    window.addEventListener("pagehide", leave);
    return () => (window.removeEventListener("pagehide", leave), leave());
  }, [voice]);

  const room = rooms.data?.find((r) => r.id === roomId);
  const loadError = rooms.error ?? members.error;
  if (loadError || (rooms.data && !room))
    return (
      <main className={game}>
        <a href={`#/${game}`}>← Danh sách phòng</a>
        <p role="alert" className="error">{loadError ?? "Phòng không tồn tại hoặc bạn không còn là thành viên."}</p>
      </main>
    );
  if (!room || !members.data) return <p className="center">Đang mở phòng…</p>;

  const myRole = members.data.find((m) => m.user_id === userId)?.role ?? "member";
  const connected = state.status === "connected" || state.status === "reconnecting";
  const change = (action: () => Promise<unknown>) => run(async () => (await action(), await reload()));

  const share = () =>
    run(async () => {
      const url = inviteLink(location.href, game, room.invite_code);
      if (navigator.share) {
        await navigator.share({ title: room.name, url }).catch((e: Error) => {
          if (e.name !== "AbortError") throw e;
        });
      } else {
        await navigator.clipboard.writeText(url);
        setInvited("Đã chép link mời.");
      }
    });

  return (
    <main className={`${game} in-room`}>
      <header>
        <a href={`#/${game}`}>← {GAME_NAMES[game]}</a>
        <h1>{room.name}</h1>
        <div className="row">
          <span>Mã mời <code>{room.invite_code}</code></span>
          <button onClick={share} disabled={busy}>Gửi link mời</button>
          <span role="status">{invited}</span>
        </div>
      </header>

      <h2>Thành viên ({members.data.length}/{room.max_members})</h2>
      <ul className="list">
        {members.data.map((member) => (
          <MemberRow
            key={member.user_id}
            member={member}
            speaker={state.people[member.user_id]}
            isMe={member.user_id === userId}
            myRole={myRole}
            busy={busy}
            onModerate={(moderation) => change(() => api.moderate(roomId, moderation))}
            onRole={(role) => change(() => api.setRole(roomId, member.user_id, role))}
          />
        ))}
      </ul>

      <div className="row">
        {myRole === "owner" ? (
          <button className="danger" onClick={() => confirmDelete.current?.showModal()}>Xoá phòng</button>
        ) : (
          <button disabled={busy} onClick={() => run(async () => (await voice.leave(), await api.leaveRoom(roomId), go(`/${game}`)))}>Rời khỏi phòng này</button>
        )}
      </div>

      <dialog ref={confirmDelete}>
        <p>Xoá phòng “{room.name}”? Mọi người sẽ bị ngắt thoại và không lấy lại được phòng.</p>
        <form method="dialog" className="row">
          <button>Giữ lại</button>
          <button className="danger" onClick={() => void run(async () => (await api.moderate(roomId, { action: "delete" }), go(`/${game}`)))}>Xoá phòng</button>
        </form>
      </dialog>

      <section className="dock" aria-label="Điều khiển thoại">
        <div role="status">
          {state.status === "reconnecting" && <p>Mất mạng, đang kết nối lại…</p>}
          {state.notice && <p>{state.notice}</p>}
          {connected && <p className="route">{state.route === "direct" ? "Gọi trực tiếp giữa các máy" : "Gọi qua máy chủ LiveKit"}</p>}
          {connected && !state.canSpeak && <p>Bạn chỉ được nghe trong phòng này.</p>}
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <div className="row">
          {state.audioBlocked && connected && <button className="primary" onClick={() => void voice.unblockAudio()}>Bật âm thanh</button>}
          {connected ? (
            <>
              {state.canSpeak && (
                <button className={state.micOn ? "primary" : ""} aria-pressed={state.micOn} onClick={() => void voice.setMic(!state.micOn)}>
                  {state.micOn ? "Tắt mic" : "Bật mic"}
                </button>
              )}
              <button className="danger" onClick={() => void voice.leave()}>Rời thoại</button>
            </>
          ) : (
            <button className="primary" disabled={state.status === "connecting"} onClick={() => run(() => voice.join())}>
              {state.status === "connecting" ? "Đang kết nối…" : "Vào thoại"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}

interface MemberRowProps {
  member: Member;
  speaker: Speaker | undefined;
  isMe: boolean;
  myRole: Role;
  busy: boolean;
  onModerate: (moderation: Moderation) => void;
  onRole: (role: Role) => void;
}

function MemberRow({ member, speaker, isMe, myRole, busy, onModerate, onRole }: MemberRowProps) {
  const name = member.profiles.display_name;
  const presence = !speaker ? "Không ở trong thoại" : speaker.speaking ? "Đang nói" : speaker.micOn ? "Mic đang bật" : "Tắt mic";
  // Cùng quy tắc với cơ sở dữ liệu. Ẩn nút chỉ để gọn, máy chủ mới là nơi chặn.
  const canManage = !isMe && (myRole === "owner" || (myRole === "moderator" && member.role === "member"));

  return (
    <li className={speaker?.speaking ? "speaking" : speaker ? "present" : ""}>
      <div className="who">
        <strong>{name}{isMe && " (bạn)"}</strong>
        <small>{ROLE_NAMES[member.role]} · {member.can_speak ? presence : "Chỉ được nghe"}</small>
      </div>
      {canManage && (
        <details>
          <summary aria-label={`Quản lý ${name}`}>Quản lý</summary>
          <div className="row">
            <button disabled={busy} onClick={() => onModerate({ action: member.can_speak ? "mute" : "unmute", userId: member.user_id })}>
              {member.can_speak ? "Tắt quyền nói" : "Cho nói lại"}
            </button>
            {myRole === "owner" && (
              <button disabled={busy} onClick={() => onRole(member.role === "moderator" ? "member" : "moderator")}>
                {member.role === "moderator" ? "Bỏ quyền quản lý" : "Cho làm quản lý"}
              </button>
            )}
            <button disabled={busy} className="danger" onClick={() => onModerate({ action: "ban", userId: member.user_id })}>Cấm vào phòng</button>
          </div>
        </details>
      )}
    </li>
  );
}
