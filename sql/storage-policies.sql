-- ============================================
-- Supabase Storage RLS Policies for Patterns Bucket
-- Run this in your Supabase SQL Editor
-- ============================================

-- First, ensure the patterns bucket exists and is public
-- (Run this in Supabase Dashboard > Storage if not already created)
-- INSERT INTO storage.buckets (id, name, public) VALUES ('patterns', 'patterns', true);

-- Drop existing policies first (if they exist)
DROP POLICY IF EXISTS "Anyone can view patterns" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload custom textures" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can upload textures" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update patterns" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete patterns" ON storage.objects;

-- Allow anyone to view/download files from patterns bucket
CREATE POLICY "Anyone can view patterns"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'patterns');

-- Allow anyone to upload to the 'custom' folder in patterns bucket
-- (for user-uploaded custom textures)
CREATE POLICY "Anyone can upload custom textures"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'patterns' 
    AND (storage.foldername(name))[1] = 'custom'
  );

-- Allow anyone to upload to the 'textures' folder in patterns bucket
-- (for admin-uploaded textures)
CREATE POLICY "Anyone can upload textures"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'patterns' 
    AND (storage.foldername(name))[1] = 'textures'
  );

-- Allow authenticated users to update their uploads
CREATE POLICY "Authenticated users can update patterns"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'patterns' AND auth.role() = 'authenticated');

-- Allow authenticated users to delete their uploads
CREATE POLICY "Authenticated users can delete patterns"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'patterns' AND auth.role() = 'authenticated');

-- ============================================
-- ALTERNATIVE: If you want OPEN access (less secure, but simpler)
-- Uncomment these and comment out the above policies
-- ============================================

-- DROP POLICY IF EXISTS "Anyone can view patterns" ON storage.objects;
-- DROP POLICY IF EXISTS "Anyone can upload custom textures" ON storage.objects;
-- DROP POLICY IF EXISTS "Anyone can upload textures" ON storage.objects;
-- DROP POLICY IF EXISTS "Authenticated users can update patterns" ON storage.objects;
-- DROP POLICY IF EXISTS "Authenticated users can delete patterns" ON storage.objects;

-- CREATE POLICY "Public access to patterns bucket"
--   ON storage.objects FOR ALL
--   USING (bucket_id = 'patterns');
