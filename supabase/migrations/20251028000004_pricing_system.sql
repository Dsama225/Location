-- Migration: Système de tarification avancé
-- Date: 2025-10-28
-- Description: Ajoute les tables pricing_packages et pricing_rules pour gérer la tarification depuis l'admin

-- ============================================
-- 1. TABLE pricing_packages
-- ============================================
CREATE TABLE IF NOT EXISTS pricing_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  duration_hours numeric NOT NULL CHECK (duration_hours > 0),
  base_price numeric NOT NULL CHECK (base_price > 0),
  extra_hour_price numeric NOT NULL CHECK (extra_hour_price > 0),
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- 2. TABLE pricing_rules
-- ============================================
CREATE TABLE IF NOT EXISTS pricing_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  rule_type text NOT NULL CHECK (rule_type IN ('group_discount', 'time_period', 'seasonal')),
  name text NOT NULL,
  description text,
  min_passengers integer,
  discount_percentage numeric CHECK (discount_percentage >= 0 AND discount_percentage <= 100),
  start_time time,
  end_time time,
  day_of_week integer[],
  multiplier numeric CHECK (multiplier > 0),
  start_date date,
  end_date date,
  is_active boolean NOT NULL DEFAULT true,
  priority integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- 3. INDEX
-- ============================================
CREATE INDEX IF NOT EXISTS idx_pricing_packages_active ON pricing_packages(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_pricing_packages_code ON pricing_packages(code);
CREATE INDEX IF NOT EXISTS idx_pricing_rules_active ON pricing_rules(is_active, priority) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_pricing_rules_type ON pricing_rules(rule_type);

-- ============================================
-- 4. FONCTIONS
-- ============================================
-- Note: Aucune donnée par défaut n'est insérée.
-- Toutes les tarifications doivent être configurées depuis le Next Admin Panel.

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_pricing_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 5. TRIGGERS
-- ============================================

-- Trigger pour pricing_packages
DROP TRIGGER IF EXISTS update_pricing_packages_updated_at ON pricing_packages;
CREATE TRIGGER update_pricing_packages_updated_at
  BEFORE UPDATE ON pricing_packages
  FOR EACH ROW
  EXECUTE FUNCTION update_pricing_updated_at();

-- Trigger pour pricing_rules
DROP TRIGGER IF EXISTS update_pricing_rules_updated_at ON pricing_rules;
CREATE TRIGGER update_pricing_rules_updated_at
  BEFORE UPDATE ON pricing_rules
  FOR EACH ROW
  EXECUTE FUNCTION update_pricing_updated_at();

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================

ALTER TABLE pricing_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing_rules ENABLE ROW LEVEL SECURITY;

-- Policies pour pricing_packages
DROP POLICY IF EXISTS "Anyone can view active pricing packages" ON pricing_packages;
CREATE POLICY "Anyone can view active pricing packages"
  ON pricing_packages FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage pricing packages" ON pricing_packages;
CREATE POLICY "Admins can manage pricing packages"
  ON pricing_packages FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies pour pricing_rules
DROP POLICY IF EXISTS "Anyone can view active pricing rules" ON pricing_rules;
CREATE POLICY "Anyone can view active pricing rules"
  ON pricing_rules FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage pricing rules" ON pricing_rules;
CREATE POLICY "Admins can manage pricing rules"
  ON pricing_rules FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
