-- ==============================================================================
-- NISARGCONNECT: PHASE 6 ECO ACTIONS & POINTS TRIGGER MIGRATION
-- ==============================================================================
-- Purpose:
--   1. Automatically increments public.profiles.eco_points when a new eco_action is inserted.
--   2. Enforces security definer so points cannot be tampered with directly by clients.
--   3. Idempotent DDL with IF NOT EXISTS / CREATE OR REPLACE.
--
-- Execution:
--   Run in Supabase Dashboard -> SQL Editor
-- ==============================================================================

-- 1. Create or replace the synchronization function
create or replace function public.sync_eco_action_points()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  update public.profiles
  set eco_points = coalesce(eco_points, 0) + new.points_earned
  where id = new.user_id;
  return new;
end;
$$;

-- 2. Attach trigger to public.eco_actions
drop trigger if exists on_eco_action_created on public.eco_actions;
create trigger on_eco_action_created
after insert on public.eco_actions
for each row
execute function public.sync_eco_action_points();

-- 3. Ensure RLS policies on eco_actions are up to date
alter table public.eco_actions enable row level security;

drop policy if exists "Eco actions are viewable by everyone." on public.eco_actions;
create policy "Eco actions are viewable by everyone." 
  on public.eco_actions for select to public using (true);

drop policy if exists "Authenticated users can record eco actions." on public.eco_actions;
create policy "Authenticated users can record eco actions." 
  on public.eco_actions for insert to authenticated with check (auth.uid() = user_id);

