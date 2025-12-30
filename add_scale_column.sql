-- Add scale column to design_patterns table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'design_patterns'
        AND column_name = 'scale'
    ) THEN
        ALTER TABLE design_patterns ADD COLUMN scale numeric DEFAULT 1;
    END IF;
END $$;
