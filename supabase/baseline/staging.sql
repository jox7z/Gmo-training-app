-- Diferencias del proyecto de pruebas respecto a producción. Se ejecuta una vez,
-- después de schema.sql y catalog.sql. Se niega a correr donde ya haya cuentas.
do $guard$
begin
  if to_regprocedure('private.is_staging()') is null and exists (select 1 from auth.users) then
    raise exception 'Este proyecto tiene cuentas: no es un proyecto de pruebas vacío.';
  end if;
end $guard$;

create or replace function private.is_staging() returns boolean
language sql immutable set search_path to '' as $$ select true $$;
revoke all on function private.is_staging() from public, anon, authenticated, service_role;

-- Las fotos se validan contra la dirección de este proyecto.
do $patch$
declare
  v_def text := pg_get_functiondef('private.require_reviewed_photo()'::regprocedure);
begin
  if strpos(v_def, 'fonaipdjgiahypcittxo') = 0 then
    raise exception 'require_reviewed_photo cambió: revisa este parche.';
  end if;
  execute replace(v_def, 'fonaipdjgiahypcittxo', 'mbrnyjovkandnhqbkzpo');
end $patch$;

-- Sin clave de OpenAI en Vault los textos pasan sin revisar; con ella se revisan igual que en producción.
do $patch$
declare
  v_def text := pg_get_functiondef('private.moderate_text()'::regprocedure);
  v_find constant text := 'if auth.uid() is null then';
begin
  if strpos(v_def, v_find) = 0 then
    raise exception 'moderate_text cambió: revisa este parche.';
  end if;
  execute replace(v_def, v_find, 'if auth.uid() is null or public.moderation_api_key() is null then');
end $patch$;
