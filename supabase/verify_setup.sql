-- ============================================================================
-- Supabase Setup Verification Script
-- ============================================================================
-- Run this in Supabase SQL Editor after migrations to verify everything works
-- ============================================================================

-- 1. Check all required tables exist
SELECT
  'Tables Check' as test,
  CASE
    WHEN COUNT(*) = 4 THEN '✅ PASS - All 4 tables exist'
    ELSE '❌ FAIL - Missing tables. Expected 4, found ' || COUNT(*)
  END as result
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');

-- 2. Check RLS is enabled on all tables
SELECT
  'RLS Check' as test,
  CASE
    WHEN COUNT(*) = 4 THEN '✅ PASS - RLS enabled on all tables'
    ELSE '❌ FAIL - RLS not enabled on all tables'
  END as result
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations')
  AND rowsecurity = true;

-- 3. Check policies exist (4 per table = 16 total)
SELECT
  'Policies Check' as test,
  CASE
    WHEN COUNT(*) = 16 THEN '✅ PASS - All 16 policies exist'
    ELSE '❌ FAIL - Missing policies. Expected 16, found ' || COUNT(*)
  END as result
FROM pg_policies
WHERE tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');

-- 4. Check indexes exist
SELECT
  'Indexes Check' as test,
  CASE
    WHEN COUNT(*) >= 10 THEN '✅ PASS - All indexes created'
    ELSE '⚠️  WARNING - Some indexes may be missing. Found ' || COUNT(*)
  END as result
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations');

-- 5. Detailed policy breakdown by table
SELECT
  tablename,
  COUNT(*) as policy_count,
  CASE
    WHEN COUNT(*) = 4 THEN '✅ Complete'
    ELSE '❌ Missing ' || (4 - COUNT(*) || ' policies')
  END as status
FROM pg_policies
WHERE tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations')
GROUP BY tablename
ORDER BY tablename;

-- 6. List all policies (should show SELECT, INSERT, UPDATE, DELETE for each table)
SELECT
  tablename,
  policyname,
  cmd as command
FROM pg_policies
WHERE tablename IN ('profiles', 'daily_checkins', 'sessions', 'recommendations')
ORDER BY tablename, cmd;

-- 7. Check column constraints on daily_checkins (scores must be 1-5)
SELECT
  'Score Constraints' as test,
  CASE
    WHEN COUNT(*) >= 4 THEN '✅ PASS - Score constraints exist'
    ELSE '❌ FAIL - Score constraints missing'
  END as result
FROM information_schema.check_constraints
WHERE constraint_schema = 'public'
  AND constraint_name LIKE '%daily_checkins%'
  AND check_clause LIKE '%>= 1 AND%<= 5%';

-- 8. Check unique constraints
SELECT
  'Unique Constraints' as test,
  table_name,
  constraint_name,
  '✅ OK' as status
FROM information_schema.table_constraints
WHERE constraint_schema = 'public'
  AND constraint_type = 'UNIQUE'
  AND table_name IN ('profiles', 'daily_checkins', 'recommendations')
ORDER BY table_name;

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- If all checks show ✅ PASS, your Supabase setup is complete and ready!
-- If any show ❌ FAIL, review the migration files and re-run them.
-- ============================================================================
