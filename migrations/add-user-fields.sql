-- Add first_name and last_name fields to user_configurations table
ALTER TABLE user_configurations 
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT;

-- Update indexes to include new fields
CREATE INDEX IF NOT EXISTS idx_user_configurations_first_name ON user_configurations(first_name);
CREATE INDEX IF NOT EXISTS idx_user_configurations_last_name ON user_configurations(last_name);

-- Update the search function to include new fields
CREATE OR REPLACE FUNCTION search_configurations(search_term TEXT)
RETURNS TABLE (
  id UUID,
  user_email TEXT,
  first_name TEXT,
  last_name TEXT,
  session_id TEXT,
  model_id TEXT,
  configuration JSONB,
  screenshot_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    uc.id,
    uc.user_email,
    uc.first_name,
    uc.last_name,
    uc.session_id,
    uc.model_id,
    uc.configuration,
    uc.screenshot_url,
    uc.created_at
  FROM user_configurations uc
  WHERE 
    LOWER(uc.user_email) LIKE LOWER('%' || search_term || '%') OR
    LOWER(uc.first_name) LIKE LOWER('%' || search_term || '%') OR
    LOWER(uc.last_name) LIKE LOWER('%' || search_term || '%') OR
    LOWER(uc.session_id) LIKE LOWER('%' || search_term || '%') OR
    LOWER(uc.model_id) LIKE LOWER('%' || search_term || '%')
  ORDER BY uc.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
