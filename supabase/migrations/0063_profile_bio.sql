-- La app pedía una biografía que ninguna columna guardaba: se perdía al recargar.
-- Es un texto público del perfil: lo lee cualquier sesión y pasa por el filtro de textos.
alter table public.profiles
  add column bio text constraint profiles_bio_length check (char_length(bio) <= 160);

-- `authenticated` lee `profiles` por columnas; UPDATE ya es de tabla y lo limita RLS.
grant select (bio) on public.profiles to authenticated;

drop trigger trg_moderate_text on public.profiles;
create trigger trg_moderate_text
  before insert or update of username, display_name, instagram_username, bio on public.profiles
  for each row execute function private.moderate_text('username', 'display_name', 'instagram_username', 'bio');
