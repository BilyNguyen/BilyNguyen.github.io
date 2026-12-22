-- PVTK Voice: tài khoản, phòng thoại, phân quyền.
-- Client chỉ được đọc bảng qua RLS. Mọi thao tác ghi đi qua các hàm bên dưới.

create type public.game_id as enum ('pvtk1', 'pvtk2');
create type public.room_role as enum ('owner', 'moderator', 'member');
create type public.member_status as enum ('active', 'left', 'banned');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 24),
  created_at timestamptz not null default now()
);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  game public.game_id not null,
  name text not null check (char_length(name) between 3 and 40),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)),
  max_members int not null default 20 check (max_members between 2 and 50),
  created_at timestamptz not null default now(),
  unique (id, game)
);
create index on public.rooms (owner_id);

create table public.room_members (
  room_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  game public.game_id not null,
  role public.room_role not null default 'member',
  status public.member_status not null default 'active',
  can_speak boolean not null default true,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id),
  -- Thành viên luôn cùng game với phòng.
  foreign key (room_id, game) references public.rooms (id, game) on delete cascade
);
create index on public.room_members (user_id);

-- Nhật ký cấp token, dùng để giới hạn tần suất.
create table public.token_grants (
  user_id uuid not null references public.profiles (id) on delete cascade,
  issued_at timestamptz not null default now()
);
create index on public.token_grants (user_id, issued_at);

-- Hàm nội bộ, nằm ngoài schema public nên không gọi được qua API.
create schema private;
grant usage on schema private to authenticated;

create function private.my_role(p_room uuid) returns public.room_role
language sql stable security definer set search_path = '' as $$
  select role from public.room_members
  where room_id = p_room and user_id = (select auth.uid()) and status = 'active'
$$;

create function private.shares_room(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_members mine
    join public.room_members theirs using (room_id)
    where mine.user_id = (select auth.uid()) and mine.status = 'active'
      and theirs.user_id = p_user and theirs.status = 'active'
  )
$$;

create function private.clean_name(p_name text, p_min int, p_max int) returns text
language plpgsql immutable set search_path = '' as $$
declare v text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
begin
  if char_length(v) not between p_min and p_max then raise exception 'invalid_name'; end if;
  return v;
end $$;

-- Người gọi có được quản lý thành viên này không: chủ phòng quản lý mọi người khác,
-- quản lý chỉ quản lý thành viên thường.
create function private.assert_can_manage(p_room uuid, p_user uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_mine public.room_role := private.my_role(p_room);
  v_theirs public.room_role;
begin
  select role into v_theirs from public.room_members where room_id = p_room and user_id = p_user and status = 'active';
  if v_theirs is null or v_theirs = 'owner' or v_mine is null or v_mine = 'member'
     or (v_mine = 'moderator' and v_theirs <> 'member') then
    raise exception 'forbidden';
  end if;
end $$;

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.token_grants enable row level security;

create policy "đọc hồ sơ của mình và người cùng phòng" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.shares_room(id));
create policy "đọc phòng đã tham gia" on public.rooms for select to authenticated
  using (private.my_role(id) is not null);
create policy "đọc thành viên của phòng đã tham gia" on public.room_members for select to authenticated
  using (status = 'active' and private.my_role(room_id) is not null);

create function public.set_display_name(p_name text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name) values (auth.uid(), private.clean_name(p_name, 2, 24))
  on conflict (id) do update set display_name = excluded.display_name;
end $$;

create function public.create_room(p_game public.game_id, p_name text) returns setof public.rooms
language plpgsql security definer set search_path = '' as $$
declare v_room public.rooms;
begin
  -- Khoá hồ sơ để hai yêu cầu cùng lúc không vượt giới hạn.
  perform 1 from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'profile_required'; end if;
  if (select count(*) from public.rooms where owner_id = auth.uid() and game = p_game) >= 3 then
    raise exception 'too_many_rooms';
  end if;
  insert into public.rooms (game, name, owner_id) values (p_game, private.clean_name(p_name, 3, 40), auth.uid())
    returning * into v_room;
  insert into public.room_members (room_id, user_id, game, role) values (v_room.id, auth.uid(), p_game, 'owner');
  return next v_room;
end $$;

create function public.join_room(p_game public.game_id, p_code text) returns setof public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  v_room public.rooms;
  v_status public.member_status;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'profile_required'; end if;
  select * into v_room from public.rooms where game = p_game and invite_code = upper(btrim(p_code)) for update;
  if not found then raise exception 'room_not_found'; end if;
  select status into v_status from public.room_members where room_id = v_room.id and user_id = auth.uid();
  if v_status = 'banned' then raise exception 'banned'; end if;
  if v_status is distinct from 'active' then
    if (select count(*) from public.room_members where room_id = v_room.id and status = 'active') >= v_room.max_members then
      raise exception 'room_full';
    end if;
    -- Giữ nguyên can_speak cũ để không lách được lệnh tắt quyền nói.
    insert into public.room_members (room_id, user_id, game) values (v_room.id, auth.uid(), p_game)
    on conflict (room_id, user_id) do update set status = 'active', role = 'member', joined_at = now();
  end if;
  return next v_room;
end $$;

create function public.leave_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role(p_room) = 'owner' then raise exception 'owner_cannot_leave'; end if;
  update public.room_members set status = 'left', role = 'member'
  where room_id = p_room and user_id = auth.uid() and status = 'active';
end $$;

create function public.delete_room(p_room uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role(p_room) is distinct from 'owner' then raise exception 'forbidden'; end if;
  delete from public.rooms where id = p_room;
end $$;

create function public.set_member_role(p_room uuid, p_user uuid, p_role public.room_role) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_role(p_room) is distinct from 'owner' or p_role = 'owner' then raise exception 'forbidden'; end if;
  perform private.assert_can_manage(p_room, p_user);
  update public.room_members set role = p_role where room_id = p_room and user_id = p_user;
end $$;

create function public.set_member_speak(p_room uuid, p_user uuid, p_can_speak boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_can_manage(p_room, p_user);
  update public.room_members set can_speak = p_can_speak where room_id = p_room and user_id = p_user;
end $$;

create function public.ban_member(p_room uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.assert_can_manage(p_room, p_user);
  update public.room_members set status = 'banned', role = 'member' where room_id = p_room and user_id = p_user;
end $$;

-- Edge Function gọi hàm này bằng phiên của người dùng trước khi ký token LiveKit.
create function public.authorize_voice(p_game public.game_id, p_room uuid)
returns table (livekit_room text, identity uuid, display_name text, can_speak boolean)
language plpgsql security definer set search_path = '' as $$
declare v_member public.room_members;
begin
  select * into v_member from public.room_members m
  where m.room_id = p_room and m.user_id = auth.uid() and m.game = p_game and m.status = 'active';
  if not found then raise exception 'not_a_member'; end if;

  perform 1 from public.profiles where id = auth.uid() for update;
  delete from public.token_grants g where g.user_id = auth.uid() and g.issued_at < now() - interval '10 minutes';
  if (select count(*) from public.token_grants g where g.user_id = auth.uid()) >= 20 then
    raise exception 'rate_limited';
  end if;
  insert into public.token_grants (user_id) values (auth.uid());

  return query select p_game::text || '_' || p_room::text, p.id, p.display_name, v_member.can_speak
    from public.profiles p where p.id = auth.uid();
end $$;

-- Supabase mặc định cấp quyền rộng cho anon và authenticated: thu hồi rồi cấp lại đúng phần cần.
revoke all on public.profiles, public.rooms, public.room_members, public.token_grants from anon, authenticated;
grant select on public.profiles, public.rooms, public.room_members to authenticated;

do $$
declare f regprocedure;
begin
  for f in
    select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private' or (n.nspname = 'public' and p.proname in (
      'set_display_name', 'create_room', 'join_room', 'leave_room', 'delete_room',
      'set_member_role', 'set_member_speak', 'ban_member', 'authorize_voice'))
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
