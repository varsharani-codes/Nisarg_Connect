-- ==============================================================================
-- 09 - Verify Notifications After Migration (100% READ-ONLY)
-- ==============================================================================
-- Purpose: Complete, independent security and structural verification of the 
--          NisargConnect Notifications system migration
--          (supabase/migrations/20261105010000_notifications_system.sql).
-- Safety: 100% Safe. Executes ONLY SELECT queries. Modifies NO data or schema.
-- Where to run: Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Table Existence & Row Level Security (RLS) Status
-- ------------------------------------------------------------------------------
SELECT 
    schemaname,
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'notifications';

-- ------------------------------------------------------------------------------
-- 2. Column Schema, Types, and Nullability
-- ------------------------------------------------------------------------------
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'notifications'
ORDER BY ordinal_position;

-- ------------------------------------------------------------------------------
-- 3. Comments parent_id Column & Foreign Key Constraint (Validates ON DELETE CASCADE)
-- ------------------------------------------------------------------------------
SELECT 
    c.column_name,
    c.data_type,
    c.is_nullable,
    fk.constraint_name,
    fk.foreign_table,
    fk.delete_rule
FROM information_schema.columns c
LEFT JOIN (
    SELECT 
        kcu.column_name,
        tc.constraint_name,
        ccu.table_name AS foreign_table,
        rc.delete_rule
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu 
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    JOIN information_schema.constraint_column_usage ccu 
      ON ccu.constraint_name = tc.constraint_name AND ccu.table_schema = tc.table_schema
    JOIN information_schema.referential_constraints rc 
      ON rc.constraint_name = tc.constraint_name AND rc.constraint_schema = tc.table_schema
    WHERE tc.table_schema = 'public' 
      AND tc.table_name = 'comments' 
      AND tc.constraint_type = 'FOREIGN KEY'
      AND kcu.column_name = 'parent_id'
) fk ON c.column_name = fk.column_name
WHERE c.table_schema = 'public' 
  AND c.table_name = 'comments' 
  AND c.column_name = 'parent_id';

-- ------------------------------------------------------------------------------
-- 4. Constraints, Foreign Keys & Check Constraints
-- ------------------------------------------------------------------------------
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(c.oid) AS constraint_definition
FROM pg_constraint c
JOIN pg_class t ON c.conrelid = t.oid
JOIN pg_namespace n ON t.relnamespace = n.oid
WHERE n.nspname = 'public'
  AND t.relname = 'notifications'
ORDER BY contype, conname;

-- ------------------------------------------------------------------------------
-- 5. Partial Unique Indexes & Performance Indexes
-- ------------------------------------------------------------------------------
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = 'notifications'
ORDER BY indexname;

-- ------------------------------------------------------------------------------
-- 6. Row Level Security (RLS) Policies on Notifications Table
-- ------------------------------------------------------------------------------
SELECT 
    policyname,
    cmd AS command,
    roles,
    qual AS using_expression,
    with_check AS with_check_expression
FROM pg_policies
WHERE schemaname = 'public' 
  AND tablename = 'notifications'
ORDER BY policyname;

-- ------------------------------------------------------------------------------
-- 7. Direct Table Privileges (Verify Direct INSERT is REVOKED)
-- ------------------------------------------------------------------------------
SELECT 
    'authenticated' AS role,
    has_table_privilege('authenticated', 'public.notifications', 'SELECT') AS can_select,
    has_table_privilege('authenticated', 'public.notifications', 'INSERT') AS can_insert,
    has_table_privilege('authenticated', 'public.notifications', 'UPDATE') AS can_update,
    has_table_privilege('authenticated', 'public.notifications', 'DELETE') AS can_delete
UNION ALL
SELECT 
    'anon',
    has_table_privilege('anon', 'public.notifications', 'SELECT'),
    has_table_privilege('anon', 'public.notifications', 'INSERT'),
    has_table_privilege('anon', 'public.notifications', 'UPDATE'),
    has_table_privilege('anon', 'public.notifications', 'DELETE');

-- ------------------------------------------------------------------------------
-- 8. Function Security Configuration & Search Path (SECURITY DEFINER)
-- ------------------------------------------------------------------------------
SELECT 
    p.proname AS function_name,
    pg_get_function_identity_arguments(p.oid) AS arguments,
    pg_get_userbyid(p.proowner) AS owner,
    p.prosecdef AS is_security_definer,
    array_to_string(p.proconfig, ', ') AS search_path_config,
    has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
    has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
    has_function_privilege('public', p.oid, 'EXECUTE') AS public_can_execute
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname IN (
      'handle_like_notification',
      'handle_unlike_notification',
      'handle_comment_notification',
      'handle_follow_notification',
      'handle_unfollow_notification',
      'create_mention_notification'
  )
ORDER BY p.proname;

-- ------------------------------------------------------------------------------
-- 9. Trigger-to-Function Mapping, Target Table, Timing, and Enabled Status
-- ------------------------------------------------------------------------------
SELECT 
    tr.tgname AS trigger_name,
    c.relname AS target_table,
    CASE tr.tgtype::integer & 66
        WHEN 2 THEN 'BEFORE'
        WHEN 64 THEN 'INSTEAD OF'
        ELSE 'AFTER'
    END AS timing,
    CASE tr.tgtype::integer & 28
        WHEN 4 THEN 'INSERT'
        WHEN 8 THEN 'DELETE'
        WHEN 16 THEN 'UPDATE'
        ELSE 'OTHER'
    END AS event,
    p.proname AS executed_function,
    CASE tr.tgenabled
        WHEN 'O' THEN 'ENABLED'
        WHEN 'D' THEN 'DISABLED'
        ELSE 'OTHER'
    END AS status
FROM pg_trigger tr
JOIN pg_class c ON tr.tgrelid = c.oid
JOIN pg_namespace n ON c.relnamespace = n.oid
JOIN pg_proc p ON tr.tgfoid = p.oid
WHERE n.nspname = 'public'
  AND tr.tgname IN (
      'trg_notify_on_like',
      'trg_notify_on_unlike',
      'trg_notify_on_comment',
      'trg_notify_on_follow',
      'trg_notify_on_unfollow'
  )
ORDER BY c.relname, tr.tgname;

-- ------------------------------------------------------------------------------
-- 10. Master Verification Scorecard (Rigorous validation of all 12 dimensions)
-- ------------------------------------------------------------------------------
SELECT 
    '1. public.notifications table' AS component,
    CASE WHEN EXISTS (
        SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'notifications'
    ) THEN 'VERIFIED' ELSE 'MISSING' END AS status
UNION ALL
SELECT 
    '2. RLS Enabled on notifications',
    CASE WHEN EXISTS (
        SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND tablename = 'notifications' AND rowsecurity = true
    ) THEN 'VERIFIED' ELSE 'MISSING' END
UNION ALL
SELECT 
    '3. Direct Client INSERT Revoked',
    CASE WHEN (
        has_table_privilege('authenticated', 'public.notifications', 'INSERT') = false
        AND has_table_privilege('anon', 'public.notifications', 'INSERT') = false
    ) THEN 'VERIFIED' ELSE 'FAIL (Client insert permitted)' END
UNION ALL
SELECT 
    '4. Self-Notification Check Constraint',
    CASE WHEN EXISTS (
        SELECT 1 FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        WHERE n.nspname = 'public' AND t.relname = 'notifications' AND c.conname = 'check_no_self_notification'
    ) THEN 'VERIFIED' ELSE 'MISSING' END
UNION ALL
SELECT 
    '5. Comments parent_id Foreign Key (CASCADE)',
    CASE WHEN EXISTS (
        SELECT 1 
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        JOIN pg_namespace n ON t.relnamespace = n.oid
        JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = c.conkey[1]
        WHERE n.nspname = 'public' 
          AND t.relname = 'comments' 
          AND c.contype = 'f' 
          AND c.confrelid = t.oid
          AND a.attname = 'parent_id'
          AND c.confdeltype = 'c'
    ) THEN 'VERIFIED' ELSE 'MISSING / NOT CASCADE' END
UNION ALL
SELECT 
    '6. Like Triggers Mapping & Functions',
    CASE WHEN (
        EXISTS (
            SELECT 1 FROM pg_trigger tr
            JOIN pg_class c ON tr.tgrelid = c.oid
            JOIN pg_namespace n ON c.relnamespace = n.oid
            JOIN pg_proc p ON tr.tgfoid = p.oid
            WHERE n.nspname = 'public' AND c.relname = 'likes' AND tr.tgname = 'trg_notify_on_like'
              AND (tr.tgtype::integer & 66) = 0
              AND (tr.tgtype::integer & 4) = 4
              AND p.proname = 'handle_like_notification'
              AND tr.tgenabled = 'O'
        ) AND
        EXISTS (
            SELECT 1 FROM pg_trigger tr
            JOIN pg_class c ON tr.tgrelid = c.oid
            JOIN pg_namespace n ON c.relnamespace = n.oid
            JOIN pg_proc p ON tr.tgfoid = p.oid
            WHERE n.nspname = 'public' AND c.relname = 'likes' AND tr.tgname = 'trg_notify_on_unlike'
              AND (tr.tgtype::integer & 66) = 0
              AND (tr.tgtype::integer & 8) = 8
              AND p.proname = 'handle_unlike_notification'
              AND tr.tgenabled = 'O'
        )
    ) THEN 'VERIFIED' ELSE 'FAIL (Mapping, timing or function mismatch)' END
UNION ALL
SELECT 
    '7. Comment Trigger Mapping & Function',
    CASE WHEN EXISTS (
        SELECT 1 FROM pg_trigger tr
        JOIN pg_class c ON tr.tgrelid = c.oid
        JOIN pg_namespace n ON c.relnamespace = n.oid
        JOIN pg_proc p ON tr.tgfoid = p.oid
        WHERE n.nspname = 'public' AND c.relname = 'comments' AND tr.tgname = 'trg_notify_on_comment'
          AND (tr.tgtype::integer & 66) = 0
          AND (tr.tgtype::integer & 4) = 4
          AND p.proname = 'handle_comment_notification'
          AND tr.tgenabled = 'O'
    ) THEN 'VERIFIED' ELSE 'FAIL (Mapping, timing or function mismatch)' END
UNION ALL
SELECT 
    '8. Follow Triggers Mapping & Functions',
    CASE WHEN (
        EXISTS (
            SELECT 1 FROM pg_trigger tr
            JOIN pg_class c ON tr.tgrelid = c.oid
            JOIN pg_namespace n ON c.relnamespace = n.oid
            JOIN pg_proc p ON tr.tgfoid = p.oid
            WHERE n.nspname = 'public' AND c.relname = 'follows' AND tr.tgname = 'trg_notify_on_follow'
              AND (tr.tgtype::integer & 66) = 0
              AND (tr.tgtype::integer & 4) = 4
              AND p.proname = 'handle_follow_notification'
              AND tr.tgenabled = 'O'
        ) AND
        EXISTS (
            SELECT 1 FROM pg_trigger tr
            JOIN pg_class c ON tr.tgrelid = c.oid
            JOIN pg_namespace n ON c.relnamespace = n.oid
            JOIN pg_proc p ON tr.tgfoid = p.oid
            WHERE n.nspname = 'public' AND c.relname = 'follows' AND tr.tgname = 'trg_notify_on_unfollow'
              AND (tr.tgtype::integer & 66) = 0
              AND (tr.tgtype::integer & 8) = 8
              AND p.proname = 'handle_unfollow_notification'
              AND tr.tgenabled = 'O'
        )
    ) THEN 'VERIFIED' ELSE 'FAIL (Mapping, timing or function mismatch)' END
UNION ALL
SELECT 
    '9. Trigger Functions Execution Revoked (PUBLIC, anon, authenticated)',
    CASE WHEN (
        has_function_privilege('public', 'public.handle_like_notification()', 'EXECUTE') = false
        AND has_function_privilege('anon', 'public.handle_like_notification()', 'EXECUTE') = false
        AND has_function_privilege('authenticated', 'public.handle_like_notification()', 'EXECUTE') = false
        AND has_function_privilege('public', 'public.handle_unlike_notification()', 'EXECUTE') = false
        AND has_function_privilege('anon', 'public.handle_unlike_notification()', 'EXECUTE') = false
        AND has_function_privilege('authenticated', 'public.handle_unlike_notification()', 'EXECUTE') = false
        AND has_function_privilege('public', 'public.handle_comment_notification()', 'EXECUTE') = false
        AND has_function_privilege('anon', 'public.handle_comment_notification()', 'EXECUTE') = false
        AND has_function_privilege('authenticated', 'public.handle_comment_notification()', 'EXECUTE') = false
        AND has_function_privilege('public', 'public.handle_follow_notification()', 'EXECUTE') = false
        AND has_function_privilege('anon', 'public.handle_follow_notification()', 'EXECUTE') = false
        AND has_function_privilege('authenticated', 'public.handle_follow_notification()', 'EXECUTE') = false
        AND has_function_privilege('public', 'public.handle_unfollow_notification()', 'EXECUTE') = false
        AND has_function_privilege('anon', 'public.handle_unfollow_notification()', 'EXECUTE') = false
        AND has_function_privilege('authenticated', 'public.handle_unfollow_notification()', 'EXECUTE') = false
    ) THEN 'VERIFIED' ELSE 'FAIL (Trigger function exposed as RPC)' END
UNION ALL
SELECT 
    '10. Mention RPC Authorization (authenticated ONLY)',
    CASE WHEN (
        has_function_privilege('authenticated', 'public.create_mention_notification(uuid, uuid, text)', 'EXECUTE') = true
        AND has_function_privilege('anon', 'public.create_mention_notification(uuid, uuid, text)', 'EXECUTE') = false
        AND has_function_privilege('public', 'public.create_mention_notification(uuid, uuid, text)', 'EXECUTE') = false
    ) THEN 'VERIFIED' ELSE 'FAIL (Mention RPC misconfigured)' END
UNION ALL
SELECT 
    '11. Function Security & search_path Pinning (All 6 Functions)',
    CASE WHEN (
        (SELECT count(*) FROM pg_proc p 
         JOIN pg_namespace n ON p.pronamespace = n.oid 
         WHERE n.nspname = 'public' 
           AND p.proname IN (
               'handle_like_notification', 
               'handle_unlike_notification',
               'handle_comment_notification', 
               'handle_follow_notification',
               'handle_unfollow_notification',
               'create_mention_notification'
           )
           AND p.prosecdef = true
           AND 'search_path=pg_catalog, public, pg_temp' = ANY(p.proconfig)) = 6
    ) THEN 'VERIFIED' ELSE 'FAIL (prosecdef false or search_path unpinned)' END
UNION ALL
SELECT 
    '12. Partial Unique Indexes (5 Required)',
    CASE WHEN (
        (SELECT count(*) FROM pg_indexes 
         WHERE schemaname = 'public' 
           AND tablename = 'notifications' 
           AND indexname IN (
               'uq_notifications_like', 
               'uq_notifications_follow', 
               'uq_notifications_comment', 
               'uq_notifications_post_mention', 
               'uq_notifications_comment_mention'
           )) = 5
    ) THEN 'VERIFIED' ELSE 'MISSING' END;
