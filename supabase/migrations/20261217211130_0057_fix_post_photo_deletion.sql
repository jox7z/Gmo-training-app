-- Borrar una publicación con foto fallaba siempre (42501): `purge_post_media`
-- borraba en storage.objects por SQL y Supabase lo rechaza. El mismo trigger
-- tumbaba `delete_user_account` si la cuenta tenía publicaciones con foto.
-- El cliente borra el archivo por la API de Storage (`deletePost`, `deleteUserFiles`).

drop trigger if exists trg_purge_post_media on public.posts;
drop function if exists private.purge_post_media();
