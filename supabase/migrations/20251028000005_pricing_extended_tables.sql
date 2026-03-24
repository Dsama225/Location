-- Migration: Tables étendues pour système de tarification complet
-- Date: 2025-10-28
-- Description: Ajoute pricing_plans, pricing_discounts et shuttle_pricing

-- ============================================
-- 1. TABLE pricing_plans
-- ============================================
CREATE TABLE IF NOT EXISTS pricing_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  plan_type text NOT NULL CHECK (plan_type IN ('vtc', 'shuttle')),
  hourly_rate numeric NOT NULL CHECK (hourly_rate > 0),
  daily_rate numeric,
  weekly_rate numeric,
  monthly_rate numeric,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- 2. TABLE pricing_discounts
-- ============================================
CREATE TABLE IF NOT EXISTS pricing_discounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  min_amount numeric DEFAULT 0 CHECK (min_amount >= 0),
  max_discount numeric CHECK (max_discount > 0),
  valid_from timestamptz NOT NULL,
  valid_until timestamptz NOT NULL,
  usage_limit integer,
  usage_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CHECK (valid_until > valid_from),
  CHECK (usage_limit IS NULL OR usage_limit > 0),
  CHECK (usage_count >= 0),
  CHECK (usage_limit IS NULL OR usage_count <= usage_limit)
);

-- ============================================
-- 3. TABLE shuttle_pricing
-- ============================================
CREATE TABLE IF NOT EXISTS shuttle_pricing (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('basic', 'premium')),
  base_price numeric NOT NULL CHECK (base_price > 0),
  price_per_km numeric CHECK (price_per_km >= 0),
  price_per_minute numeric CHECK (price_per_minute >= 0),
  min_price numeric NOT NULL CHECK (min_price > 0),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- 4. INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_pricing_plans_active ON pricing_plans(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_pricing_plans_type ON pricing_plans(plan_type);

CREATE INDEX IF NOT EXISTS idx_pricing_discounts_code ON pricing_discounts(code);
CREATE INDEX IF NOT EXISTS idx_pricing_discounts_active ON pricing_discounts(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_pricing_discounts_validity ON pricing_discounts(valid_from, valid_until);

CREATE INDEX IF NOT EXISTS idx_shuttle_pricing_category ON shuttle_pricing(category);
CREATE INDEX IF NOT EXISTS idx_shuttle_pricing_active ON shuttle_pricing(is_active) WHERE is_active = true;

-- ============================================
-- 5. TRIGGERS pour updated_at
-- ============================================
CREATE TRIGGER update_pricing_plans_updated_at
  BEFORE UPDATE ON pricing_plans
  FOR EACH ROW
  EXECUTE FUNCTION update_pricing_updated_at();

CREATE TRIGGER update_pricing_discounts_updated_at
  BEFORE UPDATE ON pricing_discounts
  FOR EACH ROW
  EXECUTE FUNCTION update_pricing_updated_at();

CREATE TRIGGER update_shuttle_pricing_updated_at
  BEFORE UPDATE ON shuttle_pricing
  FOR EACH ROW
  EXECUTE FUNCTION update_pricing_updated_at();

-- ============================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE pricing_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE pricing_discounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE shuttle_pricing ENABLE ROW LEVEL SECURITY;

-- Policies pour pricing_plans
DROP POLICY IF EXISTS "Anyone can view active pricing plans" ON pricing_plans;
CREATE POLICY "Anyone can view active pricing plans"
  ON pricing_plans FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage pricing plans" ON pricing_plans;
CREATE POLICY "Admins can manage pricing plans"
  ON pricing_plans FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies pour pricing_discounts
DROP POLICY IF EXISTS "Anyone can view active pricing discounts" ON pricing_discounts;
CREATE POLICY "Anyone can view active pricing discounts"
  ON pricing_discounts FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage pricing discounts" ON pricing_discounts;
CREATE POLICY "Admins can manage pricing discounts"
  ON pricing_discounts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Policies pour shuttle_pricing
DROP POLICY IF EXISTS "Anyone can view active shuttle pricing" ON shuttle_pricing;
CREATE POLICY "Anyone can view active shuttle pricing"
  ON shuttle_pricing FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage shuttle pricing" ON shuttle_pricing;
CREATE POLICY "Admins can manage shuttle pricing"
  ON shuttle_pricing FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
