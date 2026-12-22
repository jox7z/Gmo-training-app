-- Exportación: añade las ligas semanales (0060) a export_my_data().
-- Clave nueva y aditiva `league_memberships` (semana, grupo, rango, puntos,
-- puesto y bonus de cada liga propia). `profiles.league_opt_out` ya sale en
-- `profile` y los bonus de podio en `rank_point_awards`. Sigue format_version 2:
-- las claves existentes no cambian. Copia literal de 0059 salvo esa clave.

create or replace function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, public
as $$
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
$$;

comment on function public.export_my_data() is
  'Exporta en JSON (format_version 2) todos los datos del usuario autenticado: cuenta, perfil, entrenamientos con series y fotos, medidas, rutinas con dias y ejercicios, ejercicios propios, contenido social, puntos, ligas semanales, rachas, bloqueos, denuncias, comunidades, eventos y notificaciones.';

revoke all on function public.export_my_data()
  from public, anon, authenticated, service_role;
grant execute on function public.export_my_data() to authenticated;
