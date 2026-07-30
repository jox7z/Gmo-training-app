-- Puntos de rango calculados por el servidor. Solo suman:
--   +10 por cada día local con un entreno terminado (máximo uno por día)
--   +30 una vez por semana al alcanzar weekly_goal_days
-- Cada premio es una fila única, así que reintentar una subida no duplica puntos.

-- 1. Zona horaria: sin ella, entrenar de noche contaría como el día siguiente.
alter table public.profiles add column if not exists time_zone text;

comment on column public.profiles.time_zone is
  'Zona IANA del dispositivo. Define el día y la semana local de los puntos. Sin SELECT directo; se lee via get_my_profile().';

-- 2. Registro de premios. El cliente solo puede leer los suyos.
create table if not exists public.rank_point_awards (
  user_id      uuid not null references public.profiles(id) on delete cascade,
  kind         text not null check (kind in ('training_day', 'weekly_goal')),
  period_start date not null,
  points       int  not null check (points > 0),
  -- Sin FK: borrar un entreno no debe permitir volver a cobrarlo.
  workout_id   uuid,
  created_at   timestamptz not null default now(),
  primary key (user_id, kind, period_start)
);

-- Un entreno premia un solo día aunque cambie la zona horaria o su fecha.
create unique index if not exists rank_point_awards_workout_once
  on public.rank_point_awards (user_id, workout_id)
  where kind = 'training_day';

alter table public.rank_point_awards enable row level security;
revoke all on table public.rank_point_awards from public, anon, authenticated;
grant select on table public.rank_point_awards to authenticated;

drop policy if exists "rank_point_awards read own" on public.rank_point_awards;
create policy "rank_point_awards read own"
  on public.rank_point_awards for select to authenticated
  using ((select auth.uid()) = user_id);

-- 3. El rango siempre se deriva de los puntos y el cliente no escribe ninguno.
-- SECURITY INVOKER a propósito: current_user distingue al cliente de las
-- funciones del servidor (mismo patrón que protect_health_consent_columns).
-- Umbrales: espejo de RANKS en src/theme/tokens.ts.
create or replace function private.derive_profile_rank()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.rank_points := case when tg_op = 'INSERT' then 0 else old.rank_points end;
  end if;

  new.rank_points := greatest(coalesce(new.rank_points, 0), 0);
  new.current_rank := case
    when new.rank_points >= 20000 then 'olympus'
    when new.rank_points >= 12000 then 'titan'
    when new.rank_points >= 7000  then 'elite'
    when new.rank_points >= 4000  then 'diamond'
    when new.rank_points >= 2000  then 'platinum'
    when new.rank_points >= 1000  then 'gold'
    when new.rank_points >= 500   then 'silver'
    when new.rank_points >= 200   then 'bronze'
    else 'rookie'
  end;

  if new.time_zone is not null
     and (tg_op = 'INSERT' or new.time_zone is distinct from old.time_zone)
     and not exists (
       select 1 from pg_catalog.pg_timezone_names z where z.name = new.time_zone
     ) then
    raise exception 'invalid time zone' using errcode = '22023';
  end if;

  return new;
end;
$$;

revoke all on function private.derive_profile_rank()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_derive_profile_rank on public.profiles;
create trigger trg_derive_profile_rank
before insert or update on public.profiles
for each row execute function private.derive_profile_rank();

-- 4. Premia un entreno. Idempotente.
create or replace function private.award_workout_points(p_workout_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid;
  v_started  timestamptz;
  v_zone     text;
  v_goal     int;
  v_old_rank text;
  v_new_rank text;
  v_day      date;
  v_week     date;
  v_days     int;
begin
  select w.user_id, w.started_at into v_user, v_started
  from public.workouts w
  where w.id = p_workout_id
    and w.ended_at is not null
    and exists (
      select 1
      from public.workout_exercises we
      join public.workout_sets s on s.workout_exercise_id = we.id
      where we.workout_id = w.id
        and s.is_completed
        and not coalesce(s.is_warmup, false)
        and s.reps >= 1
    );
  if v_user is null then
    return;
  end if;

  -- El lock serializa dos entrenos del mismo usuario subidos a la vez.
  select coalesce(p.time_zone, 'UTC'), coalesce(p.weekly_goal_days, 4), p.current_rank
    into v_zone, v_goal, v_old_rank
  from public.profiles p
  where p.id = v_user
  for update;
  if not found then
    return;
  end if;

  v_day := (v_started at time zone v_zone)::date;
  v_week := date_trunc('week', v_day::timestamp)::date;

  insert into public.rank_point_awards (user_id, kind, period_start, points, workout_id)
  values (v_user, 'training_day', v_day, 10, p_workout_id)
  on conflict do nothing;
  if not found then
    return;
  end if;

  select count(*) into v_days
  from public.rank_point_awards a
  where a.user_id = v_user
    and a.kind = 'training_day'
    and a.period_start between v_week and v_week + 6;

  if v_days >= v_goal then
    insert into public.rank_point_awards (user_id, kind, period_start, points, workout_id)
    values (v_user, 'weekly_goal', v_week, 30, p_workout_id)
    on conflict do nothing;
  end if;

  update public.profiles p
  set rank_points = (
    select sum(a.points)::int from public.rank_point_awards a where a.user_id = v_user
  )
  where p.id = v_user
  returning p.current_rank into v_new_rank;

  if v_new_rank is distinct from v_old_rank then
    insert into public.rank_history (user_id, from_rank, to_rank, reason)
    values (v_user, v_old_rank, v_new_rank, 'training points');
  end if;
end;
$$;

revoke all on function private.award_workout_points(uuid)
  from public, anon, authenticated, service_role;

create or replace function private.award_points_on_workout()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Admite subidas tardías sin conexión, pero no historial inventado.
  if new.ended_at is not null
     and new.started_at between now() - interval '14 days' and now() + interval '1 hour' then
    begin
      perform private.award_workout_points(new.id);
    exception when others then
      -- Un fallo de puntos nunca debe impedir guardar el entreno.
      raise warning 'award_points_on_workout(%): %', new.id, sqlerrm;
    end;
  end if;
  return null;
end;
$$;

revoke all on function private.award_points_on_workout()
  from public, anon, authenticated, service_role;

-- Diferido al commit: sync_workout_snapshot inserta las series después del entreno.
drop trigger if exists trg_award_workout_points on public.workouts;
create constraint trigger trg_award_workout_points
after insert or update on public.workouts
deferrable initially deferred
for each row execute function private.award_points_on_workout();

-- 5. El trabajo de los lunes conserva estadísticas y rachas, pero ya no toca
-- puntos ni rangos.
create or replace function public.recalc_weekly_ranks()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  prev_year int;
  prev_week int;
begin
  select extract(isoyear from now() - interval '1 week')::int,
         extract(week from now() - interval '1 week')::int
    into prev_year, prev_week;

  insert into public.weekly_stats (user_id, iso_year, iso_week, workout_days, goal_met)
  select
    w.user_id,
    prev_year,
    prev_week,
    count(distinct date_trunc('day', w.started_at)),
    count(distinct date_trunc('day', w.started_at)) >= p.weekly_goal_days
  from public.workouts w
  join public.profiles p on p.id = w.user_id
  where extract(isoyear from w.started_at)::int = prev_year
    and extract(week    from w.started_at)::int = prev_week
  group by w.user_id, p.weekly_goal_days
  on conflict (user_id, iso_year, iso_week) do update
    set workout_days = excluded.workout_days,
        goal_met     = excluded.goal_met;

  update public.streaks s
  set current_weeks = case when ws.goal_met then s.current_weeks + 1 else 0 end,
      longest_weeks = greatest(s.longest_weeks, case when ws.goal_met then s.current_weeks + 1 else s.longest_weeks end),
      last_qualifying_week = case when ws.goal_met then current_date else s.last_qualifying_week end
  from public.weekly_stats ws
  where ws.user_id = s.user_id and ws.iso_year = prev_year and ws.iso_week = prev_week;
end;
$$;

revoke all on function public.recalc_weekly_ranks() from public, anon, authenticated;
grant execute on function public.recalc_weekly_ranks() to service_role;

comment on function public.recalc_weekly_ranks() is
  'Job semanal de weekly_stats y streaks. Los puntos y rangos los calcula private.award_workout_points().';

-- 6. Datos existentes: alinea rangos con los nueve tramos y premia los entrenos
-- ya guardados.
update public.profiles set rank_points = rank_points;

do $$
declare
  v_id uuid;
begin
  for v_id in select w.id from public.workouts w order by w.started_at loop
    perform private.award_workout_points(v_id);
  end loop;
end;
$$;
