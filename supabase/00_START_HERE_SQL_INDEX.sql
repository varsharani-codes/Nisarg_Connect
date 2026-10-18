-- ==============================================================================
-- 00 - START HERE - SQL INDEX
-- ==============================================================================
-- Purpose: Beginner-friendly index and guide explaining all saved queries in your
--          Supabase SQL Editor and the safe, step-by-step workflow to follow.
-- Type: Read-only / Informational.
-- When to use: Open this whenever you open Supabase SQL Editor to see which query to run.
-- Safety: 100% Safe. Does NOT change any data, tables, permissions, or storage.
-- Prerequisites: None.
-- Expected result: Displays a welcome status message and guide when run.
-- ==============================================================================

/*
================================================================================
NISARGCONNECT SUPABASE SQL EDITOR DIRECTORY
================================================================================

This project uses a clean, numbered list of 9 queries so you always know 
what each query does, whether it is safe, and when to run it.

--------------------------------------------------------------------------------
INDEX OF QUERIES:
--------------------------------------------------------------------------------

01 - Inspect Database
     • Type: READ-ONLY
     • Purpose: Gives you a complete high-level health check of your database in one run.
     • Safety: 100% Safe. Alters nothing.

02 - Verify Tables and Columns
     • Type: READ-ONLY
     • Purpose: Checks that all 10 required tables exist and verifies column names & types.
     • Safety: 100% Safe. Alters nothing.

03 - Verify RLS and Policies
     • Type: READ-ONLY
     • Purpose: Checks that Row Level Security (RLS) is ON and lists all security rules.
     • Safety: 100% Safe. Alters nothing.

04 - Verify Storage Buckets
     • Type: READ-ONLY
     • Purpose: Checks whether the image storage buckets (avatars, posts, images) exist.
     • Safety: 100% Safe. Alters nothing.

05 - Schema Reference - DO NOT RUN ON LIVE DB
     • Type: REFERENCE-ONLY
     • Purpose: The complete blueprint for the entire database architecture.
     • Safety: REFERENCE ONLY. Do NOT run this blindly on your live database!

06 - Repair Existing Database - REVIEW BEFORE RUNNING
     • Type: DATABASE-CHANGING (Additive & Safe)
     • Purpose: Upgrades and hardens an existing database without touching user data.
     • Safety: Non-destructive. NEVER drops tables, NEVER deletes data.

07 - Storage Setup - REVIEW BEFORE RUNNING
     • Type: DATABASE-CHANGING (Storage only)
     • Purpose: Creates the 3 required storage buckets (avatars, posts, images) and rules.
     • Safety: Safe. Only configures image storage buckets. Does not touch tables.

08 - Verify Database After Changes
     • Type: READ-ONLY
     • Purpose: Post-migration health check that outputs PASS/FAIL for every component.
     • Safety: 100% Safe. Alters nothing.

--------------------------------------------------------------------------------
RECOMMENDED 6-STEP WORKFLOW:
--------------------------------------------------------------------------------

  Step 1: Run '01 - Inspect Database' to see your tables, rows, and buckets.
  Step 2: Run '02 - Verify Tables and Columns' to check column names.
  Step 3: Run '03 - Verify RLS and Policies' & '04 - Verify Storage Buckets'.
  Step 4: Review '07 - Storage Setup' or '06 - Repair Existing Database' ONLY 
          if a real problem is confirmed by your inspection checks.
  Step 5: Run a database-changing script ONLY after you have reviewed its SQL.
  Step 6: Run '08 - Verify Database After Changes' to confirm all checks PASS.

================================================================================
IMPORTANT NOTE ON SCHEMA REFERENCE (Query 05):
================================================================================
Query 05 is a REFERENCE BLUEPRINT, NOT a migration script.
You do not need to run Query 05 on an existing database that already has tables 
and live users. Running it blindly could cause duplicate policy warnings.
================================================================================
*/

-- Safe informational query showing that your SQL Editor index is active:
SELECT 
    'NISARGCONNECT SQL EDITOR' AS project_name,
    'ORGANIZATION ACTIVE & READY' AS status,
    'Read the guide comments above to choose the right query for your task.' AS instruction;
