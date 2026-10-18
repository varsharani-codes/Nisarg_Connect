-- ==============================================================================
-- NisargConnect: Phase 2 - User Profile Integration & Storage Setup
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard > SQL Editor > New query).
-- This script is completely IDEMPOTENT: it will not destroy existing data or tables.

-- 1. Ensure UUID Extension is enabled
create extension if not exists "uuid-ossp";

-- 2. Ensure Profiles Table exists with all required fields
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique not null,
  full_name text,
  avatar_url text,
  bio text,
  city text,
  eco_points integer default 0,
  badges text[] default '{}',
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Ensure all specific columns exist (in case profiles was created in an earlier state)
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists eco_points integer default 0;
alter table public.profiles add column if not exists badges text[] default '{}';
alter table public.profiles add column if not exists created_at timestamp with time zone default timezone('utc'::text, now()) not null;

-- 3. Enable Row Level Security (RLS) on Profiles
alter table public.profiles enable row level security;

-- 4. RLS Policies for Profiles
-- A) Public read: Anyone can read profiles
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
create policy "Public profiles are viewable by everyone." 
  on public.profiles for select 
  to public
  using (true);

-- B) User insert: Authenticated users can insert their own profile
drop policy if exists "Users can insert their own profile." on public.profiles;
create policy "Users can insert their own profile." 
  on public.profiles for insert 
  to authenticated
  with check (auth.uid() = id);

-- C) User update: Authenticated users can only update their own profile
drop policy if exists "Users can update own profile." on public.profiles;
create policy "Users can update own profile." 
  on public.profiles for update 
  to authenticated
  using (auth.uid() = id);

-- 5. Automatic Profile Creation Trigger Function
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  raw_username text;
  clean_username text;
  user_full_name text;
  temp_username text;
  counter int := 0;
begin
  user_full_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(new.email, '@', 1)
  );

  raw_username := coalesce(
    new.raw_user_meta_data->>'username',
    split_part(new.email, '@', 1)
  );

  -- Sanitize username: keep only lowercase alphanumeric and underscore
  clean_username := lower(regexp_replace(raw_username, '[^a-zA-Z0-9_]', '_', 'g'));
  if clean_username = '' or clean_username is null then
    clean_username := 'eco_member';
  end if;

  -- Ensure uniqueness: if username already exists, append incrementing counter
  temp_username := clean_username;
  while exists (select 1 from public.profiles where username = temp_username and id <> new.id) loop
    counter := counter + 1;
    temp_username := clean_username || counter::text;
  end loop;

  -- Insert profile for new auth user
  insert into public.profiles (id, username, full_name, avatar_url)
  values (
    new.id,
    temp_username,
    user_full_name,
    coalesce(
      new.raw_user_meta_data->>'avatar_url',
      'https://ui-avatars.com/api/?name=' || replace(user_full_name, ' ', '+') || '&background=16a34a&color=fff'
    )
  )
  on conflict (id) do update set
    full_name = coalesce(excluded.full_name, profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, profiles.avatar_url);

  return new;
end;
$$;

-- Attach trigger to auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 6. Tamper-Proof Trigger on Profiles
-- Prevents clients from illegally changing their eco_points, badges, id, or created_at
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
security definer
as $$
begin
  if auth.role() = 'authenticated' then
    new.eco_points := old.eco_points;
    new.badges := old.badges;
    new.id := old.id;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists on_profile_update_protect on public.profiles;
create trigger on_profile_update_protect
  before update on public.profiles
  for each row execute procedure public.protect_profile_privileged_fields();

-- 7. Supabase Storage Setup: Avatars Bucket
-- Insert public storage bucket for user avatars if not already present
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880, -- 5 MB limit
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];

-- 8. Storage Row Level Security (RLS) Policies for 'avatars' Bucket
-- A) Public read: Anyone can view avatars
drop policy if exists "Avatar images are publicly accessible." on storage.objects;
create policy "Avatar images are publicly accessible." 
  on storage.objects for select 
  to public
  using (bucket_id = 'avatars');

-- B) User upload: Authenticated users can upload to their own user folder (avatars/<user_id>/...)
drop policy if exists "Users can upload their own avatar image." on storage.objects;
create policy "Users can upload their own avatar image." 
  on storage.objects for insert 
  to authenticated
  with check (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- C) User update: Authenticated users can overwrite/update files in their own folder
drop policy if exists "Users can update their own avatar image." on storage.objects;
create policy "Users can update their own avatar image." 
  on storage.objects for update 
  to authenticated
  using (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- D) User delete: Authenticated users can delete files in their own folder
drop policy if exists "Users can delete their own avatar image." on storage.objects;
create policy "Users can delete their own avatar image." 
  on storage.objects for delete 
  to authenticated
  using (
    bucket_id = 'avatars' 
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- 9. Backfill existing auth users (if any exist in auth.users without a profile)
insert into public.profiles (id, username, full_name, avatar_url)
select 
  u.id,
  'user_' || substr(u.id::text, 1, 8),
  coalesce(u.raw_user_meta_data->>'full_name', split_part(u.email, '@', 1)),
  'https://ui-avatars.com/api/?name=User&background=16a34a&color=fff'
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
)
on conflict (id) do nothing;
