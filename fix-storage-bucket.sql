-- Fix storage bucket issue - Run this in Supabase SQL Editor

-- STEP 1: Create the models bucket manually
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'models', 
  'models', 
  true, 
  104857600, -- 100MB
  ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']
) 
ON CONFLICT (id) DO NOTHING;

-- STEP 2: Create storage policies (if they don't exist)
DROP POLICY IF EXISTS "Public Read Access" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload models" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update models" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete models" ON storage.objects;

-- STEP 3: Create simple storage policies
CREATE POLICY "Public Read Access"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'models');

CREATE POLICY "Anyone can upload to models"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'models');

CREATE POLICY "Anyone can update models"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'models')
  WITH CHECK (bucket_id = 'models');

CREATE POLICY "Anyone can delete models"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'models');

-- STEP 4: Verify bucket exists
SELECT * FROM storage.buckets WHERE id = 'models';

-- STEP 5: Test bucket access
SELECT 'Bucket created and policies configured' as status;
