-- EMERGENCY FIX - Run this step by step

-- STEP 1: Completely disable RLS temporarily to test
ALTER TABLE model_settings DISABLE ROW LEVEL SECURITY;

-- STEP 2: Try to insert a test record manually
INSERT INTO model_settings (model_id, model_name, category, is_enabled, is_trashed)
VALUES ('emergency-test', 'Emergency Test', 'garment', true, false);

-- STEP 3: If that worked, the issue is definitely RLS
-- Clean up test record
DELETE FROM model_settings WHERE model_id = 'emergency-test';

-- STEP 4: Re-enable RLS with simpler policies
ALTER TABLE model_settings ENABLE ROW LEVEL SECURITY;

-- STEP 5: Drop all existing policies
DROP POLICY IF EXISTS "Anyone can view enabled models" ON model_settings;
DROP POLICY IF EXISTS "Admins can manage models" ON model_settings;
DROP POLICY IF EXISTS "Authenticated users can insert models" ON model_settings;

-- STEP 6: Create very simple policies that bypass is_admin()
CREATE POLICY "Allow all operations on model_settings"
  ON model_settings FOR ALL
  USING (true)
  WITH CHECK (true);

-- STEP 7: Test again
INSERT INTO model_settings (model_id, model_name, category, is_enabled, is_trashed)
VALUES ('policy-test', 'Policy Test', 'garment', true, false);

-- STEP 8: Clean up
DELETE FROM model_settings WHERE model_id = 'policy-test';

-- STEP 9: If that works, gradually tighten security
-- For now, this allows anyone to manage models (temporarily)
-- You can tighten this later once upload is working
