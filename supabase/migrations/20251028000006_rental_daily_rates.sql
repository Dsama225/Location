-- Migration: Table pour les tarifs journaliers de location par catégorie
-- Date: 2025-10-28
-- Description: Ajoute une table pour gérer les tarifs journaliers de location par catégorie (basic/premium)

-- ============================================
-- 1. TABLE rental_daily_rates
-- ============================================
CREATE TABLE IF NOT EXISTS rental_daily_rates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL UNIQUE CHECK (category IN ('basic', 'premium')),
  daily_rate numeric NOT NULL CHECK (daily_rate > 0),
  description text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- ============================================
-- 2. INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_rental_daily_rates_category ON rental_daily_rates(category);
CREATE INDEX IF NOT EXISTS idx_rental_daily_rates_active ON rental_daily_rates(is_active) WHERE is_active = true;

-- ============================================
-- 3. TRIGGER pour updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_rental_daily_rates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_rental_daily_rates_updated_at
  BEFORE UPDATE ON rental_daily_rates
  FOR EACH ROW
  EXECUTE FUNCTION update_rental_daily_rates_updated_at();

-- ============================================
-- 4. ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE rental_daily_rates ENABLE ROW LEVEL SECURITY;

-- Policy pour lecture (tous les utilisateurs authentifiés)
DROP POLICY IF EXISTS "Anyone can view active rental daily rates" ON rental_daily_rates;
CREATE POLICY "Anyone can view active rental daily rates"
  ON rental_daily_rates FOR SELECT
  TO authenticated
  USING (is_active = true);

-- Policy pour gestion (admins)
DROP POLICY IF EXISTS "Admins can manage rental daily rates" ON rental_daily_rates;
CREATE POLICY "Admins can manage rental daily rates"
  ON rental_daily_rates FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- ============================================
-- 5. DONNÉES PAR DÉFAUT
-- ============================================
-- Insérer les tarifs par défaut (peuvent être modifiés depuis l'admin)
INSERT INTO rental_daily_rates (category, daily_rate, description, is_active)
VALUES 
  ('basic', 50000, 'Tarif journalier pour véhicules de catégorie basic', true),
  ('premium', 75000, 'Tarif journalier pour véhicules de catégorie premium', true)
ON CONFLICT (category) DO NOTHING;
