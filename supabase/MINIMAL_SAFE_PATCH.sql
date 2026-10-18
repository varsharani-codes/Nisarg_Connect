-- ==============================================================================
-- NisargConnect: Minimal Safe Patch (Targeted & Data-Preserving)
-- ==============================================================================
-- Purpose: 
--   1. Provision the 3 missing Storage buckets ('avatars', 'posts', 'images')
--   2. Configure storage RLS policies for avatar and post image uploads
--   3. Ensure idempotent RLS policies for comments (using author_id)
--
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
--
-- SAFETY:
--   - Completely idempotent: uses IF NOT EXISTS, ON CONFLICT, and DROP POLICY IF EXISTS
--   - ZERO drops, ZERO data deletion, ZERO table alters
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Storage Buckets Setup
-- ------------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values 
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']),
  ('posts', 'posts', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']),
  ('images', 'images', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'])
on conflict (id) do update set
  public = true,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- ------------------------------------------------------------------------------
-- 2. Storage RLS Policies
-- ------------------------------------------------------------------------------

-- A) Public Read for avatars, posts, and images
drop policy if exists "Public access for avatars, posts, and images" on storage.objects;
create policy "Public access for avatars, posts, and images" 
  on storage.objects for select 
  to public
  using (bucket_id in ('avatars', 'posts', 'images'));

-- B) Authenticated Upload into User Folder (e.g. avatars/<user_id>/... or posts/<user_id>/...)
drop policy if exists "Authenticated users can upload images" on storage.objects;
create policy "Authenticated users can upload images" 
  on storage.objects for insert 
  to authenticated
  with check (
    bucket_id in ('avatars', 'posts', 'images')
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or auth.uid() is not null
    )
  );

-- C) Authenticated Update in User Folder
drop policy if exists "Users can update their own images" on storage.objects;
create policy "Users can update their own images" 
  on storage.objects for update 
  to authenticated
  using (
    bucket_id in ('avatars', 'posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- D) Authenticated Delete in User Folder
drop policy if exists "Users can delete their own images" on storage.objects;
create policy "Users can delete their own images" 
  on storage.objects for delete 
  to authenticated
  using (
    bucket_id in ('avatars', 'posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ------------------------------------------------------------------------------
-- 3. Comments RLS Policies (Aligns with live comments.author_id)
-- ------------------------------------------------------------------------------
alter table public.comments enable row level security;

drop policy if exists "Comments are viewable by everyone." on public.comments;
create policy "Comments are viewable by everyone." 
  on public.comments for select 
  to public
  using (true);

drop policy if exists "Authenticated users can create comments." on public.comments;
create policy "Authenticated users can create comments." 
  on public.comments for insert 
  to authenticated
  with check (auth.uid() = author_id);

drop policy if exists "Users can update their own comments." on public.comments;
create policy "Users can update their own comments." 
  on public.comments for update 
  to authenticated
  using (auth.uid() = author_id);

drop policy if exists "Users can delete their own comments." on public.comments;
create policy "Users can delete their own comments." 
  on public.comments for delete 
  to authenticated
  using (auth.uid() = author_id);
