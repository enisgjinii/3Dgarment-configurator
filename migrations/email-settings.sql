-- Create table for email settings
CREATE TABLE IF NOT EXISTS email_settings (
  id SERIAL PRIMARY KEY,
  smtp_host VARCHAR(255) NOT NULL,
  smtp_port INTEGER NOT NULL DEFAULT 587,
  smtp_user VARCHAR(255) NOT NULL,
  smtp_pass TEXT NOT NULL,
  smtp_from VARCHAR(255) NOT NULL,
  app_url VARCHAR(255) NOT NULL DEFAULT 'http://localhost:3000',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_email_settings_active ON email_settings(is_active);

-- Insert default settings (optional)
INSERT INTO email_settings (smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, app_url)
VALUES ('smtp.gmail.com', 587, '', '', '"Garment Configurator" <noreply@yourdomain.com>', 'http://localhost:3000')
ON CONFLICT DO NOTHING;

-- Create function to get active email settings
CREATE OR REPLACE FUNCTION get_active_email_settings()
RETURNS TABLE (
  smtp_host VARCHAR,
  smtp_port INTEGER,
  smtp_user VARCHAR,
  smtp_pass TEXT,
  smtp_from VARCHAR,
  app_url VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT es.smtp_host, es.smtp_port, es.smtp_user, es.smtp_pass, es.smtp_from, es.app_url
  FROM email_settings es
  WHERE es.is_active = true
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;
