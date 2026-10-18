-- ==============================================================================
-- NISARGCONNECT: 01_VERIFY_RLS_AND_POLICIES
-- Purpose: Inspect Row Level Security (RLS) status across all application tables
--          and examine existing RLS policies and command coverage.
-- Operation: READ-ONLY (No data or schema is modified)
-- Safe to run repeatedly: YES
-- Prerequisites: None
-- Expected Result: 3 clean result sets:
--                  1. Table existence and RLS status (RLS ENABLED, RLS DISABLED, or TABLE MISSING).
--                  2. Complete list of active public schema RLS policies with roles and expressions.
--                  3. Policy coverage summary for all 10 expected tables, including tables with 0 policies.
-- Note: RLS enablement and policy counts indicate configuration; they do not guarantee
--       that security rules are bug-free or suitable for every business scenario.
-- ==============================================================================
-- WHERE TO RUN:
--   Supabase Dashboard -> SQL Editor -> New Query (under Database)
--   DO NOT run inside the "Logs" query editor (ClickHouse).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Check Row Level Security (RLS) Status on Every Application Table
-- ------------------------------------------------------------------------------
-- Reports whether each expected table exists and whether RLS is enabled or disabled.
-- Preserves distinction between a missing table and an existing table with RLS disabled.
SELECT 
    t.table_name,
    CASE 
        WHEN pt.tablename IS NULL THEN 'TABLE MISSING'
        WHEN pt.rowsecurity = true THEN 'RLS ENABLED' 
        ELSE 'RLS DISABLED' 
    END AS rls_status
FROM (
    VALUES 
        ('profiles'),
        ('posts'),
        ('saved_posts'),
        ('likes'),
        ('comments'),
        ('follows'),
        ('issues'),
        ('eco_actions'),
        ('campaigns'),
        ('campaign_participants')
) AS t(table_name)
LEFT JOIN pg_catalog.pg_tables pt 
  ON pt.schemaname = 'public' 
 AND pt.tablename = t.table_name
ORDER BY t.table_name;

-- ------------------------------------------------------------------------------
-- 2. Inspect Active RLS Policies on Public Tables
-- ------------------------------------------------------------------------------
-- Lists detailed policy definitions from pg_catalog.pg_policies for manual security review.
SELECT 
    tablename, 
    policyname, 
    roles, 
    cmd AS operation, 
    qual AS using_expression, 
    with_check AS with_check_expression
FROM pg_catalog.pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, cmd, policyname;

-- ------------------------------------------------------------------------------
-- 3. Policy Coverage Matrix (Includes All 10 Expected Tables)
-- ------------------------------------------------------------------------------
-- Uses LEFT JOIN from expected tables to pg_catalog.pg_policies so tables with
-- zero policies or missing tables are accurately shown rather than omitted.
SELECT 
    expected.table_name,
    CASE 
        WHEN pt.tablename IS NULL THEN 'TABLE MISSING'
        ELSE 'TABLE EXISTS'
    END AS table_status,
    count(pol.policyname) AS total_policies,
    count(pol.policyname) FILTER (WHERE pol.cmd = 'SELECT') AS select_policies,
    count(pol.policyname) FILTER (WHERE pol.cmd = 'INSERT') AS insert_policies,
    count(pol.policyname) FILTER (WHERE pol.cmd = 'UPDATE') AS update_policies,
    count(pol.policyname) FILTER (WHERE pol.cmd = 'DELETE') AS delete_policies
FROM (
    VALUES 
        ('profiles'),
        ('posts'),
        ('saved_posts'),
        ('likes'),
        ('comments'),
        ('follows'),
        ('issues'),
        ('eco_actions'),
        ('campaigns'),
        ('campaign_participants')
) AS expected(table_name)
LEFT JOIN pg_catalog.pg_tables pt
  ON pt.schemaname = 'public'
 AND pt.tablename = expected.table_name
LEFT JOIN pg_catalog.pg_policies pol
  ON pol.schemaname = 'public'
 AND pol.tablename = expected.table_name
GROUP BY expected.table_name, pt.tablename
ORDER BY expected.table_name;
