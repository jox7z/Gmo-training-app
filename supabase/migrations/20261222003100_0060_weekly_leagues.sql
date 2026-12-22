-- Ligas semanales (#38). Aditiva: tablas nuevas, una columna nueva con default,
-- un nuevo tipo de premio y funciones nuevas. No cambia el cálculo de puntos
-- existente (private.award_workout_points sigue intacta).
--
-- Reglas:
--   * Grupos de hasta 20 usuarios del mismo rango por semana (lunes local).
--   * Se entra al ganar el primer premio de la semana (training_day o weekly_goal).
--   * Puntuación de liga = premios training_day + weekly_goal de esa semana local.
--   * El cierre (pg_cron, lunes 12:15 UTC) da +50/+30/+20 al podio con puntos > 0
--     como premios 'league_podium' únicos (idempotente). Nadie pierde puntos.
--   * Empates: antes alcanzó la puntuación (último premio antes), luego user_id.

-- 1. Exclusión voluntaria. Sin grant de columna: solo get_my_profile() y
-- set_league_opt_out() la leen o escriben.
alter table public.profiles
  add column if not exists league_opt_out boolean not null default false;

comment on column public.profiles.league_opt_out is
  'El usuario no entra en ligas semanales. Solo escribible via set_league_opt_out().';

-- profiles tiene UPDATE/INSERT de tabla para authenticated: el trigger ignora
-- escrituras directas del cliente (mismo patrón que derive_profile_rank) para
-- que salir de la liga pase siempre por la RPC, que también quita la inscripción.
create or replace function private.protect_league_opt_out()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.league_opt_out := case when tg_op = 'INSERT' then false else old.league_opt_out end;
  end if;
  return new;
end;
$$;

revoke all on function private.protect_league_opt_out()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_protect_league_opt_out on public.profiles;
create trigger trg_protect_league_opt_out
before insert or update on public.profiles
for each row execute function private.protect_league_opt_out();

-- 2. Nuevo tipo de premio para el podio.
alter table public.rank_point_awards drop constraint if exists rank_point_awards_kind_check;
alter table public.rank_point_awards add constraint rank_point_awards_kind_check
  check (kind in ('training_day', 'weekly_goal', 'league_podium'));

-- 3. Grupos y miembros. Sin acceso directo del cliente: se leen por RPC.
create table if not exists public.league_groups (
  id          uuid primary key default gen_random_uuid(),
  week_start  date not null check (extract(isodow from week_start) = 1),
  rank        text not null check (rank in (
                'rookie', 'bronze', 'silver', 'gold', 'platinum',
                'diamond', 'elite', 'titan', 'olympus')),
  created_at  timestamptz not null default clock_timestamp(),
  closed_at   timestamptz
);

create index if not exists league_groups_week_rank
  on public.league_groups (week_start, rank, created_at desc);
create index if not exists league_groups_open
  on public.league_groups (week_start) where closed_at is null;

create table if not exists public.league_members (
  league_id      uuid not null references public.league_groups(id) on delete cascade,
  user_id        uuid not null references public.profiles(id) on delete cascade,
  week_start     date not null,
  joined_at      timestamptz not null default clock_timestamp(),
  -- Resultado congelado al cerrar.
  week_points    int,
  final_position int check (final_position >= 1),
  bonus_points   int not null default 0 check (bonus_points >= 0),
  primary key (user_id, week_start)
);

create index if not exists league_members_league on public.league_members (league_id);

alter table public.league_groups enable row level security;
alter table public.league_members enable row level security;
revoke all on table public.league_groups from public, anon, authenticated;
revoke all on table public.league_members from public, anon, authenticated;

-- 4. Plazo de cierre: el domingo 24:00 local de UTC-12 es el lunes 12:00 UTC.
create or replace function private.league_closes_at(p_week_start date)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select ((p_week_start + 7)::timestamp + interval '12 hours') at time zone 'UTC';
$$;

revoke all on function private.league_closes_at(date)
  from public, anon, authenticated, service_role;

-- 5. Semana local actual de un usuario.
create or replace function private.local_week_start(p_zone text)
returns date
language sql
stable
set search_path = ''
as $$
  select date_trunc('week', (now() at time zone coalesce(p_zone, 'UTC'))::date::timestamp)::date;
$$;

revoke all on function private.local_week_start(text)
  from public, anon, authenticated, service_role;

-- 6. Asignación. Idempotente; no hace nada si el usuario se excluyó o la
-- semana ya cerró (subidas tardías siguen sumando rango, no liga).
create or replace function private.join_league(p_user uuid, p_week date)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rank   text;
  v_opt    boolean;
  v_league uuid;
begin
  if p_user is null or p_week is null or now() >= private.league_closes_at(p_week) then
    return null;
  end if;

  select m.league_id into v_league
  from public.league_members m
  where m.user_id = p_user and m.week_start = p_week;
  if found then
    return v_league;
  end if;

  select p.current_rank, p.league_opt_out into v_rank, v_opt
  from public.profiles p
  where p.id = p_user;
  if not found or v_opt then
    return null;
  end if;
  v_rank := coalesce(v_rank, 'rookie');
  if v_rank = 'legend' then
    v_rank := 'olympus';
  end if;

  -- Serializa el llenado de grupos de ese rango y semana.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('league:' || p_week::text || ':' || v_rank, 0));

  select m.league_id into v_league
  from public.league_members m
  where m.user_id = p_user and m.week_start = p_week;
  if found then
    return v_league;
  end if;

  select g.id into v_league
  from public.league_groups g
  where g.week_start = p_week
    and g.rank = v_rank
    and g.closed_at is null
    and (select count(*) from public.league_members m where m.league_id = g.id) < 20
  order by g.created_at desc
  limit 1;

  if v_league is null then
    insert into public.league_groups (week_start, rank)
    values (p_week, v_rank)
    returning id into v_league;
  end if;

  insert into public.league_members (league_id, user_id, week_start)
  values (v_league, p_user, p_week)
  on conflict do nothing;

  return v_league;
end;
$$;

revoke all on function private.join_league(uuid, date)
  from public, anon, authenticated, service_role;

-- 7. Trigger: un premio de entreno inscribe al usuario. Un fallo de liga nunca
-- impide el premio.
create or replace function private.join_league_on_award()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.kind in ('training_day', 'weekly_goal') then
    begin
      perform private.join_league(
        new.user_id,
        date_trunc('week', new.period_start::timestamp)::date);
    exception when others then
      raise warning 'join_league_on_award(%): %', new.user_id, sqlerrm;
    end;
  end if;
  return null;
end;
$$;

revoke all on function private.join_league_on_award()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_join_league_on_award on public.rank_point_awards;
create trigger trg_join_league_on_award
after insert on public.rank_point_awards
for each row execute function private.join_league_on_award();

-- 8. Clasificación de un grupo (puntos en vivo).
create or replace function private.league_standings(p_league uuid)
returns table (user_id uuid, week_points int, reached_at timestamptz, standing int)
language sql
stable
security definer
set search_path = ''
as $$
  with scores as (
    select m.user_id,
           coalesce(sum(a.points), 0)::int as week_points,
           max(a.created_at) as reached_at
    from public.league_members m
    left join public.rank_point_awards a
      on a.user_id = m.user_id
     and a.kind in ('training_day', 'weekly_goal')
     and date_trunc('week', a.period_start::timestamp)::date = m.week_start
    where m.league_id = p_league
    group by m.user_id
  )
  select s.user_id, s.week_points, s.reached_at,
         (row_number() over (
            order by s.week_points desc, s.reached_at asc nulls last, s.user_id asc))::int
  from scores s;
$$;

revoke all on function private.league_standings(uuid)
  from public, anon, authenticated, service_role;

-- 9. Cierre semanal. Idempotente: grupos cerrados se saltan y los premios son
-- únicos por (usuario, 'league_podium', semana).
create or replace function private.close_league_weeks()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_group    record;
  v_row      record;
  v_bonus    int;
  v_old_rank text;
  v_new_rank text;
  v_closed   int := 0;
begin
  for v_group in
    select g.id, g.week_start
    from public.league_groups g
    where g.closed_at is null
      and now() >= private.league_closes_at(g.week_start)
    order by g.week_start, g.created_at
    for update skip locked
  loop
    for v_row in
      select s.user_id, s.week_points, s.standing
      from private.league_standings(v_group.id) s
      order by s.standing
    loop
      v_bonus := case
        when v_row.week_points <= 0 then 0
        when v_row.standing = 1 then 50
        when v_row.standing = 2 then 30
        when v_row.standing = 3 then 20
        else 0
      end;

      update public.league_members m
      set week_points = v_row.week_points,
          final_position = v_row.standing,
          bonus_points = v_bonus
      where m.league_id = v_group.id and m.user_id = v_row.user_id;

      if v_bonus > 0 then
        select p.current_rank into v_old_rank
        from public.profiles p
        where p.id = v_row.user_id
        for update;

        insert into public.rank_point_awards (user_id, kind, period_start, points)
        values (v_row.user_id, 'league_podium', v_group.week_start, v_bonus)
        on conflict do nothing;

        if found then
          update public.profiles p
          set rank_points = (
            select sum(a.points)::int from public.rank_point_awards a
            where a.user_id = v_row.user_id
          )
          where p.id = v_row.user_id
          returning p.current_rank into v_new_rank;

          if v_new_rank is distinct from v_old_rank then
            insert into public.rank_history (user_id, from_rank, to_rank, reason)
            values (v_row.user_id, v_old_rank, v_new_rank, 'league podium');
          end if;
        end if;
      end if;
    end loop;

    update public.league_groups set closed_at = now() where id = v_group.id;
    v_closed := v_closed + 1;
  end loop;

  return v_closed;
end;
$$;

revoke all on function private.close_league_weeks()
  from public, anon, authenticated, service_role;

-- 10. Lectura: liga de esta semana local del usuario.
create or replace function public.get_my_league()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := (select auth.uid());
  v_zone   text;
  v_opt    boolean;
  v_week   date;
  v_league uuid;
  v_rank   text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select p.time_zone, p.league_opt_out into v_zone, v_opt
  from public.profiles p
  where p.id = v_uid;
  if not found then
    return null;
  end if;

  v_week := private.local_week_start(v_zone);

  select g.id, g.rank into v_league, v_rank
  from public.league_members m
  join public.league_groups g on g.id = m.league_id
  where m.user_id = v_uid and m.week_start = v_week;

  if v_league is null then
    return jsonb_build_object('opt_out', v_opt, 'league', null);
  end if;

  return jsonb_build_object(
    'opt_out', v_opt,
    'league', jsonb_build_object(
      'league_id', v_league,
      'rank', v_rank,
      'week_start', v_week,
      'week_end', v_week + 6,
      'closes_at', private.league_closes_at(v_week),
      'members', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'user_id', s.user_id,
                 'username', p.username,
                 'display_name', p.display_name,
                 'avatar_url', p.avatar_url,
                 'week_points', s.week_points,
                 'position', s.standing,
                 'is_me', s.user_id = v_uid
               ) order by s.standing)
        from private.league_standings(v_league) s
        join public.profiles p on p.id = s.user_id
        where s.user_id = v_uid
           or not exists (
             select 1 from public.blocks b
             where (b.blocker_id = v_uid and b.blocked_id = s.user_id)
                or (b.blocker_id = s.user_id and b.blocked_id = v_uid)
           )
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke all on function public.get_my_league() from public, anon, authenticated, service_role;
grant execute on function public.get_my_league() to authenticated;

-- 11. Lectura: último resultado cerrado (resumen del lunes).
create or replace function public.get_my_last_league_result()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
           'league_id', g.id,
           'rank', g.rank,
           'week_start', g.week_start,
           'week_end', g.week_start + 6,
           'position', m.final_position,
           'week_points', m.week_points,
           'bonus_points', m.bonus_points,
           'member_count', (select count(*) from public.league_members x where x.league_id = g.id),
           'closed_at', g.closed_at)
  from public.league_members m
  join public.league_groups g on g.id = m.league_id
  where m.user_id = (select auth.uid())
    and g.closed_at is not null
  order by g.week_start desc
  limit 1;
$$;

revoke all on function public.get_my_last_league_result() from public, anon, authenticated, service_role;
grant execute on function public.get_my_last_league_result() to authenticated;

-- 12. Exclusión voluntaria. Salir quita al usuario de su grupo abierto; volver
-- lo inscribe si ya tiene premios esta semana local.
create or replace function public.set_league_opt_out(p_opt_out boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid  uuid := (select auth.uid());
  v_zone text;
  v_week date;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if p_opt_out is null then
    raise exception 'opt_out required' using errcode = '22023';
  end if;

  update public.profiles p
  set league_opt_out = p_opt_out
  where p.id = v_uid
  returning p.time_zone into v_zone;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  if p_opt_out then
    delete from public.league_members m
    using public.league_groups g
    where g.id = m.league_id
      and m.user_id = v_uid
      and g.closed_at is null;
  else
    v_week := private.local_week_start(v_zone);
    if exists (
      select 1 from public.rank_point_awards a
      where a.user_id = v_uid
        and a.kind in ('training_day', 'weekly_goal')
        and date_trunc('week', a.period_start::timestamp)::date = v_week
    ) then
      perform private.join_league(v_uid, v_week);
    end if;
  end if;

  return p_opt_out;
end;
$$;

revoke all on function public.set_league_opt_out(boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_league_opt_out(boolean) to authenticated;

-- 13. Inscribe a quien ya tiene premios en semanas aún abiertas.
do $$
declare
  v record;
begin
  for v in
    select distinct a.user_id, date_trunc('week', a.period_start::timestamp)::date as week_start
    from public.rank_point_awards a
    where a.kind in ('training_day', 'weekly_goal')
      and a.period_start >= current_date - 14
  loop
    perform private.join_league(v.user_id, v.week_start);
  end loop;
end;
$$;

-- 14. Cierre semanal: lunes 12:15 UTC, cuando todas las zonas terminaron el domingo.
do $$
begin
  if exists (select 1 from cron.job where jobname = 'weekly-league-close') then
    perform cron.unschedule('weekly-league-close');
  end if;
  perform cron.schedule('weekly-league-close', '15 12 * * 1',
    'select private.close_league_weeks();');
end;
$$;
