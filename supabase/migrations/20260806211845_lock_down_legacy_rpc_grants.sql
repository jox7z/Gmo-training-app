do $$
declare
  v_names text[] := array[
    'profile_counters',
    'global_leaderboard',
    'list_followers',
    'list_following',
    'is_profile_complete',
    'search_users',
    'body_timeline',
    'progress_summary',
    'progress_timeline',
    'list_notifications',
    'unread_notifications_count',
    'mark_notifications_read',
    'follow_user',
    'unfollow_user',
    'list_events',
    'event_leaderboard',
    'join_event',
    'leave_event',
    'create_event',
    'add_comment',
    'add_event_comment',
    'approve_member',
    'create_community',
    'delete_comment',
    'delete_community',
    'delete_event',
    'delete_event_comment',
    'discover_athletes',
    'feed_for_user',
    'get_community',
    'get_event',
    'increment_share',
    'join_community',
    'leave_community',
    'list_comments',
    'list_communities',
    'list_community_events',
    'list_community_feed',
    'list_community_members',
    'list_event_comments',
    'list_user_posts',
    'publish_manual_post',
    'publish_pr',
    'publish_streak',
    'reject_member',
    'remove_member',
    'set_member_role',
    'toggle_reaction',
    'update_community',
    'update_event'
  ];
  v_name text;
  v_sig  text;
  v_hits int;
begin
  foreach v_name in array v_names loop
    v_hits := 0;

    for v_sig in
      select format(
               '%I.%I(%s)',
               n.nspname,
               p.proname,
               pg_get_function_identity_arguments(p.oid)
             )
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = v_name
        and p.prokind = 'f'
    loop
      execute format('revoke all on function %s from public, anon', v_sig);
      execute format('grant execute on function %s to authenticated', v_sig);
      v_hits := v_hits + 1;
    end loop;

    if v_hits = 0 then
      raise notice 'lock_down_legacy_rpc_grants: sin coincidencias para public.%()', v_name;
    end if;
  end loop;
end;
$$;

do $$
declare
  v_names text[] := array[
    'is_active_member',
    'can_access_community',
    'community_role'
  ];
  v_name text;
  v_sig  text;
begin
  foreach v_name in array v_names loop
    for v_sig in
      select format(
               '%I.%I(%s)',
               n.nspname,
               p.proname,
               pg_get_function_identity_arguments(p.oid)
             )
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = v_name
        and p.prokind = 'f'
    loop
      execute format('revoke all on function %s from public, anon', v_sig);
      execute format('grant execute on function %s to authenticated', v_sig);
    end loop;
  end loop;
end;
$$;

do $$
declare
  v_names text[] := array[
    '_trigger_recompute_event_scores',
    'handle_new_user',
    'notify_comment',
    'notify_community_join',
    'notify_follow',
    'notify_reaction',
    'publish_rank_up_auto',
    'publish_streak_milestone_auto'
  ];
  v_name text;
  v_sig  text;
begin
  foreach v_name in array v_names loop
    for v_sig in
      select format(
               '%I.%I(%s)',
               n.nspname,
               p.proname,
               pg_get_function_identity_arguments(p.oid)
             )
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = v_name
    loop
      execute format('revoke all on function %s from public, anon, authenticated', v_sig);
    end loop;
  end loop;
end;
$$;

do $$
declare
  v_sig text;
begin
  for v_sig in
    select format(
             '%I.%I(%s)',
             n.nspname,
             p.proname,
             pg_get_function_identity_arguments(p.oid)
           )
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'recompute_event_scores'
      and p.prokind = 'f'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', v_sig);
  end loop;
end;
$$;

revoke all on function public.recalc_weekly_ranks()
  from public, anon, authenticated;
grant execute on function public.recalc_weekly_ranks() to service_role;

comment on function public.recalc_weekly_ranks() is
  'Job semanal de ranking. Solo service_role/cron. PENDIENTE: no es idempotente por semana y usa los seis tramos legacy en vez de los nueve de src/theme/tokens.ts.';