-- Create branding bucket if it does not exist and keep it public for email logo rendering.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'branding',
  'branding',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read branding assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload branding assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update branding assets" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete branding assets" ON storage.objects;

CREATE POLICY "Public read branding assets"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'branding');

CREATE POLICY "Authenticated users can upload branding assets"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'branding'
    AND auth.role() = 'authenticated'
    AND COALESCE((storage.foldername(name))[1], '') IN ('logos', 'branding')
  );

CREATE POLICY "Authenticated users can update branding assets"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'branding' AND auth.role() = 'authenticated')
  WITH CHECK (bucket_id = 'branding' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete branding assets"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'branding' AND auth.role() = 'authenticated');