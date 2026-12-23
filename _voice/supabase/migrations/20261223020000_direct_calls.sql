-- Gọi trực tiếp giữa các máy: máy chủ chỉ giữ danh sách người đang gọi và chuyển tín hiệu kết nối.
-- 'direct': âm thanh đi thẳng giữa các máy. 'server': âm thanh đi qua LiveKit.
create type public.call_mode as enum ('direct', 'server');

create table public.calls (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  mode public.call_mode not null default 'direct'
);

create table public.call_participants (
  room_id uuid not null references public.calls (room_id) on delete cascade,
  user_id uuid not null,
  -- Đổi sau mỗi lần vào thoại, để máy cũ biết mình đã bị thay bằng máy mới.
  client_id uuid not null,
  last_seen timestamptz not null default now(),
  primary key (room_id, user_id),
  foreign key (room_id, user_id) references public.room_members (room_id, user_id) on delete cascade
);
create index on public.call_participants (user_id);

-- Chỉ các hàm bên dưới được đọc và ghi.
alter table public.calls enable row level security;
alter table public.call_participants enable row level security;
revoke all on public.calls, public.call_participants from anon, authenticated;

-- Mỗi người có một kênh riêng, chỉ người đó đọc được và không ai ghi thẳng vào được.
create policy "nghe kênh thoại của mình" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) = 'voice:' || (select auth.uid())::text);

create function private.notify_call(p_room uuid, p_also uuid default null) returns void
language sql security definer set search_path = '' as $$
  select realtime.send(jsonb_build_object('room', p_room), 'changed', 'voice:' || u.user_id, true)
  from (select user_id from public.call_participants where room_id = p_room
        union select p_also where p_also is not null) u
$$;

-- Báo cho mọi máy trong cuộc gọi hỏi lại trạng thái khi có thay đổi.
create function private.on_participant_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then perform private.notify_call(old.room_id, old.user_id);
  else perform private.notify_call(new.room_id); end if;
  return null;
end $$;
create trigger participant_changed after insert or delete or update of client_id on public.call_participants
  for each row execute function private.on_participant_change();

create function private.on_mode_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.notify_call(new.room_id);
  return null;
end $$;
create trigger mode_changed after update of mode on public.calls
  for each row when (old.mode <> new.mode) execute function private.on_mode_change();

create function private.on_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> 'active' then
    delete from public.call_participants where room_id = new.room_id and user_id = new.user_id;
  elsif new.can_speak <> old.can_speak then
    perform private.notify_call(new.room_id);
  end if;
  return null;
end $$;
create trigger member_changed after update of status, can_speak on public.room_members
  for each row execute function private.on_member_change();

create function private.call_view(p_room uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'mode', c.mode,
    'canSpeak', (select can_speak from public.room_members where room_id = p_room and user_id = auth.uid()),
    'peers', coalesce((
      select jsonb_agg(jsonb_build_object('userId', p.user_id, 'clientId', p.client_id, 'canSpeak', m.can_speak) order by p.user_id)
      from public.call_participants p join public.room_members m using (room_id, user_id)
      where p.room_id = p_room and p.user_id <> auth.uid()), '[]'::jsonb))
  from public.calls c where c.room_id = p_room
$$;

create function private.assert_in_call(p_room uuid, p_client uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if private.my_role(p_room) is null then raise exception 'not_a_member'; end if;
  if not exists (select 1 from public.call_participants where room_id = p_room and user_id = auth.uid() and client_id = p_client) then
    raise exception 'not_in_call';
  end if;
end $$;

-- Máy bị tắt đột ngột không kịp báo rời, nên quá 60 giây không thấy thì coi như đã rời.
create function private.drop_stale(p_room uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.call_participants where room_id = p_room and last_seen < now() - interval '60 seconds'
$$;

create function public.join_call(p_game public.game_id, p_room uuid, p_client uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.room_members
                 where room_id = p_room and user_id = auth.uid() and game = p_game and status = 'active') then
    raise exception 'not_a_member';
  end if;
  insert into public.calls (room_id) values (p_room) on conflict do nothing;
  perform 1 from public.calls where room_id = p_room for update;
  perform private.drop_stale(p_room);
  -- Phòng trống thì bắt đầu lại bằng gọi trực tiếp.
  if not exists (select 1 from public.call_participants where room_id = p_room and user_id <> auth.uid()) then
    update public.calls set mode = 'direct' where room_id = p_room;
  end if;
  insert into public.call_participants (room_id, user_id, client_id) values (p_room, auth.uid(), p_client)
  on conflict (room_id, user_id) do update set client_id = excluded.client_id, last_seen = now();
  -- Mỗi máy phải gửi tiếng tới từng máy khác, quá 4 người thì điện thoại và 4G không kham nổi.
  if (select count(*) from public.call_participants where room_id = p_room) > 4 then
    update public.calls set mode = 'server' where room_id = p_room;
  end if;
  return private.call_view(p_room);
end $$;

-- Vừa báo còn sống, vừa lấy lại trạng thái, nên lỡ mất thông báo cũng tự khớp lại.
create function public.sync_call(p_room uuid, p_client uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_in_call(p_room, p_client);
  update public.call_participants set last_seen = now() where room_id = p_room and user_id = auth.uid();
  perform private.drop_stale(p_room);
  return private.call_view(p_room);
end $$;

create function public.leave_call(p_room uuid, p_client uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.call_participants where room_id = p_room and user_id = auth.uid() and client_id = p_client
$$;

-- Một máy còn sống mà không nối trực tiếp được thì cả phòng chuyển sang LiveKit.
-- Máy đã tắt thì không tính, nếu không thì ai đóng trình duyệt cũng làm cả phòng tốn phút.
create function public.use_server(p_room uuid, p_client uuid, p_to_client uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_in_call(p_room, p_client);
  if exists (select 1 from public.call_participants
             where room_id = p_room and client_id = p_to_client and last_seen > now() - interval '22 seconds') then
    update public.calls set mode = 'server' where room_id = p_room;
  end if;
end $$;

-- Người gửi lấy từ phiên đăng nhập, nên không ai mạo danh người khác được.
create function public.send_signal(p_room uuid, p_client uuid, p_to_client uuid, p_data jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_to uuid;
begin
  perform private.assert_in_call(p_room, p_client);
  if octet_length(p_data::text) > 16000 then raise exception 'bad_request'; end if;
  select user_id into v_to from public.call_participants where room_id = p_room and client_id = p_to_client;
  if v_to is null then return; end if;
  perform realtime.send(
    jsonb_build_object('room', p_room, 'from', p_client, 'to', p_to_client, 'data', p_data), 'signal', 'voice:' || v_to, true);
end $$;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where (n.nspname = 'private' and p.proname in ('notify_call', 'on_participant_change', 'on_mode_change', 'on_member_change', 'call_view', 'assert_in_call', 'drop_stale'))
       or (n.nspname = 'public' and p.proname in ('join_call', 'sync_call', 'leave_call', 'use_server', 'send_signal'))
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    if f::text !~ '^private\.' then execute format('grant execute on function %s to authenticated', f); end if;
  end loop;
end $$;
