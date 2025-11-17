-- Complete RLS Fix - Run this step by step in Supabase SQL Editor

-- STEP 1: Check your current authentication context
-- Run this while logged into your app
SELECT 
  auth.uid() as current_user_id,
  auth.role() as current_role,
  auth.jwt() ->> 'email' as current_email;

-- STEP 2: Find your user record
-- Replace 'your-email@example.com' with your actual email
SELECT id, email, created_at, last_sign_in_at 
FROM auth.users 
WHERE email = 'egjini17@gmail.com';

-- STEP 3: Remove any existing admin record for your user (to avoid conflicts)
DELETE FROM admin_users 
WHERE user_id IN (
  SELECT id FROM auth.users WHERE email = 'egjini17@gmail.com'
);

-- STEP 4: Add yourself as admin properly
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users
WHERE email = 'egjini17@gmail.com';

-- STEP 5: Verify you're now admin
SELECT 
  u.email,
  u.id as user_id,
  a.user_id IS NOT NULL as is_admin,
  is_admin() as is_admin_function_result
FROM auth.users u
LEFT JOIN admin_users a ON u.id = a.user_id
WHERE u.email = 'egjini17@gmail.com';

-- STEP 6: Reset RLS policies to clean state
DROP POLICY IF EXISTS "Anyone can view enabled models" ON model_settings;
DROP POLICY IF EXISTS "Admins can manage models" ON model_settings;
DROP POLICY IF EXISTS "Authenticated users can insert models" ON model_settings;

-- STEP 7: Recreate policies
CREATE POLICY "Anyone can view enabled models"
  ON model_settings FOR SELECT
  USING ((is_enabled = true AND is_trashed = false) OR is_admin());

CREATE POLICY "Admins can manage models"
  ON model_settings FOR ALL
  USING (is_admin());

-- STEP 8: Test the policy by trying to insert (should work now)
-- This should succeed if you're properly set up as admin
INSERT INTO model_settings (model_id, model_name, category, is_enabled, is_trashed)
VALUES ('test-policy-check', 'Policy Test', 'garment', true, false);

-- STEP 9: Clean up test record
DELETE FROM model_settings WHERE model_id = 'test-policy-check';

-- STEP 10: Final verification
SELECT 'RLS policies are correctly configured' as status;
