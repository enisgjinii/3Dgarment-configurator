-- Allow public (anon) uploads to the patterns bucket for custom user files
CREATE POLICY "Public Users can upload custom patterns"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'patterns' 
  AND (storage.foldername(name))[1] = 'custom'
);

-- Ensure the bucket is public (in case it wasn't)
UPDATE storage.buckets
SET public = true
WHERE id = 'patterns';
