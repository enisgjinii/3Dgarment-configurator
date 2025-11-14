-- Fix infinite recursion in admin_users policies
-- Run this in your Supabase SQL Editor

-- Drop existing problematic policies
DROP POLICY IF EXISTS "Admins can view all admin users" ON admin_users;
DROP POLICY IF EXISTS "Admins can insert admin users" ON admin_users;
DROP POLICY IF EXISTS "Anyone can view enabled models" ON model_settings;
DROP POLICY IF EXISTS "Admins can manage models" ON model_settings;
DROP POLICY IF EXISTS "Users can view their own configurations" ON user_configurations;
DROP POLICY IF EXISTS "Admins can delete configurations" ON user_configurations;
DROP POLICY IF EXISTS "Anyone can view active patterns" ON design_patterns;
DROP POLICY IF EXISTS "Admins can manage patterns" ON design_patterns;

-- Create helper function to check if user is admin (avoids recursion)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate admin_users policies (no recursion)
CREATE POLICY "Users can view their own admin record"
  ON admin_users FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Allow authenticated users to insert themselves"
  ON admin_users FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Recreate model_settings policies
CREATE POLICY "Anyone can view enabled models"
  ON model_settings FOR SELECT
  USING (is_enabled = true OR is_admin());

CREATE POLICY "Admins can manage models"
  ON model_settings FOR ALL
  USING (is_admin());

-- Recreate user_configurations policies
CREATE POLICY "Users can view their own configurations"
  ON user_configurations FOR SELECT
  USING (
    user_email = auth.jwt()->>'email' 
    OR is_admin()
  );

CREATE POLICY "Anyone can insert configurations"
  ON user_configurations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can delete configurations"
  ON user_configurations FOR DELETE
  USING (is_admin());

-- Recreate design_patterns policies
CREATE POLICY "Anyone can view active patterns"
  ON design_patterns FOR SELECT
  USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage patterns"
  ON design_patterns FOR ALL
  USING (is_admin());
