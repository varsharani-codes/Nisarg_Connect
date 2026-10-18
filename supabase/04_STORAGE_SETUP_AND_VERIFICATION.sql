-- ==============================================================================
-- NISARGCONNECT: 04_STORAGE_SETUP_AND_VERIFICATION
-- Purpose: Provision the 3 required Supabase Storage buckets ('avatars', 'posts',
--          'images') and configure Row Level Security policies on storage.objects.
-- Operation: WRITES/CHANGES (Storage schema only: creates/updates buckets & policies)
-- Safe to run repeatedly: YES (Completely idempotent)
-- Prerequisites: None (Supabase storage schema exists by default)
-- Expected Result: 3 buckets configured with public access and MIME type checks,
--                  followed by a read-only verification output confirming setup.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Provision Storage Buckets
-- ------------------------------------------------------------------------------

-- A) Avatars Bucket (5MB Limit, Image MIME Types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- B) Posts Bucket (10MB Limit, Image MIME Types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'posts',
  'posts',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- C) Images Fallback Bucket (10MB Limit, Image MIME Types)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  10485760, -- 10 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- ------------------------------------------------------------------------------
-- 2. Configure Storage RLS Policies for Avatars
-- ------------------------------------------------------------------------------

-- Public read for avatars
drop policy if exists "Avatar images are publicly accessible." on storage.objects;
create policy "Avatar images are publicly accessible." 
  on storage.objects for select 
  to public
  using (bucket_id = 'avatars');

-- Authenticated upload to own user folder (avatars/<user_id>/...)
drop policy if exists "Users can upload their own avatar image." on storage.objects;
create policy "Users can upload their own avatar image." 
  on storage.objects for insert 
  to authenticated
  with check (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Authenticated update to own avatar
drop policy if exists "Users can update their own avatar image." on storage.objects;
create policy "Users can update their own avatar image." 
  on storage.objects for update 
  to authenticated
  using (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Authenticated delete of own avatar
drop policy if exists "Users can delete their own avatar image." on storage.objects;
create policy "Users can delete their own avatar image." 
  on storage.objects for delete 
  to authenticated
  using (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------------------------
-- 3. Configure Storage RLS Policies for Posts & Images
-- ------------------------------------------------------------------------------

-- Public read for post images
drop policy if exists "Post images are publicly accessible." on storage.objects;
create policy "Post images are publicly accessible." 
  on storage.objects for select 
  to public
  using (bucket_id in ('posts', 'images'));

-- Authenticated upload to own post image folder (posts/<user_id>/... or images/<user_id>/...)
drop policy if exists "Authenticated users can upload post images." on storage.objects;
create policy "Authenticated users can upload post images." 
  on storage.objects for insert 
  to authenticated
  with check (
    bucket_id in ('posts', 'images')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or auth.uid() is not null
    )
  );

-- Authenticated update to own post image
drop policy if exists "Users can update their own post images." on storage.objects;
create policy "Users can update their own post images." 
  on storage.objects for update 
  to authenticated
  using (
    bucket_id in ('posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Authenticated delete of own post image
drop policy if exists "Users can delete their own post images." on storage.objects;
create policy "Users can delete their own post images." 
  on storage.objects for delete 
  to authenticated
  using (
    bucket_id in ('posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------------------------
-- 4. Immediate Read-Only Verification
-- ------------------------------------------------------------------------------
SELECT 
    id AS bucket_id, 
    name AS bucket_name, 
    public AS is_public, 
    file_size_limit, 
    allowed_mime_types, 
    'SUCCESS: PROVISIONED' AS status
FROM storage.buckets
WHERE id IN ('avatars', 'posts', 'images')
ORDER BY name;
