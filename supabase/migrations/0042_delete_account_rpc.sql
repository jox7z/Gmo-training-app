-- 0042 Borrado de cuenta (RPC `delete_user_account`).
--
-- El usuario puede eliminar su cuenta desde Configuración. Todo el borrado ocurre
-- dentro de una única transacción implícita: o se borra todo, o no se borra nada.
--
-- Notas sobre el grafo de FKs desplegado:
--   * Casi todas las tablas apuntan a auth.users con ON DELETE CASCADE, así que
--     `delete from auth.users` bastaría. Aun así borramos explícitamente tabla a
--     tabla para que el borrado funcione (y sea auditable) incluso si el RPC no
--     tuviera privilegio sobre el esquema auth.
--   * `exercises.created_by -> profiles.id` es la ÚNICA FK sin cascada
--     (NO ACTION). Hay que ponerla a NULL antes de borrar el perfil o el DELETE
--     falla con 23503. Los ejercicios personalizados quedan huérfanos a propósito:
--     pueden estar referenciados por entrenamientos de otras personas.
--   * Borrar una comunidad/evento del que el usuario es creator_id arrastra en
--     cascada a sus miembros, posts y participantes. Es intencional: no hay
--     transferencia de propiedad en el producto.

create or replace function public.delete_user_account(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  -- SECURITY DEFINER: la autorización se hace a mano, no vía RLS.
  if v_uid is null then
    raise exception 'No autenticado' using errcode = '28000';
  end if;

  if v_uid <> p_user_id then
    raise exception 'No puedes borrar una cuenta ajena' using errcode = '42501';
  end if;

  -- FK sin cascada: liberar antes de tocar profiles.
  update public.exercises set created_by = null where created_by = p_user_id;

  -- Feed
  delete from public.post_comments   where user_id = p_user_id;
  delete from public.post_reactions  where user_id = p_user_id;
  delete from public.notifications   where recipient_id = p_user_id or actor_id = p_user_id;
  delete from public.posts           where user_id = p_user_id;

  -- Social / comunidades / eventos
  delete from public.follows            where follower_id = p_user_id or following_id = p_user_id;
  delete from public.event_comments     where user_id = p_user_id;
  delete from public.event_participants where user_id = p_user_id;
  delete from public.community_members  where user_id = p_user_id;
  delete from public.events             where creator_id = p_user_id;
  delete from public.communities        where creator_id = p_user_id;

  -- Entrenamiento (cascada a workout_exercises/sets/photos y routine_days/exercises)
  delete from public.workouts          where user_id = p_user_id;
  delete from public.routines          where user_id = p_user_id;
  delete from public.body_measurements where user_id = p_user_id;

  -- Estadísticas
  delete from public.weekly_stats where user_id = p_user_id;
  delete from public.streaks      where user_id = p_user_id;
  delete from public.rank_history where user_id = p_user_id;

  -- Perfil
  delete from public.profiles where id = p_user_id;

  -- Usuario de auth. Best-effort: si el owner de la función no tuviera privilegio
  -- sobre auth.users no queremos revertir todo el borrado de datos. En ese caso el
  -- usuario podría volver a iniciar sesión, pero sin perfil `_layout` lo expulsa.
  begin
    delete from auth.users where id = p_user_id;
  exception
    when insufficient_privilege then
      raise warning 'delete_user_account: sin privilegio sobre auth.users (%)', p_user_id;
  end;
end;
$$;

comment on function public.delete_user_account(uuid) is
  'Borra de forma atómica todos los datos del usuario autenticado y su fila en auth.users. Solo puede borrarse a sí mismo.';

revoke all on function public.delete_user_account(uuid) from public;
revoke all on function public.delete_user_account(uuid) from anon;
grant execute on function public.delete_user_account(uuid) to authenticated;
