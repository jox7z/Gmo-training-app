revoke all privileges on all tables in schema public from anon;
revoke all privileges on all sequences in schema public from anon;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on sequences from anon;

drop policy if exists "profiles read public" on public.profiles;
create policy "profiles read authenticated"
  on public.profiles for select to authenticated
  using (true);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "exercises read all" on public.exercises;
create policy "exercises read authenticated"
  on public.exercises for select to authenticated
  using (true);

drop policy if exists "stats read all" on public.weekly_stats;
create policy "stats read own"
  on public.weekly_stats for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "streaks read all" on public.streaks;
create policy "streaks read own"
  on public.streaks for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "rank_history read own" on public.rank_history;
create policy "rank_history read own"
  on public.rank_history for select to authenticated
  using ((select auth.uid()) = user_id);

revoke select on table public.profiles from authenticated;

grant select (
  id,
  username,
  display_name,
  avatar_url,
  current_rank,
  rank_points,
  created_at,
  instagram_username
) on public.profiles to authenticated;

comment on table public.profiles is
  'Columnas corporales (weight_kg, height_cm, sex, goal, goals, experience_level, weekly_goal_days, birth_date) y de configuracion no tienen SELECT para `authenticated`. El perfil propio se lee via public.get_my_profile().';

create or replace function public.get_my_profile()
returns jsonb
language sql
stable
security definer
set search_path = pg_catalog, public
as $$
  select to_jsonb(p)
  from public.profiles p
  where p.id = (select auth.uid());
$$;

comment on function public.get_my_profile() is
  'Perfil completo del usuario autenticado, incluidas columnas corporales sin SELECT directo.';

revoke all on function public.get_my_profile()
  from public, anon, authenticated, service_role;
grant execute on function public.get_my_profile() to authenticated;

drop function if exists public.discover_athletes(int);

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
    and p.current_rank is not distinct from me.current_rank
    and not exists (
      select 1 from public.follows f
      where f.follower_id = me.id and f.following_id = p.id
    )
  order by p.rank_points desc nulls last, p.created_at asc
  limit greatest(1, least(coalesce(lim, 5), 50));
$$;

revoke all on function public.discover_athletes(int)
  from public, anon, authenticated, service_role;
grant execute on function public.discover_athletes(int) to authenticated;