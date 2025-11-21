-- Migration: Add pricing and features (pockets, patterns, colors, sizes)
-- This migration adds comprehensive support for model pricing and customization options

-- ============================================================================
-- 1. ADD COLUMNS TO MODEL_SETTINGS FOR PRICING
-- ============================================================================

ALTER TABLE model_settings 
ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS currency TEXT DEFAULT 'USD';

-- ============================================================================
-- 2. CREATE POCKET OPTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS pocket_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pocket_options_is_active ON pocket_options(is_active);

-- ============================================================================
-- 3. CREATE SIZE OPTIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS size_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  price_modifier DECIMAL(10,2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_size_options_is_active ON size_options(is_active);
CREATE INDEX IF NOT EXISTS idx_size_options_display_order ON size_options(display_order);

-- ============================================================================
-- 4. UPDATE DESIGN_PATTERNS TABLE (add price)
-- ============================================================================

ALTER TABLE design_patterns 
ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) DEFAULT 0.00;

-- ============================================================================
-- 5. UPDATE DESIGN_COLORS TABLE (add price)
-- ============================================================================

ALTER TABLE design_colors 
ADD COLUMN IF NOT EXISTS price DECIMAL(10,2) DEFAULT 0.00;

-- ============================================================================
-- 6. CREATE MODEL-SPECIFIC CUSTOMIZATION OVERRIDES TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS model_customization_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_id TEXT NOT NULL REFERENCES model_settings(model_id) ON DELETE CASCADE,
  allows_pockets BOOLEAN DEFAULT true,
  allows_patterns BOOLEAN DEFAULT true,
  allows_custom_colors BOOLEAN DEFAULT true,
  allows_sizes BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(model_id)
);

CREATE INDEX IF NOT EXISTS idx_model_customization_model_id ON model_customization_options(model_id);

-- ============================================================================
-- 7. ENABLE RLS ON NEW TABLES
-- ============================================================================

ALTER TABLE pocket_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE size_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE model_customization_options ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 8. CREATE RLS POLICIES
-- ============================================================================

-- Pocket options policies
CREATE POLICY "Anyone can view active pocket options"
  ON pocket_options FOR SELECT
  USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage pocket options"
  ON pocket_options FOR ALL
  USING (is_admin());

-- Size options policies
CREATE POLICY "Anyone can view active size options"
  ON size_options FOR SELECT
  USING (is_active = true OR is_admin());

CREATE POLICY "Admins can manage size options"
  ON size_options FOR ALL
  USING (is_admin());

-- Model customization options policies
CREATE POLICY "Anyone can view model customization options"
  ON model_customization_options FOR SELECT
  USING (true);

CREATE POLICY "Admins can manage model customization options"
  ON model_customization_options FOR ALL
  USING (is_admin());

-- ============================================================================
-- 9. CREATE TRIGGERS FOR UPDATED_AT
-- ============================================================================

CREATE TRIGGER update_pocket_options_updated_at
  BEFORE UPDATE ON pocket_options
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_size_options_updated_at
  BEFORE UPDATE ON size_options
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_model_customization_options_updated_at
  BEFORE UPDATE ON model_customization_options
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 10. INSERT DEFAULT DATA
-- ============================================================================

-- Insert default pocket options
INSERT INTO pocket_options (name, description, price, is_active) VALUES
  ('No Pocket', 'Standard design without pockets', 0.00, true),
  ('Single Chest Pocket', 'One pocket on the chest area', 5.00, true),
  ('Dual Side Pockets', 'Two pockets on the sides', 8.00, true),
  ('Zippered Pocket', 'Secure zippered pocket', 10.00, true)
ON CONFLICT DO NOTHING;

-- Insert default size options
INSERT INTO size_options (name, display_order, price_modifier, is_active) VALUES
  ('XS', 1, 0.00, true),
  ('S', 2, 0.00, true),
  ('M', 3, 0.00, true),
  ('L', 4, 0.00, true),
  ('XL', 5, 0.00, true),
  ('XXL', 6, 5.00, true),
  ('3XL', 7, 10.00, true),
  ('4XL', 8, 15.00, true),
  ('5XL', 9, 20.00, true)
ON CONFLICT DO NOTHING;

-- ============================================================================
-- 11. UPDATE EXISTING MODELS WITH DEFAULT PRICING
-- ============================================================================

UPDATE model_settings 
SET base_price = 29.99 
WHERE base_price = 0.00 OR base_price IS NULL;

-- Insert default customization options for existing models
INSERT INTO model_customization_options (model_id, allows_pockets, allows_patterns, allows_custom_colors, allows_sizes)
SELECT model_id, true, true, true, true
FROM model_settings
WHERE model_id NOT IN (SELECT model_id FROM model_customization_options)
ON CONFLICT (model_id) DO NOTHING;
