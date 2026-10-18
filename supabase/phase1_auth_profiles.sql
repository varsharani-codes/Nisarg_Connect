-- ==============================================================================
-- NisargConnect: Phase 1 - Authentication & User Profiles Migration
-- ==============================================================================
-- Run this script in your Supabase SQL Editor (Dashboard > SQL Editor > New query).
-- This script is idempotent: it will not destroy existing data or tables.

-- 1. Enable UUID Extension
create extension if not exists "uuid-ossp";

-- 2. Ensure Profiles Table exists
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

-- 3. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;

-- 4. RLS Policies for Profiles (Idempotent: drop and recreate to prevent conflicts)
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
create policy "Public profiles are viewable by everyone." 
  on public.profiles for select 
  to public
  using (true);

drop policy if exists "Users can insert their own profile." on public.profiles;
create policy "Users can insert their own profile." 
  on public.profiles for insert 
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile." on public.profiles;
create policy "Users can update own profile." 
  on public.profiles for update 
  to authenticated
  using (auth.uid() = id);

-- 5. Automatic Profile Creation Trigger Function
-- This function runs automatically whenever a new user signs up via Supabase Auth.
-- It handles username conflicts safely by appending an incrementing number.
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

  -- Sanitize username: keep only lowercase letters, numbers, and underscores
  clean_username := lower(regexp_replace(raw_username, '[^a-zA-Z0-9_]', '_', 'g'));
  if clean_username = '' or clean_username is null then
    clean_username := 'eco_member';
  end if;

  -- Ensure uniqueness: if username is taken, append 1, 2, 3...
  temp_username := clean_username;
  while exists (select 1 from public.profiles where username = temp_username) loop
    counter := counter + 1;
    temp_username := clean_username || counter::text;
  end loop;

  -- Insert the new user's profile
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

-- 6. Attach Trigger to auth.users table
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Security Protection Trigger
-- Prevents authenticated users from maliciously altering privileged fields
-- (e.g., eco_points, badges, or modifying another user's id) during client updates.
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

-- 8. Backfill existing auth users (if any exist without a profile)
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
