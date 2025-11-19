-- Create patterns bucket if it doesn't exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'patterns', 
  'patterns', 
  true, 
  10485760, -- 10MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
) 
ON CONFLICT (id) DO NOTHING;

-- Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Public Read Access" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload patterns" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update patterns" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete patterns" ON storage.objects;

-- Create policies for patterns bucket
CREATE POLICY "Public Read Access Patterns"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'patterns');

CREATE POLICY "Authenticated users can upload patterns"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'patterns' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can update patterns"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'patterns' AND auth.role() = 'authenticated')
  WITH CHECK (bucket_id = 'patterns' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete patterns"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'patterns' AND auth.role() = 'authenticated');
