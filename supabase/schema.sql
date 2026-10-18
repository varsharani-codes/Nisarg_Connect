-- ==============================================================================
-- NisargConnect: Complete Database Schema (Master Reference)
-- ==============================================================================
-- Completely IDEMPOTENT: safe to run against new or existing PostgreSQL databases.
-- Preserves existing tables, constraints, foreign keys, and user data.

-- 1. EXTENSIONS
create extension if not exists "uuid-ossp";

-- 2. USERS / PROFILES TABLE (Extends Supabase Auth)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade not null primary key,
  username text unique not null,
  full_name text,
  avatar_url text,
  bio text,
  city text,
  eco_points integer default 0,
  badges text[] default '{}',
  created_at timestamptz default now() not null
);

-- Ensure all profiles columns exist
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists bio text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists eco_points integer default 0;
alter table public.profiles add column if not exists badges text[] default '{}';
alter table public.profiles add column if not exists created_at timestamptz default now();

-- 3. POSTS TABLE
create table if not exists public.posts (
  id uuid default gen_random_uuid() primary key,
  author_id uuid references public.profiles(id) on delete cascade not null,
  content text not null default '',
  image_url text,
  category text default 'General',
  language text default 'en',
  created_at timestamptz default now() not null
);

-- Ensure all posts columns exist
alter table public.posts add column if not exists author_id uuid references public.profiles(id) on delete cascade;
alter table public.posts add column if not exists content text not null default '';
alter table public.posts add column if not exists image_url text;
alter table public.posts add column if not exists category text default 'General';
alter table public.posts add column if not exists language text default 'en';
alter table public.posts add column if not exists created_at timestamptz default now();

create index if not exists idx_posts_author_id on public.posts (author_id);
create index if not exists idx_posts_created_at on public.posts (created_at desc);
create index if not exists idx_posts_category on public.posts (category);

-- 4. SAVED POSTS (BOOKMARKS) TABLE
create table if not exists public.saved_posts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  post_id uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  constraint unique_user_saved_post unique (user_id, post_id)
);

alter table public.saved_posts add column if not exists user_id uuid references auth.users(id) on delete cascade;
alter table public.saved_posts add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.saved_posts add column if not exists created_at timestamptz default now();

create index if not exists idx_saved_posts_user_id on public.saved_posts (user_id);
create index if not exists idx_saved_posts_post_id on public.saved_posts (post_id);
create index if not exists idx_saved_posts_created_at on public.saved_posts (created_at desc);

-- 5. LIKES TABLE
create table if not exists public.likes (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  constraint unique_user_post_like unique (user_id, post_id)
);

alter table public.likes add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.likes add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.likes add column if not exists created_at timestamptz default now();

create index if not exists idx_likes_user_id on public.likes (user_id);
create index if not exists idx_likes_post_id on public.likes (post_id);
create index if not exists idx_likes_created_at on public.likes (created_at desc);

-- 6. COMMENTS TABLE
create table if not exists public.comments (
  id uuid default gen_random_uuid() primary key,
  post_id uuid references public.posts(id) on delete cascade not null,
  author_id uuid references public.profiles(id) on delete cascade not null,
  content text not null,
  created_at timestamptz default now() not null
);

alter table public.comments add column if not exists post_id uuid references public.posts(id) on delete cascade;
alter table public.comments add column if not exists author_id uuid references public.profiles(id) on delete cascade;
alter table public.comments add column if not exists content text;
alter table public.comments add column if not exists created_at timestamptz default now();

create index if not exists idx_comments_post_id on public.comments (post_id);
create index if not exists idx_comments_author_id on public.comments (author_id);
create index if not exists idx_comments_created_at on public.comments (created_at asc);

-- 7. FOLLOWS TABLE
create table if not exists public.follows (
  follower_id uuid references public.profiles(id) on delete cascade not null,
  following_id uuid references public.profiles(id) on delete cascade not null,
  created_at timestamptz default now() not null,
  primary key (follower_id, following_id)
);

create index if not exists idx_follows_follower on public.follows (follower_id);
create index if not exists idx_follows_following on public.follows (following_id);

-- 8. ENVIRONMENTAL ISSUES TABLE
create table if not exists public.issues (
  id uuid default gen_random_uuid() primary key,
  reporter_id uuid references public.profiles(id) on delete cascade not null,
  category text not null,
  description text not null,
  image_url text,
  location_lat double precision,
  location_lng double precision,
  status text default 'Submitted' check (status in ('Submitted', 'Under Review', 'Resolved', 'Rejected')),
  created_at timestamptz default now() not null
);

create index if not exists idx_issues_reporter_id on public.issues (reporter_id);
create index if not exists idx_issues_status on public.issues (status);

-- 9. ECO ACTIONS TABLE
create table if not exists public.eco_actions (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  action_type text not null,
  points_earned integer not null default 0,
  is_verified boolean default false,
  created_at timestamptz default now() not null
);

create index if not exists idx_eco_actions_user_id on public.eco_actions (user_id);

-- 10. CAMPAIGNS TABLE
create table if not exists public.campaigns (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text not null,
  goal integer not null,
  image_url text,
  creator_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz default now() not null
);

create index if not exists idx_campaigns_creator_id on public.campaigns (creator_id);

-- 11. CAMPAIGN PARTICIPANTS TABLE
create table if not exists public.campaign_participants (
  campaign_id uuid references public.campaigns(id) on delete cascade not null,
  user_id uuid references public.profiles(id) on delete cascade not null,
  joined_at timestamptz default now() not null,
  primary key (campaign_id, user_id)
);

create index if not exists idx_campaign_participants_user on public.campaign_participants (user_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.saved_posts enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.issues enable row level security;
alter table public.eco_actions enable row level security;
alter table public.campaigns enable row level security;
alter table public.campaign_participants enable row level security;

-- Profiles Policies
drop policy if exists "Public profiles are viewable by everyone." on public.profiles;
create policy "Public profiles are viewable by everyone." 
  on public.profiles for select to public using (true);

drop policy if exists "Users can insert their own profile." on public.profiles;
create policy "Users can insert their own profile." 
  on public.profiles for insert to authenticated with check (auth.uid() = id);

drop policy if exists "Users can update own profile." on public.profiles;
create policy "Users can update own profile." 
  on public.profiles for update to authenticated using (auth.uid() = id);

-- Posts Policies
drop policy if exists "Posts are viewable by everyone." on public.posts;
create policy "Posts are viewable by everyone." 
  on public.posts for select to public using (true);

drop policy if exists "Authenticated users can create posts." on public.posts;
create policy "Authenticated users can create posts." 
  on public.posts for insert to authenticated with check (auth.uid() = author_id);

drop policy if exists "Users can update their own posts." on public.posts;
create policy "Users can update their own posts." 
  on public.posts for update to authenticated using (auth.uid() = author_id);

drop policy if exists "Users can delete their own posts." on public.posts;
create policy "Users can delete their own posts." 
  on public.posts for delete to authenticated using (auth.uid() = author_id);

-- Saved Posts Policies
drop policy if exists "Users can view their own saved posts." on public.saved_posts;
create policy "Users can view their own saved posts." 
  on public.saved_posts for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users can save posts." on public.saved_posts;
create policy "Users can save posts." 
  on public.saved_posts for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can unsave posts." on public.saved_posts;
create policy "Users can unsave posts." 
  on public.saved_posts for delete to authenticated using (auth.uid() = user_id);

-- Likes Policies
drop policy if exists "Likes are viewable by everyone." on public.likes;
create policy "Likes are viewable by everyone." 
  on public.likes for select to public using (true);

drop policy if exists "Users can insert their own likes." on public.likes;
create policy "Users can insert their own likes." 
  on public.likes for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own likes." on public.likes;
create policy "Users can delete their own likes." 
  on public.likes for delete to authenticated using (auth.uid() = user_id);

-- Comments Policies
drop policy if exists "Comments are viewable by everyone." on public.comments;
create policy "Comments are viewable by everyone." 
  on public.comments for select to public using (true);

drop policy if exists "Authenticated users can create comments." on public.comments;
create policy "Authenticated users can create comments." 
  on public.comments for insert to authenticated with check (auth.uid() = author_id);

drop policy if exists "Users can delete their own comments." on public.comments;
create policy "Users can delete their own comments." 
  on public.comments for delete to authenticated using (auth.uid() = author_id);

drop policy if exists "Users can update their own comments." on public.comments;
create policy "Users can update their own comments." 
  on public.comments for update to authenticated using (auth.uid() = author_id);

-- Follows Policies
drop policy if exists "Follows are viewable by everyone." on public.follows;
create policy "Follows are viewable by everyone." 
  on public.follows for select to public using (true);

drop policy if exists "Users can follow other users." on public.follows;
create policy "Users can follow other users." 
  on public.follows for insert to authenticated with check (auth.uid() = follower_id);

drop policy if exists "Users can unfollow other users." on public.follows;
create policy "Users can unfollow other users." 
  on public.follows for delete to authenticated using (auth.uid() = follower_id);

-- Issues (Reports) Policies
drop policy if exists "Issues are viewable by everyone." on public.issues;
create policy "Issues are viewable by everyone." 
  on public.issues for select to public using (true);

drop policy if exists "Authenticated users can report issues." on public.issues;
create policy "Authenticated users can report issues." 
  on public.issues for insert to authenticated with check (auth.uid() = reporter_id);

-- Eco Actions Policies
drop policy if exists "Eco actions are viewable by everyone." on public.eco_actions;
create policy "Eco actions are viewable by everyone." 
  on public.eco_actions for select to public using (true);

drop policy if exists "Authenticated users can record eco actions." on public.eco_actions;
create policy "Authenticated users can record eco actions." 
  on public.eco_actions for insert to authenticated with check (auth.uid() = user_id);

-- Campaigns Policies
drop policy if exists "Campaigns are viewable by everyone." on public.campaigns;
create policy "Campaigns are viewable by everyone." 
  on public.campaigns for select to public using (true);

drop policy if exists "Authenticated users can create campaigns." on public.campaigns;
create policy "Authenticated users can create campaigns." 
  on public.campaigns for insert to authenticated with check (auth.uid() = creator_id);

drop policy if exists "Creators can update their campaigns." on public.campaigns;
create policy "Creators can update their campaigns." 
  on public.campaigns for update to authenticated using (auth.uid() = creator_id);

drop policy if exists "Creators can delete their campaigns." on public.campaigns;
create policy "Creators can delete their campaigns." 
  on public.campaigns for delete to authenticated using (auth.uid() = creator_id);

-- Campaign Participants Policies
drop policy if exists "Campaign participants are viewable by everyone." on public.campaign_participants;
create policy "Campaign participants are viewable by everyone." 
  on public.campaign_participants for select to public using (true);

drop policy if exists "Authenticated users can join campaigns." on public.campaign_participants;
create policy "Authenticated users can join campaigns." 
  on public.campaign_participants for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users can leave campaigns." on public.campaign_participants;
create policy "Users can leave campaigns." 
  on public.campaign_participants for delete to authenticated using (auth.uid() = user_id);

-- ==============================================================================
-- AUTOMATIC PROFILE CREATION TRIGGER & TAMPER PROTECTION
-- ==============================================================================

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

  clean_username := lower(regexp_replace(raw_username, '[^a-zA-Z0-9_]', '_', 'g'));
  if clean_username = '' or clean_username is null then
    clean_username := 'eco_member';
  end if;

  temp_username := clean_username;
  while exists (select 1 from public.profiles where username = temp_username and id <> new.id) loop
    counter := counter + 1;
    temp_username := clean_username || counter::text;
  end loop;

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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Protect privileged fields from client tampering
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
