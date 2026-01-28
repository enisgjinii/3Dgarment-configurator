-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id),
  UNIQUE(email)
);

-- Create model_settings table
CREATE TABLE IF NOT EXISTS model_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id TEXT NOT NULL UNIQUE,
  model_name TEXT NOT NULL,
  category TEXT NOT NULL,
  is_enabled BOOLEAN DEFAULT true,
  is_trashed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create user_configurations table
CREATE TABLE IF NOT EXISTS user_configurations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email TEXT,
  session_id TEXT,
  model_id TEXT NOT NULL,
  configuration JSONB NOT NULL,
  screenshot_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create design_patterns table
CREATE TABLE IF NOT EXISTS design_patterns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  texture_url TEXT NOT NULL,
  thumbnail_url TEXT,
  is_active BOOLEAN DEFAULT true,
  scale numeric DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_model_settings_category ON model_settings(category);
CREATE INDEX IF NOT EXISTS idx_model_settings_is_enabled ON model_settings(is_enabled);
CREATE INDEX IF NOT EXISTS idx_model_settings_is_trashed ON model_settings(is_trashed);
CREATE INDEX IF NOT EXISTS idx_user_configurations_user_email ON user_configurations(user_email);
CREATE INDEX IF NOT EXISTS idx_user_configurations_session_id ON user_configurations(session_id);
CREATE INDEX IF NOT EXISTS idx_user_configurations_created_at ON user_configurations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_design_patterns_category ON design_patterns(category);
CREATE INDEX IF NOT EXISTS idx_design_patterns_is_active ON design_patterns(is_active);

-- Create design_colors table - a palette of named colors that can be enabled/disabled by admins
CREATE TABLE IF NOT EXISTS design_colors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  hex TEXT NOT NULL,
  category TEXT DEFAULT 'palette',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_design_colors_is_active ON design_colors(is_active);

CREATE POLICY "Anyone can view active colors"
  ON design_colors FOR SELECT
  USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage colors"
  ON design_colors FOR ALL
  USING (is_admin());

CREATE TRIGGER update_design_colors_updated_at
  BEFORE UPDATE ON design_colors
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Helper function to check if user is admin (avoids recursion)
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable Row Level Security (RLS)
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE design_patterns ENABLE ROW LEVEL SECURITY;

-- Admin users policies
-- Allow users to view their own admin record to avoid infinite recursion
CREATE POLICY "Users can view their own admin record"
  ON admin_users FOR SELECT
  USING (auth.uid() = user_id);

-- Allow authenticated users to insert themselves (for first-time setup)
CREATE POLICY "Allow authenticated users to insert themselves"
  ON admin_users FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Model settings policies
CREATE POLICY "Anyone can view enabled models"
  ON model_settings FOR SELECT
  USING ((is_enabled = true AND is_trashed = false) OR is_admin());

CREATE POLICY "Admins can manage models"
  ON model_settings FOR ALL
  USING (is_admin());

-- User configurations policies
CREATE POLICY "Users can view their own configurations"
  ON user_configurations FOR SELECT
  USING (
    user_email = auth.jwt()->>'email' 
    OR is_admin()
  );

CREATE POLICY "Anyone can insert configurations"
  ON user_configurations FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can delete configurations"
  ON user_configurations FOR DELETE
  USING (is_admin());

-- Design patterns policies
CREATE POLICY "Anyone can view active patterns"
  ON design_patterns FOR SELECT
  USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage patterns"
  ON design_patterns FOR ALL
  USING (is_admin());

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_model_settings_updated_at
  BEFORE UPDATE ON model_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_design_patterns_updated_at
  BEFORE UPDATE ON design_patterns
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Insert initial admin user (replace with your email after signup)
-- You'll need to run this after creating your first user via signup
-- UPDATE: Replace 'your-email@example.com' with your actual email
-- COMMENTED OUT: Run this manually after your first signup/Google login
-- INSERT INTO admin_users (user_id, email)
-- SELECT id, email FROM auth.users WHERE email = 'egjini17@gmail.com';
