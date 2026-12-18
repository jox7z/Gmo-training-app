do $$
begin
  if to_regprocedure('private.can_view_post(uuid)') is null then
    raise exception
      'Falta private.can_view_post(uuid): aplica 0051 y 0052 antes de esta migracion'
      using errcode = 'P0001';
  end if;
end;
$$;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users on delete cascade,
  blocked_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;

drop policy if exists "blocks select own" on public.blocks;
create policy "blocks select own"
  on public.blocks for select to authenticated
  using ((select auth.uid()) = blocker_id);

create table if not exists public.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid not null references auth.users on delete cascade,
  target_type    text not null check (target_type in ('post', 'comment', 'user')),
  target_id      uuid not null,
  target_user_id uuid references auth.users on delete set null,
  reason         text not null check (reason in (
                   'spam',
                   'harassment',
                   'sexual_content',
                   'violence',
                   'impersonation',
                   'other'
                 )),
  details        text check (details is null or char_length(details) <= 1000),
  status         text not null default 'pending'
                   check (status in ('pending', 'reviewed', 'dismissed')),
  created_at     timestamptz not null default now(),
  reviewed_at    timestamptz,
  unique (reporter_id, target_type, target_id)
);

create index if not exists reports_status_created_idx
  on public.reports (status, created_at desc);

alter table public.reports enable row level security;

drop policy if exists "reports select own" on public.reports;
create policy "reports select own"
  on public.reports for select to authenticated
  using ((select auth.uid()) = reporter_id);

revoke all privileges on table public.blocks from anon;
revoke all privileges on table public.reports from anon;

create or replace function private.is_blocked_between(p_other_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.blocks b
    where (
        b.blocker_id = (select auth.uid())
        and b.blocked_id = p_other_user_id
      )
      or (
        b.blocker_id = p_other_user_id
        and b.blocked_id = (select auth.uid())
      )
  );
$$;

comment on function private.is_blocked_between(uuid) is
  'true si existe bloqueo en cualquiera de las dos direcciones entre auth.uid() y el usuario dado.';

revoke all on function private.is_blocked_between(uuid)
  from public, anon, authenticated, service_role;
grant execute on function private.is_blocked_between(uuid) to authenticated;

create or replace function private.can_view_post(p_post_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.posts p
      where p.id = p_post_id
        and not private.is_blocked_between(p.user_id)
        and (
          p.community_id is null
          or public.can_access_community(p.community_id)
        )
        and (
          p.type <> 'workout'
          or (
            p.ref_id is not null
            and private.can_view_workout(p.ref_id)
          )
        )
    );
$$;

create or replace function public.report_content(
  p_target_type text,
  p_target_id   uuid,
  p_reason      text,
  p_details     text default null
)
returns uuid
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid            uuid := auth.uid();
  v_details        text := nullif(trim(coalesce(p_details, '')), '');
  v_target_user_id uuid;
  v_id             uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_target_type not in ('post', 'comment', 'user') then
    raise exception 'invalid report target type' using errcode = '22023';
  end if;

  if p_reason not in (
    'spam', 'harassment', 'sexual_content', 'violence', 'impersonation', 'other'
  ) then
    raise exception 'invalid report reason' using errcode = '22023';
  end if;

  if v_details is not null and char_length(v_details) > 1000 then
    raise exception 'report details too long' using errcode = '22023';
  end if;

  if p_target_type = 'post' then
    if not private.can_view_post(p_target_id) then
      raise exception 'post not found' using errcode = 'P0002';
    end if;
    select p.user_id into v_target_user_id
    from public.posts p where p.id = p_target_id;

  elsif p_target_type = 'comment' then
    select c.user_id into v_target_user_id
    from public.post_comments c
    where c.id = p_target_id
      and private.can_view_post(c.post_id);
    if v_target_user_id is null then
      raise exception 'comment not found' using errcode = 'P0002';
    end if;

  else
    select pr.id into v_target_user_id
    from public.profiles pr where pr.id = p_target_id;
    if v_target_user_id is null then
      raise exception 'user not found' using errcode = 'P0002';
    end if;
  end if;

  if v_target_user_id = v_uid then
    raise exception 'cannot report your own content' using errcode = '22023';
  end if;

  insert into public.reports (
    reporter_id, target_type, target_id, target_user_id, reason, details
  )
  values (
    v_uid, p_target_type, p_target_id, v_target_user_id, p_reason, v_details
  )
  on conflict (reporter_id, target_type, target_id) do nothing
  returning id into v_id;

  if v_id is null then
    select r.id into v_id
    from public.reports r
    where r.reporter_id = v_uid
      and r.target_type = p_target_type
      and r.target_id = p_target_id;
  end if;

  return v_id;
end;
$$;

create or replace function public.block_user(p_target_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_target_id is null or p_target_id = v_uid then
    raise exception 'cannot block yourself' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_target_id) then
    raise exception 'user not found' using errcode = 'P0002';
  end if;

  insert into public.blocks (blocker_id, blocked_id)
  values (v_uid, p_target_id)
  on conflict do nothing;

  delete from public.follows f
  where (f.follower_id = v_uid and f.following_id = p_target_id)
     or (f.follower_id = p_target_id and f.following_id = v_uid);
end;
$$;

create or replace function public.unblock_user(p_target_id uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from public.blocks b
  where b.blocker_id = v_uid
    and b.blocked_id = p_target_id;
end;
$$;

create or replace function public.list_blocked_users()
returns table (
  id           uuid,
  username     text,
  display_name text,
  avatar_url   text,
  blocked_at   timestamptz
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select p.id, p.username, p.display_name, p.avatar_url, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

create or replace function public.list_comments(
  post_id uuid,
  lim integer default 50
)
returns table(
  id uuid,
  post_id uuid,
  user_id uuid,
  body text,
  created_at timestamptz,
  username text,
  display_name text,
  avatar_url text,
  current_rank text
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    c.id,
    c.post_id,
    c.user_id,
    c.body,
    c.created_at,
    pr.username,
    pr.display_name,
    pr.avatar_url,
    pr.current_rank
  from public.post_comments c
  join public.profiles pr on pr.id = c.user_id
  where c.post_id = list_comments.post_id
    and private.can_view_post(list_comments.post_id)
    and not private.is_blocked_between(c.user_id)
  order by c.created_at asc
  limit greatest(1, least(coalesce(lim, 50), 200));
$$;

-- AÑADIDO EN DESPLIEGUE: la version viva devuelve 9 columnas (incluye
-- instagram_verified, introducida por 0039, que nunca tuvo fila en el ledger).
-- Sin este drop, `create or replace` aborta con "cannot change return type of
-- existing function". El cliente lo tolera: src/lib/queries/search.ts:27,40
-- declara instagram_verified opcional y lo lee con `?? false`, y ya no existe
-- ninguna UI de verificado.
drop function if exists public.search_users(text, integer);

create or replace function public.search_users(query text, lim integer default 20)
returns table (
  id                 uuid,
  username           text,
  display_name       text,
  current_rank       text,
  rank_points        integer,
  followers_count    integer,
  is_following       boolean,
  instagram_username text
)
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid uuid := auth.uid();
  v_q   text := trim(coalesce(query, ''));
  v_pat text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if char_length(v_q) < 2 then
    return;
  end if;

  v_pat := '%' || v_q || '%';

  return query
  select
    p.id,
    p.username,
    p.display_name,
    p.current_rank,
    coalesce(p.rank_points, 0)::int,
    coalesce(fc.cnt, 0)::int,
    exists (
      select 1 from public.follows f
      where f.follower_id = v_uid and f.following_id = p.id
    ),
    p.instagram_username
  from public.profiles p
  left join lateral (
    select count(*)::int as cnt
    from public.follows
    where following_id = p.id
  ) fc on true
  where p.id <> v_uid
    and not private.is_blocked_between(p.id)
    and (p.username ilike v_pat or p.display_name ilike v_pat)
  order by
    (exists (select 1 from public.follows f
              where f.follower_id = v_uid and f.following_id = p.id)) desc,
    p.rank_points desc nulls last,
    p.username asc
  limit greatest(1, least(coalesce(lim, 20), 50));
end;
$$;

create or replace function public.discover_athletes(lim int default 5)
returns table (
  id           uuid,
  username     text,
  display_name text,
  avatar_url   text,
  current_rank text,
  rank_points  int,
  is_following boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  with me as (
    select p.id, p.current_rank
    from public.profiles p
    where p.id = (select auth.uid())
  )
  select
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.current_rank,
    coalesce(p.rank_points, 0)::int,
    exists (
      select 1 from public.follows f
      where f.follower_id = me.id and f.following_id = p.id
    ) as is_following
  from public.profiles p, me
  where p.id <> me.id
    and not private.is_blocked_between(p.id)
    and p.current_rank is not distinct from me.current_rank
    and not exists (
      select 1 from public.follows f
      where f.follower_id = me.id and f.following_id = p.id
    )
  order by p.rank_points desc nulls last, p.created_at asc
  limit greatest(1, least(coalesce(lim, 5), 50));
$$;

create or replace function public.list_followers(target_user_id uuid)
returns table (
  id           uuid,
  username     text,
  display_name text,
  current_rank text,
  rank_points  int,
  is_following boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    p.id,
    p.username,
    p.display_name,
    p.current_rank,
    coalesce(p.rank_points, 0)::int,
    exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid()) and f.following_id = p.id
    ) as is_following
  from public.follows fl
  join public.profiles p on p.id = fl.follower_id
  where fl.following_id = target_user_id
    and not private.is_blocked_between(p.id)
  order by fl.created_at desc;
$$;

create or replace function public.list_following(target_user_id uuid)
returns table (
  id           uuid,
  username     text,
  display_name text,
  current_rank text,
  rank_points  int,
  is_following boolean
)
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select
    p.id,
    p.username,
    p.display_name,
    p.current_rank,
    coalesce(p.rank_points, 0)::int,
    exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid()) and f.following_id = p.id
    ) as is_following
  from public.follows fl
  join public.profiles p on p.id = fl.following_id
  where fl.follower_id = target_user_id
    and not private.is_blocked_between(p.id)
  order by fl.created_at desc;
$$;

create or replace function public.follow_user(target uuid)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if target is null or target = v_uid then
    raise exception 'invalid target' using errcode = '22023';
  end if;
  if private.is_blocked_between(target) then
    raise exception 'target not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.profiles p where p.id = target) then
    raise exception 'target not found' using errcode = 'P0002';
  end if;

  insert into public.follows (follower_id, following_id)
  values (v_uid, target)
  on conflict do nothing;
end;
$$;

revoke all on function public.report_content(text, uuid, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.report_content(text, uuid, text, text)
  to authenticated;

revoke all on function public.block_user(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.block_user(uuid) to authenticated;

revoke all on function public.unblock_user(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.unblock_user(uuid) to authenticated;

revoke all on function public.list_blocked_users()
  from public, anon, authenticated, service_role;
grant execute on function public.list_blocked_users() to authenticated;

revoke all on function public.list_comments(uuid, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.list_comments(uuid, integer) to authenticated;

revoke all on function public.search_users(text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.search_users(text, integer) to authenticated;

revoke all on function public.discover_athletes(int)
  from public, anon, authenticated, service_role;
grant execute on function public.discover_athletes(int) to authenticated;

revoke all on function public.list_followers(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.list_followers(uuid) to authenticated;

revoke all on function public.list_following(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.list_following(uuid) to authenticated;

revoke all on function public.follow_user(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.follow_user(uuid) to authenticated;