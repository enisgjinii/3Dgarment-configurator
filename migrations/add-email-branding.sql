-- Add branding fields to email_settings table for custom email templates
-- Run this migration to enable email customization with company branding

-- Add company branding columns
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS company_name VARCHAR(255) DEFAULT 'Garment Configurator';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS company_logo_url TEXT DEFAULT NULL;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS primary_color VARCHAR(7) DEFAULT '#8B5CF6';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS secondary_color VARCHAR(7) DEFAULT '#EC4899';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS footer_text TEXT DEFAULT 'Thank you for using our service. Need help? Contact our support team.';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS support_email VARCHAR(255) DEFAULT NULL;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS support_phone VARCHAR(50) DEFAULT NULL;

-- Add email template customization columns
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS order_email_subject VARCHAR(255) DEFAULT 'Order Confirmation #{{orderId}}';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS design_save_email_subject VARCHAR(255) DEFAULT 'Your Garment Design Has Been Saved!';

-- Update the function to include branding fields
CREATE OR REPLACE FUNCTION get_active_email_settings()
RETURNS TABLE (
  smtp_host VARCHAR,
  smtp_port INTEGER,
  smtp_user VARCHAR,
  smtp_pass TEXT,
  smtp_from VARCHAR,
  app_url VARCHAR,
  company_name VARCHAR,
  company_logo_url TEXT,
  primary_color VARCHAR,
  secondary_color VARCHAR,
  footer_text TEXT,
  support_email VARCHAR,
  support_phone VARCHAR,
  order_email_subject VARCHAR,
  design_save_email_subject VARCHAR
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    es.smtp_host, 
    es.smtp_port, 
    es.smtp_user, 
    es.smtp_pass, 
    es.smtp_from, 
    es.app_url,
    es.company_name,
    es.company_logo_url,
    es.primary_color,
    es.secondary_color,
    es.footer_text,
    es.support_email,
    es.support_phone,
    es.order_email_subject,
    es.design_save_email_subject
  FROM email_settings es
  WHERE es.is_active = true
  LIMIT 1;
END;
$$ LANGUAGE plpgsql;

-- Update existing records with default branding values
UPDATE email_settings 
SET 
  company_name = COALESCE(company_name, 'Garment Configurator'),
  primary_color = COALESCE(primary_color, '#8B5CF6'),
  secondary_color = COALESCE(secondary_color, '#EC4899'),
  footer_text = COALESCE(footer_text, 'Thank you for using our service. Need help? Contact our support team.')
WHERE company_name IS NULL OR primary_color IS NULL;

-- Add comments for documentation
COMMENT ON COLUMN email_settings.company_name IS 'Company name displayed in email headers and footers';
COMMENT ON COLUMN email_settings.company_logo_url IS 'URL to company logo image for email branding';
COMMENT ON COLUMN email_settings.primary_color IS 'Primary brand color (hex) for email headers and buttons';
COMMENT ON COLUMN email_settings.secondary_color IS 'Secondary brand color (hex) for gradients and accents';
COMMENT ON COLUMN email_settings.footer_text IS 'Custom footer text displayed at bottom of emails';
COMMENT ON COLUMN email_settings.support_email IS 'Support email address shown in email templates';
COMMENT ON COLUMN email_settings.support_phone IS 'Support phone number shown in email templates';
COMMENT ON COLUMN email_settings.order_email_subject IS 'Subject line template for order confirmation emails';
COMMENT ON COLUMN email_settings.design_save_email_subject IS 'Subject line template for design save emails';
