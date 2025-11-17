-- Fix for model upload RLS policy violation
-- Run this in Supabase SQL Editor

-- Option 1: Add current user as admin (RECOMMENDED)
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users
WHERE email = 'egjini17@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- Option 2: Loosen policy to allow any authenticated user to insert models (LESS SECURE)
DROP POLICY IF EXISTS "Admins can manage models" ON model_settings;

CREATE POLICY "Admins can manage models"
  ON model_settings FOR ALL
  USING (is_admin());

CREATE POLICY "Authenticated users can insert models"
  ON model_settings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Option 3: Check current admin users
SELECT u.email, u.created_at, a.user_id IS NOT NULL as is_admin
FROM auth.users u
LEFT JOIN admin_users a ON u.id = a.user_id
ORDER BY u.created_at DESC;
