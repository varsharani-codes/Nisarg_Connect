-- ==============================================================================
-- NisargConnect: Phase 5 - Persistent Likes & Comments Migration (Verified Schema)
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard > SQL Editor > Database).
-- DO NOT run in the "Logs" query editor (ClickHouse).
-- This script is completely IDEMPOTENT: safe to run multiple times without data loss.

-- 1. Ensure UUID Extension is available
create extension if not exists "uuid-ossp";

-- 2. Ensure LIKES Table exists
-- Stores unique like records linking users to posts
create table if not exists public.likes (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  constraint unique_user_post_like unique (user_id, post_id)
);

-- Ensure like table columns exist for older schemas
alter table public.likes add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.likes add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.likes add column if not exists created_at timestamptz default now();

-- Performance Indexes for Likes
create index if not exists idx_likes_user_id on public.likes (user_id);
create index if not exists idx_likes_post_id on public.likes (post_id);
create index if not exists idx_likes_created_at on public.likes (created_at desc);

-- 3. Ensure COMMENTS Table exists
-- Stores post comments linking authors to posts (uses author_id matching schema.sql and posts.author_id)
create table if not exists public.comments (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  author_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamptz default now() not null
);

-- Ensure comment table columns exist for older schemas
alter table public.comments add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.comments add column if not exists author_id uuid references public.profiles(id) on delete cascade;
alter table public.comments add column if not exists content text;
alter table public.comments add column if not exists created_at timestamptz default now();

-- Performance Indexes for Comments
create index if not exists idx_comments_post_id on public.comments (post_id);
create index if not exists idx_comments_author_id on public.comments (author_id);
create index if not exists idx_comments_created_at on public.comments (created_at asc);

-- 4. Enable Row Level Security (RLS) on both tables
alter table public.likes enable row level security;
alter table public.comments enable row level security;

-- 5. Row Level Security Policies for LIKES
drop policy if exists "Likes are viewable by everyone." on public.likes;
create policy "Likes are viewable by everyone." 
  on public.likes for select 
  to public
  using (true);

drop policy if exists "Users can insert their own likes." on public.likes;
create policy "Users can insert their own likes." 
  on public.likes for insert 
  to authenticated
  with check (
    auth.uid() = user_id
  );

drop policy if exists "Users can delete their own likes." on public.likes;
create policy "Users can delete their own likes." 
  on public.likes for delete 
  to authenticated
  using (
    auth.uid() = user_id
  );

-- 6. Row Level Security Policies for COMMENTS
drop policy if exists "Comments are viewable by everyone." on public.comments;
create policy "Comments are viewable by everyone." 
  on public.comments for select 
  to public
  using (true);

drop policy if exists "Authenticated users can create comments." on public.comments;
create policy "Authenticated users can create comments." 
  on public.comments for insert 
  to authenticated
  with check (
    auth.uid() = author_id
  );

drop policy if exists "Users can delete their own comments." on public.comments;
create policy "Users can delete their own comments." 
  on public.comments for delete 
  to authenticated
  using (
    auth.uid() = author_id
  );

drop policy if exists "Users can update their own comments." on public.comments;
create policy "Users can update their own comments." 
  on public.comments for update 
  to authenticated
  using (
    auth.uid() = author_id
  );
