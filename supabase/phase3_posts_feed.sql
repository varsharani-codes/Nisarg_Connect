-- ==============================================================================
-- NisargConnect: Phase 3 - Posts & Community Feed Migration (Verified)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard > SQL Editor > Database).
-- DO NOT run in the "Logs" query editor (ClickHouse).
-- This script is completely IDEMPOTENT: it will not destroy existing data or tables.

-- 1. Ensure UUID Extension is enabled
create extension if not exists "uuid-ossp";

-- 2. Create or Ensure Posts Table exists
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  image_url text,
  category text default 'General',
  language text default 'en',
  created_at timestamptz default now() not null
);

-- Ensure all specific columns exist (for safe upgrades from older schema versions)
alter table public.posts add column if not exists author_id uuid references public.profiles(id) on delete cascade;
alter table public.posts add column if not exists content text not null default '';
alter table public.posts add column if not exists image_url text;
alter table public.posts add column if not exists category text default 'General';
alter table public.posts add column if not exists language text default 'en';
alter table public.posts add column if not exists created_at timestamptz default now();

-- 3. Create Performance Indexes for Fast Feed Queries
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_author_id on public.posts (author_id);
create index if not exists idx_posts_category on public.posts (category);

-- 4. Enable Row Level Security (RLS) on Posts Table
alter table public.posts enable row level security;

-- 5. Posts Row Level Security Policies
-- A) Public read: Anyone can read posts in the feed
drop policy if exists "Posts are viewable by everyone." on public.posts;
create policy "Posts are viewable by everyone." 
  on public.posts for select 
  to public
  using (true);

-- B) Authenticated insert: Authenticated users can only create posts with their own author_id
drop policy if exists "Authenticated users can create posts." on public.posts;
create policy "Authenticated users can create posts." 
  on public.posts for insert 
  to authenticated
  with check (
    auth.uid() = author_id
  );

-- C) Author update: Users can only edit their own posts
drop policy if exists "Users can update their own posts." on public.posts;
create policy "Users can update their own posts." 
  on public.posts for update 
  to authenticated
  using (
    auth.uid() = author_id
  );

-- D) Author delete: Users can only delete their own posts
drop policy if exists "Users can delete their own posts." on public.posts;
create policy "Users can delete their own posts." 
  on public.posts for delete 
  to authenticated
  using (
    auth.uid() = author_id
  );

-- 6. Supabase Storage Setup: 'posts' Bucket for Post Images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'posts',
  'posts',
  true,
  10485760, -- 10 MB limit for post images
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- Also ensure 'images' bucket is available as a fallback
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'images',
  'images',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true;

-- 7. Storage Row Level Security (RLS) Policies for 'posts' Bucket
-- A) Public view for post images
drop policy if exists "Post images are publicly accessible." on storage.objects;
create policy "Post images are publicly accessible." 
  on storage.objects for select 
  to public
  using (bucket_id in ('posts', 'images'));

-- B) Authenticated users can upload post images into their own user folder (posts/<user_id>/...)
drop policy if exists "Authenticated users can upload post images." on storage.objects;
create policy "Authenticated users can upload post images." 
  on storage.objects for insert 
  to authenticated
  with check (
    bucket_id in ('posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- C) Authors can update images in their own folder
drop policy if exists "Users can update their own post images." on storage.objects;
create policy "Users can update their own post images." 
  on storage.objects for update 
  to authenticated
  using (
    bucket_id in ('posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- D) Authors can delete images in their own folder
drop policy if exists "Users can delete their own post images." on storage.objects;
create policy "Users can delete their own post images." 
  on storage.objects for delete 
  to authenticated
  using (
    bucket_id in ('posts', 'images')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
