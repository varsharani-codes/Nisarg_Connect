# NisargConnect: Comprehensive Supabase Database & SQL Audit Report

**Date:** October 2026  
**Auditor:** Senior Supabase & PostgreSQL Systems Engineer  
**Target Environment:** `https://<your-project-id>.supabase.co`  
**Application Stack:** React 19, Vite 8, `@supabase/supabase-js` v2.117.3

---

## 1. Executive Summary

A comprehensive, end-to-end audit was conducted across all SQL migrations in `supabase/`, all frontend database queries in `src/`, and the live Supabase PostgreSQL database. 

### Key Findings
1. **Critical Column Mismatch (`comments.author_id` vs `comments.user_id`):** The live PostgreSQL table `public.comments` was created with `author_id uuid references public.profiles(id)` (matching `posts.author_id`). The draft Phase 5 migration script and frontend `AppContext.jsx` assumed `user_id`. When PostgreSQL evaluated RLS policies referencing non-existent `user_id`, or when frontend code passed `user_id`, PostgreSQL threw error `42703 (column "user_id" does not exist)`.
2. **Supabase Studio SQL Editor "Backend Error":** Supabase Studio's HTTP query proxy (`pg-meta`) returns `Backend error! Retry your query. Please contact support if this continues` when compound statements fail on column-not-found errors or when procedural `DO $$` blocks with runtime catalog casts (`'public.likes'::regclass`) abort.
3. **Logs Explorer Engine Confusion:** An earlier attempt to inspect the database returned `ERROR: 42703: column "table_name" does not exist` because the query was run inside Supabase's ClickHouse-backed Logs Query Editor instead of PostgreSQL's **SQL Editor → Database**.
4. **Storage Bucket Provisioning:** The live database currently has 0 storage buckets provisioned in `storage.buckets`. Image and avatar uploads require the buckets `avatars`, `posts`, and `images` to be provisioned.
5. **Master Schema Incompleteness:** The legacy `schema.sql` lacked the `saved_posts` table, had no RLS policies on `follows`, `eco_actions`, `campaigns`, and `campaign_participants`, and lacked idempotent `IF NOT EXISTS` / `DROP POLICY IF EXISTS` guards.

---

## 2. Feature & Database Dependency Map

| Frontend Feature | Primary Table | Key Columns & Types | Foreign Key Targets | RLS Rules | Storage / Triggers |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Authentication & Profiles** | `public.profiles` | `id uuid PK`, `username text UNIQUE`, `full_name text`, `avatar_url text`, `bio text`, `city text`, `eco_points int`, `badges text[]`, `created_at timestamptz` | `id -> auth.users(id) ON DELETE CASCADE` | Public SELECT; Owner INSERT/UPDATE (`auth.uid() = id`) | Trigger `handle_new_user()`; Trigger `protect_profile_privileged_fields()`; Bucket `avatars` |
| **Community Feed & Posts** | `public.posts` | `id uuid PK`, `author_id uuid`, `content text`, `image_url text`, `category text`, `language text`, `created_at timestamptz` | `author_id -> public.profiles(id) ON DELETE CASCADE` | Public SELECT; Author INSERT/UPDATE/DELETE (`auth.uid() = author_id`) | Bucket `posts`, fallback `images` |
| **Saved Posts (Bookmarks)** | `public.saved_posts` | `id uuid PK`, `user_id uuid`, `post_id uuid`, `created_at timestamptz` | `user_id -> auth.users(id)`, `post_id -> public.posts(id) ON DELETE CASCADE` | Authenticated Owner SELECT/INSERT/DELETE (`auth.uid() = user_id`) | Unique constraint `(user_id, post_id)` |
| **Persistent Likes** | `public.likes` | `id uuid PK`, `post_id uuid`, `user_id uuid`, `created_at timestamptz` | `post_id -> public.posts(id)`, `user_id -> public.profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated Owner INSERT/DELETE (`auth.uid() = user_id`) | Unique constraint `(user_id, post_id)` |
| **Comments** | `public.comments` | `id uuid PK`, `post_id uuid`, `author_id uuid`, `content text`, `created_at timestamptz` | `post_id -> public.posts(id)`, `author_id -> public.profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated Author INSERT/UPDATE/DELETE (`auth.uid() = author_id`) | Embedded join `comments.author_id -> profiles.id` |
| **Follows** | `public.follows` | `follower_id uuid`, `following_id uuid`, `created_at timestamptz` | Both reference `public.profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated Owner INSERT/DELETE (`auth.uid() = follower_id`) | Composite PK `(follower_id, following_id)` |
| **Eco Actions** | `public.eco_actions` | `id uuid PK`, `user_id uuid`, `action_type text`, `points_earned int`, `is_verified bool`, `created_at timestamptz` | `user_id -> public.profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated Owner INSERT (`auth.uid() = user_id`) | Performance index on `user_id` |
| **Issues Reporting** | `public.issues` | `id uuid PK`, `reporter_id uuid`, `category text`, `description text`, `image_url text`, `location_lat float8`, `location_lng float8`, `status text`, `created_at timestamptz` | `reporter_id -> public.profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated Reporter INSERT (`auth.uid() = reporter_id`) | Check constraint on `status` |
| **Campaigns** | `public.campaigns` | `id uuid PK`, `title text`, `description text`, `goal int`, `image_url text`, `creator_id uuid`, `created_at timestamptz` | `creator_id -> public.profiles(id) ON DELETE SET NULL` | Public SELECT; Authenticated Creator INSERT/UPDATE/DELETE (`auth.uid() = creator_id`) | Index on `creator_id` |
| **Campaign Participants**| `public.campaign_participants`| `campaign_id uuid`, `user_id uuid`, `joined_at timestamptz` | `campaign_id -> campaigns(id)`, `user_id -> profiles(id) ON DELETE CASCADE` | Public SELECT; Authenticated User INSERT/DELETE (`auth.uid() = user_id`) | Composite PK `(campaign_id, user_id)` |

---

## 3. Confirmed Issues & Severity Matrix

| ID | Issue Description | Severity | Evidence | Resolution Applied |
| :--- | :--- | :--- | :--- | :--- |
| **ISS-01** | Column mismatch on `comments` (`user_id` vs `author_id`) | **HIGH** | PostgREST returned `column comments.user_id does not exist`. `comments.author_id` returned `200 OK`. | Updated `AppContext.jsx` (`fetchComments`, `addComment`, `deleteComment`) to `author_id`. Dual-mapped `authorId`/`userId`. Updated `phase5_likes_comments.sql`. |
| **ISS-02** | Supabase SQL Editor Generic Proxy Error | **MEDIUM** | Studio gateway timeout / abort when running multi-statement scripts with invalid columns or `DO $$` blocks. | Refactored all migrations to pure, declarative, idempotent DDL without procedural blocks. |
| **ISS-03** | Logs Engine Misidentification | **MEDIUM** | Query returned `ERROR: 42703: column "table_name" does not exist`. | Documented requirement to execute PostgreSQL DDL strictly under **SQL Editor → Database**, never Logs Explorer. |
| **ISS-04** | Missing `saved_posts` in `schema.sql` | **MEDIUM** | Inspection of `schema.sql` showed only 9 tables; bookmarks table was missing. | Added `saved_posts` table, unique constraints, and policies to canonical `schema.sql`. |
| **ISS-05** | Unprovisioned Storage Buckets | **MEDIUM** | `client.storage.listBuckets()` returned `[]`. | Provided idempotent bucket provisioning in `phase2_user_profiles_storage.sql`, `phase3_posts_feed.sql`, and `REPAIR_EXISTING_DATABASE.sql`. |
| **ISS-06** | Missing RLS Policies on Secondary Tables | **MEDIUM** | `schema.sql` enabled RLS on `follows`, `eco_actions`, `campaigns` without policies (complete deny-all). | Created explicit policies with `TO authenticated` and `TO public` roles. |
| **ISS-07** | Legacy UUID Defaults & Timestamps | **LOW** | Scripts used `uuid_generate_v4()` requiring `uuid-ossp` and verbose timezone text casts. | Upgraded to native PostgreSQL `gen_random_uuid()` and `timestamptz DEFAULT now()`. |

---

## 4. Code & Migration Modifications

1. **`src/context/AppContext.jsx`**:
   - Updated `fetchComments` to select `id, post_id, author_id, content, created_at, profiles(...)`.
   - Added backward-compatible normalization: `authorId = row.author_id || row.user_id; userId = authorId`.
   - Updated `addComment` to insert `author_id: activeUser.id`.
   - Updated `deleteComment` to filter by `.eq('author_id', activeUser.id)`.
2. **`src/components/feed/CommentSection.jsx`**:
   - Updated `isOwnComment` to check `comment.authorId === user.id || comment.userId === user.id`.
3. **`src/utils/authErrors.js`**:
   - Added friendly mapping for error code `42703` (column mismatch).
4. **`supabase/phase5_likes_comments.sql`**:
   - Standardized `comments` to `author_id`, `likes` to `user_id`.
   - Added `TO authenticated` and `TO public` policy roles.
5. **`supabase/phase4_saved_posts.sql`**:
   - Hardened with explicit `TO authenticated` roles, `gen_random_uuid()`, and column alter checks.
6. **`supabase/phase3_posts_feed.sql`**:
   - Removed redundant `profiles` table fallback. Hardened post and storage policies.
7. **`supabase/phase2_user_profiles_storage.sql` & `phase1_auth_profiles.sql`**:
   - Added explicit `TO authenticated` and `TO public` roles.
8. **`supabase/schema.sql`**:
   - Complete canonical 10-table idempotent schema with all foreign keys, unique constraints, performance indexes, and RLS policies.
9. **`supabase/VERIFY_DATABASE.sql`**:
   - Safe read-only diagnostic queries for PostgreSQL SQL Editor.
10. **`supabase/REPAIR_EXISTING_DATABASE.sql`**:
    - Data-preserving repair and hardening script for the live database.

---

## 5. Test & Verification Results

- **Static Analysis (`oxlint`):** `0 warnings and 0 errors` across 50 files.
- **Production Build (`vite build`):** Built in `831ms` (`dist/` created).
- **Local Dev Server Verification:** HTTP `200 OK` verified on `/`, `/saved`, `/login`, and `/register`.
- **Live Database API Integration Tests:**
  - `profiles.select(*)`: **SUCCESS** (1 live row)
  - `posts` feed with embedded `profiles`, `likes`, `comments`: **SUCCESS** (1 post fetched)
  - `saved_posts` with nested `posts` and `profiles`: **SUCCESS**
  - `likes.select(post_id)`: **SUCCESS** (1 like fetched)
  - `comments.select(with profiles embedding)`: **SUCCESS**
  - Secondary tables (`follows`, `eco_actions`, `issues`, `campaigns`): **SUCCESS**
  - Unauthenticated insert to `comments`: Correctly blocked with `42501 (RLS violation)`.
