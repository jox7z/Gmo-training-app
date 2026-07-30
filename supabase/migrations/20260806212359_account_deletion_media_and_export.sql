create schema if not exists private;

create or replace function private.purge_post_media()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_path text;
begin
  if old.photo_url is null then
    return old;
  end if;

  v_path := split_part(
    old.photo_url,
    '/storage/v1/object/public/post-photos/',
    2
  );
  v_path := split_part(v_path, '?', 1);

  if v_path is null or v_path = '' then
    return old;
  end if;

  delete from storage.objects o
  where o.bucket_id = 'post-photos'
    and o.name = v_path;

  return old;
end;
$$;

revoke all on function private.purge_post_media()
  from public, anon, authenticated, service_role;

drop trigger if exists trg_purge_post_media on public.posts;
create trigger trg_purge_post_media
after delete on public.posts
for each row
execute function private.purge_post_media();

create or replace function public.delete_user_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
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

  delete from storage.objects o
  where o.bucket_id in ('post-photos', 'avatars', 'covers')
    and (storage.foldername(o.name))[1] = p_user_id::text;

  delete from auth.users where id = p_user_id;
end;
$$;

comment on function public.delete_user_account(uuid) is
  'Borra de forma atomica todos los datos del usuario autenticado, su media en los buckets publicos y su fila en auth.users. Solo puede borrarse a si mismo.';

revoke all on function public.delete_user_account(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.delete_user_account(uuid) to authenticated;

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
    'format_version', 1,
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
      select jsonb_agg(to_jsonb(r) order by r.created_at)
      from public.routines r where r.user_id = v_uid
    ), '[]'::jsonb),
    'posts', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.created_at)
      from public.posts p where p.user_id = v_uid
    ), '[]'::jsonb),
    'comments', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.created_at)
      from public.post_comments c where c.user_id = v_uid
    ), '[]'::jsonb),
    'weekly_stats', coalesce((
      select jsonb_agg(to_jsonb(ws))
      from public.weekly_stats ws where ws.user_id = v_uid
    ), '[]'::jsonb),
    'streak', (
      select to_jsonb(s) from public.streaks s where s.user_id = v_uid
    ),
    'rank_history', coalesce((
      select jsonb_agg(to_jsonb(rh) order by rh.changed_at)
      from public.rank_history rh where rh.user_id = v_uid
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
    )
  ) into v_result;

  if to_regclass('public.blocks') is not null then
    v_result := v_result || jsonb_build_object(
      'blocks',
      coalesce((
        select jsonb_agg(to_jsonb(b))
        from public.blocks b where b.blocker_id = v_uid
      ), '[]'::jsonb)
    );
  end if;
  if to_regclass('public.reports') is not null then
    v_result := v_result || jsonb_build_object(
      'reports',
      coalesce((
        select jsonb_agg(to_jsonb(r))
        from public.reports r where r.reporter_id = v_uid
      ), '[]'::jsonb)
    );
  end if;

  return v_result;
end;
$$;

comment on function public.export_my_data() is
  'Exportacion RGPD art.20 / ARCO acceso del usuario autenticado. Los logros viven solo en el dispositivo y los anade el cliente.';

revoke all on function public.export_my_data()
  from public, anon, authenticated, service_role;
grant execute on function public.export_my_data() to authenticated;