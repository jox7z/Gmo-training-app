-- Filtro de contenido: ningún texto ni foto pública se guarda sin revisión.
-- Textos: triggers que consultan OpenAI. Fotos: solo la función `upload_photo`
-- puede escribir en los buckets. Si la revisión falla, no se publica.
-- Requiere antes el secreto `openai_api_key` en Vault y `upload_photo` desplegada.

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'openai_api_key') then
    raise exception 'Falta el secreto openai_api_key en Vault: sin él nadie podría publicar.';
  end if;
end;
$$;

create extension if not exists http with schema extensions;

-- La lee `upload_photo` con service_role. Nunca debe llegar al cliente.
create or replace function public.moderation_api_key()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'openai_api_key' limit 1;
$$;
revoke all on function public.moderation_api_key() from public, anon, authenticated;
grant execute on function public.moderation_api_key() to service_role;

-- Argumentos: columnas de texto que ve otra gente. Solo revisa lo que cambia.
create or replace function private.moderate_text()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;
revoke all on function private.moderate_text() from public, anon, authenticated;

-- Argumentos: columna y bucket. Solo acepta fotos revisadas y subidas por quien escribe.
create or replace function private.require_reviewed_photo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;
revoke all on function private.require_reviewed_photo() from public, anon, authenticated;

create trigger trg_moderate_text
  before insert or update of username, display_name, instagram_username on public.profiles
  for each row execute function private.moderate_text('username', 'display_name', 'instagram_username');
create trigger trg_moderate_text
  before insert or update of title, subtitle, caption on public.posts
  for each row execute function private.moderate_text('title', 'subtitle', 'caption');
create trigger trg_moderate_text
  before insert or update of body on public.post_comments
  for each row execute function private.moderate_text('body');
create trigger trg_moderate_text
  before insert or update of body on public.event_comments
  for each row execute function private.moderate_text('body');
create trigger trg_moderate_text
  before insert or update of title, description, location, metric on public.events
  for each row execute function private.moderate_text('title', 'description', 'location', 'metric');
create trigger trg_moderate_text
  before insert or update of name, description on public.communities
  for each row execute function private.moderate_text('name', 'description');

create trigger trg_require_reviewed_photo
  before insert or update of avatar_url on public.profiles
  for each row execute function private.require_reviewed_photo('avatar_url', 'avatars');
create trigger trg_require_reviewed_photo
  before insert or update of photo_url on public.posts
  for each row execute function private.require_reviewed_photo('photo_url', 'post-photos');
create trigger trg_require_reviewed_photo
  before insert or update of cover_url on public.events
  for each row execute function private.require_reviewed_photo('cover_url', 'covers');
create trigger trg_require_reviewed_photo
  before insert or update of cover_url on public.communities
  for each row execute function private.require_reviewed_photo('cover_url', 'covers');

-- Solo `upload_photo` (service_role) escribe. Leer y borrar lo propio sigue igual.
drop policy if exists "avatars insert own prefix" on storage.objects;
drop policy if exists "avatars update own prefix" on storage.objects;
drop policy if exists "post-photos insert own prefix" on storage.objects;
drop policy if exists "post-photos update own prefix" on storage.objects;
drop policy if exists "covers owner insert" on storage.objects;
drop policy if exists "covers owner update" on storage.objects;

-- Las RPC `publish_*` son el único camino: un INSERT directo permitiría metadata
-- inventada. La app tampoco crea ejercicios propios, que leería todo el mundo.
revoke insert, update on public.posts from authenticated, anon;
revoke insert, update on public.exercises from authenticated, anon;

-- El nombre del registro llegaba aquí sin usuario y, por tanto, sin revisar.
-- `complete_signup` guarda el real y ese sí pasa por el filtro.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
$$;
