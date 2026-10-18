-- ==============================================================================
-- NisargConnect: Phase 4 - Persistent Saved Posts (Bookmarks) Migration (Verified)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard > SQL Editor > Database).
-- DO NOT run in the "Logs" query editor (ClickHouse).
-- This script is completely IDEMPOTENT: it will not destroy existing data or tables.

-- 1. Ensure UUID Extension is enabled
create extension if not exists "uuid-ossp";

-- 2. Create saved_posts table
create table if not exists public.saved_posts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  constraint unique_user_saved_post unique (user_id, post_id)
);

-- Ensure columns exist for older partially created tables
alter table public.saved_posts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.saved_posts add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.saved_posts add column if not exists created_at timestamptz default now();

-- 3. Create Performance Indexes for Fast Lookups
create index if not exists idx_saved_posts_user_id on public.saved_posts (user_id);
create index if not exists idx_saved_posts_post_id on public.saved_posts (post_id);
create index if not exists idx_saved_posts_created_at on public.saved_posts (created_at desc);

-- 4. Enable Row Level Security (RLS) on saved_posts
alter table public.saved_posts enable row level security;

-- 5. Row Level Security Policies
-- A) Select: Users can only view their own saved posts
drop policy if exists "Users can view their own saved posts." on public.saved_posts;
create policy "Users can view their own saved posts." 
  on public.saved_posts for select 
  to authenticated
  using (
    auth.uid() = user_id
  );

-- B) Insert: Users can only save posts under their own authenticated user_id
drop policy if exists "Users can save posts." on public.saved_posts;
create policy "Users can save posts." 
  on public.saved_posts for insert 
  to authenticated
  with check (
    auth.uid() = user_id
  );

-- C) Delete: Users can only unsave their own saved posts
drop policy if exists "Users can unsave posts." on public.saved_posts;
create policy "Users can unsave posts." 
  on public.saved_posts for delete 
  to authenticated
  using (
    auth.uid() = user_id
  );
