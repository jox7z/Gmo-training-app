-- Estructura completa de producción (public, private, políticas de Storage y cron),
-- leída del catálogo el 2026-12-24 tras la migración 0062. Sin datos de usuarios.
-- Sirve para crear un proyecto vacío; las migraciones posteriores a 0062 van encima.
-- Nunca se ejecuta en producción.
set local check_function_bodies = off;
create extension if not exists http with schema extensions;
create extension if not exists pg_cron;
create schema if not exists private;
revoke all on schema private from public, anon, service_role;
grant usage on schema private to authenticated;
-- Producción no da permisos de tabla automáticos a anon.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke all on sequences from anon;

create table public.blocks (
  blocker_id uuid not null,
  blocked_id uuid not null,
  created_at timestamp with time zone default now() not null
);
create table public.body_measurements (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  recorded_at timestamp with time zone default now() not null,
  weight_kg numeric(5,2) not null,
  body_fat_pct numeric(4,2),
  muscle_pct numeric(4,2),
  water_pct numeric(4,2),
  notes text,
  created_at timestamp with time zone default now() not null,
  measured_on date default (now())::date not null
);
create table public.communities (
  id uuid default gen_random_uuid() not null,
  name text not null,
  description text,
  cover_url text,
  is_private boolean default false not null,
  creator_id uuid not null,
  created_at timestamp with time zone default now() not null
);
create table public.community_members (
  community_id uuid not null,
  user_id uuid not null,
  role text default 'member'::text not null,
  status text default 'active'::text not null,
  joined_at timestamp with time zone default now() not null
);
create table public.event_comments (
  id uuid default gen_random_uuid() not null,
  event_id uuid not null,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now() not null
);
create table public.event_participants (
  event_id uuid not null,
  user_id uuid not null,
  score numeric default 0 not null,
  joined_at timestamp with time zone default now() not null
);
create table public.events (
  id uuid default gen_random_uuid() not null,
  creator_id uuid not null,
  kind text not null,
  title text not null,
  description text,
  cover_url text,
  location text,
  metric text,
  starts_at timestamp with time zone not null,
  ends_at timestamp with time zone,
  created_at timestamp with time zone default now() not null,
  community_id uuid
);
create table public.exercises (
  id text not null,
  name text not null,
  muscle_group text not null,
  secondary_muscles text[] default '{}'::text[],
  equipment text not null,
  difficulty text default 'intermediate'::text,
  gif_url text,
  instructions text,
  is_compound boolean default false,
  is_custom boolean default false,
  created_by uuid,
  created_at timestamp with time zone default now()
);
create table public.follows (
  follower_id uuid not null,
  following_id uuid not null,
  created_at timestamp with time zone default now() not null
);
create table public.league_groups (
  id uuid default gen_random_uuid() not null,
  week_start date not null,
  rank text not null,
  created_at timestamp with time zone default clock_timestamp() not null,
  closed_at timestamp with time zone
);
create table public.league_members (
  league_id uuid not null,
  user_id uuid not null,
  week_start date not null,
  joined_at timestamp with time zone default clock_timestamp() not null,
  week_points integer,
  final_position integer,
  bonus_points integer default 0 not null
);
create table public.notifications (
  id uuid default gen_random_uuid() not null,
  recipient_id uuid not null,
  actor_id uuid,
  "type" text not null,
  post_id uuid,
  event_id uuid,
  metadata jsonb default '{}'::jsonb not null,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);
create table public.post_comments (
  id uuid default gen_random_uuid() not null,
  post_id uuid not null,
  user_id uuid not null,
  body text not null,
  created_at timestamp with time zone default now() not null
);
create table public.post_reactions (
  post_id uuid not null,
  user_id uuid not null,
  "type" text not null,
  created_at timestamp with time zone default now() not null
);
create table public.posts (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  "type" text not null,
  ref_id uuid,
  title text,
  subtitle text,
  caption text,
  metadata jsonb default '{}'::jsonb not null,
  created_at timestamp with time zone default now() not null,
  photo_url text,
  share_count integer default 0 not null,
  community_id uuid
);
create table public.profiles (
  id uuid not null,
  username text not null,
  display_name text not null,
  avatar_url text,
  weight_kg numeric(5,2),
  height_cm numeric(5,2),
  unit_preference text default 'kg'::text,
  experience_level text default 'beginner'::text,
  goal text default 'hypertrophy'::text,
  current_rank text default 'bronze'::text,
  rank_points integer default 0,
  weekly_goal_days integer default 3,
  created_at timestamp with time zone default now(),
  auto_publish_achievements boolean default true not null,
  sex text default 'male'::text,
  instagram_username text,
  instagram_user_id text,
  instagram_verified boolean default false not null,
  instagram_linked_at timestamp with time zone,
  goals text[] default ARRAY['hypertrophy'::text] not null,
  default_workout_visibility text default 'public'::text not null,
  birth_date date,
  health_data_consent_at timestamp with time zone,
  health_data_consent_version text,
  time_zone text,
  league_opt_out boolean default false not null
);
comment on table public.profiles is 'Columnas corporales (weight_kg, height_cm, sex, goal, goals, experience_level, weekly_goal_days, birth_date) y de configuracion no tienen SELECT para `authenticated`. El perfil propio se lee via public.get_my_profile().';
comment on column public.profiles.birth_date is 'Fecha de nacimiento. No tiene SELECT para `authenticated`; se lee via public.get_my_profile().';
comment on column public.profiles.health_data_consent_at is 'Momento en que el usuario consintio el tratamiento de datos de salud. Lo sella el servidor con now(); el cliente no puede escribirlo.';
comment on column public.profiles.health_data_consent_version is 'Version de la politica de privacidad aceptada. Espejo cliente: HEALTH_DATA_CONSENT_VERSION en src/lib/legal.ts.';
comment on column public.profiles.time_zone is 'Zona IANA del dispositivo. Define el día y la semana local de los puntos. Sin SELECT directo; se lee via get_my_profile().';
comment on column public.profiles.league_opt_out is 'El usuario no entra en ligas semanales. Solo escribible via set_league_opt_out().';
create table public.rank_history (
  id uuid default extensions.uuid_generate_v4() not null,
  user_id uuid not null,
  from_rank text,
  to_rank text not null,
  reason text,
  changed_at timestamp with time zone default now()
);
create table public.rank_point_awards (
  user_id uuid not null,
  kind text not null,
  period_start date not null,
  points integer not null,
  workout_id uuid,
  created_at timestamp with time zone default now() not null
);
create table public.reports (
  id uuid default gen_random_uuid() not null,
  reporter_id uuid not null,
  target_type text not null,
  target_id uuid not null,
  target_user_id uuid,
  reason text not null,
  details text,
  status text default 'pending'::text not null,
  created_at timestamp with time zone default now() not null,
  reviewed_at timestamp with time zone
);
create table public.routine_day_exercises (
  id uuid default extensions.uuid_generate_v4() not null,
  routine_day_id uuid not null,
  exercise_id text not null,
  "position" integer not null,
  target_sets integer default 3 not null,
  target_reps_min integer default 8 not null,
  target_reps_max integer default 12 not null,
  target_rir integer,
  rest_seconds integer default 90,
  superset_group_id uuid,
  group_rest_enabled boolean default false not null
);
create table public.routine_days (
  id uuid default extensions.uuid_generate_v4() not null,
  routine_id uuid not null,
  day_index integer not null,
  name text not null,
  notes text,
  weekday smallint
);
create table public.routines (
  id uuid default extensions.uuid_generate_v4() not null,
  user_id uuid not null,
  name text not null,
  description text,
  split_type text,
  is_ai_generated boolean default false,
  ai_reasoning text,
  is_public boolean default false,
  created_at timestamp with time zone default now()
);
create table public.streaks (
  user_id uuid not null,
  current_weeks integer default 0,
  longest_weeks integer default 0,
  last_qualifying_week date
);
create table public.weekly_stats (
  user_id uuid not null,
  iso_year integer not null,
  iso_week integer not null,
  workout_days integer default 0,
  total_volume_kg numeric(10,2) default 0,
  goal_met boolean default false
);
create table public.workout_exercises (
  id uuid default extensions.uuid_generate_v4() not null,
  workout_id uuid not null,
  exercise_id text not null,
  "position" integer not null,
  superset_group_id uuid,
  group_rest_enabled boolean default false not null
);
create table public.workout_photos (
  id uuid default extensions.uuid_generate_v4() not null,
  workout_id uuid not null,
  storage_path text not null,
  uploaded_at timestamp with time zone default now()
);
create table public.workout_sets (
  id uuid default extensions.uuid_generate_v4() not null,
  workout_exercise_id uuid not null,
  set_index integer not null,
  reps integer not null,
  weight_kg numeric(6,2) not null,
  rpe numeric(3,1),
  is_warmup boolean default false,
  is_completed boolean default true,
  duration_seconds integer,
  rest_after_seconds integer
);
create table public.workouts (
  id uuid default extensions.uuid_generate_v4() not null,
  user_id uuid not null,
  routine_day_id uuid,
  started_at timestamp with time zone default now() not null,
  ended_at timestamp with time zone,
  duration_seconds integer,
  total_volume_kg numeric(10,2) default 0,
  notes text,
  feeling text,
  is_published boolean default false,
  created_at timestamp with time zone default now(),
  total_reps integer default 0 not null,
  total_rest_seconds integer default 0 not null,
  total_active_seconds integer default 0 not null,
  visibility text default 'public'::text not null
);
CREATE OR REPLACE FUNCTION private.award_points_on_workout()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.award_workout_points(p_workout_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.can_view_post(p_post_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.can_view_workout(p_workout_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select
    (select auth.uid()) is not null
    and exists (
      select 1
      from public.workouts w
      where w.id = p_workout_id
        and (
          w.user_id = (select auth.uid())
          or (
            coalesce(w.is_published, false)
            and (
              w.visibility = 'public'
              or (
                w.visibility = 'followers'
                and exists (
                  select 1
                  from public.follows f
                  where f.follower_id = (select auth.uid())
                    and f.following_id = w.user_id
                )
              )
            )
          )
        )
    );
$function$;
CREATE OR REPLACE FUNCTION private.close_league_weeks()
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.consent_version(raw text)
 RETURNS text
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v text := nullif(trim(coalesce(raw, '')), '');
begin
  if v is null then
    raise exception 'health data consent required' using errcode = '22023';
  end if;
  if v !~ '^[A-Za-z0-9 ()._+-]{1,60}$' then
    raise exception 'invalid health data consent version' using errcode = '22023';
  end if;
  return v;
end;
$function$;
CREATE OR REPLACE FUNCTION private.derive_profile_rank()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.enforce_signup_age()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.birth_date is not null
     and new.birth_date
         > (current_date - make_interval(years => public.min_signup_age()))::date then
    raise exception 'below minimum signup age' using errcode = '22023';
  end if;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.is_blocked_between(p_other_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
comment on function private.is_blocked_between(uuid) is 'true si existe bloqueo en cualquiera de las dos direcciones entre auth.uid() y el usuario dado.';
CREATE OR REPLACE FUNCTION private.join_league(p_user uuid, p_week date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.join_league_on_award()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.league_closes_at(p_week_start date)
 RETURNS timestamp with time zone
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select ((p_week_start + 7)::timestamp + interval '12 hours') at time zone 'UTC';
$function$;
CREATE OR REPLACE FUNCTION private.league_standings(p_league uuid)
 RETURNS TABLE(user_id uuid, week_points integer, reached_at timestamp with time zone, standing integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION private.local_week_start(p_zone text)
 RETURNS date
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select date_trunc('week', (now() at time zone coalesce(p_zone, 'UTC'))::date::timestamp)::date;
$function$;
CREATE OR REPLACE FUNCTION private.moderate_text()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  -- Sin `violence`, `self-harm` ni `illicit`: "voy a morir hoy en pierna" es normal aquí.
  c_blocked constant text[] := array[
    'sexual', 'sexual/minors', 'hate', 'hate/threatening',
    'harassment', 'harassment/threatening',
    'self-harm/intent', 'self-harm/instructions',
    'illicit/violent', 'violence/graphic'
  ];
  v_new jsonb := to_jsonb(new);
  v_old jsonb := case when tg_op = 'UPDATE' then to_jsonb(old) else '{}'::jsonb end;
  v_text text;
  v_response extensions.http_response;
  v_categories jsonb;
begin
  -- Procesos internos y tareas administrativas no tienen usuario.
  if auth.uid() is null then
    return new;
  end if;

  select string_agg(v_new ->> col, E'\n')
    into v_text
  from unnest(tg_argv) as col
  where nullif(btrim(v_new ->> col), '') is not null
    and (v_new ->> col) is distinct from (v_old ->> col);

  if v_text is null then
    return new;
  end if;

  begin
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '4000');
    v_response := extensions.http((
      'POST',
      'https://api.openai.com/v1/moderations',
      array[extensions.http_header('Authorization', 'Bearer ' || public.moderation_api_key())],
      'application/json',
      jsonb_build_object('model', 'omni-moderation-latest', 'input', v_text)::text
    )::extensions.http_request);
    if v_response.status = 200 then
      v_categories := v_response.content::jsonb #> '{results,0,categories}';
    end if;
  exception when others then
    v_categories := null;
  end;

  if jsonb_typeof(v_categories) is distinct from 'object'
     or jsonb_typeof(v_categories -> 'sexual') is distinct from 'boolean' then
    raise exception 'No pudimos revisar el texto. Inténtalo de nuevo en un momento.'
      using errcode = 'GMO02';
  end if;

  if exists (
    select 1 from unnest(c_blocked) as cat where (v_categories ->> cat) = 'true'
  ) then
    raise exception 'Ese texto no cumple las Normas de la comunidad. Cámbialo e inténtalo de nuevo.'
      using errcode = 'GMO01';
  end if;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.protect_health_consent_columns()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.health_data_consent_at := null;
    new.health_data_consent_version := null;
  else
    new.health_data_consent_at := old.health_data_consent_at;
    new.health_data_consent_version := old.health_data_consent_version;
  end if;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.protect_league_opt_out()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if current_user in ('authenticated', 'anon') then
    new.league_opt_out := case when tg_op = 'INSERT' then false else old.league_opt_out end;
  end if;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.protect_restricted_workout_photo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.visibility <> 'public'
     and new.visibility is distinct from old.visibility
     and exists (
       select 1
       from public.posts p
       where p.type = 'workout'
         and p.ref_id = new.id
         and nullif(trim(coalesce(p.photo_url, '')), '') is not null
     ) then
    raise exception 'restricted workout visibility does not support public photos'
      using errcode = '22023';
  end if;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.protect_restricted_workout_post_photo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.type = 'workout'
     and nullif(trim(coalesce(new.photo_url, '')), '') is not null
     and exists (
       select 1
       from public.workouts w
       where w.id = new.ref_id
         and w.visibility <> 'public'
     ) then
    raise exception 'restricted workout visibility does not support public photos'
      using errcode = '22023';
  end if;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION private.require_reviewed_photo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_url text := nullif(to_jsonb(new) ->> tg_argv[0], '');
  v_prefix text;
  v_file text;
begin
  if auth.uid() is null or v_url is null then
    return new;
  end if;
  if tg_op = 'UPDATE' and v_url is not distinct from (to_jsonb(old) ->> tg_argv[0]) then
    return new;
  end if;

  v_prefix := 'https://fonaipdjgiahypcittxo.supabase.co/storage/v1/object/public/'
    || tg_argv[1] || '/' || auth.uid()::text || '/';
  v_file := substr(v_url, length(v_prefix) + 1);
  if left(v_url, length(v_prefix)) <> v_prefix or v_file !~ '^[A-Za-z0-9_-]+\.(jpg|png|webp)$' then
    raise exception 'La foto debe subirse desde la app.' using errcode = 'GMO03';
  end if;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public._trigger_recompute_event_scores()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- Solo actua cuando ended_at pasa de NULL a NOT NULL
  IF NEW.ended_at IS NOT NULL AND (OLD.ended_at IS NULL OR TG_OP = 'INSERT') THEN
    PERFORM public.recompute_event_scores(NEW.user_id);
  END IF;
  RETURN NEW;
end;
$function$;
CREATE OR REPLACE FUNCTION public.add_comment(post_id uuid, body text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_body text := trim(coalesce(body, ''));
  v_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 500 then
    raise exception 'invalid comment length' using errcode = '22023';
  end if;
  if not private.can_view_post(add_comment.post_id) then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  insert into public.post_comments (post_id, user_id, body)
  values (add_comment.post_id, v_uid, v_body)
  returning id into v_id;

  return v_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.add_event_comment(p_event_id uuid, p_body text)
 RETURNS TABLE(id uuid, event_id uuid, user_id uuid, body text, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;
  if char_length(trim(p_body)) < 1 or char_length(p_body) > 500 then
    raise exception 'el comentario debe tener entre 1 y 500 caracteres' using errcode = '22023';
  end if;

  INSERT INTO public.event_comments (event_id, user_id, body)
  VALUES (p_event_id, v_uid, p_body)
  RETURNING id INTO v_id;

  RETURN QUERY
    SELECT
      ec.id,
      ec.event_id,
      ec.user_id,
      ec.body,
      ec.created_at,
      p.username,
      p.display_name,
      p.avatar_url,
      p.current_rank
    FROM public.event_comments ec
    JOIN public.profiles p ON p.id = ec.user_id
    WHERE ec.id = v_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.approve_member(p_id uuid, p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_id AND user_id = v_uid
      AND role IN ('owner','moderator') AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Solo owner o moderador puede aprobar solicitudes';
  END IF;

  UPDATE community_members
  SET status = 'active'
  WHERE community_id = p_id AND user_id = p_user AND status = 'pending';
END;
$function$;
CREATE OR REPLACE FUNCTION public.block_user(p_target_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.body_timeline(period text DEFAULT '90d'::text)
 RETURNS TABLE(measured_on date, weight_kg numeric, body_fat_pct numeric, muscle_pct numeric, water_pct numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_start date;
  v_end   date := current_date;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if period not in ('7d','30d','90d','all') then
    raise exception 'invalid period' using errcode = '22023';
  end if;

  if period = '7d' then
    v_start := v_end - 7;
  elsif period = '30d' then
    v_start := v_end - 30;
  elsif period = '90d' then
    v_start := v_end - 90;
  else
    v_start := '1970-01-01'::date;
  end if;

  -- distinct on (measured_on) con order por recorded_at desc asegura
  -- que si por alguna razón hubiera dos filas el mismo día (race durante
  -- la transición), siempre devuelve la más reciente.
  -- El wrapper exterior reordena ascendente para el chart.
  return query
  select
    t.measured_on,
    t.weight_kg::numeric,
    t.body_fat_pct::numeric,
    t.muscle_pct::numeric,
    t.water_pct::numeric
  from (
    select distinct on (bm.measured_on)
      bm.measured_on,
      bm.weight_kg,
      bm.body_fat_pct,
      bm.muscle_pct,
      bm.water_pct
    from public.body_measurements bm
    where bm.user_id     = v_uid
      and bm.measured_on >= v_start
      and bm.measured_on <= v_end
    order by bm.measured_on, bm.recorded_at desc
  ) t
  order by t.measured_on asc;
end;
$function$;
CREATE OR REPLACE FUNCTION public.can_access_community(p_community uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM communities WHERE id = p_community AND NOT is_private
  )
  OR is_active_member(p_community, auth.uid());
$function$;
CREATE OR REPLACE FUNCTION public.check_username_available(uname text)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_norm text := lower(trim(coalesce(uname, '')));
begin
  if v_norm !~ '^[a-z0-9_]{3,20}$' then
    return false;
  end if;

  return not exists (
    select 1 from public.profiles where username = v_norm
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.community_role(p_community uuid)
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT role FROM community_members
  WHERE community_id = p_community
    AND user_id      = auth.uid()
    AND status       = 'active';
$function$;
CREATE OR REPLACE FUNCTION public.complete_signup(uname text, display_name text, weight_kg numeric, height_cm numeric, level text, goal text, weekly_goal_days integer, goals text[] DEFAULT NULL::text[], birth_date date DEFAULT NULL::date, health_data_consent_version text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid      uuid := auth.uid();
  v_username text := lower(trim(coalesce(uname, '')));
  v_display  text := nullif(trim(coalesce(display_name, '')), '');
  v_weight   numeric := weight_kg;
  v_height   numeric := height_cm;
  v_level    text := level;
  v_goals    text[] := goals;
  v_goal     text := goal;
  v_wgd      int := weekly_goal_days;
  v_birth    date := birth_date;
  v_min_age  int := public.min_signup_age();
  v_consent  text;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if v_birth is null then
    raise exception 'birth date required' using errcode = '22023';
  end if;

  if v_birth < date '1900-01-01' or v_birth > current_date then
    raise exception 'invalid birth date' using errcode = '22023';
  end if;

  if v_birth > (current_date - make_interval(years => v_min_age))::date then
    raise exception 'below minimum signup age' using errcode = '22023';
  end if;

  v_consent := private.consent_version(health_data_consent_version);

  if v_username !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'invalid username format' using errcode = '22023';
  end if;

  if v_level is not null
     and v_level not in ('beginner','intermediate','advanced') then
    raise exception 'invalid experience level' using errcode = '22023';
  end if;

  if v_goals is null or array_length(v_goals, 1) is null then
    v_goals := case when v_goal is null then null else array[v_goal] end;
  end if;

  if v_goals is not null then
    if array_length(v_goals, 1) > 4
       or not (
         v_goals <@
         array['strength','hypertrophy','fat_loss','general']::text[]
       ) then
      raise exception 'invalid goal' using errcode = '22023';
    end if;
    v_goal := v_goals[1];
  end if;

  if v_wgd is not null and (v_wgd < 1 or v_wgd > 7) then
    raise exception 'weekly_goal_days out of range' using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.profiles
    where username = v_username
      and id <> v_uid
  ) then
    raise exception 'username taken' using errcode = '23505';
  end if;

  insert into public.profiles (
    id,
    username,
    display_name,
    weight_kg,
    height_cm,
    birth_date,
    experience_level,
    goal,
    goals,
    weekly_goal_days,
    rank_points,
    current_rank,
    unit_preference,
    sex,
    health_data_consent_at,
    health_data_consent_version
  ) values (
    v_uid,
    v_username,
    coalesce(v_display, 'Atleta'),
    v_weight,
    v_height,
    v_birth,
    v_level,
    v_goal,
    coalesce(v_goals, array['hypertrophy']::text[]),
    coalesce(v_wgd, 4),
    0,
    'bronze',
    'kg',
    null,
    now(),
    v_consent
  )
  on conflict (id) do update set
    username = excluded.username,
    display_name = coalesce(excluded.display_name, profiles.display_name),
    weight_kg = coalesce(excluded.weight_kg, profiles.weight_kg),
    height_cm = coalesce(excluded.height_cm, profiles.height_cm),
    birth_date = coalesce(excluded.birth_date, profiles.birth_date),
    experience_level =
      coalesce(excluded.experience_level, profiles.experience_level),
    goal = coalesce(v_goal, profiles.goal),
    goals = coalesce(v_goals, profiles.goals),
    weekly_goal_days =
      coalesce(excluded.weekly_goal_days, profiles.weekly_goal_days),
    health_data_consent_at = now(),
    health_data_consent_version = v_consent;

  insert into public.streaks (user_id)
  values (v_uid)
  on conflict do nothing;
end;
$function$;
comment on function public.complete_signup(text,text,numeric,numeric,text,text,integer,text[],date,text) is 'Alta de perfil. Exige fecha de nacimiento y version de consentimiento de datos de salud; sella la fecha del consentimiento con now() de servidor.';
CREATE OR REPLACE FUNCTION public.create_community(p_name text, p_description text DEFAULT NULL::text, p_cover_url text DEFAULT NULL::text, p_is_private boolean DEFAULT false)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid  uuid := auth.uid();
  v_id   uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF char_length(trim(p_name)) < 3 OR char_length(trim(p_name)) > 50 THEN
    RAISE EXCEPTION 'El nombre debe tener entre 3 y 50 caracteres';
  END IF;
  IF p_description IS NOT NULL AND char_length(p_description) > 500 THEN
    RAISE EXCEPTION 'La descripción no puede superar los 500 caracteres';
  END IF;

  INSERT INTO communities (name, description, cover_url, is_private, creator_id)
  VALUES (trim(p_name), p_description, p_cover_url, p_is_private, v_uid)
  RETURNING id INTO v_id;

  INSERT INTO community_members (community_id, user_id, role, status)
  VALUES (v_id, v_uid, 'owner', 'active');

  RETURN v_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.create_event(p_kind text, p_title text, p_starts_at timestamp with time zone, p_description text DEFAULT NULL::text, p_cover_url text DEFAULT NULL::text, p_location text DEFAULT NULL::text, p_metric text DEFAULT NULL::text, p_ends_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_community_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_id  uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;
  if p_kind not in ('challenge','meetup') then
    raise exception 'tipo de evento inválido' using errcode = '22023';
  end if;
  if p_community_id is not null and not public.is_active_member(p_community_id, v_uid) then
    raise exception 'debes ser miembro activo para crear eventos en esta comunidad' using errcode = '42501';
  end if;

  insert into public.events (
    creator_id, kind, title, description, cover_url, location, metric,
    starts_at, ends_at, community_id
  ) values (
    v_uid, p_kind, p_title, p_description, p_cover_url, p_location, p_metric,
    p_starts_at, p_ends_at, p_community_id
  )
  returning id into v_id;

  insert into public.event_participants (event_id, user_id)
  values (v_id, v_uid)
  on conflict do nothing;

  return v_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.delete_comment(comment_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid        uuid := auth.uid();
  v_author     uuid;
  v_post_owner uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select c.user_id, p.user_id
    into v_author, v_post_owner
  from public.post_comments c
  join public.posts p on p.id = c.post_id
  where c.id = comment_id;

  if v_author is null then
    raise exception 'comment not found' using errcode = 'P0002';
  end if;
  if v_uid <> v_author and v_uid <> v_post_owner then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  delete from public.post_comments where id = comment_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.delete_community(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_id
      AND user_id = v_uid
      AND role = 'owner'
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Solo el owner puede eliminar la comunidad';
  END IF;

  DELETE FROM communities WHERE id = p_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.delete_event(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_creator uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;

  select creator_id into v_creator
  from public.events
  where id = p_event_id;

  if not found then
    raise exception 'evento no encontrado' using errcode = 'P0002';
  end if;

  if v_creator <> v_uid then
    raise exception 'solo el creador puede eliminar este evento' using errcode = '42501';
  end if;

  delete from public.events where id = p_event_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.delete_event_comment(p_comment_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid        uuid := auth.uid();
  v_comment    public.event_comments%rowtype;
  v_creator_id uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;

  SELECT * INTO v_comment FROM public.event_comments WHERE id = p_comment_id;
  if not found then
    raise exception 'comentario no encontrado' using errcode = 'P0002';
  end if;

  SELECT creator_id INTO v_creator_id FROM public.events WHERE id = v_comment.event_id;

  if v_uid <> v_comment.user_id AND v_uid <> v_creator_id then
    raise exception 'no tienes permiso para borrar este comentario' using errcode = '42501';
  end if;

  DELETE FROM public.event_comments WHERE id = p_comment_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.delete_user_account(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  if v_uid <> p_user_id then
    raise exception 'No puedes borrar una cuenta ajena'
      using errcode = '42501';
  end if;

  update public.exercises set created_by = null where created_by = p_user_id;
  delete from public.post_comments where user_id = p_user_id;
  delete from public.post_reactions where user_id = p_user_id;
  delete from public.notifications
    where recipient_id = p_user_id or actor_id = p_user_id;
  delete from public.posts where user_id = p_user_id;
  delete from public.follows
    where follower_id = p_user_id or following_id = p_user_id;
  delete from public.event_comments where user_id = p_user_id;
  delete from public.event_participants where user_id = p_user_id;
  delete from public.community_members where user_id = p_user_id;
  delete from public.events where creator_id = p_user_id;
  delete from public.communities where creator_id = p_user_id;
  delete from public.workouts where user_id = p_user_id;
  delete from public.routines where user_id = p_user_id;
  delete from public.body_measurements where user_id = p_user_id;
  delete from public.weekly_stats where user_id = p_user_id;
  delete from public.streaks where user_id = p_user_id;
  delete from public.rank_history where user_id = p_user_id;

  if to_regclass('public.blocks') is not null then
    execute 'delete from public.blocks where blocker_id = $1 or blocked_id = $1'
      using p_user_id;
  end if;
  if to_regclass('public.reports') is not null then
    execute 'delete from public.reports where reporter_id = $1'
      using p_user_id;
    execute 'update public.reports set target_user_id = null where target_user_id = $1'
      using p_user_id;
  end if;

  delete from public.profiles where id = p_user_id;

  delete from auth.users where id = p_user_id;
end;
$function$;
comment on function public.delete_user_account(uuid) is 'Borra de forma atomica todos los datos del usuario autenticado, su media en los buckets publicos y su fila en auth.users. Solo puede borrarse a si mismo.';
CREATE OR REPLACE FUNCTION public.discover_athletes(lim integer DEFAULT 5)
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, current_rank text, rank_points integer, is_following boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.event_leaderboard(p_event_id uuid, lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, username text, display_name text, current_rank text, avatar_url text, score numeric, joined_at timestamp with time zone, is_creator boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select
    p.id, p.username, p.display_name, p.current_rank, p.avatar_url,
    ep.score, ep.joined_at,
    (e.creator_id = p.id) as is_creator
  from public.event_participants ep
  join public.profiles p on p.id = ep.user_id
  join public.events e   on e.id = ep.event_id
  where ep.event_id = p_event_id
  order by ep.score desc, ep.joined_at asc
  limit greatest(1, least(coalesce(lim, 50), 200));
$function$;
CREATE OR REPLACE FUNCTION public.export_my_data()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select jsonb_build_object(
    'exported_at', now(),
    'format_version', 2,
    'user_id', v_uid,
    'account', (
      select jsonb_build_object('email', u.email, 'created_at', u.created_at)
      from auth.users u where u.id = v_uid
    ),
    'profile', (
      select to_jsonb(p) from public.profiles p where p.id = v_uid
    ),
    'workouts', coalesce((
      select jsonb_agg(w_row order by w_row->>'started_at')
      from (
        select to_jsonb(w) || jsonb_build_object(
          'exercises', coalesce((
            select jsonb_agg(
              to_jsonb(we) || jsonb_build_object(
                'sets', coalesce((
                  select jsonb_agg(to_jsonb(s) order by s.set_index)
                  from public.workout_sets s
                  where s.workout_exercise_id = we.id
                ), '[]'::jsonb)
              )
              order by we.position
            )
            from public.workout_exercises we
            where we.workout_id = w.id
          ), '[]'::jsonb),
          'photos', coalesce((
            select jsonb_agg(to_jsonb(wp) order by wp.uploaded_at)
            from public.workout_photos wp
            where wp.workout_id = w.id
          ), '[]'::jsonb)
        ) as w_row
        from public.workouts w
        where w.user_id = v_uid
      ) q
    ), '[]'::jsonb),
    'body_measurements', coalesce((
      select jsonb_agg(to_jsonb(b) order by b.recorded_at)
      from public.body_measurements b where b.user_id = v_uid
    ), '[]'::jsonb),
    'routines', coalesce((
      select jsonb_agg(
        to_jsonb(r) || jsonb_build_object(
          'days', coalesce((
            select jsonb_agg(
              to_jsonb(d) || jsonb_build_object(
                'exercises', coalesce((
                  select jsonb_agg(to_jsonb(de) order by de.position)
                  from public.routine_day_exercises de
                  where de.routine_day_id = d.id
                ), '[]'::jsonb)
              )
              order by d.day_index
            )
            from public.routine_days d
            where d.routine_id = r.id
          ), '[]'::jsonb)
        )
        order by r.created_at
      )
      from public.routines r where r.user_id = v_uid
    ), '[]'::jsonb),
    'custom_exercises', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.created_at)
      from public.exercises e where e.created_by = v_uid
    ), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.created_at)
      from public.posts p where p.user_id = v_uid
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.created_at)
      from public.post_comments c where c.user_id = v_uid
    ), '[]'::jsonb),
    'reactions', coalesce((
      select jsonb_agg(to_jsonb(pr) order by pr.created_at)
      from public.post_reactions pr where pr.user_id = v_uid
    ), '[]'::jsonb),
    'weekly_stats', coalesce((
      select jsonb_agg(to_jsonb(ws) order by ws.iso_year, ws.iso_week)
      from public.weekly_stats ws where ws.user_id = v_uid
    ), '[]'::jsonb),
    'streak', (
      select to_jsonb(s) from public.streaks s where s.user_id = v_uid
    ),
    'rank_history', coalesce((
      select jsonb_agg(to_jsonb(rh) order by rh.changed_at)
      from public.rank_history rh where rh.user_id = v_uid
    ), '[]'::jsonb),
    'rank_point_awards', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.created_at)
      from public.rank_point_awards a where a.user_id = v_uid
    ), '[]'::jsonb),
    'follows', jsonb_build_object(
      'following', coalesce((
        select jsonb_agg(f.following_id)
        from public.follows f where f.follower_id = v_uid
      ), '[]'::jsonb),
      'followers', coalesce((
        select jsonb_agg(f.follower_id)
        from public.follows f where f.following_id = v_uid
      ), '[]'::jsonb)
    ),
    'blocks', coalesce((
      select jsonb_agg(to_jsonb(b) order by b.created_at)
      from public.blocks b where b.blocker_id = v_uid
    ), '[]'::jsonb),
    'reports', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at)
      from public.reports r where r.reporter_id = v_uid
    ), '[]'::jsonb),
    'communities_created', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.created_at)
      from public.communities c where c.creator_id = v_uid
    ), '[]'::jsonb),
    'community_memberships', coalesce((
      select jsonb_agg(to_jsonb(m) order by m.joined_at)
      from public.community_members m where m.user_id = v_uid
    ), '[]'::jsonb),
    'events_created', coalesce((
      select jsonb_agg(to_jsonb(e) order by e.created_at)
      from public.events e where e.creator_id = v_uid
    ), '[]'::jsonb),
    'event_participations', coalesce((
      select jsonb_agg(to_jsonb(ep) order by ep.joined_at)
      from public.event_participants ep where ep.user_id = v_uid
    ), '[]'::jsonb),
    'event_comments', coalesce((
      select jsonb_agg(to_jsonb(ec) order by ec.created_at)
      from public.event_comments ec where ec.user_id = v_uid
    ), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(to_jsonb(n) order by n.created_at)
      from public.notifications n where n.recipient_id = v_uid
    ), '[]'::jsonb),
    'league_memberships', coalesce((
      select jsonb_agg(to_jsonb(lm) || jsonb_build_object('rank', g.rank, 'closed_at', g.closed_at)
                       order by lm.week_start)
      from public.league_members lm
      join public.league_groups g on g.id = lm.league_id
      where lm.user_id = v_uid
    ), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$function$;
comment on function public.export_my_data() is 'Exporta en JSON (format_version 2) todos los datos del usuario autenticado: cuenta, perfil, entrenamientos con series y fotos, medidas, rutinas con dias y ejercicios, ejercicios propios, contenido social, puntos, ligas semanales, rachas, bloqueos, denuncias, comunidades, eventos y notificaciones.';
CREATE OR REPLACE FUNCTION public.feed_for_user(cursor_ts timestamp with time zone DEFAULT NULL::timestamp with time zone, lim integer DEFAULT 20)
 RETURNS TABLE(id uuid, user_id uuid, type text, ref_id uuid, title text, subtitle text, caption text, photo_url text, share_count integer, comment_count integer, metadata jsonb, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text, props_count integer, respect_count integer, fire_count integer, muscle_count integer, heart_count integer, my_reactions text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  with v as (
    select auth.uid() as uid,
           greatest(1, least(coalesce(lim, 20), 100)) as lim
  )
  select
    p.id, p.user_id, p.type, p.ref_id, p.title, p.subtitle, p.caption,
    p.photo_url,
    p.share_count,
    coalesce(cc.comment_count, 0)::int,
    p.metadata, p.created_at,
    pr.username, pr.display_name, pr.avatar_url, pr.current_rank,
    coalesce(rc.props_count, 0)::int,
    coalesce(rc.respect_count, 0)::int,
    coalesce(rc.fire_count, 0)::int,
    coalesce(rc.muscle_count, 0)::int,
    coalesce(rc.heart_count, 0)::int,
    coalesce(mr.types, '{}')::text[]
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  cross join v
  left join lateral (
    select
      count(*) filter (where r.type = 'props') as props_count,
      count(*) filter (where r.type = 'respect') as respect_count,
      count(*) filter (where r.type = 'fire') as fire_count,
      count(*) filter (where r.type = 'muscle') as muscle_count,
      count(*) filter (where r.type = 'heart') as heart_count
    from public.post_reactions r
    where r.post_id = p.id
  ) rc on true
  left join lateral (
    select array_agg(r.type) as types
    from public.post_reactions r
    where r.post_id = p.id
      and r.user_id = v.uid
  ) mr on true
  left join lateral (
    select count(*)::int as comment_count
    from public.post_comments cm
    where cm.post_id = p.id
  ) cc on true
  where (
    p.user_id = v.uid
    or p.user_id in (
      select f.following_id
      from public.follows f
      where f.follower_id = v.uid
    )
  )
    and p.community_id is null
    and private.can_view_post(p.id)
    and (feed_for_user.cursor_ts is null or p.created_at < feed_for_user.cursor_ts)
  order by p.created_at desc
  limit (select v.lim from v);
$function$;
CREATE OR REPLACE FUNCTION public.follow_user(target uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.get_community(p_id uuid)
 RETURNS TABLE(id uuid, name text, description text, cover_url text, is_private boolean, creator_id uuid, created_at timestamp with time zone, member_count bigint, is_member boolean, my_role text, my_status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.description,
    c.cover_url,
    c.is_private,
    c.creator_id,
    c.created_at,
    COALESCE((
      SELECT COUNT(*) FROM community_members cm2
      WHERE cm2.community_id = c.id AND cm2.status = 'active'
    ), 0)::bigint AS member_count,
    EXISTS (
      SELECT 1 FROM community_members cm3
      WHERE cm3.community_id = c.id AND cm3.user_id = v_uid AND cm3.status = 'active'
    ) AS is_member,
    (SELECT cm4.role FROM community_members cm4
     WHERE cm4.community_id = c.id AND cm4.user_id = v_uid) AS my_role,
    (SELECT cm5.status FROM community_members cm5
     WHERE cm5.community_id = c.id AND cm5.user_id = v_uid) AS my_status
  FROM communities c
  WHERE c.id = p_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.get_event(p_event_id uuid)
 RETURNS TABLE(id uuid, kind text, title text, description text, cover_url text, location text, metric text, starts_at timestamp with time zone, ends_at timestamp with time zone, created_at timestamp with time zone, creator_id uuid, creator_username text, creator_name text, participant_count integer, is_joined boolean, is_creator boolean, community_id uuid, community_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'no autenticado' USING errcode = '28000';
  END IF;

  RETURN QUERY
  SELECT
    e.id,
    e.kind,
    e.title,
    e.description,
    e.cover_url,
    e.location,
    e.metric,
    e.starts_at,
    e.ends_at,
    e.created_at,
    e.creator_id,
    cp.username  AS creator_username,
    cp.display_name AS creator_name,
    COALESCE(pc.cnt, 0)::int AS participant_count,
    EXISTS (
      SELECT 1 FROM public.event_participants ep
      WHERE ep.event_id = e.id AND ep.user_id = v_uid
    ) AS is_joined,
    (e.creator_id = v_uid) AS is_creator,
    e.community_id,
    comm.name AS community_name
  FROM public.events e
  JOIN  public.profiles cp ON cp.id = e.creator_id
  LEFT JOIN LATERAL (
    SELECT COUNT(*)::int AS cnt
    FROM public.event_participants ep
    WHERE ep.event_id = e.id
  ) pc ON true
  LEFT JOIN public.communities comm ON comm.id = e.community_id
  WHERE e.id = p_event_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.get_my_last_league_result()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.get_my_league()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.get_my_profile()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select to_jsonb(p)
  from public.profiles p
  where p.id = (select auth.uid());
$function$;
comment on function public.get_my_profile() is 'Perfil completo del usuario autenticado, incluidas columnas corporales sin SELECT directo.';
CREATE OR REPLACE FUNCTION public.global_leaderboard(lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, username text, display_name text, current_rank text, rank_points integer, avatar_url text, is_following boolean, is_me boolean)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid();
begin
  return query
  select
    p.id, p.username, p.display_name, p.current_rank,
    coalesce(p.rank_points, 0)::int,
    p.avatar_url,
    exists (
      select 1 from public.follows f
      where f.follower_id = v_uid and f.following_id = p.id
    ) as is_following,
    (p.id = v_uid) as is_me
  from public.profiles p
  order by p.rank_points desc nulls last, p.created_at asc
  limit greatest(1, least(coalesce(lim, 50), 100));
end;
$function$;
CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.profiles (
    id, username, display_name, weekly_goal_days, rank_points, current_rank
  ) values (
    new.id,
    'user_' || substr(replace(new.id::text, '-', ''), 1, 15),
    'Atleta', 4, 0, 'bronze'
  )
  on conflict (id) do nothing;

  insert into public.streaks (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.increment_share(post_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_new integer;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not private.can_view_post(increment_share.post_id) then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  update public.posts
  set share_count = share_count + 1
  where id = increment_share.post_id
  returning share_count into v_new;

  if v_new is null then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  return v_new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.is_active_member(p_community uuid, p_user uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_community
      AND user_id      = p_user
      AND status       = 'active'
  );
$function$;
CREATE OR REPLACE FUNCTION public.is_profile_complete(uid uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select exists (
    select 1 from public.profiles
    where id = uid
      and username !~ '^user_[a-f0-9]{15}$'
      and weight_kg is not null
      and height_cm is not null
  );
$function$;
CREATE OR REPLACE FUNCTION public.join_community(p_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid    uuid := auth.uid();
  v_priv   boolean;
  v_status text;
  v_exists boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT is_private INTO v_priv FROM communities WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Comunidad no encontrada';
  END IF;

  SELECT status INTO v_status FROM community_members
  WHERE community_id = p_id AND user_id = v_uid;
  v_exists := FOUND;

  IF v_exists AND v_status = 'active' THEN
    RETURN 'active';
  END IF;

  v_status := CASE WHEN v_priv THEN 'pending' ELSE 'active' END;

  IF v_exists THEN
    UPDATE community_members
    SET status = v_status, joined_at = now()
    WHERE community_id = p_id AND user_id = v_uid;
  ELSE
    INSERT INTO community_members (community_id, user_id, role, status)
    VALUES (p_id, v_uid, 'member', v_status);
  END IF;

  RETURN v_status;
END;
$function$;
CREATE OR REPLACE FUNCTION public.join_event(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.events where id = p_event_id) then
    raise exception 'event not found' using errcode = 'P0002';
  end if;

  insert into public.event_participants (event_id, user_id)
  values (p_event_id, v_uid)
  on conflict do nothing;

  -- Backfill de score para retos al momento de unirse
  PERFORM public.recompute_event_scores(v_uid);
end;
$function$;
CREATE OR REPLACE FUNCTION public.leave_community(p_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid      uuid := auth.uid();
  v_role     text;
  v_owner_ct bigint;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT role INTO v_role FROM community_members
  WHERE community_id = p_id AND user_id = v_uid;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_role = 'owner' THEN
    SELECT COUNT(*) INTO v_owner_ct FROM community_members
    WHERE community_id = p_id AND role = 'owner' AND status = 'active';
    IF v_owner_ct <= 1 THEN
      RAISE EXCEPTION 'No puedes salir: eres el único owner. Transfiere la propiedad primero o elimina la comunidad.';
    END IF;
  END IF;

  DELETE FROM community_members WHERE community_id = p_id AND user_id = v_uid;
END;
$function$;
CREATE OR REPLACE FUNCTION public.leave_event(p_event_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from public.event_participants
  where event_id = p_event_id and user_id = v_uid;
end;
$function$;
CREATE OR REPLACE FUNCTION public.list_blocked_users()
 RETURNS TABLE(id uuid, username text, display_name text, avatar_url text, blocked_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select p.id, p.username, p.display_name, p.avatar_url, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$function$;
CREATE OR REPLACE FUNCTION public.list_comments(post_id uuid, lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, post_id uuid, user_id uuid, body text, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.list_communities(p_filter text DEFAULT 'all'::text, p_search text DEFAULT NULL::text, lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, name text, description text, cover_url text, is_private boolean, creator_id uuid, created_at timestamp with time zone, member_count bigint, is_member boolean, my_role text, my_status text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.description,
    c.cover_url,
    c.is_private,
    c.creator_id,
    c.created_at,
    COALESCE((
      SELECT COUNT(*) FROM community_members cm2
      WHERE cm2.community_id = c.id AND cm2.status = 'active'
    ), 0)::bigint AS member_count,
    EXISTS (
      SELECT 1 FROM community_members cm3
      WHERE cm3.community_id = c.id AND cm3.user_id = v_uid AND cm3.status = 'active'
    ) AS is_member,
    (SELECT cm4.role FROM community_members cm4
     WHERE cm4.community_id = c.id AND cm4.user_id = v_uid) AS my_role,
    (SELECT cm5.status FROM community_members cm5
     WHERE cm5.community_id = c.id AND cm5.user_id = v_uid) AS my_status
  FROM communities c
  WHERE
    (
      p_filter = 'all'    OR
      (p_filter = 'mine'   AND c.creator_id = v_uid) OR
      (p_filter = 'joined' AND EXISTS (
        SELECT 1 FROM community_members cmj
        WHERE cmj.community_id = c.id AND cmj.user_id = v_uid AND cmj.status = 'active'
      ))
    )
    AND (
      p_search IS NULL OR p_search = '' OR
      c.name ILIKE '%' || p_search || '%' OR
      c.description ILIKE '%' || p_search || '%'
    )
  ORDER BY c.created_at DESC
  LIMIT lim;
END;
$function$;
CREATE OR REPLACE FUNCTION public.list_community_events(p_community_id uuid, lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, kind text, title text, description text, cover_url text, location text, metric text, starts_at timestamp with time zone, ends_at timestamp with time zone, created_at timestamp with time zone, creator_id uuid, creator_username text, creator_name text, participant_count integer, is_joined boolean, is_creator boolean, community_id uuid, community_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_lim int  := greatest(1, least(coalesce(lim, 50), 200));
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;
  if not public.can_access_community(p_community_id) then
    raise exception 'no tienes acceso a esta comunidad' using errcode = '42501';
  end if;

  return query
  select
    e.id, e.kind, e.title, e.description, e.cover_url, e.location, e.metric,
    e.starts_at, e.ends_at, e.created_at,
    e.creator_id, cp.username, cp.display_name,
    coalesce(pc.cnt, 0)::int as participant_count,
    exists (
      select 1 from public.event_participants ep
      where ep.event_id = e.id and ep.user_id = v_uid
    ) as is_joined,
    (e.creator_id = v_uid) as is_creator,
    e.community_id,
    comm.name as community_name
  from public.events e
  join public.profiles cp on cp.id = e.creator_id
  left join public.communities comm on comm.id = e.community_id
  left join lateral (
    select count(*)::int as cnt
    from public.event_participants ep
    where ep.event_id = e.id
  ) pc on true
  where e.community_id = p_community_id
  order by
    (coalesce(e.ends_at, e.starts_at) < now()) asc,
    e.starts_at asc
  limit v_lim;
end;
$function$;
CREATE OR REPLACE FUNCTION public.list_community_feed(p_community_id uuid, p_cursor timestamp with time zone DEFAULT NULL::timestamp with time zone, lim integer DEFAULT 20)
 RETURNS TABLE(id uuid, user_id uuid, type text, ref_id uuid, title text, subtitle text, caption text, photo_url text, share_count integer, comment_count integer, metadata jsonb, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text, props_count integer, respect_count integer, fire_count integer, muscle_count integer, heart_count integer, my_reactions text[])
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_lim integer := greatest(1, least(coalesce(lim, 20), 100));
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;
  if not public.can_access_community(p_community_id) then
    raise exception 'no tienes acceso a esta comunidad' using errcode = '42501';
  end if;

  return query
  select
    p.id, p.user_id, p.type, p.ref_id, p.title, p.subtitle, p.caption,
    p.photo_url,
    p.share_count,
    coalesce(cc.comment_count, 0)::int,
    p.metadata, p.created_at,
    pr.username, pr.display_name, pr.avatar_url, pr.current_rank,
    coalesce(rc.props_count, 0)::int,
    coalesce(rc.respect_count, 0)::int,
    coalesce(rc.fire_count, 0)::int,
    coalesce(rc.muscle_count, 0)::int,
    coalesce(rc.heart_count, 0)::int,
    coalesce(mr.types, '{}')::text[]
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  left join lateral (
    select
      count(*) filter (where r.type = 'props') as props_count,
      count(*) filter (where r.type = 'respect') as respect_count,
      count(*) filter (where r.type = 'fire') as fire_count,
      count(*) filter (where r.type = 'muscle') as muscle_count,
      count(*) filter (where r.type = 'heart') as heart_count
    from public.post_reactions r
    where r.post_id = p.id
  ) rc on true
  left join lateral (
    select array_agg(r.type) as types
    from public.post_reactions r
    where r.post_id = p.id
      and r.user_id = v_uid
  ) mr on true
  left join lateral (
    select count(*)::int as comment_count
    from public.post_comments cm
    where cm.post_id = p.id
  ) cc on true
  where p.community_id = p_community_id
    and private.can_view_post(p.id)
    and (
      list_community_feed.p_cursor is null
      or p.created_at < list_community_feed.p_cursor
    )
  order by p.created_at desc
  limit v_lim;
end;
$function$;
CREATE OR REPLACE FUNCTION public.list_community_members(p_id uuid, lim integer DEFAULT 100)
 RETURNS TABLE(user_id uuid, username text, display_name text, avatar_url text, current_rank text, role text, status text, joined_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid     uuid := auth.uid();
  v_my_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT cm.role INTO v_my_role FROM community_members cm
  WHERE cm.community_id = p_id AND cm.user_id = v_uid AND cm.status = 'active';

  RETURN QUERY
  SELECT
    p.id,
    p.username,
    p.display_name,
    p.avatar_url,
    p.current_rank,
    cm.role,
    cm.status,
    cm.joined_at
  FROM community_members cm
  JOIN profiles p ON p.id = cm.user_id
  WHERE cm.community_id = p_id
    AND (
      cm.status = 'active'
      OR
      (cm.status = 'pending' AND (v_my_role IN ('owner','moderator') OR cm.user_id = v_uid))
    )
  ORDER BY
    CASE cm.role WHEN 'owner' THEN 0 WHEN 'moderator' THEN 1 ELSE 2 END,
    cm.joined_at
  LIMIT lim;
END;
$function$;
CREATE OR REPLACE FUNCTION public.list_event_comments(p_event_id uuid, lim integer DEFAULT 100)
 RETURNS TABLE(id uuid, event_id uuid, user_id uuid, body text, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    ec.id,
    ec.event_id,
    ec.user_id,
    ec.body,
    ec.created_at,
    p.username,
    p.display_name,
    p.avatar_url,
    p.current_rank
  FROM public.event_comments ec
  JOIN public.profiles p ON p.id = ec.user_id
  WHERE ec.event_id = p_event_id
  ORDER BY ec.created_at ASC
  LIMIT lim;
$function$;
CREATE OR REPLACE FUNCTION public.list_events(filter text DEFAULT 'all'::text, lim integer DEFAULT 50)
 RETURNS TABLE(id uuid, kind text, title text, description text, cover_url text, location text, metric text, starts_at timestamp with time zone, ends_at timestamp with time zone, created_at timestamp with time zone, creator_id uuid, creator_username text, creator_name text, participant_count integer, is_joined boolean, is_creator boolean, community_id uuid, community_name text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_f   text := lower(coalesce(filter, 'all'));
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;

  return query
  select
    e.id, e.kind, e.title, e.description, e.cover_url, e.location, e.metric,
    e.starts_at, e.ends_at, e.created_at,
    e.creator_id, cp.username, cp.display_name,
    coalesce(pc.cnt, 0)::int as participant_count,
    exists (
      select 1 from public.event_participants ep
      where ep.event_id = e.id and ep.user_id = v_uid
    ) as is_joined,
    (e.creator_id = v_uid) as is_creator,
    e.community_id,
    comm.name as community_name
  from public.events e
  join public.profiles cp on cp.id = e.creator_id
  left join public.communities comm on comm.id = e.community_id
  left join lateral (
    select count(*)::int as cnt
    from public.event_participants ep
    where ep.event_id = e.id
  ) pc on true
  where
    (e.community_id IS NULL OR public.can_access_community(e.community_id))
    and case v_f
      when 'challenge' then e.kind = 'challenge'
      when 'meetup'    then e.kind = 'meetup'
      when 'mine'      then e.creator_id = v_uid
      when 'joined'    then exists (
        select 1 from public.event_participants ep
        where ep.event_id = e.id and ep.user_id = v_uid
      )
      else true
    end
  order by
    (coalesce(e.ends_at, e.starts_at) < now()) asc,
    e.starts_at asc
  limit greatest(1, least(coalesce(lim, 50), 100));
end;
$function$;
CREATE OR REPLACE FUNCTION public.list_followers(target_user_id uuid)
 RETURNS TABLE(id uuid, username text, display_name text, current_rank text, rank_points integer, is_following boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.list_following(target_user_id uuid)
 RETURNS TABLE(id uuid, username text, display_name text, current_rank text, rank_points integer, is_following boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.list_notifications(cursor_ts timestamp with time zone DEFAULT NULL::timestamp with time zone, lim integer DEFAULT 30)
 RETURNS TABLE(id uuid, type text, post_id uuid, event_id uuid, metadata jsonb, read_at timestamp with time zone, created_at timestamp with time zone, actor_id uuid, actor_username text, actor_name text, actor_avatar text, actor_rank text, post_title text, post_type text, event_title text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  with me as (
    select auth.uid() as uid,
           greatest(1, least(coalesce(lim, 30), 100)) as lim
  )
  select
    n.id,
    n.type,
    n.post_id,
    n.event_id,
    n.metadata,
    n.read_at,
    n.created_at,
    n.actor_id,
    ap.username        as actor_username,
    ap.display_name    as actor_name,
    ap.avatar_url      as actor_avatar,
    ap.current_rank    as actor_rank,
    p.title            as post_title,
    p.type             as post_type,
    e.title            as event_title
  from public.notifications n
  cross join me
  left join public.profiles ap on ap.id = n.actor_id
  left join public.posts    p  on p.id  = n.post_id
  left join public.events   e  on e.id  = n.event_id
  where n.recipient_id = me.uid
    and (list_notifications.cursor_ts is null or n.created_at < list_notifications.cursor_ts)
  order by n.created_at desc
  limit (select me.lim from me);
$function$;
CREATE OR REPLACE FUNCTION public.list_user_posts(target_user_id uuid, cursor_ts timestamp with time zone DEFAULT NULL::timestamp with time zone, lim integer DEFAULT 20)
 RETURNS TABLE(id uuid, user_id uuid, type text, ref_id uuid, title text, subtitle text, caption text, photo_url text, share_count integer, comment_count integer, metadata jsonb, created_at timestamp with time zone, username text, display_name text, avatar_url text, current_rank text, props_count integer, respect_count integer, fire_count integer, muscle_count integer, heart_count integer, my_reactions text[])
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  with v as (
    select auth.uid() as uid,
           greatest(1, least(coalesce(lim, 20), 100)) as lim
  )
  select
    p.id, p.user_id, p.type, p.ref_id, p.title, p.subtitle, p.caption,
    p.photo_url,
    p.share_count,
    coalesce(cc.comment_count, 0)::int,
    p.metadata, p.created_at,
    pr.username, pr.display_name, pr.avatar_url, pr.current_rank,
    coalesce(rc.props_count, 0)::int,
    coalesce(rc.respect_count, 0)::int,
    coalesce(rc.fire_count, 0)::int,
    coalesce(rc.muscle_count, 0)::int,
    coalesce(rc.heart_count, 0)::int,
    coalesce(mr.types, '{}')::text[]
  from public.posts p
  join public.profiles pr on pr.id = p.user_id
  cross join v
  left join lateral (
    select
      count(*) filter (where r.type = 'props') as props_count,
      count(*) filter (where r.type = 'respect') as respect_count,
      count(*) filter (where r.type = 'fire') as fire_count,
      count(*) filter (where r.type = 'muscle') as muscle_count,
      count(*) filter (where r.type = 'heart') as heart_count
    from public.post_reactions r
    where r.post_id = p.id
  ) rc on true
  left join lateral (
    select array_agg(r.type) as types
    from public.post_reactions r
    where r.post_id = p.id
      and r.user_id = v.uid
  ) mr on true
  left join lateral (
    select count(*)::int as comment_count
    from public.post_comments cm
    where cm.post_id = p.id
  ) cc on true
  where p.user_id = list_user_posts.target_user_id
    and p.community_id is null
    and private.can_view_post(p.id)
    and (
      list_user_posts.cursor_ts is null
      or p.created_at < list_user_posts.cursor_ts
    )
  order by p.created_at desc
  limit (select v.lim from v);
$function$;
CREATE OR REPLACE FUNCTION public.mark_notifications_read(ids uuid[] DEFAULT NULL::uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_count int;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  update public.notifications
     set read_at = now()
   where recipient_id = v_uid
     and read_at is null
     and (ids is null or id = any(ids));

  get diagnostics v_count = row_count;
  return v_count;
end;
$function$;
CREATE OR REPLACE FUNCTION public.min_signup_age()
 RETURNS integer
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select 18;
$function$;
comment on function public.min_signup_age() is 'Edad minima exigida para registrarse. Fuente unica del umbral en servidor.';
CREATE OR REPLACE FUNCTION public.moderation_api_key()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select decrypted_secret from vault.decrypted_secrets where name = 'openai_api_key' limit 1;
$function$;
CREATE OR REPLACE FUNCTION public.notify_comment()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_post_owner uuid;
begin
  select user_id into v_post_owner
  from public.posts
  where id = new.post_id;

  if v_post_owner is null or v_post_owner = new.user_id then
    return new;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, type, post_id, metadata
  ) values (
    v_post_owner,
    new.user_id,
    'comment',
    new.post_id,
    jsonb_build_object(
      'comment_id',      new.id,
      'comment_snippet', left(new.body, 80)
    )
  );

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.notify_community_join()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_follower uuid;
begin
  -- Para cada seguidor del actor que se unió al evento
  for v_follower in
    select follower_id
    from public.follows
    where following_id = new.user_id
  loop
    -- No notificar si el seguidor es el propio actor (edge case)
    if v_follower = new.user_id then
      continue;
    end if;

    insert into public.notifications (
      recipient_id, actor_id, type, event_id, metadata
    ) values (
      v_follower,
      new.user_id,
      'community',
      new.event_id,
      jsonb_build_object('action', 'joined_event')
    );
  end loop;

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.notify_follow()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  -- follows ya tiene CHECK (follower_id <> following_id), pero doble-check
  if new.follower_id = new.following_id then
    return new;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, type, metadata
  ) values (
    new.following_id,
    new.follower_id,
    'follow',
    '{}'::jsonb
  );

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.notify_reaction()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_post_owner uuid;
begin
  -- Obtener dueño del post
  select user_id into v_post_owner
  from public.posts
  where id = new.post_id;

  -- No notificar si el post no existe o si el actor es el dueño
  if v_post_owner is null or v_post_owner = new.user_id then
    return new;
  end if;

  insert into public.notifications (
    recipient_id, actor_id, type, post_id, metadata
  ) values (
    v_post_owner,
    new.user_id,
    'reaction',
    new.post_id,
    jsonb_build_object('reaction_type', new.type)
  );

  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.profile_counters(target_user_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
  select jsonb_build_object(
    'followers',
    (
      select count(*)
      from public.follows f
      where f.following_id = target_user_id
    ),
    'following',
    (
      select count(*)
      from public.follows f
      where f.follower_id = target_user_id
    ),
    'posts',
    (
      select count(*)
      from public.posts p
      where p.user_id = target_user_id
        and private.can_view_post(p.id)
    )
  );
$function$;
CREATE OR REPLACE FUNCTION public.progress_summary(period text DEFAULT '30d'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid            uuid := auth.uid();
  v_end            timestamptz := now();
  v_start          timestamptz;
  v_days           numeric;
  v_total_workouts int;
  v_total_active   bigint;
  v_total_rest     bigint;
  v_total_reps     bigint;
  v_total_weight   numeric;
  v_avg_set_dur    numeric;
  v_avg_rest       numeric;
  v_per_week       numeric;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if period not in ('7d','30d','90d','all') then
    raise exception 'invalid period' using errcode = '22023';
  end if;

  if period = '7d' then
    v_start := v_end - interval '7 days';
  elsif period = '30d' then
    v_start := v_end - interval '30 days';
  elsif period = '90d' then
    v_start := v_end - interval '90 days';
  else
    select min(started_at) into v_start
      from public.workouts where user_id = v_uid;
    if v_start is null then
      v_start := v_end;
    end if;
  end if;

  select
    count(*),
    coalesce(sum(total_active_seconds), 0)::bigint,
    coalesce(sum(total_rest_seconds),   0)::bigint,
    coalesce(sum(total_reps),           0)::bigint
  into v_total_workouts, v_total_active, v_total_rest, v_total_reps
  from public.workouts
  where user_id = v_uid
    and started_at >= v_start
    and started_at <= v_end;

  select coalesce(sum(s.reps * s.weight_kg), 0)
    into v_total_weight
  from public.workout_sets s
  join public.workout_exercises we on we.id = s.workout_exercise_id
  join public.workouts w           on w.id  = we.workout_id
  where w.user_id   = v_uid
    and w.started_at >= v_start
    and w.started_at <= v_end
    and s.is_completed
    and not s.is_warmup;

  select
    avg(s.duration_seconds)   filter (where s.duration_seconds   is not null),
    avg(s.rest_after_seconds) filter (where s.rest_after_seconds is not null)
  into v_avg_set_dur, v_avg_rest
  from public.workout_sets s
  join public.workout_exercises we on we.id = s.workout_exercise_id
  join public.workouts w           on w.id  = we.workout_id
  where w.user_id   = v_uid
    and w.started_at >= v_start
    and w.started_at <= v_end
    and s.is_completed
    and not s.is_warmup;

  v_days     := greatest(1, extract(epoch from (v_end - v_start)) / 86400.0);
  v_per_week := v_total_workouts::numeric * 7.0 / v_days;

  return jsonb_build_object(
    'total_workouts',       v_total_workouts,
    'total_active_seconds', v_total_active::numeric,
    'total_rest_seconds',   v_total_rest::numeric,
    'total_reps',           v_total_reps::numeric,
    'total_weight_kg',      v_total_weight,
    'avg_set_duration',     v_avg_set_dur,
    'avg_rest_after',       v_avg_rest,
    'workouts_per_week',    v_per_week
  );
end;
$function$;
CREATE OR REPLACE FUNCTION public.progress_timeline(period text DEFAULT '30d'::text)
 RETURNS TABLE(day date, workouts integer, active_seconds integer, reps integer, weight_kg numeric)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid   uuid := auth.uid();
  v_start date;
  v_end   date := current_date;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if period not in ('7d','30d','90d','all') then
    raise exception 'invalid period' using errcode = '22023';
  end if;

  if period = '7d' then
    v_start := v_end - 6;
  elsif period = '30d' then
    v_start := v_end - 29;
  elsif period = '90d' then
    v_start := v_end - 89;
  else
    select coalesce(min(started_at)::date, v_end)
      into v_start
    from public.workouts where user_id = v_uid;
  end if;

  return query
  with days as (
    select d::date as day
    from generate_series(v_start, v_end, interval '1 day') d
  ),
  per_day as (
    select
      w.started_at::date                         as day,
      count(*)::int                              as workouts,
      coalesce(sum(w.total_active_seconds), 0)::int as active_seconds,
      coalesce(sum(w.total_reps),           0)::int as reps
    from public.workouts w
    where w.user_id = v_uid
      and w.started_at::date between v_start and v_end
    group by w.started_at::date
  ),
  weight_per_day as (
    select
      w.started_at::date                                 as day,
      coalesce(sum(s.reps * s.weight_kg), 0)::numeric    as weight_kg
    from public.workout_sets s
    join public.workout_exercises we on we.id = s.workout_exercise_id
    join public.workouts w           on w.id  = we.workout_id
    where w.user_id = v_uid
      and w.started_at::date between v_start and v_end
      and s.is_completed
      and not s.is_warmup
    group by w.started_at::date
  )
  select
    d.day,
    coalesce(p.workouts,        0)::int,
    coalesce(p.active_seconds,  0)::int,
    coalesce(p.reps,            0)::int,
    coalesce(wd.weight_kg,      0)::numeric
  from days d
  left join per_day        p  on p.day  = d.day
  left join weight_per_day wd on wd.day = d.day
  order by d.day asc;
end;
$function$;
CREATE OR REPLACE FUNCTION public.protect_instagram_verification()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
declare
  v_role text := coalesce(current_setting('request.jwt.claims', true)::jsonb ->> 'role', '');
begin
  -- service_role (edge function) y migraciones pueden escribir libremente
  if v_role = 'service_role' or session_user = 'postgres' then return new; end if;

  if tg_op = 'INSERT' then
    new.instagram_verified := false;
    new.instagram_user_id := null;
    new.instagram_linked_at := null;
  else
    -- El cliente nunca puede tocar estas columnas (se preservan los OLD)
    new.instagram_verified := old.instagram_verified;
    new.instagram_user_id := old.instagram_user_id;
    new.instagram_linked_at := old.instagram_linked_at;
    -- Cambiar/borrar el username degrada a no verificado (= desvinculación cliente)
    if new.instagram_username is distinct from old.instagram_username then
      new.instagram_verified := false;
      new.instagram_user_id := null;
      new.instagram_linked_at := null;
    end if;
  end if;
  return new;
end; $function$;
CREATE OR REPLACE FUNCTION public.publish_manual_post(caption text, photo_url text, p_community_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_caption text := nullif(trim(coalesce(caption, '')), '');
  v_photo   text := nullif(trim(coalesce(photo_url, '')), '');
  v_post_id uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;
  if v_caption is null and v_photo is null then
    raise exception 'el post requiere texto o foto' using errcode = '22023';
  end if;
  if v_caption is not null and char_length(v_caption) > 500 then
    raise exception 'el texto es demasiado largo (max 500 caracteres)' using errcode = '22023';
  end if;
  if p_community_id is not null and not public.is_active_member(p_community_id, v_uid) then
    raise exception 'debes ser miembro activo para publicar en esta comunidad' using errcode = '42501';
  end if;

  insert into public.posts (user_id, type, title, caption, photo_url, metadata, community_id)
  values (v_uid, 'manual', null, v_caption, v_photo, '{}'::jsonb, p_community_id)
  returning id into v_post_id;

  return v_post_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_pr(exercise_id text, p_title text, weight_kg numeric, reps integer, caption text, photo_url text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid      uuid := auth.uid();
  v_ex_name  text;
  v_title    text;
  v_subtitle text;
  v_post_id  uuid;
  v_caption  text := nullif(trim(coalesce(caption, '')), '');
  v_photo    text := nullif(trim(coalesce(photo_url, '')), '');
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  -- Validate user-supplied title
  v_title := nullif(trim(coalesce(p_title, '')), '');
  if v_title is null then
    raise exception 'title required' using errcode = '22023';
  end if;
  v_title := left(v_title, 80);

  if weight_kg is null or weight_kg <= 0 then
    raise exception 'invalid weight_kg' using errcode = '22023';
  end if;
  if reps is null or reps <= 0 then
    raise exception 'invalid reps' using errcode = '22023';
  end if;
  if v_caption is not null and char_length(v_caption) > 500 then
    raise exception 'caption too long' using errcode = '22023';
  end if;

  select name into v_ex_name from public.exercises where id = exercise_id;
  if v_ex_name is null then
    raise exception 'exercise not found' using errcode = 'P0002';
  end if;

  -- User title; keep auto-generated subtitle with the weight/reps metrics
  v_subtitle := trim(to_char(weight_kg, 'FM9999990.##')) || ' kg × ' || reps || ' reps';

  insert into public.posts (user_id, type, ref_id, title, subtitle, caption, photo_url, metadata)
  values (
    v_uid,
    'pr',
    null,
    v_title,
    v_subtitle,
    v_caption,
    v_photo,
    jsonb_build_object(
      'exercise_id', exercise_id,
      'weight_kg',   weight_kg,
      'reps',        reps
    )
  )
  returning id into v_post_id;

  return v_post_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_rank_up_auto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_optin      boolean;
  v_name       text;
  v_rank_label text;
begin
  if new.from_rank is null or new.from_rank = new.to_rank then
    return new;
  end if;

  select auto_publish_achievements, display_name
    into v_optin, v_name
  from public.profiles where id = new.user_id;

  if not coalesce(v_optin, false) then
    return new;
  end if;

  v_rank_label := initcap(new.to_rank);
  v_name := coalesce(v_name, 'Atleta');

  insert into public.posts (user_id, type, ref_id, title, subtitle, metadata)
  values (
    new.user_id,
    'rank_up',
    new.id,
    v_name || ' alcanzó ' || v_rank_label,
    '¡Dale sus felicitaciones!',
    jsonb_build_object(
      'from_rank',    new.from_rank,
      'to_rank',      new.to_rank,
      'reason',       new.reason,
      'display_name', v_name
    )
  );
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_streak(caption text DEFAULT NULL::text, photo_url text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_weeks   int;
  v_longest int;
  v_caption text := nullif(trim(coalesce(caption, '')), '');
  v_photo   text := nullif(trim(coalesce(photo_url, '')), '');
  v_post_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select current_weeks, longest_weeks
    into v_weeks, v_longest
  from public.streaks
  where user_id = v_uid;

  if v_weeks is null or v_weeks < 1 then
    raise exception 'no active streak to share' using errcode = 'P0003';
  end if;

  if v_caption is not null and char_length(v_caption) > 500 then
    raise exception 'caption too long' using errcode = '22023';
  end if;

  insert into public.posts (user_id, type, title, subtitle, caption, photo_url, metadata)
  values (
    v_uid,
    'streak',
    v_weeks || case when v_weeks = 1 then ' semana' else ' semanas' end || ' en racha',
    case
      when v_longest > v_weeks then 'Mejor racha: ' || v_longest || ' sem'
      when v_longest = v_weeks then '¡Mejor racha de todos los tiempos!'
      else null
    end,
    v_caption,
    v_photo,
    jsonb_build_object(
      'weeks',         v_weeks,
      'longest_weeks', v_longest
    )
  )
  returning id into v_post_id;

  return v_post_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_streak_milestone_auto()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_optin boolean;
begin
  if new.current_weeks is null or new.current_weeks <= 0 then
    return new;
  end if;
  if new.current_weeks = coalesce(old.current_weeks, 0) then
    return new;                       -- value didn't change
  end if;
  if new.current_weeks % 4 <> 0 then
    return new;                       -- not a milestone
  end if;

  select auto_publish_achievements into v_optin
    from public.profiles where id = new.user_id;
  if not coalesce(v_optin, false) then
    return new;
  end if;

  insert into public.posts (user_id, type, ref_id, title, subtitle, metadata)
  values (
    new.user_id,
    'streak',
    null,
    'Racha de ' || new.current_weeks || ' semanas',
    'Cumpliendo objetivo semanal sin parar',
    jsonb_build_object('weeks', new.current_weeks)
  );
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_workout(workout_id uuid, p_title text, caption text, photo_url text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid              uuid := auth.uid();
  v_owner            uuid;
  v_published        boolean;
  v_stored_duration  int;
  v_duration_seconds int;
  v_duration_min     int;
  v_started          timestamptz;
  v_created_at       timestamptz;
  v_ended            timestamptz;
  v_exercise_count   int := 0;
  v_working_sets     int := 0;
  v_total_reps       bigint := 0;
  v_volume_kg        numeric := 0;
  v_primary_muscle   text;
  v_muscle_groups    jsonb := '[]'::jsonb;
  v_exercises        jsonb := '[]'::jsonb;
  v_title            text;
  v_post_id          uuid;
  v_caption          text := nullif(trim(coalesce(caption, '')), '');
  v_photo            text := nullif(trim(coalesce(photo_url, '')), '');
  v_prs              jsonb := '[]'::jsonb;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_title := nullif(trim(coalesce(p_title, '')), '');
  if v_title is null then
    raise exception 'title required' using errcode = '22023';
  end if;
  v_title := left(v_title, 80);

  -- Serializa publicación con syncs/reintentos concurrentes del mismo workout.
  select
    w.user_id,
    w.is_published,
    w.duration_seconds,
    w.started_at,
    w.created_at,
    w.ended_at
    into
      v_owner,
      v_published,
      v_stored_duration,
      v_started,
      v_created_at,
      v_ended
  from public.workouts w
  where w.id = publish_workout.workout_id
  for update;

  if v_owner is null then
    raise exception 'workout not found' using errcode = 'P0002';
  end if;
  if v_owner <> v_uid then
    raise exception 'not owner of workout' using errcode = '42501';
  end if;
  if coalesce(v_published, false) then
    raise exception 'workout already published' using errcode = '23505';
  end if;
  if v_caption is not null and char_length(v_caption) > 500 then
    raise exception 'caption too long' using errcode = '22023';
  end if;

  v_duration_seconds := case
    when v_stored_duration is not null and v_stored_duration >= 0
      then v_stored_duration
    when v_ended is not null and v_ended >= v_started
      then floor(extract(epoch from (v_ended - v_started)))::int
    else null
  end;
  v_duration_min := case
    when v_duration_seconds is not null then v_duration_seconds / 60
    else null
  end;

  -- Una sola pasada produce resumen y detalle por ejercicio. Series warmup,
  -- pendientes o fuera de 1..999 reps / 0..1000 kg quedan fuera.
  with exercise_metrics as (
    select
      we.exercise_id,
      we.position,
      e.name,
      e.muscle_group,
      count(*)::int as working_set_count,
      sum(ws.reps)::bigint as total_reps,
      sum(ws.weight_kg * ws.reps)::numeric as volume_kg
    from public.workout_exercises we
    join public.workout_sets ws on ws.workout_exercise_id = we.id
    join public.exercises e on e.id = we.exercise_id
    where we.workout_id = publish_workout.workout_id
      and ws.is_completed = true
      and coalesce(ws.is_warmup, false) = false
      and ws.reps between 1 and 999
      and ws.weight_kg between 0 and 1000
    group by we.id, we.exercise_id, we.position, e.name, e.muscle_group
  ),
  muscle_metrics as (
    select
      em.muscle_group,
      sum(em.working_set_count)::bigint as working_set_count,
      min(em.position) as first_position
    from exercise_metrics em
    where nullif(trim(em.muscle_group), '') is not null
    group by em.muscle_group
  )
  select
    count(*)::int,
    coalesce(sum(em.working_set_count), 0)::int,
    coalesce(sum(em.total_reps), 0)::bigint,
    coalesce(sum(em.volume_kg), 0)::numeric,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'exercise_id', em.exercise_id,
          'name', em.name,
          'muscle_group', em.muscle_group,
          'working_set_count', em.working_set_count,
          'total_reps', em.total_reps,
          'volume_kg', em.volume_kg
        ) order by em.position, em.exercise_id
      ),
      '[]'::jsonb
    ),
    (
      select mm.muscle_group
      from muscle_metrics mm
      order by mm.working_set_count desc, mm.first_position, mm.muscle_group
      limit 1
    ),
    coalesce(
      (
        select jsonb_agg(
          mm.muscle_group
          order by mm.working_set_count desc, mm.first_position, mm.muscle_group
        )
        from muscle_metrics mm
      ),
      '[]'::jsonb
    )
    into
      v_exercise_count,
      v_working_sets,
      v_total_reps,
      v_volume_kg,
      v_exercises,
      v_primary_muscle,
      v_muscle_groups
  from exercise_metrics em;

  -- PRs usan baseline estrictamente anterior por orden total estable.
  select coalesce(jsonb_agg(pr_row order by exercise_id), '[]'::jsonb) into v_prs
  from (
    with workout_bests as (
      select
        we.exercise_id,
        e.name as exercise_name,
        max(ws.weight_kg) as max_weight,
        (
          array_agg(
            ws.reps
            order by
              ws.weight_kg desc nulls last,
              ws.reps desc,
              we.position,
              ws.set_index,
              we.id,
              ws.id
          )
        )[1] as reps_at_max
      from public.workout_exercises we
      join public.workout_sets ws on ws.workout_exercise_id = we.id
      join public.exercises e on e.id = we.exercise_id
      where we.workout_id = publish_workout.workout_id
        and ws.is_completed = true
        and coalesce(ws.is_warmup, false) = false
        and ws.reps between 1 and 999
        and ws.weight_kg > 0
        and ws.weight_kg <= 1000
      group by we.exercise_id, e.name
    ),
    historical_bests as (
      select
        we.exercise_id,
        max(ws.weight_kg) as max_weight
      from public.workout_exercises we
      join public.workout_sets ws on ws.workout_exercise_id = we.id
      join public.workouts w on w.id = we.workout_id
      where w.user_id = v_uid
        and (w.started_at, coalesce(w.created_at, w.started_at), w.id)
          < (v_started, coalesce(v_created_at, v_started), publish_workout.workout_id)
        and ws.is_completed = true
        and coalesce(ws.is_warmup, false) = false
        and ws.reps between 1 and 999
        and ws.weight_kg > 0
        and ws.weight_kg <= 1000
      group by we.exercise_id
    )
    select
      wb.exercise_id,
      jsonb_build_object(
        'exercise_id', wb.exercise_id,
        'exercise_name', wb.exercise_name,
        'weight_kg', wb.max_weight,
        'reps', wb.reps_at_max
      ) as pr_row
    from workout_bests wb
    left join historical_bests hb on hb.exercise_id = wb.exercise_id
    where wb.max_weight > coalesce(hb.max_weight, 0)
  ) prs;

  insert into public.posts (
    user_id,
    type,
    ref_id,
    title,
    subtitle,
    caption,
    photo_url,
    metadata
  )
  values (
    v_uid,
    'workout',
    publish_workout.workout_id,
    v_title,
    null,
    v_caption,
    v_photo,
    jsonb_build_object(
      -- Legacy
      'exercise_count', v_exercise_count,
      'duration_min', v_duration_min,
      'muscle_group', v_primary_muscle,
      'prs', v_prs,
      -- Contrato enriquecido
      'duration_seconds', v_duration_seconds,
      'working_set_count', v_working_sets,
      'total_reps', v_total_reps,
      'volume_kg', v_volume_kg,
      'muscle_groups', v_muscle_groups,
      'exercises', v_exercises
    )
  )
  returning id into v_post_id;

  -- Monotónico: publicación solo puede pasar de false a true.
  update public.workouts w
  set is_published = true
  where w.id = publish_workout.workout_id;

  return v_post_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.publish_workout_with_visibility(workout_id uuid, p_title text, caption text, photo_url text, p_visibility text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_visibility text;
  v_post_id uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  select coalesce(
    nullif(trim(p_visibility), ''),
    p.default_workout_visibility,
    'public'
  )
  into v_visibility
  from public.profiles p
  where p.id = v_uid;

  v_visibility := coalesce(v_visibility, 'public');
  if v_visibility not in ('public', 'followers', 'private') then
    raise exception 'invalid workout visibility' using errcode = '22023';
  end if;

  if v_visibility <> 'public'
     and nullif(trim(coalesce(photo_url, '')), '') is not null then
    raise exception 'restricted workout visibility does not support public photos'
      using errcode = '22023';
  end if;

  update public.workouts w
  set visibility = v_visibility
  where w.id = workout_id
    and w.user_id = v_uid;

  if not found then
    raise exception 'workout not found' using errcode = 'P0002';
  end if;

  v_post_id := public.publish_workout(
    workout_id,
    p_title,
    caption,
    photo_url
  );

  return v_post_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.recalc_weekly_ranks()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$;
comment on function public.recalc_weekly_ranks() is 'Job semanal de weekly_stats y streaks. Los puntos y rangos los calcula private.award_workout_points().';
CREATE OR REPLACE FUNCTION public.recompute_event_scores(p_user_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  UPDATE public.event_participants ep
  SET score = (
    SELECT count(*)
    FROM public.workouts w
    WHERE w.user_id    = p_user_id
      AND w.ended_at IS NOT NULL
      AND w.started_at >= e.starts_at
      AND w.started_at <  coalesce(e.ends_at, 'infinity'::timestamptz)
  )
  FROM public.events e
  WHERE ep.event_id = e.id
    AND ep.user_id  = p_user_id
    AND e.kind      = 'challenge';
end;
$function$;
CREATE OR REPLACE FUNCTION public.record_health_data_consent(consent_version text)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid     uuid := auth.uid();
  v_consent text;
  v_at      timestamptz := now();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  v_consent := private.consent_version(consent_version);

  update public.profiles
     set health_data_consent_at = v_at,
         health_data_consent_version = v_consent
   where id = v_uid;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;

  return v_at;
end;
$function$;
comment on function public.record_health_data_consent(text) is 'Registra el consentimiento explicito de datos de salud del usuario autenticado con marca temporal de servidor.';
CREATE OR REPLACE FUNCTION public.reject_member(p_id uuid, p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_id AND user_id = v_uid
      AND role IN ('owner','moderator') AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Solo owner o moderador puede rechazar solicitudes';
  END IF;

  DELETE FROM community_members
  WHERE community_id = p_id AND user_id = p_user AND status = 'pending';
END;
$function$;
CREATE OR REPLACE FUNCTION public.remove_member(p_id uuid, p_user uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid      uuid := auth.uid();
  v_my_role  text;
  v_tgt_role text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;

  SELECT role INTO v_my_role FROM community_members
  WHERE community_id = p_id AND user_id = v_uid AND status = 'active';
  IF v_my_role NOT IN ('owner','moderator') THEN
    RAISE EXCEPTION 'Solo owner o moderador puede eliminar miembros';
  END IF;

  SELECT role INTO v_tgt_role FROM community_members
  WHERE community_id = p_id AND user_id = p_user;
  IF v_tgt_role = 'owner' THEN
    RAISE EXCEPTION 'No se puede eliminar al owner';
  END IF;

  DELETE FROM community_members WHERE community_id = p_id AND user_id = p_user;
END;
$function$;
CREATE OR REPLACE FUNCTION public.report_content(p_target_type text, p_target_id uuid, p_reason text, p_details text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.search_users(query text, lim integer DEFAULT 20)
 RETURNS TABLE(id uuid, username text, display_name text, current_rank text, rank_points integer, followers_count integer, is_following boolean, instagram_username text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.set_league_opt_out(p_opt_out boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.set_member_role(p_id uuid, p_user uuid, p_role text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF p_role NOT IN ('moderator','member') THEN
    RAISE EXCEPTION 'Rol inválido. Usa ''moderator'' o ''member''';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_id AND user_id = v_uid AND role = 'owner' AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Solo el owner puede cambiar roles';
  END IF;
  IF p_user = v_uid THEN
    RAISE EXCEPTION 'No puedes cambiar tu propio rol de owner';
  END IF;

  UPDATE community_members
  SET role = p_role
  WHERE community_id = p_id AND user_id = p_user AND status = 'active';
END;
$function$;
CREATE OR REPLACE FUNCTION public.sync_profile_goals()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'UPDATE'
     and new.goal is distinct from old.goal
     and new.goals is not distinct from old.goals then
    new.goals := array[new.goal];
  end if;

  if new.goals is null or array_length(new.goals, 1) is null then
    new.goals := array[coalesce(new.goal, 'hypertrophy')];
  end if;

  new.goal := new.goals[1];
  return new;
end;
$function$;
CREATE OR REPLACE FUNCTION public.sync_workout_snapshot(p_workout_id uuid, p_snapshot jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_exercise record;
  v_group record;
  v_clean_exercises jsonb;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'snapshot must be an object' using errcode = '22023';
  end if;
  if jsonb_typeof(p_snapshot -> 'exercises') <> 'array' then
    raise exception 'exercises must be an array' using errcode = '22023';
  end if;

  for v_exercise in
    select value, ordinality::int as ordinal
    from jsonb_array_elements(p_snapshot -> 'exercises') with ordinality
  loop
    if jsonb_typeof(v_exercise.value) <> 'object' then
      raise exception 'each exercise must be an object' using errcode = '22023';
    end if;

    if exists (
      select 1
      from jsonb_object_keys(v_exercise.value) as keys(key)
      where key <> all (
        array[
          'exercise_id',
          'superset_group_id',
          'group_rest_enabled',
          'sets'
        ]
      )
    ) then
      raise exception 'exercise contains unsupported fields' using errcode = '22023';
    end if;

    if v_exercise.value ? 'superset_group_id'
       and jsonb_typeof(v_exercise.value -> 'superset_group_id') <> 'null' then
      if jsonb_typeof(v_exercise.value -> 'superset_group_id') <> 'string'
         or not pg_input_is_valid(
           v_exercise.value ->> 'superset_group_id',
           'uuid'
         ) then
        raise exception 'superset_group_id must be a UUID string or null'
          using errcode = '22023';
      end if;
    end if;

    if v_exercise.value ? 'group_rest_enabled'
       and jsonb_typeof(v_exercise.value -> 'group_rest_enabled') <> 'boolean' then
      raise exception 'group_rest_enabled must be a boolean'
        using errcode = '22023';
    end if;

    if (
      not (v_exercise.value ? 'superset_group_id')
      or jsonb_typeof(v_exercise.value -> 'superset_group_id') = 'null'
    ) and coalesce(
      (v_exercise.value ->> 'group_rest_enabled')::boolean,
      false
    ) then
      raise exception 'group_rest_enabled requires superset_group_id'
        using errcode = '22023';
    end if;
  end loop;

  -- Grupo válido: 2-4 miembros contiguos y un solo modo de descanso.
  for v_group in
    select
      value ->> 'superset_group_id' as group_id,
      count(*)::int as member_count,
      min(ordinality)::int as first_ordinal,
      max(ordinality)::int as last_ordinal,
      count(
        distinct coalesce(
          (value ->> 'group_rest_enabled')::boolean,
          false
        )
      )::int as rest_modes
    from jsonb_array_elements(p_snapshot -> 'exercises') with ordinality
    where value ? 'superset_group_id'
      and jsonb_typeof(value -> 'superset_group_id') <> 'null'
    group by value ->> 'superset_group_id'
  loop
    if v_group.member_count < 2 or v_group.member_count > 4 then
      raise exception 'superset groups must contain between 2 and 4 exercises'
        using errcode = '22023';
    end if;
    if v_group.last_ordinal - v_group.first_ordinal + 1 <> v_group.member_count then
      raise exception 'superset group members must be contiguous'
        using errcode = '22023';
    end if;
    if v_group.rest_modes <> 1 then
      raise exception 'superset group members must share group_rest_enabled'
        using errcode = '22023';
    end if;
  end loop;

  -- La v1 conserva toda validación previa y ejecuta el rebuild bajo un mismo
  -- advisory transaction lock. Solo se eliminan los dos campos que no conocía.
  select coalesce(
    jsonb_agg(
      value - 'superset_group_id' - 'group_rest_enabled'
      order by ordinality
    ),
    '[]'::jsonb
  )
  into v_clean_exercises
  from jsonb_array_elements(p_snapshot -> 'exercises') with ordinality;

  perform public.sync_workout_snapshot_v1(
    p_workout_id,
    jsonb_set(p_snapshot, '{exercises}', v_clean_exercises, false)
  );

  -- La posición es determinista en v1: ordinality - 1.
  update public.workout_exercises we
  set
    superset_group_id = case
      when jsonb_typeof(src.value -> 'superset_group_id') = 'string'
        then (src.value ->> 'superset_group_id')::uuid
      else null
    end,
    group_rest_enabled = coalesce(
      (src.value ->> 'group_rest_enabled')::boolean,
      false
    )
  from (
    select value, (ordinality - 1)::int as position
    from jsonb_array_elements(p_snapshot -> 'exercises') with ordinality
  ) src
  where we.workout_id = p_workout_id
    and we.position = src.position;
end;
$function$;
CREATE OR REPLACE FUNCTION public.sync_workout_snapshot_v1(p_workout_id uuid, p_snapshot jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid                  uuid := auth.uid();
  v_existing_owner       uuid;
  v_started_at           timestamptz;
  v_ended_at             timestamptz;
  v_duration_seconds     int;
  v_total_reps           int;
  v_total_rest_seconds   int;
  v_total_active_seconds int;
  v_feeling              text;
  v_is_published         boolean;
  v_number               numeric;
  v_exercise             record;
  v_set                  record;
  v_exercise_id          text;
  v_workout_exercise_id  uuid;
  v_reps                  int;
  v_weight_kg             numeric(6,2);
  v_rpe                   numeric(3,1);
  v_is_warmup             boolean;
  v_is_completed          boolean;
  v_set_duration          int;
  v_rest_after            int;
  v_set_count             int := 0;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  if p_workout_id is null then
    raise exception 'workout id is required' using errcode = '22023';
  end if;

  if p_snapshot is null or jsonb_typeof(p_snapshot) <> 'object' then
    raise exception 'snapshot must be an object' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_object_keys(p_snapshot) as keys(key)
    where key <> all (array[
      'started_at', 'ended_at', 'duration_seconds', 'total_reps',
      'total_rest_seconds', 'total_active_seconds', 'feeling',
      'is_published', 'exercises'
    ])
  ) then
    raise exception 'snapshot contains unsupported fields' using errcode = '22023';
  end if;

  if jsonb_typeof(p_snapshot -> 'started_at') <> 'string' then
    raise exception 'started_at must be an ISO timestamp' using errcode = '22023';
  end if;
  v_started_at := (p_snapshot ->> 'started_at')::timestamptz;
  if not isfinite(v_started_at) then
    raise exception 'started_at must be finite' using errcode = '22023';
  end if;

  if p_snapshot ? 'ended_at' and jsonb_typeof(p_snapshot -> 'ended_at') <> 'null' then
    if jsonb_typeof(p_snapshot -> 'ended_at') <> 'string' then
      raise exception 'ended_at must be an ISO timestamp or null' using errcode = '22023';
    end if;
    v_ended_at := (p_snapshot ->> 'ended_at')::timestamptz;
    if not isfinite(v_ended_at) or v_ended_at < v_started_at then
      raise exception 'ended_at must be finite and not precede started_at' using errcode = '22023';
    end if;
  else
    v_ended_at := null;
  end if;

  if p_snapshot ? 'duration_seconds'
     and jsonb_typeof(p_snapshot -> 'duration_seconds') <> 'null' then
    if jsonb_typeof(p_snapshot -> 'duration_seconds') <> 'number' then
      raise exception 'duration_seconds must be a non-negative integer or null' using errcode = '22023';
    end if;
    v_number := (p_snapshot ->> 'duration_seconds')::numeric;
    if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
      raise exception 'duration_seconds must be a non-negative integer or null' using errcode = '22023';
    end if;
    v_duration_seconds := v_number::int;
  else
    v_duration_seconds := null;
  end if;

  if jsonb_typeof(p_snapshot -> 'total_reps') <> 'number' then
    raise exception 'total_reps must be a non-negative integer' using errcode = '22023';
  end if;
  v_number := (p_snapshot ->> 'total_reps')::numeric;
  if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
    raise exception 'total_reps must be a non-negative integer' using errcode = '22023';
  end if;
  v_total_reps := v_number::int;

  if jsonb_typeof(p_snapshot -> 'total_rest_seconds') <> 'number' then
    raise exception 'total_rest_seconds must be a non-negative integer' using errcode = '22023';
  end if;
  v_number := (p_snapshot ->> 'total_rest_seconds')::numeric;
  if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
    raise exception 'total_rest_seconds must be a non-negative integer' using errcode = '22023';
  end if;
  v_total_rest_seconds := v_number::int;

  if jsonb_typeof(p_snapshot -> 'total_active_seconds') <> 'number' then
    raise exception 'total_active_seconds must be a non-negative integer' using errcode = '22023';
  end if;
  v_number := (p_snapshot ->> 'total_active_seconds')::numeric;
  if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
    raise exception 'total_active_seconds must be a non-negative integer' using errcode = '22023';
  end if;
  v_total_active_seconds := v_number::int;

  if p_snapshot ? 'feeling' and jsonb_typeof(p_snapshot -> 'feeling') <> 'null' then
    if jsonb_typeof(p_snapshot -> 'feeling') <> 'string' then
      raise exception 'feeling must be a supported value or null' using errcode = '22023';
    end if;
    v_feeling := p_snapshot ->> 'feeling';
    if v_feeling <> all (array['great', 'good', 'tired', 'bad']) then
      raise exception 'feeling must be a supported value or null' using errcode = '22023';
    end if;
  else
    v_feeling := null;
  end if;

  if jsonb_typeof(p_snapshot -> 'is_published') <> 'boolean' then
    raise exception 'is_published must be a boolean' using errcode = '22023';
  end if;
  v_is_published := (p_snapshot ->> 'is_published')::boolean;

  if jsonb_typeof(p_snapshot -> 'exercises') <> 'array' then
    raise exception 'exercises must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_snapshot -> 'exercises') > 200 then
    raise exception 'snapshot has too many exercises' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_workout_id::text, 0));

  select user_id into v_existing_owner
  from public.workouts
  where id = p_workout_id;

  if v_existing_owner is not null and v_existing_owner <> v_uid then
    raise exception 'workout belongs to another user' using errcode = '42501';
  end if;

  insert into public.workouts (
    id, user_id, routine_day_id, started_at, ended_at, duration_seconds,
    total_reps, total_rest_seconds, total_active_seconds, feeling, is_published
  )
  values (
    p_workout_id, v_uid, null, v_started_at, v_ended_at, v_duration_seconds,
    v_total_reps, v_total_rest_seconds, v_total_active_seconds, v_feeling, v_is_published
  )
  on conflict (id) do update
  set routine_day_id = excluded.routine_day_id,
      started_at = excluded.started_at,
      ended_at = excluded.ended_at,
      duration_seconds = excluded.duration_seconds,
      total_reps = excluded.total_reps,
      total_rest_seconds = excluded.total_rest_seconds,
      total_active_seconds = excluded.total_active_seconds,
      feeling = excluded.feeling,
      is_published = coalesce(public.workouts.is_published, false) or excluded.is_published;

  delete from public.workout_exercises where workout_id = p_workout_id;

  for v_exercise in
    select value, (ordinality - 1)::int as position
    from jsonb_array_elements(p_snapshot -> 'exercises') with ordinality
  loop
    if jsonb_typeof(v_exercise.value) <> 'object' then
      raise exception 'each exercise must be an object' using errcode = '22023';
    end if;
    if exists (
      select 1 from jsonb_object_keys(v_exercise.value) as keys(key)
      where key <> all (array['exercise_id', 'sets'])
    ) then
      raise exception 'exercise contains unsupported fields' using errcode = '22023';
    end if;
    if jsonb_typeof(v_exercise.value -> 'exercise_id') <> 'string' then
      raise exception 'exercise_id must be a string' using errcode = '22023';
    end if;
    v_exercise_id := v_exercise.value ->> 'exercise_id';
    if length(v_exercise_id) = 0 or length(v_exercise_id) > 200 then
      raise exception 'exercise_id has invalid length' using errcode = '22023';
    end if;
    if jsonb_typeof(v_exercise.value -> 'sets') <> 'array' then
      raise exception 'exercise sets must be an array' using errcode = '22023';
    end if;
    if jsonb_array_length(v_exercise.value -> 'sets') > 100 then
      raise exception 'exercise has too many sets' using errcode = '22023';
    end if;

    insert into public.workout_exercises (workout_id, exercise_id, position)
    values (p_workout_id, v_exercise_id, v_exercise.position)
    returning id into v_workout_exercise_id;

    for v_set in
      select value, (ordinality - 1)::int as set_index
      from jsonb_array_elements(v_exercise.value -> 'sets') with ordinality
    loop
      v_set_count := v_set_count + 1;
      if v_set_count > 5000 then
        raise exception 'snapshot has too many sets' using errcode = '22023';
      end if;
      if jsonb_typeof(v_set.value) <> 'object' then
        raise exception 'each set must be an object' using errcode = '22023';
      end if;
      if exists (
        select 1 from jsonb_object_keys(v_set.value) as keys(key)
        where key <> all (array[
          'reps', 'weight_kg', 'rpe', 'is_warmup', 'is_completed',
          'duration_seconds', 'rest_after_seconds'
        ])
      ) then
        raise exception 'set contains unsupported fields' using errcode = '22023';
      end if;

      if jsonb_typeof(v_set.value -> 'is_completed') <> 'boolean'
         or jsonb_typeof(v_set.value -> 'is_warmup') <> 'boolean' then
        raise exception 'set completion flags must be booleans' using errcode = '22023';
      end if;
      v_is_completed := (v_set.value ->> 'is_completed')::boolean;
      v_is_warmup := (v_set.value ->> 'is_warmup')::boolean;

      if jsonb_typeof(v_set.value -> 'reps') <> 'number' then
        raise exception 'set reps must be an integer between 0 and 999' using errcode = '22023';
      end if;
      v_number := (v_set.value ->> 'reps')::numeric;
      if v_number <> trunc(v_number)
         or v_number < (case when v_is_completed then 1 else 0 end)
         or v_number > 999 then
        raise exception 'set reps are outside the supported range' using errcode = '22023';
      end if;
      v_reps := v_number::int;

      if jsonb_typeof(v_set.value -> 'weight_kg') <> 'number' then
        raise exception 'weight_kg must be a number between 0 and 1000' using errcode = '22023';
      end if;
      v_number := (v_set.value ->> 'weight_kg')::numeric;
      if v_number < 0 or v_number > 1000 then
        raise exception 'weight_kg is outside the supported range' using errcode = '22023';
      end if;
      v_weight_kg := v_number::numeric(6,2);

      if v_set.value ? 'rpe' and jsonb_typeof(v_set.value -> 'rpe') <> 'null' then
        if jsonb_typeof(v_set.value -> 'rpe') <> 'number' then
          raise exception 'rpe must be a number between 0 and 10 or null' using errcode = '22023';
        end if;
        v_number := (v_set.value ->> 'rpe')::numeric;
        if v_number < 0 or v_number > 10 then
          raise exception 'rpe is outside the supported range' using errcode = '22023';
        end if;
        v_rpe := v_number::numeric(3,1);
      else
        v_rpe := null;
      end if;

      if v_set.value ? 'duration_seconds'
         and jsonb_typeof(v_set.value -> 'duration_seconds') <> 'null' then
        if jsonb_typeof(v_set.value -> 'duration_seconds') <> 'number' then
          raise exception 'set duration_seconds must be a non-negative integer or null' using errcode = '22023';
        end if;
        v_number := (v_set.value ->> 'duration_seconds')::numeric;
        if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
          raise exception 'set duration_seconds must be a non-negative integer or null' using errcode = '22023';
        end if;
        v_set_duration := v_number::int;
      else
        v_set_duration := null;
      end if;

      if v_set.value ? 'rest_after_seconds'
         and jsonb_typeof(v_set.value -> 'rest_after_seconds') <> 'null' then
        if jsonb_typeof(v_set.value -> 'rest_after_seconds') <> 'number' then
          raise exception 'rest_after_seconds must be a non-negative integer or null' using errcode = '22023';
        end if;
        v_number := (v_set.value ->> 'rest_after_seconds')::numeric;
        if v_number <> trunc(v_number) or v_number < 0 or v_number > 2147483647 then
          raise exception 'rest_after_seconds must be a non-negative integer or null' using errcode = '22023';
        end if;
        v_rest_after := v_number::int;
      else
        v_rest_after := null;
      end if;

      insert into public.workout_sets (
        workout_exercise_id, set_index, reps, weight_kg, rpe,
        is_warmup, is_completed, duration_seconds, rest_after_seconds
      ) values (
        v_workout_exercise_id, v_set.set_index, v_reps, v_weight_kg, v_rpe,
        v_is_warmup, v_is_completed, v_set_duration, v_rest_after
      );
    end loop;
  end loop;
end;
$function$;
CREATE OR REPLACE FUNCTION public.toggle_reaction(post_id uuid, reaction text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
  v_removed boolean;
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if reaction not in ('props', 'respect', 'fire', 'muscle', 'heart') then
    raise exception 'invalid reaction' using errcode = '22023';
  end if;
  if not private.can_view_post(toggle_reaction.post_id) then
    raise exception 'post not found' using errcode = 'P0002';
  end if;

  delete from public.post_reactions r
  where r.post_id = toggle_reaction.post_id
    and r.user_id = v_uid
    and r.type = reaction
  returning true into v_removed;

  if coalesce(v_removed, false) then
    return false;
  end if;

  insert into public.post_reactions (post_id, user_id, type)
  values (toggle_reaction.post_id, v_uid, reaction)
  on conflict do nothing;

  return true;
end;
$function$;
CREATE OR REPLACE FUNCTION public.unblock_user(p_target_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public'
AS $function$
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
$function$;
CREATE OR REPLACE FUNCTION public.unfollow_user(target uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from public.follows
   where follower_id = v_uid and following_id = target;
end;
$function$;
CREATE OR REPLACE FUNCTION public.unread_notifications_count()
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select count(*)::int
  from public.notifications
  where recipient_id = auth.uid()
    and read_at is null;
$function$;
CREATE OR REPLACE FUNCTION public.update_community(p_id uuid, p_name text DEFAULT NULL::text, p_description text DEFAULT NULL::text, p_cover_url text DEFAULT NULL::text, p_is_private boolean DEFAULT NULL::boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'No autorizado';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM community_members
    WHERE community_id = p_id
      AND user_id = v_uid
      AND role IN ('owner','moderator')
      AND status = 'active'
  ) THEN
    RAISE EXCEPTION 'Solo el owner o moderador puede editar esta comunidad';
  END IF;
  IF p_name IS NOT NULL AND (char_length(trim(p_name)) < 3 OR char_length(trim(p_name)) > 50) THEN
    RAISE EXCEPTION 'El nombre debe tener entre 3 y 50 caracteres';
  END IF;

  UPDATE communities SET
    name        = COALESCE(p_name,        name),
    description = COALESCE(p_description, description),
    cover_url   = COALESCE(p_cover_url,   cover_url),
    is_private  = COALESCE(p_is_private,  is_private)
  WHERE id = p_id;
END;
$function$;
CREATE OR REPLACE FUNCTION public.update_event(p_event_id uuid, p_title text, p_description text DEFAULT NULL::text, p_cover_url text DEFAULT NULL::text, p_location text DEFAULT NULL::text, p_metric text DEFAULT NULL::text, p_starts_at timestamp with time zone DEFAULT NULL::timestamp with time zone, p_ends_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid       uuid := auth.uid();
  v_creator   uuid;
begin
  if v_uid is null then
    raise exception 'no autenticado' using errcode = '28000';
  end if;

  select creator_id into v_creator
  from public.events
  where id = p_event_id;

  if not found then
    raise exception 'evento no encontrado' using errcode = 'P0002';
  end if;

  if v_creator <> v_uid then
    raise exception 'solo el creador puede editar este evento' using errcode = '42501';
  end if;

  -- Validaciones de longitud (mismas que create_event)
  if char_length(p_title) < 1 or char_length(p_title) > 120 then
    raise exception 'el título debe tener entre 1 y 120 caracteres' using errcode = '22023';
  end if;
  if p_description is not null and char_length(p_description) > 1000 then
    raise exception 'la descripción no puede superar 1000 caracteres' using errcode = '22023';
  end if;

  update public.events
  set
    title       = p_title,
    description = p_description,
    cover_url   = p_cover_url,
    location    = p_location,
    metric      = p_metric,
    starts_at   = coalesce(p_starts_at, starts_at),
    ends_at     = p_ends_at
  where id = p_event_id;
end;
$function$;
CREATE OR REPLACE FUNCTION public.withdraw_health_data_consent()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;

  delete from public.body_measurements where user_id = v_uid;

  update public.profiles
     set weight_kg = null,
         height_cm = null,
         sex = null,
         health_data_consent_at = null,
         health_data_consent_version = null
   where id = v_uid;

  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end;
$function$;
comment on function public.withdraw_health_data_consent() is 'RGPD art. 7.3: retira el consentimiento de datos de salud y borra peso, altura, sexo y mediciones corporales del usuario autenticado.';
alter table public.blocks add constraint blocks_pkey PRIMARY KEY (blocker_id, blocked_id);
alter table public.body_measurements add constraint body_measurements_pkey PRIMARY KEY (id);
alter table public.communities add constraint communities_pkey PRIMARY KEY (id);
alter table public.community_members add constraint community_members_pkey PRIMARY KEY (community_id, user_id);
alter table public.event_comments add constraint event_comments_pkey PRIMARY KEY (id);
alter table public.event_participants add constraint event_participants_pkey PRIMARY KEY (event_id, user_id);
alter table public.events add constraint events_pkey PRIMARY KEY (id);
alter table public.exercises add constraint exercises_pkey PRIMARY KEY (id);
alter table public.follows add constraint follows_pkey PRIMARY KEY (follower_id, following_id);
alter table public.league_groups add constraint league_groups_pkey PRIMARY KEY (id);
alter table public.league_members add constraint league_members_pkey PRIMARY KEY (user_id, week_start);
alter table public.notifications add constraint notifications_pkey PRIMARY KEY (id);
alter table public.post_comments add constraint post_comments_pkey PRIMARY KEY (id);
alter table public.post_reactions add constraint post_reactions_pkey PRIMARY KEY (post_id, user_id, type);
alter table public.posts add constraint posts_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_pkey PRIMARY KEY (id);
alter table public.rank_history add constraint rank_history_pkey PRIMARY KEY (id);
alter table public.rank_point_awards add constraint rank_point_awards_pkey PRIMARY KEY (user_id, kind, period_start);
alter table public.reports add constraint reports_pkey PRIMARY KEY (id);
alter table public.routine_day_exercises add constraint routine_day_exercises_pkey PRIMARY KEY (id);
alter table public.routine_days add constraint routine_days_pkey PRIMARY KEY (id);
alter table public.routines add constraint routines_pkey PRIMARY KEY (id);
alter table public.streaks add constraint streaks_pkey PRIMARY KEY (user_id);
alter table public.weekly_stats add constraint weekly_stats_pkey PRIMARY KEY (user_id, iso_year, iso_week);
alter table public.workout_exercises add constraint workout_exercises_pkey PRIMARY KEY (id);
alter table public.workout_photos add constraint workout_photos_pkey PRIMARY KEY (id);
alter table public.workout_sets add constraint workout_sets_pkey PRIMARY KEY (id);
alter table public.workouts add constraint workouts_pkey PRIMARY KEY (id);
alter table public.profiles add constraint profiles_username_key UNIQUE (username);
alter table public.reports add constraint reports_reporter_id_target_type_target_id_key UNIQUE (reporter_id, target_type, target_id);
alter table public.blocks add constraint blocks_check CHECK ((blocker_id <> blocked_id));
alter table public.body_measurements add constraint body_measurements_body_fat_pct_check CHECK (((body_fat_pct >= (1)::numeric) AND (body_fat_pct <= (70)::numeric)));
alter table public.body_measurements add constraint body_measurements_muscle_pct_check CHECK (((muscle_pct >= (1)::numeric) AND (muscle_pct <= (80)::numeric)));
alter table public.body_measurements add constraint body_measurements_notes_check CHECK (((notes IS NULL) OR (length(notes) <= 280)));
alter table public.body_measurements add constraint body_measurements_water_pct_check CHECK (((water_pct >= (20)::numeric) AND (water_pct <= (90)::numeric)));
alter table public.body_measurements add constraint body_measurements_weight_kg_check CHECK (((weight_kg >= (20)::numeric) AND (weight_kg <= (400)::numeric)));
alter table public.communities add constraint communities_description_check CHECK ((char_length(description) <= 500));
alter table public.communities add constraint communities_name_check CHECK (((char_length(name) >= 3) AND (char_length(name) <= 50)));
alter table public.community_members add constraint community_members_role_check CHECK ((role = ANY (ARRAY['owner'::text, 'moderator'::text, 'member'::text])));
alter table public.community_members add constraint community_members_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text])));
alter table public.event_comments add constraint event_comments_body_check CHECK (((char_length(body) >= 1) AND (char_length(body) <= 500)));
alter table public.events add constraint events_check CHECK (((ends_at IS NULL) OR (ends_at >= starts_at)));
alter table public.events add constraint events_description_check CHECK (((description IS NULL) OR (char_length(description) <= 1000)));
alter table public.events add constraint events_kind_check CHECK ((kind = ANY (ARRAY['challenge'::text, 'meetup'::text])));
alter table public.events add constraint events_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 120)));
alter table public.follows add constraint follows_check CHECK ((follower_id <> following_id));
alter table public.league_groups add constraint league_groups_rank_check CHECK ((rank = ANY (ARRAY['rookie'::text, 'bronze'::text, 'silver'::text, 'gold'::text, 'platinum'::text, 'diamond'::text, 'elite'::text, 'titan'::text, 'olympus'::text])));
alter table public.league_groups add constraint league_groups_week_start_check CHECK ((EXTRACT(isodow FROM week_start) = (1)::numeric));
alter table public.league_members add constraint league_members_bonus_points_check CHECK ((bonus_points >= 0));
alter table public.league_members add constraint league_members_final_position_check CHECK ((final_position >= 1));
alter table public.notifications add constraint notifications_type_check CHECK ((type = ANY (ARRAY['reaction'::text, 'comment'::text, 'follow'::text, 'event'::text, 'community'::text])));
alter table public.post_comments add constraint post_comments_body_check CHECK (((length(TRIM(BOTH FROM body)) >= 1) AND (length(TRIM(BOTH FROM body)) <= 500)));
alter table public.post_reactions add constraint post_reactions_type_check CHECK ((type = ANY (ARRAY['props'::text, 'respect'::text, 'fire'::text, 'muscle'::text, 'heart'::text])));
alter table public.posts add constraint posts_caption_len_check CHECK (((caption IS NULL) OR (char_length(caption) <= 500)));
alter table public.posts add constraint posts_type_check CHECK ((type = ANY (ARRAY['workout'::text, 'pr'::text, 'rank_up'::text, 'streak'::text, 'achievement'::text, 'manual'::text])));
alter table public.profiles add constraint profiles_birth_date_range CHECK (((birth_date IS NULL) OR ((birth_date >= '1900-01-01'::date) AND (birth_date <= '2100-01-01'::date))));
alter table public.profiles add constraint profiles_default_workout_visibility_check CHECK ((default_workout_visibility = ANY (ARRAY['public'::text, 'followers'::text, 'private'::text])));
alter table public.profiles add constraint profiles_experience_level_check CHECK ((experience_level = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text])));
alter table public.profiles add constraint profiles_goal_check CHECK ((goal = ANY (ARRAY['strength'::text, 'hypertrophy'::text, 'fat_loss'::text, 'general'::text])));
alter table public.profiles add constraint profiles_goals_valid CHECK ((((array_length(goals, 1) >= 1) AND (array_length(goals, 1) <= 4)) AND (goals <@ ARRAY['strength'::text, 'hypertrophy'::text, 'fat_loss'::text, 'general'::text])));
alter table public.profiles add constraint profiles_health_consent_pair CHECK ((((health_data_consent_at IS NULL) AND (health_data_consent_version IS NULL)) OR ((health_data_consent_at IS NOT NULL) AND (health_data_consent_version IS NOT NULL))));
alter table public.profiles add constraint profiles_instagram_username_check CHECK ((instagram_username ~ '^[A-Za-z0-9._]{1,30}$'::text));
alter table public.profiles add constraint profiles_sex_check CHECK ((sex = ANY (ARRAY['male'::text, 'female'::text])));
alter table public.profiles add constraint profiles_unit_preference_check CHECK ((unit_preference = ANY (ARRAY['kg'::text, 'lb'::text])));
alter table public.profiles add constraint profiles_username_format CHECK ((username ~ '^[a-z0-9_]{3,20}$'::text));
alter table public.profiles add constraint profiles_weekly_goal_days_check CHECK (((weekly_goal_days >= 1) AND (weekly_goal_days <= 7)));
alter table public.rank_point_awards add constraint rank_point_awards_kind_check CHECK ((kind = ANY (ARRAY['training_day'::text, 'weekly_goal'::text, 'league_podium'::text])));
alter table public.rank_point_awards add constraint rank_point_awards_points_check CHECK ((points > 0));
alter table public.reports add constraint reports_details_check CHECK (((details IS NULL) OR (char_length(details) <= 1000)));
alter table public.reports add constraint reports_reason_check CHECK ((reason = ANY (ARRAY['spam'::text, 'harassment'::text, 'sexual_content'::text, 'violence'::text, 'impersonation'::text, 'other'::text])));
alter table public.reports add constraint reports_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'reviewed'::text, 'dismissed'::text])));
alter table public.reports add constraint reports_target_type_check CHECK ((target_type = ANY (ARRAY['post'::text, 'comment'::text, 'user'::text])));
alter table public.routine_days add constraint routine_days_weekday_check CHECK (((weekday >= 0) AND (weekday <= 6)));
alter table public.workout_sets add constraint workout_sets_completed_reps_positive CHECK (((NOT is_completed) OR (reps > 0)));
alter table public.workout_sets add constraint workout_sets_weight_nonnegative CHECK ((weight_kg >= (0)::numeric));
alter table public.workouts add constraint workouts_feeling_check CHECK ((feeling = ANY (ARRAY['great'::text, 'good'::text, 'tired'::text, 'bad'::text])));
alter table public.workouts add constraint workouts_visibility_check CHECK ((visibility = ANY (ARRAY['public'::text, 'followers'::text, 'private'::text])));
alter table public.blocks add constraint blocks_blocked_id_fkey FOREIGN KEY (blocked_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.blocks add constraint blocks_blocker_id_fkey FOREIGN KEY (blocker_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.body_measurements add constraint body_measurements_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.communities add constraint communities_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.community_members add constraint community_members_community_id_fkey FOREIGN KEY (community_id) REFERENCES public.communities(id) ON DELETE CASCADE;
alter table public.community_members add constraint community_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.event_comments add constraint event_comments_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;
alter table public.event_comments add constraint event_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.event_participants add constraint event_participants_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;
alter table public.event_participants add constraint event_participants_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.events add constraint events_community_id_fkey FOREIGN KEY (community_id) REFERENCES public.communities(id) ON DELETE CASCADE;
alter table public.events add constraint events_creator_id_fkey FOREIGN KEY (creator_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.exercises add constraint exercises_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id);
alter table public.follows add constraint follows_follower_id_fkey FOREIGN KEY (follower_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.follows add constraint follows_following_id_fkey FOREIGN KEY (following_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.league_members add constraint league_members_league_id_fkey FOREIGN KEY (league_id) REFERENCES public.league_groups(id) ON DELETE CASCADE;
alter table public.league_members add constraint league_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.notifications add constraint notifications_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.notifications add constraint notifications_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.events(id) ON DELETE CASCADE;
alter table public.notifications add constraint notifications_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;
alter table public.notifications add constraint notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.post_comments add constraint post_comments_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;
alter table public.post_comments add constraint post_comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.post_reactions add constraint post_reactions_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.posts(id) ON DELETE CASCADE;
alter table public.post_reactions add constraint post_reactions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.posts add constraint posts_community_id_fkey FOREIGN KEY (community_id) REFERENCES public.communities(id) ON DELETE CASCADE;
alter table public.posts add constraint posts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.profiles add constraint profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.rank_history add constraint rank_history_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.rank_point_awards add constraint rank_point_awards_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.reports add constraint reports_reporter_id_fkey FOREIGN KEY (reporter_id) REFERENCES auth.users(id) ON DELETE CASCADE;
alter table public.reports add constraint reports_target_user_id_fkey FOREIGN KEY (target_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;
alter table public.routine_day_exercises add constraint routine_day_exercises_exercise_id_fkey FOREIGN KEY (exercise_id) REFERENCES public.exercises(id);
alter table public.routine_day_exercises add constraint routine_day_exercises_routine_day_id_fkey FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE CASCADE;
alter table public.routine_days add constraint routine_days_routine_id_fkey FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE CASCADE;
alter table public.routines add constraint routines_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.streaks add constraint streaks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.weekly_stats add constraint weekly_stats_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;
alter table public.workout_exercises add constraint workout_exercises_exercise_id_fkey FOREIGN KEY (exercise_id) REFERENCES public.exercises(id);
alter table public.workout_exercises add constraint workout_exercises_workout_id_fkey FOREIGN KEY (workout_id) REFERENCES public.workouts(id) ON DELETE CASCADE;
alter table public.workout_photos add constraint workout_photos_workout_id_fkey FOREIGN KEY (workout_id) REFERENCES public.workouts(id) ON DELETE CASCADE;
alter table public.workout_sets add constraint workout_sets_workout_exercise_id_fkey FOREIGN KEY (workout_exercise_id) REFERENCES public.workout_exercises(id) ON DELETE CASCADE;
alter table public.workouts add constraint workouts_routine_day_id_fkey FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE SET NULL;
alter table public.workouts add constraint workouts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX blocks_blocked_idx ON public.blocks USING btree (blocked_id);
CREATE UNIQUE INDEX body_measurements_user_day_uidx ON public.body_measurements USING btree (user_id, measured_on);
CREATE INDEX body_measurements_user_recorded_idx ON public.body_measurements USING btree (user_id, recorded_at DESC);
CREATE INDEX idx_community_members_user ON public.community_members USING btree (user_id);
CREATE INDEX idx_event_comments_event_created ON public.event_comments USING btree (event_id, created_at);
CREATE INDEX event_participants_user_idx ON public.event_participants USING btree (user_id);
CREATE INDEX events_creator_idx ON public.events USING btree (creator_id);
CREATE INDEX events_kind_idx ON public.events USING btree (kind, starts_at);
CREATE INDEX events_starts_idx ON public.events USING btree (starts_at);
CREATE INDEX idx_events_community ON public.events USING btree (community_id, starts_at) WHERE (community_id IS NOT NULL);
CREATE INDEX exercises_muscle_idx ON public.exercises USING btree (muscle_group);
CREATE INDEX follows_following_idx ON public.follows USING btree (following_id);
CREATE INDEX league_groups_open ON public.league_groups USING btree (week_start) WHERE (closed_at IS NULL);
CREATE INDEX league_groups_week_rank ON public.league_groups USING btree (week_start, rank, created_at DESC);
CREATE INDEX league_members_league ON public.league_members USING btree (league_id);
CREATE INDEX notifications_recipient_created_idx ON public.notifications USING btree (recipient_id, created_at DESC);
CREATE INDEX notifications_unread_idx ON public.notifications USING btree (recipient_id) WHERE (read_at IS NULL);
CREATE INDEX post_comments_post_idx ON public.post_comments USING btree (post_id, created_at);
CREATE INDEX idx_posts_community_feed ON public.posts USING btree (community_id, created_at DESC) WHERE (community_id IS NOT NULL);
CREATE INDEX posts_created_idx ON public.posts USING btree (created_at DESC);
CREATE INDEX posts_user_created_idx ON public.posts USING btree (user_id, created_at DESC);
CREATE UNIQUE INDEX profiles_instagram_user_id_uq ON public.profiles USING btree (instagram_user_id) WHERE (instagram_user_id IS NOT NULL);
CREATE INDEX profiles_username_idx ON public.profiles USING btree (username);
CREATE UNIQUE INDEX rank_point_awards_workout_once ON public.rank_point_awards USING btree (user_id, workout_id) WHERE (kind = 'training_day'::text);
CREATE INDEX reports_status_created_idx ON public.reports USING btree (status, created_at DESC);
CREATE INDEX rde_day_idx ON public.routine_day_exercises USING btree (routine_day_id);
CREATE INDEX rde_superset_group_idx ON public.routine_day_exercises USING btree (superset_group_id) WHERE (superset_group_id IS NOT NULL);
CREATE INDEX routine_days_routine_idx ON public.routine_days USING btree (routine_id);
CREATE INDEX routines_user_idx ON public.routines USING btree (user_id);
CREATE INDEX we_superset_group_idx ON public.workout_exercises USING btree (superset_group_id) WHERE (superset_group_id IS NOT NULL);
CREATE INDEX workouts_published_idx ON public.workouts USING btree (is_published, started_at DESC) WHERE is_published;
CREATE INDEX workouts_user_started_idx ON public.workouts USING btree (user_id, started_at DESC);
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF name, description ON public.communities FOR EACH ROW EXECUTE FUNCTION private.moderate_text('name', 'description');
CREATE TRIGGER trg_require_reviewed_photo BEFORE INSERT OR UPDATE OF cover_url ON public.communities FOR EACH ROW EXECUTE FUNCTION private.require_reviewed_photo('cover_url', 'covers');
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF body ON public.event_comments FOR EACH ROW EXECUTE FUNCTION private.moderate_text('body');
CREATE TRIGGER trg_notify_community_join AFTER INSERT ON public.event_participants FOR EACH ROW EXECUTE FUNCTION public.notify_community_join();
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF title, description, location, metric ON public.events FOR EACH ROW EXECUTE FUNCTION private.moderate_text('title', 'description', 'location', 'metric');
CREATE TRIGGER trg_require_reviewed_photo BEFORE INSERT OR UPDATE OF cover_url ON public.events FOR EACH ROW EXECUTE FUNCTION private.require_reviewed_photo('cover_url', 'covers');
CREATE TRIGGER trg_notify_follow AFTER INSERT ON public.follows FOR EACH ROW EXECUTE FUNCTION public.notify_follow();
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF body ON public.post_comments FOR EACH ROW EXECUTE FUNCTION private.moderate_text('body');
CREATE TRIGGER trg_notify_comment AFTER INSERT ON public.post_comments FOR EACH ROW EXECUTE FUNCTION public.notify_comment();
CREATE TRIGGER trg_notify_reaction AFTER INSERT ON public.post_reactions FOR EACH ROW EXECUTE FUNCTION public.notify_reaction();
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF title, subtitle, caption ON public.posts FOR EACH ROW EXECUTE FUNCTION private.moderate_text('title', 'subtitle', 'caption');
CREATE TRIGGER trg_protect_restricted_workout_post_photo BEFORE INSERT OR UPDATE ON public.posts FOR EACH ROW EXECUTE FUNCTION private.protect_restricted_workout_post_photo();
CREATE TRIGGER trg_require_reviewed_photo BEFORE INSERT OR UPDATE OF photo_url ON public.posts FOR EACH ROW EXECUTE FUNCTION private.require_reviewed_photo('photo_url', 'post-photos');
CREATE TRIGGER trg_derive_profile_rank BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.derive_profile_rank();
CREATE TRIGGER trg_enforce_signup_age BEFORE INSERT OR UPDATE OF birth_date ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.enforce_signup_age();
CREATE TRIGGER trg_moderate_text BEFORE INSERT OR UPDATE OF username, display_name, instagram_username ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.moderate_text('username', 'display_name', 'instagram_username');
CREATE TRIGGER trg_protect_health_consent BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.protect_health_consent_columns();
CREATE TRIGGER trg_protect_instagram BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_instagram_verification();
CREATE TRIGGER trg_protect_league_opt_out BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.protect_league_opt_out();
CREATE TRIGGER trg_require_reviewed_photo BEFORE INSERT OR UPDATE OF avatar_url ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.require_reviewed_photo('avatar_url', 'avatars');
CREATE TRIGGER trg_sync_profile_goals BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.sync_profile_goals();
CREATE TRIGGER trg_publish_rank_up AFTER INSERT ON public.rank_history FOR EACH ROW EXECUTE FUNCTION public.publish_rank_up_auto();
CREATE TRIGGER trg_join_league_on_award AFTER INSERT ON public.rank_point_awards FOR EACH ROW EXECUTE FUNCTION private.join_league_on_award();
CREATE TRIGGER trg_publish_streak_milestone AFTER UPDATE OF current_weeks ON public.streaks FOR EACH ROW EXECUTE FUNCTION public.publish_streak_milestone_auto();
CREATE CONSTRAINT TRIGGER trg_award_workout_points AFTER INSERT OR UPDATE ON public.workouts DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION private.award_points_on_workout();
CREATE TRIGGER trg_protect_restricted_workout_photo BEFORE UPDATE OF visibility ON public.workouts FOR EACH ROW EXECUTE FUNCTION private.protect_restricted_workout_photo();
CREATE TRIGGER trg_workout_event_score AFTER INSERT OR UPDATE OF ended_at ON public.workouts FOR EACH ROW EXECUTE FUNCTION public._trigger_recompute_event_scores();
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
alter table public.blocks enable row level security;
alter table public.body_measurements enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.event_comments enable row level security;
alter table public.event_participants enable row level security;
alter table public.events enable row level security;
alter table public.exercises enable row level security;
alter table public.follows enable row level security;
alter table public.league_groups enable row level security;
alter table public.league_members enable row level security;
alter table public.notifications enable row level security;
alter table public.post_comments enable row level security;
alter table public.post_reactions enable row level security;
alter table public.posts enable row level security;
alter table public.profiles enable row level security;
alter table public.rank_history enable row level security;
alter table public.rank_point_awards enable row level security;
alter table public.reports enable row level security;
alter table public.routine_day_exercises enable row level security;
alter table public.routine_days enable row level security;
alter table public.routines enable row level security;
alter table public.streaks enable row level security;
alter table public.weekly_stats enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_photos enable row level security;
alter table public.workout_sets enable row level security;
alter table public.workouts enable row level security;
create policy "blocks select own" on public.blocks as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = blocker_id));
create policy "body_measurements delete own" on public.body_measurements as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy "body_measurements insert own" on public.body_measurements as permissive for insert to authenticated with check ((user_id = auth.uid()));
create policy "body_measurements select own" on public.body_measurements as permissive for select to authenticated using ((user_id = auth.uid()));
create policy "body_measurements update own" on public.body_measurements as permissive for update to authenticated using ((user_id = auth.uid())) with check ((user_id = auth.uid()));
create policy "communities_delete" on public.communities as permissive for delete to authenticated using ((creator_id = auth.uid()));
create policy "communities_insert" on public.communities as permissive for insert to authenticated with check ((creator_id = auth.uid()));
create policy "communities_select" on public.communities as permissive for select to authenticated using (true);
create policy "communities_update" on public.communities as permissive for update to authenticated using ((EXISTS ( SELECT 1
   FROM public.community_members cm
  WHERE ((cm.community_id = communities.id) AND (cm.user_id = auth.uid()) AND (cm.role = ANY (ARRAY['owner'::text, 'moderator'::text])) AND (cm.status = 'active'::text)))));
create policy "community_members_select" on public.community_members as permissive for select to authenticated using (true);
create policy "event_comments delete author or creator" on public.event_comments as permissive for delete to public using (((auth.uid() = user_id) OR (auth.uid() = ( SELECT events.creator_id
   FROM public.events
  WHERE (events.id = event_comments.event_id)))));
create policy "event_comments insert own" on public.event_comments as permissive for insert to public with check ((auth.uid() = user_id));
create policy "event_comments select auth" on public.event_comments as permissive for select to public using (((auth.uid() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM public.events e
  WHERE ((e.id = event_comments.event_id) AND ((e.community_id IS NULL) OR public.can_access_community(e.community_id)))))));
create policy "participants delete own" on public.event_participants as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy "participants insert own" on public.event_participants as permissive for insert to authenticated with check ((user_id = auth.uid()));
create policy "participants read auth" on public.event_participants as permissive for select to authenticated using (true);
create policy "participants update own" on public.event_participants as permissive for update to authenticated using ((user_id = auth.uid()));
create policy "events delete own" on public.events as permissive for delete to authenticated using ((creator_id = auth.uid()));
create policy "events insert own" on public.events as permissive for insert to authenticated with check ((creator_id = auth.uid()));
create policy "events read auth" on public.events as permissive for select to authenticated using (((community_id IS NULL) OR public.can_access_community(community_id)));
create policy "events update own" on public.events as permissive for update to authenticated using ((creator_id = auth.uid()));
create policy "exercises delete own custom" on public.exercises as permissive for delete to public using (((auth.uid() = created_by) AND (is_custom = true)));
create policy "exercises insert own custom" on public.exercises as permissive for insert to public with check (((auth.uid() = created_by) AND (is_custom = true)));
create policy "exercises read authenticated" on public.exercises as permissive for select to authenticated using (true);
create policy "exercises update own custom" on public.exercises as permissive for update to public using (((auth.uid() = created_by) AND (is_custom = true))) with check (((auth.uid() = created_by) AND (is_custom = true)));
create policy "follows delete own" on public.follows as permissive for delete to authenticated using ((follower_id = auth.uid()));
create policy "follows insert own" on public.follows as permissive for insert to authenticated with check ((follower_id = auth.uid()));
create policy "follows read auth" on public.follows as permissive for select to authenticated using (true);
create policy "notifications select own" on public.notifications as permissive for select to authenticated using ((recipient_id = auth.uid()));
create policy "notifications update own" on public.notifications as permissive for update to authenticated using ((recipient_id = auth.uid()));
create policy "post_comments delete own or owner" on public.post_comments as permissive for delete to authenticated using (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.posts p
  WHERE ((p.id = post_comments.post_id) AND (p.user_id = auth.uid()))))));
create policy "post_comments insert own" on public.post_comments as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND private.can_view_post(post_id)));
create policy "post_comments read auth" on public.post_comments as permissive for select to authenticated using (private.can_view_post(post_id));
create policy "reactions delete own" on public.post_reactions as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy "reactions insert own" on public.post_reactions as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND private.can_view_post(post_id)));
create policy "reactions read auth" on public.post_reactions as permissive for select to authenticated using (private.can_view_post(post_id));
create policy "posts delete own" on public.posts as permissive for delete to authenticated using ((user_id = auth.uid()));
create policy "posts insert own" on public.posts as permissive for insert to authenticated with check (((user_id = ( SELECT auth.uid() AS uid)) AND ((community_id IS NULL) OR public.is_active_member(community_id, ( SELECT auth.uid() AS uid))) AND ((type <> 'workout'::text) OR ((community_id IS NULL) AND (ref_id IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = posts.ref_id) AND (w.user_id = ( SELECT auth.uid() AS uid)))))))));
create policy "posts read auth" on public.posts as permissive for select to authenticated using (private.can_view_post(id));
create policy "profiles insert own" on public.profiles as permissive for insert to authenticated with check ((( SELECT auth.uid() AS uid) = id));
create policy "profiles read authenticated" on public.profiles as permissive for select to authenticated using (true);
create policy "profiles update own" on public.profiles as permissive for update to authenticated using ((( SELECT auth.uid() AS uid) = id)) with check ((( SELECT auth.uid() AS uid) = id));
create policy "rank_history read own" on public.rank_history as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));
create policy "rank_point_awards read own" on public.rank_point_awards as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));
create policy "reports select own" on public.reports as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = reporter_id));
create policy "rde follow parent" on public.routine_day_exercises as permissive for all to public using ((EXISTS ( SELECT 1
   FROM (public.routine_days rd
     JOIN public.routines r ON ((r.id = rd.routine_id)))
  WHERE ((rd.id = routine_day_exercises.routine_day_id) AND ((r.user_id = auth.uid()) OR r.is_public))))) with check ((EXISTS ( SELECT 1
   FROM (public.routine_days rd
     JOIN public.routines r ON ((r.id = rd.routine_id)))
  WHERE ((rd.id = routine_day_exercises.routine_day_id) AND (r.user_id = auth.uid())))));
create policy "routine_days follow parent" on public.routine_days as permissive for all to public using ((EXISTS ( SELECT 1
   FROM public.routines r
  WHERE ((r.id = routine_days.routine_id) AND ((r.user_id = auth.uid()) OR r.is_public))))) with check ((EXISTS ( SELECT 1
   FROM public.routines r
  WHERE ((r.id = routine_days.routine_id) AND (r.user_id = auth.uid())))));
create policy "routines read own or public" on public.routines as permissive for select to public using (((auth.uid() = user_id) OR (is_public = true)));
create policy "routines write own" on public.routines as permissive for all to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "streaks read own" on public.streaks as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));
create policy "streaks write own" on public.streaks as permissive for all to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "stats read own" on public.weekly_stats as permissive for select to authenticated using ((( SELECT auth.uid() AS uid) = user_id));
create policy "stats write own" on public.weekly_stats as permissive for all to public using ((auth.uid() = user_id)) with check ((auth.uid() = user_id));
create policy "workout_exercises delete own" on public.workout_exercises as permissive for delete to authenticated using ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_exercises.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_exercises insert own" on public.workout_exercises as permissive for insert to authenticated with check ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_exercises.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_exercises select visible" on public.workout_exercises as permissive for select to authenticated using (private.can_view_workout(workout_id));
create policy "workout_exercises update own" on public.workout_exercises as permissive for update to authenticated using ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_exercises.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid)))))) with check ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_exercises.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_photos delete own" on public.workout_photos as permissive for delete to authenticated using ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_photos.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_photos insert own" on public.workout_photos as permissive for insert to authenticated with check ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_photos.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_photos select visible" on public.workout_photos as permissive for select to authenticated using ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_photos.workout_id) AND private.can_view_workout(w.id)))));
create policy "workout_photos update own" on public.workout_photos as permissive for update to authenticated using ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_photos.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid)))))) with check ((EXISTS ( SELECT 1
   FROM public.workouts w
  WHERE ((w.id = workout_photos.workout_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_sets delete own" on public.workout_sets as permissive for delete to authenticated using ((EXISTS ( SELECT 1
   FROM (public.workout_exercises we
     JOIN public.workouts w ON ((w.id = we.workout_id)))
  WHERE ((we.id = workout_sets.workout_exercise_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_sets insert own" on public.workout_sets as permissive for insert to authenticated with check ((EXISTS ( SELECT 1
   FROM (public.workout_exercises we
     JOIN public.workouts w ON ((w.id = we.workout_id)))
  WHERE ((we.id = workout_sets.workout_exercise_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workout_sets select visible" on public.workout_sets as permissive for select to authenticated using ((EXISTS ( SELECT 1
   FROM public.workout_exercises we
  WHERE ((we.id = workout_sets.workout_exercise_id) AND private.can_view_workout(we.workout_id)))));
create policy "workout_sets update own" on public.workout_sets as permissive for update to authenticated using ((EXISTS ( SELECT 1
   FROM (public.workout_exercises we
     JOIN public.workouts w ON ((w.id = we.workout_id)))
  WHERE ((we.id = workout_sets.workout_exercise_id) AND (w.user_id = ( SELECT auth.uid() AS uid)))))) with check ((EXISTS ( SELECT 1
   FROM (public.workout_exercises we
     JOIN public.workouts w ON ((w.id = we.workout_id)))
  WHERE ((we.id = workout_sets.workout_exercise_id) AND (w.user_id = ( SELECT auth.uid() AS uid))))));
create policy "workouts delete own" on public.workouts as permissive for delete to authenticated using ((( SELECT auth.uid() AS uid) = user_id));
create policy "workouts insert own" on public.workouts as permissive for insert to authenticated with check ((( SELECT auth.uid() AS uid) = user_id));
create policy "workouts select visible" on public.workouts as permissive for select to authenticated using (private.can_view_workout(id));
create policy "workouts update own" on public.workouts as permissive for update to authenticated using ((( SELECT auth.uid() AS uid) = user_id)) with check ((( SELECT auth.uid() AS uid) = user_id));
create policy "avatars delete own prefix" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "avatars read own prefix" on storage.objects as permissive for select to authenticated using (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
create policy "covers owner delete" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'covers'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
create policy "covers read own prefix" on storage.objects as permissive for select to authenticated using (((bucket_id = 'covers'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
create policy "post-photos delete own prefix" on storage.objects as permissive for delete to authenticated using (((bucket_id = 'post-photos'::text) AND ((storage.foldername(name))[1] = (auth.uid())::text)));
create policy "post-photos read own prefix" on storage.objects as permissive for select to authenticated using (((bucket_id = 'post-photos'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));
revoke all on public.blocks from public, anon, authenticated, service_role;
revoke all on public.body_measurements from public, anon, authenticated, service_role;
revoke all on public.communities from public, anon, authenticated, service_role;
revoke all on public.community_members from public, anon, authenticated, service_role;
revoke all on public.event_comments from public, anon, authenticated, service_role;
revoke all on public.event_participants from public, anon, authenticated, service_role;
revoke all on public.events from public, anon, authenticated, service_role;
revoke all on public.exercises from public, anon, authenticated, service_role;
revoke all on public.follows from public, anon, authenticated, service_role;
revoke all on public.league_groups from public, anon, authenticated, service_role;
revoke all on public.league_members from public, anon, authenticated, service_role;
revoke all on public.notifications from public, anon, authenticated, service_role;
revoke all on public.post_comments from public, anon, authenticated, service_role;
revoke all on public.post_reactions from public, anon, authenticated, service_role;
revoke all on public.posts from public, anon, authenticated, service_role;
revoke all on public.profiles from public, anon, authenticated, service_role;
revoke all on public.rank_history from public, anon, authenticated, service_role;
revoke all on public.rank_point_awards from public, anon, authenticated, service_role;
revoke all on public.reports from public, anon, authenticated, service_role;
revoke all on public.routine_day_exercises from public, anon, authenticated, service_role;
revoke all on public.routine_days from public, anon, authenticated, service_role;
revoke all on public.routines from public, anon, authenticated, service_role;
revoke all on public.streaks from public, anon, authenticated, service_role;
revoke all on public.weekly_stats from public, anon, authenticated, service_role;
revoke all on public.workout_exercises from public, anon, authenticated, service_role;
revoke all on public.workout_photos from public, anon, authenticated, service_role;
revoke all on public.workout_sets from public, anon, authenticated, service_role;
revoke all on public.workouts from public, anon, authenticated, service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.blocks to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.blocks to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.body_measurements to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.body_measurements to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.communities to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.communities to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.community_members to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.community_members to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_comments to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_comments to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_participants to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.event_participants to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.events to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.events to service_role;
grant delete, maintain, references, select, trigger, truncate on public.exercises to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.exercises to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.follows to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.follows to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.league_groups to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.league_members to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.notifications to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.notifications to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.post_comments to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.post_comments to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.post_reactions to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.post_reactions to service_role;
grant delete, maintain, references, select, trigger, truncate on public.posts to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.posts to service_role;
grant delete, insert, maintain, references, trigger, truncate, update on public.profiles to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.profiles to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.rank_history to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.rank_history to service_role;
grant select on public.rank_point_awards to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.rank_point_awards to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.reports to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.reports to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routine_day_exercises to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routine_day_exercises to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routine_days to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routine_days to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routines to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.routines to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.streaks to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.streaks to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.weekly_stats to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.weekly_stats to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_exercises to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_exercises to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_photos to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_photos to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_sets to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workout_sets to service_role;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workouts to authenticated;
grant delete, insert, maintain, references, select, trigger, truncate, update on public.workouts to service_role;
grant select (id, username, display_name, avatar_url, current_rank, rank_points, created_at, instagram_username) on public.profiles to authenticated;
revoke all on function private.award_points_on_workout() from public, anon, authenticated, service_role;
revoke all on function private.award_workout_points(uuid) from public, anon, authenticated, service_role;
revoke all on function private.can_view_post(uuid) from public, anon, authenticated, service_role;
grant execute on function private.can_view_post(uuid) to authenticated;
revoke all on function private.can_view_workout(uuid) from public, anon, authenticated, service_role;
grant execute on function private.can_view_workout(uuid) to authenticated;
revoke all on function private.close_league_weeks() from public, anon, authenticated, service_role;
revoke all on function private.consent_version(text) from public, anon, authenticated, service_role;
revoke all on function private.derive_profile_rank() from public, anon, authenticated, service_role;
revoke all on function private.enforce_signup_age() from public, anon, authenticated, service_role;
revoke all on function private.is_blocked_between(uuid) from public, anon, authenticated, service_role;
grant execute on function private.is_blocked_between(uuid) to authenticated;
revoke all on function private.join_league(uuid,date) from public, anon, authenticated, service_role;
revoke all on function private.join_league_on_award() from public, anon, authenticated, service_role;
revoke all on function private.league_closes_at(date) from public, anon, authenticated, service_role;
revoke all on function private.league_standings(uuid) from public, anon, authenticated, service_role;
revoke all on function private.local_week_start(text) from public, anon, authenticated, service_role;
revoke all on function private.moderate_text() from public, anon, authenticated, service_role;
revoke all on function private.protect_health_consent_columns() from public, anon, authenticated, service_role;
revoke all on function private.protect_league_opt_out() from public, anon, authenticated, service_role;
revoke all on function private.protect_restricted_workout_photo() from public, anon, authenticated, service_role;
revoke all on function private.protect_restricted_workout_post_photo() from public, anon, authenticated, service_role;
revoke all on function private.require_reviewed_photo() from public, anon, authenticated, service_role;
revoke all on function public._trigger_recompute_event_scores() from public, anon, authenticated, service_role;
grant execute on function public._trigger_recompute_event_scores() to service_role;
revoke all on function public.add_comment(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.add_comment(uuid,text) to authenticated;
revoke all on function public.add_event_comment(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.add_event_comment(uuid,text) to authenticated, service_role;
revoke all on function public.approve_member(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.approve_member(uuid,uuid) to authenticated, service_role;
revoke all on function public.block_user(uuid) from public, anon, authenticated, service_role;
grant execute on function public.block_user(uuid) to authenticated;
revoke all on function public.body_timeline(text) from public, anon, authenticated, service_role;
grant execute on function public.body_timeline(text) to authenticated, service_role;
revoke all on function public.can_access_community(uuid) from public, anon, authenticated, service_role;
grant execute on function public.can_access_community(uuid) to authenticated, service_role;
revoke all on function public.check_username_available(text) from public, anon, authenticated, service_role;
grant execute on function public.check_username_available(text) to PUBLIC, anon, authenticated, service_role;
revoke all on function public.community_role(uuid) from public, anon, authenticated, service_role;
grant execute on function public.community_role(uuid) to authenticated, service_role;
revoke all on function public.complete_signup(text,text,numeric,numeric,text,text,integer,text[],date,text) from public, anon, authenticated, service_role;
grant execute on function public.complete_signup(text,text,numeric,numeric,text,text,integer,text[],date,text) to authenticated;
revoke all on function public.create_community(text,text,text,boolean) from public, anon, authenticated, service_role;
grant execute on function public.create_community(text,text,text,boolean) to authenticated, service_role;
revoke all on function public.create_event(text,text,timestamp with time zone,text,text,text,text,timestamp with time zone,uuid) from public, anon, authenticated, service_role;
grant execute on function public.create_event(text,text,timestamp with time zone,text,text,text,text,timestamp with time zone,uuid) to authenticated, service_role;
revoke all on function public.delete_comment(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_comment(uuid) to authenticated;
revoke all on function public.delete_community(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_community(uuid) to authenticated, service_role;
revoke all on function public.delete_event(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_event(uuid) to authenticated, service_role;
revoke all on function public.delete_event_comment(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_event_comment(uuid) to authenticated, service_role;
revoke all on function public.delete_user_account(uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_user_account(uuid) to authenticated;
revoke all on function public.discover_athletes(integer) from public, anon, authenticated, service_role;
grant execute on function public.discover_athletes(integer) to authenticated;
revoke all on function public.event_leaderboard(uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.event_leaderboard(uuid,integer) to authenticated, service_role;
revoke all on function public.export_my_data() from public, anon, authenticated, service_role;
grant execute on function public.export_my_data() to authenticated;
revoke all on function public.feed_for_user(timestamp with time zone,integer) from public, anon, authenticated, service_role;
grant execute on function public.feed_for_user(timestamp with time zone,integer) to authenticated;
revoke all on function public.follow_user(uuid) from public, anon, authenticated, service_role;
grant execute on function public.follow_user(uuid) to authenticated;
revoke all on function public.get_community(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_community(uuid) to authenticated, service_role;
revoke all on function public.get_event(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_event(uuid) to authenticated, service_role;
revoke all on function public.get_my_last_league_result() from public, anon, authenticated, service_role;
grant execute on function public.get_my_last_league_result() to authenticated;
revoke all on function public.get_my_league() from public, anon, authenticated, service_role;
grant execute on function public.get_my_league() to authenticated;
revoke all on function public.get_my_profile() from public, anon, authenticated, service_role;
grant execute on function public.get_my_profile() to authenticated;
revoke all on function public.global_leaderboard(integer) from public, anon, authenticated, service_role;
grant execute on function public.global_leaderboard(integer) to authenticated, service_role;
revoke all on function public.handle_new_user() from public, anon, authenticated, service_role;
grant execute on function public.handle_new_user() to service_role;
revoke all on function public.increment_share(uuid) from public, anon, authenticated, service_role;
grant execute on function public.increment_share(uuid) to authenticated;
revoke all on function public.is_active_member(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.is_active_member(uuid,uuid) to authenticated, service_role;
revoke all on function public.is_profile_complete(uuid) from public, anon, authenticated, service_role;
grant execute on function public.is_profile_complete(uuid) to authenticated, service_role;
revoke all on function public.join_community(uuid) from public, anon, authenticated, service_role;
grant execute on function public.join_community(uuid) to authenticated, service_role;
revoke all on function public.join_event(uuid) from public, anon, authenticated, service_role;
grant execute on function public.join_event(uuid) to authenticated, service_role;
revoke all on function public.leave_community(uuid) from public, anon, authenticated, service_role;
grant execute on function public.leave_community(uuid) to authenticated, service_role;
revoke all on function public.leave_event(uuid) from public, anon, authenticated, service_role;
grant execute on function public.leave_event(uuid) to authenticated, service_role;
revoke all on function public.list_blocked_users() from public, anon, authenticated, service_role;
grant execute on function public.list_blocked_users() to authenticated;
revoke all on function public.list_comments(uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_comments(uuid,integer) to authenticated;
revoke all on function public.list_communities(text,text,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_communities(text,text,integer) to authenticated, service_role;
revoke all on function public.list_community_events(uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_community_events(uuid,integer) to authenticated, service_role;
revoke all on function public.list_community_feed(uuid,timestamp with time zone,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_community_feed(uuid,timestamp with time zone,integer) to authenticated;
revoke all on function public.list_community_members(uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_community_members(uuid,integer) to authenticated, service_role;
revoke all on function public.list_event_comments(uuid,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_event_comments(uuid,integer) to authenticated, service_role;
revoke all on function public.list_events(text,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_events(text,integer) to authenticated, service_role;
revoke all on function public.list_followers(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_followers(uuid) to authenticated;
revoke all on function public.list_following(uuid) from public, anon, authenticated, service_role;
grant execute on function public.list_following(uuid) to authenticated;
revoke all on function public.list_notifications(timestamp with time zone,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_notifications(timestamp with time zone,integer) to authenticated, service_role;
revoke all on function public.list_user_posts(uuid,timestamp with time zone,integer) from public, anon, authenticated, service_role;
grant execute on function public.list_user_posts(uuid,timestamp with time zone,integer) to authenticated;
revoke all on function public.mark_notifications_read(uuid[]) from public, anon, authenticated, service_role;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated, service_role;
revoke all on function public.min_signup_age() from public, anon, authenticated, service_role;
grant execute on function public.min_signup_age() to anon, authenticated;
revoke all on function public.moderation_api_key() from public, anon, authenticated, service_role;
grant execute on function public.moderation_api_key() to service_role;
revoke all on function public.notify_comment() from public, anon, authenticated, service_role;
grant execute on function public.notify_comment() to service_role;
revoke all on function public.notify_community_join() from public, anon, authenticated, service_role;
grant execute on function public.notify_community_join() to service_role;
revoke all on function public.notify_follow() from public, anon, authenticated, service_role;
grant execute on function public.notify_follow() to service_role;
revoke all on function public.notify_reaction() from public, anon, authenticated, service_role;
grant execute on function public.notify_reaction() to service_role;
revoke all on function public.profile_counters(uuid) from public, anon, authenticated, service_role;
grant execute on function public.profile_counters(uuid) to authenticated;
revoke all on function public.progress_summary(text) from public, anon, authenticated, service_role;
grant execute on function public.progress_summary(text) to authenticated, service_role;
revoke all on function public.progress_timeline(text) from public, anon, authenticated, service_role;
grant execute on function public.progress_timeline(text) to authenticated, service_role;
revoke all on function public.protect_instagram_verification() from public, anon, authenticated, service_role;
grant execute on function public.protect_instagram_verification() to service_role;
revoke all on function public.publish_manual_post(text,text,uuid) from public, anon, authenticated, service_role;
grant execute on function public.publish_manual_post(text,text,uuid) to authenticated;
revoke all on function public.publish_pr(text,text,numeric,integer,text,text) from public, anon, authenticated, service_role;
grant execute on function public.publish_pr(text,text,numeric,integer,text,text) to authenticated;
revoke all on function public.publish_rank_up_auto() from public, anon, authenticated, service_role;
grant execute on function public.publish_rank_up_auto() to service_role;
revoke all on function public.publish_streak(text,text) from public, anon, authenticated, service_role;
grant execute on function public.publish_streak(text,text) to authenticated;
revoke all on function public.publish_streak_milestone_auto() from public, anon, authenticated, service_role;
grant execute on function public.publish_streak_milestone_auto() to service_role;
revoke all on function public.publish_workout(uuid,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.publish_workout(uuid,text,text,text) to authenticated;
revoke all on function public.publish_workout_with_visibility(uuid,text,text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.publish_workout_with_visibility(uuid,text,text,text,text) to authenticated;
revoke all on function public.recalc_weekly_ranks() from public, anon, authenticated, service_role;
grant execute on function public.recalc_weekly_ranks() to service_role;
revoke all on function public.recompute_event_scores(uuid) from public, anon, authenticated, service_role;
grant execute on function public.recompute_event_scores(uuid) to service_role;
revoke all on function public.record_health_data_consent(text) from public, anon, authenticated, service_role;
grant execute on function public.record_health_data_consent(text) to authenticated;
revoke all on function public.reject_member(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.reject_member(uuid,uuid) to authenticated, service_role;
revoke all on function public.remove_member(uuid,uuid) from public, anon, authenticated, service_role;
grant execute on function public.remove_member(uuid,uuid) to authenticated, service_role;
revoke all on function public.report_content(text,uuid,text,text) from public, anon, authenticated, service_role;
grant execute on function public.report_content(text,uuid,text,text) to authenticated;
revoke all on function public.search_users(text,integer) from public, anon, authenticated, service_role;
grant execute on function public.search_users(text,integer) to authenticated;
revoke all on function public.set_league_opt_out(boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_league_opt_out(boolean) to authenticated;
revoke all on function public.set_member_role(uuid,uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.set_member_role(uuid,uuid,text) to authenticated, service_role;
revoke all on function public.sync_profile_goals() from public, anon, authenticated, service_role;
grant execute on function public.sync_profile_goals() to service_role;
revoke all on function public.sync_workout_snapshot(uuid,jsonb) from public, anon, authenticated, service_role;
grant execute on function public.sync_workout_snapshot(uuid,jsonb) to authenticated;
revoke all on function public.sync_workout_snapshot_v1(uuid,jsonb) from public, anon, authenticated, service_role;
revoke all on function public.toggle_reaction(uuid,text) from public, anon, authenticated, service_role;
grant execute on function public.toggle_reaction(uuid,text) to authenticated;
revoke all on function public.unblock_user(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unblock_user(uuid) to authenticated;
revoke all on function public.unfollow_user(uuid) from public, anon, authenticated, service_role;
grant execute on function public.unfollow_user(uuid) to authenticated, service_role;
revoke all on function public.unread_notifications_count() from public, anon, authenticated, service_role;
grant execute on function public.unread_notifications_count() to authenticated, service_role;
revoke all on function public.update_community(uuid,text,text,text,boolean) from public, anon, authenticated, service_role;
grant execute on function public.update_community(uuid,text,text,text,boolean) to authenticated, service_role;
revoke all on function public.update_event(uuid,text,text,text,text,text,timestamp with time zone,timestamp with time zone) from public, anon, authenticated, service_role;
grant execute on function public.update_event(uuid,text,text,text,text,text,timestamp with time zone,timestamp with time zone) to authenticated, service_role;
revoke all on function public.withdraw_health_data_consent() from public, anon, authenticated, service_role;
grant execute on function public.withdraw_health_data_consent() to authenticated;
alter publication supabase_realtime add table public.posts, public.post_reactions;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('post-photos', 'post-photos', true, 8388608, array['image/jpeg','image/png','image/webp']),
  ('avatars', 'avatars', true, 5242880, array['image/jpeg','image/png','image/webp']),
  ('covers', 'covers', true, 5242880, array['image/jpeg','image/png','image/webp']);
select cron.schedule('weekly-rank-update', '0 6 * * 1', 'select public.recalc_weekly_ranks();');
select cron.schedule('weekly-league-close', '15 12 * * 1', 'select private.close_league_weeks();');
