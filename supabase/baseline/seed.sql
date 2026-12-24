-- Personas y entrenos inventados. Se puede repetir para refrescar las fechas:
-- borra solo estas ocho cuentas y las vuelve a crear, conservando la contraseña
-- de prueba@pruebas.gmo. Solo corre en el proyecto de pruebas.
do $seed$
declare
  v_people constant text[] := array[
    'prueba|Carlos Mora', 'andrea|Andrea Solís', 'diego|Diego Rojas', 'mariana|Mariana Vega',
    'jose|José Mena', 'lucia|Lucía Arce', 'pablo|Pablo Quirós', 'nuria|Nuria Campos'];
  v_days constant jsonb := '[
    {"name":"Pierna","ex":[["squat",80],["leg-press",140]]},
    {"name":"Empuje","ex":[["bench-press",65],["overhead-press",40]]},
    {"name":"Tirón","ex":[["deadlift",100],["lat-pulldown",55]]}]';
  v_zone constant text := 'America/Costa_Rica';
  v_today date := (now() at time zone v_zone)::date;
  v_monday date := date_trunc('week', (now() at time zone v_zone))::date;
  v_password text;
  v_ids uuid[] := '{}';
  v_id uuid; v_day date; v_start timestamptz; v_workout uuid; v_we uuid;
  v_plan jsonb; v_ex jsonb; v_group uuid; v_group2 uuid; v_event uuid; v_post uuid;
  v_email text; v_n int;
begin
  if to_regprocedure('private.is_staging()') is null then
    raise exception 'Solo para el proyecto de pruebas.';
  end if;

  select encrypted_password into v_password from auth.users where email = 'prueba@pruebas.gmo';
  delete from auth.users where email like '%@pruebas.gmo';

  for i in 1..array_length(v_people, 1) loop
    v_id := ('00000000-0000-4000-8000-' || lpad(i::text, 12, '0'))::uuid;
    v_ids := v_ids || v_id;
    v_email := split_part(v_people[i], '|', 1) || '@pruebas.gmo';
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
      case when i = 1 then coalesce(v_password, '') else '' end, now(),
      '{"provider":"email","providers":["email"]}', '{}', now() - interval '90 days', now(),
      '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
    values (v_id::text, v_id,
      jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true), 'email', now(), now());
    -- El disparador de auth.users ya creó el perfil.
    update public.profiles set
      username = split_part(v_people[i], '|', 1) || '_gmo', display_name = split_part(v_people[i], '|', 2),
      weight_kg = 60 + i * 3, height_cm = 160 + i * 2, birth_date = date '1996-05-10',
      experience_level = 'intermediate', goals = array['hypertrophy'], weekly_goal_days = 3,
      time_zone = v_zone, health_data_consent_at = now(), health_data_consent_version = 'pruebas',
      auto_publish_achievements = false, rank_points = 1100
    where id = v_id;
    -- Puntos antiguos: ponen a todos en Gold y, por tanto, en la misma liga.
    insert into public.rank_point_awards (user_id, kind, period_start, points)
    values (v_id, 'training_day', v_today - 80, 1100);

    -- Seis semanas de lunes, miércoles y viernes; esta semana entrenan más unos que otros.
    v_n := 0;
    for v_day in
      select d::date from generate_series(v_monday - 42, v_today, interval '1 day') d
      where case when d::date < v_monday then extract(isodow from d) in (1, 3, 5)
                 else extract(isodow from d) <= 1 + (i * 3) % 5 end
    loop
      v_plan := v_days -> (v_n % 3);
      v_start := least((v_day + time '06:30') at time zone v_zone, now() - interval '2 hours');
      v_workout := gen_random_uuid();
      insert into public.workouts (id, user_id, started_at, ended_at, duration_seconds, total_reps,
        total_volume_kg, total_active_seconds, total_rest_seconds, created_at)
      values (v_workout, v_id, v_start, v_start + interval '52 minutes', 3120, 48, 5000, 1200, 1500, v_start);
      for v_ex in select value from jsonb_array_elements(v_plan -> 'ex') loop
        insert into public.workout_exercises (workout_id, exercise_id, position)
        select v_workout, v_ex ->> 0, count(*) from public.workout_exercises where workout_id = v_workout
        returning id into v_we;
        insert into public.workout_sets (workout_exercise_id, set_index, reps, weight_kg, rest_after_seconds)
        select v_we, s, 8, (v_ex ->> 1)::numeric + i + (v_n / 3) * 2.5, 90 from generate_series(0, 2) s;
      end loop;
      v_n := v_n + 1;
    end loop;

    -- Publica el último entreno como lo haría la app.
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_id, 'role', 'authenticated')::text, true);
    perform public.publish_workout(v_workout, v_plan ->> 'name',
      (array[null, 'Primera vez con este peso.', null, 'Corto pero intenso.'])[1 + i % 4]);
    perform set_config('request.jwt.claims', '{}', true);
    update public.posts set created_at = v_start + interval '1 hour' where user_id = v_id;
  end loop;

  insert into public.follows (follower_id, following_id)
  select a, b from unnest(v_ids[1:5]) a, unnest(v_ids[1:5]) b where a <> b;

  insert into public.communities (name, description, is_private, creator_id)
  values ('Club 5 a. m.', 'Los que entrenan antes de que salga el sol.', true, v_ids[2]) returning id into v_group;
  insert into public.communities (name, description, creator_id)
  values ('Fuerza San José', 'Sentadilla, banca y peso muerto.', v_ids[3]) returning id into v_group2;
  insert into public.community_members (community_id, user_id, role)
  select v_group, u, case when u = v_ids[2] then 'owner' else 'member' end from unnest(v_ids[1:4]) u
  union all
  select v_group2, u, case when u = v_ids[3] then 'owner' else 'member' end from unnest(v_ids) u
  on conflict (community_id, user_id) do update set role = excluded.role;

  insert into public.events (creator_id, kind, title, description, metric, starts_at, ends_at)
  values (v_ids[3], 'challenge', 'Reto de constancia', 'Gana quien entrene más días.', null,
    now() + interval '3 days', now() + interval '17 days') returning id into v_event;
  insert into public.event_participants (event_id, user_id)
  select v_event, u from unnest(v_ids[2:6]) u on conflict do nothing;
  insert into public.events (creator_id, kind, title, location, starts_at)
  values (v_ids[2], 'meetup', 'Entreno en el parque', 'La Sabana', now() + interval '9 days');

  select id into v_post from public.posts where user_id = v_ids[1] limit 1;
  insert into public.post_comments (post_id, user_id, body) values (v_post, v_ids[2], '¡Vamos!');
end $seed$;
