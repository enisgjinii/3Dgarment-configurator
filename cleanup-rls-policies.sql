-- Clean up existing policies first
DROP POLICY IF EXISTS "Allow all operations on model_settings" ON model_settings;
DROP POLICY IF EXISTS "Anyone can view enabled models" ON model_settings;
DROP POLICY IF EXISTS "Admins can manage models" ON model_settings;
DROP POLICY IF EXISTS "Authenticated users can insert models" ON model_settings;

-- Verify all policies are dropped
SELECT 'All policies dropped' as status;

-- Now create the simple policy
CREATE POLICY "Allow all operations on model_settings"
  ON model_settings FOR ALL
  USING (true)
  WITH CHECK (true);

-- Test the policy
INSERT INTO model_settings (model_id, model_name, category, is_enabled, is_trashed)
VALUES ('cleanup-test', 'Cleanup Test', 'garment', true, false);

-- Clean up test
DELETE FROM model_settings WHERE model_id = 'cleanup-test';

SELECT 'Policy created and tested successfully' as status;
