do $$
declare
  v_missing text;
begin
  select string_agg(expected.id, ', ')
    into v_missing
    from (values ('post-photos'), ('avatars'), ('covers')) as expected(id)
   where not exists (select 1 from storage.buckets b where b.id = expected.id);

  if v_missing is not null then
    raise exception 'faltan buckets de storage: %', v_missing;
  end if;
end
$$;

update storage.buckets
   set file_size_limit    = 8388608,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'post-photos';

update storage.buckets
   set file_size_limit    = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'avatars';

update storage.buckets
   set file_size_limit    = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'covers';