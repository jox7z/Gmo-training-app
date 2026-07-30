drop policy if exists "avatars read public" on storage.objects;
drop policy if exists "avatars read own prefix" on storage.objects;

create policy "avatars read own prefix"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "covers public read" on storage.objects;
drop policy if exists "covers read own prefix" on storage.objects;

create policy "covers read own prefix"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "post-photos read auth" on storage.objects;
drop policy if exists "post-photos read own prefix" on storage.objects;

create policy "post-photos read own prefix"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'post-photos'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "covers owner insert" on storage.objects;
create policy "covers owner insert"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "covers owner update" on storage.objects;
create policy "covers owner update"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "covers owner delete" on storage.objects;
create policy "covers owner delete"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );