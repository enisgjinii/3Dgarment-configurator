-- Add description column to size_options table
ALTER TABLE size_options 
ADD COLUMN IF NOT EXISTS description TEXT;

-- Add comment to explain the column
COMMENT ON COLUMN size_options.description IS 'Optional description for size measurements (e.g., "Chest: 38-40in, Waist: 32-34in")';
