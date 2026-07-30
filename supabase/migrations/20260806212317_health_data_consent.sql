do $$
begin
  if to_regprocedure(
       'public.complete_signup(text,text,numeric,numeric,text,text,int,text[],date)'
     ) is null then
    raise exception
      'Falta complete_signup con birth_date: aplica 20260802092000 antes de esta migracion'
      using errcode = 'P0001';
  end if;
end;
$$;

create schema if not exists private;

alter table public.profiles
  add column if not exists health_data_consent_at timestamptz,
  add column if not exists health_data_consent_version text;

alter table public.profiles
  drop constraint if exists profiles_health_consent_pair;

alter table public.profiles
  add constraint profiles_health_consent_pair check (
    (health_data_consent_at is null and health_data_consent_version is null)
    or (health_data_consent_at is not null and health_data_consent_version is not null)
  );

comment on column public.profiles.health_data_consent_at is
  'Momento en que el usuario consintio el tratamiento de datos de salud. Lo sella el servidor con now(); el cliente no puede escribirlo.';
comment on column public.profiles.health_data_consent_version is
  'Version de la politica de privacidad aceptada. Espejo cliente: HEALTH_DATA_CONSENT_VERSION en src/lib/legal.ts.';

alter table public.profiles
  alter column sex drop not null;

create or replace function private.consent_version(raw text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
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
$$;

revoke all on function private.consent_version(text)
  from public, anon, authenticated, service_role;

create or replace function private.protect_health_consent_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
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
$$;

revoke all on function private.protect_health_consent_columns()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_protect_health_consent on public.profiles;
create trigger trg_protect_health_consent
before insert or update on public.profiles
for each row
execute function private.protect_health_consent_columns();

drop function if exists public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date
);

create or replace function public.complete_signup(
  uname                       text,
  display_name                text,
  weight_kg                   numeric,
  height_cm                   numeric,
  level                       text,
  goal                        text,
  weekly_goal_days            int,
  goals                       text[] default null,
  birth_date                  date   default null,
  health_data_consent_version text   default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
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
$$;

comment on function public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date, text
) is
  'Alta de perfil. Exige fecha de nacimiento y version de consentimiento de datos de salud; sella la fecha del consentimiento con now() de servidor.';

revoke all on function public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date, text
) from public, anon, authenticated, service_role;

grant execute on function public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date, text
) to authenticated;

create or replace function public.record_health_data_consent(
  consent_version text
) returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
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
$$;

comment on function public.record_health_data_consent(text) is
  'Registra el consentimiento explicito de datos de salud del usuario autenticado con marca temporal de servidor.';

revoke all on function public.record_health_data_consent(text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_health_data_consent(text) to authenticated;

create or replace function public.withdraw_health_data_consent()
returns void
language plpgsql
security definer
set search_path = public
as $$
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
$$;

comment on function public.withdraw_health_data_consent() is
  'RGPD art. 7.3: retira el consentimiento de datos de salud y borra peso, altura, sexo y mediciones corporales del usuario autenticado.';

revoke all on function public.withdraw_health_data_consent()
  from public, anon, authenticated, service_role;
grant execute on function public.withdraw_health_data_consent() to authenticated;