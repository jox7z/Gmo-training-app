create or replace function public.min_signup_age()
returns integer
language sql
immutable
set search_path = ''
as $$
  select 18;
$$;

comment on function public.min_signup_age() is
  'Edad minima exigida para registrarse. Fuente unica del umbral en servidor.';

revoke all on function public.min_signup_age()
  from public, anon, authenticated, service_role;
grant execute on function public.min_signup_age() to anon, authenticated;

alter table public.profiles
  add column if not exists birth_date date;

alter table public.profiles
  drop constraint if exists profiles_birth_date_range;

alter table public.profiles
  add constraint profiles_birth_date_range check (
    birth_date is null
    or birth_date between date '1900-01-01' and date '2100-01-01'
  );

comment on column public.profiles.birth_date is
  'Fecha de nacimiento. No tiene SELECT para `authenticated`; se lee via public.get_my_profile().';

create schema if not exists private;

create or replace function private.enforce_signup_age()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.birth_date is not null
     and new.birth_date
         > (current_date - make_interval(years => public.min_signup_age()))::date then
    raise exception 'below minimum signup age' using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke all on function private.enforce_signup_age()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_enforce_signup_age on public.profiles;
create trigger trg_enforce_signup_age
before insert or update of birth_date on public.profiles
for each row
execute function private.enforce_signup_age();

drop function if exists public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[]
);

create or replace function public.complete_signup(
  uname             text,
  display_name      text,
  weight_kg         numeric,
  height_cm         numeric,
  level             text,
  goal              text,
  weekly_goal_days  int,
  goals             text[] default null,
  birth_date        date   default null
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
    sex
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
    'male'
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
      coalesce(excluded.weekly_goal_days, profiles.weekly_goal_days);

  insert into public.streaks (user_id)
  values (v_uid)
  on conflict do nothing;
end;
$$;

revoke all on function public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date
) from public, anon, authenticated, service_role;

grant execute on function public.complete_signup(
  text, text, numeric, numeric, text, text, int, text[], date
) to authenticated;