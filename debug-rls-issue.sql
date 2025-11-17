-- Comprehensive RLS Debug Script
-- Run this in Supabase SQL Editor to diagnose the issue

-- 1. Check current authentication context (run this while logged in)
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  auth.jwt() ->> 'email' as current_email;

-- 2. Check if your user exists in auth.users
SELECT id, email, created_at 
FROM auth.users 
WHERE email = 'egjini17@gmail.com';

-- 3. Check admin_users table
SELECT * FROM admin_users;

-- 4. Test is_admin() function directly
SELECT is_admin() as is_current_user_admin;

-- 5. Check all RLS policies on model_settings
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'model_settings';

-- 6. Test manual insert to see exact error
BEGIN;
-- This will fail with detailed error message
INSERT INTO model_settings (model_id, model_name, category, is_enabled, is_trashed)
VALUES ('test-model', 'Test Model', 'garment', true, false);
ROLLBACK;

-- 7. Alternative: Temporarily disable RLS for testing
-- ALTER TABLE model_settings DISABLE ROW LEVEL SECURITY;
-- Try upload, then re-enable: ALTER TABLE model_settings ENABLE ROW LEVEL SECURITY;

-- 8. Check if there are any conflicting policies
SELECT 
  'model_settings' as table_name,
  count(*) as policy_count
FROM pg_policies 
WHERE tablename = 'model_settings'
GROUP BY table_name;
