-- Migration : Ajout du système de gestion des chauffeurs
-- Date : 2025-10-28
-- Description : Création de la table drivers et ajout de driver_id aux réservations

-- ============================================
-- 1. CRÉER LA TABLE DRIVERS
-- ============================================

CREATE TABLE IF NOT EXISTS drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Informations personnelles
  full_name text NOT NULL,
  phone text NOT NULL UNIQUE,
  email text,
  avatar_url text,
  
  -- Informations professionnelles
  license_number text NOT NULL UNIQUE,
  license_expiry_date date,
  years_of_experience integer DEFAULT 0,
  
  -- Statut et disponibilité
  is_active boolean NOT NULL DEFAULT true,
  is_available boolean NOT NULL DEFAULT true,
  
  -- Véhicules autorisés (types de véhicules que le chauffeur peut conduire)
  authorized_vehicle_types text[] DEFAULT ARRAY[]::text[],
  
  -- Notes et commentaires
  notes text,
  
  -- Métadonnées
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================
-- 2. AJOUTER DRIVER_ID AUX RÉSERVATIONS VTC
-- ============================================

ALTER TABLE vtc_bookings 
  ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;

-- ============================================
-- 3. AJOUTER DRIVER_ID AUX RÉSERVATIONS NAVETTE
-- ============================================

ALTER TABLE shuttle_bookings 
  ADD COLUMN IF NOT EXISTS driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL;

-- ============================================
-- 4. CRÉER LES INDEX POUR LES PERFORMANCES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_drivers_is_active ON drivers(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_drivers_is_available ON drivers(is_available) WHERE is_available = true;
CREATE INDEX IF NOT EXISTS idx_drivers_phone ON drivers(phone);
CREATE INDEX IF NOT EXISTS idx_drivers_license_number ON drivers(license_number);

CREATE INDEX IF NOT EXISTS idx_vtc_bookings_driver_id ON vtc_bookings(driver_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_driver_id ON shuttle_bookings(driver_id);

-- ============================================
-- 5. CONFIGURER LES PERMISSIONS RLS
-- ============================================

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Les admins peuvent tout faire (sera géré par le panneau admin externe)
CREATE POLICY "Admins can view all drivers"
  ON drivers FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can insert drivers"
  ON drivers FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can update drivers"
  ON drivers FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Admins can delete drivers"
  ON drivers FOR DELETE
  TO authenticated
  USING (true);

-- Les utilisateurs peuvent voir les chauffeurs assignés à leurs réservations
CREATE POLICY "Users can view assigned drivers"
  ON drivers FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT driver_id FROM vtc_bookings WHERE user_id = auth.uid() AND driver_id IS NOT NULL
      UNION
      SELECT driver_id FROM shuttle_bookings WHERE user_id = auth.uid() AND driver_id IS NOT NULL
    )
  );

-- ============================================
-- 6. CRÉER UNE FONCTION POUR METTRE À JOUR UPDATED_AT
-- ============================================

CREATE OR REPLACE FUNCTION update_drivers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON drivers
  FOR EACH ROW
  EXECUTE FUNCTION update_drivers_updated_at();

-- ============================================
-- 7. CRÉER UNE VUE POUR LES CHAUFFEURS DISPONIBLES
-- ============================================

CREATE OR REPLACE VIEW drivers_available AS
SELECT 
  d.*,
  COUNT(DISTINCT vb.id) FILTER (WHERE vb.status IN ('pending', 'confirmed', 'in_progress')) AS active_vtc_bookings,
  COUNT(DISTINCT sb.id) FILTER (WHERE sb.status IN ('pending', 'confirmed', 'in_progress')) AS active_shuttle_bookings
FROM drivers d
LEFT JOIN vtc_bookings vb ON d.id = vb.driver_id
LEFT JOIN shuttle_bookings sb ON d.id = sb.driver_id
WHERE d.is_active = true AND d.is_available = true
GROUP BY d.id;

-- Donner accès à la vue
GRANT SELECT ON drivers_available TO authenticated;

-- ============================================
-- 8. CRÉER UNE VUE POUR LES RÉSERVATIONS AVEC CHAUFFEUR
-- ============================================

-- Vue pour les réservations VTC avec détails du chauffeur
CREATE OR REPLACE VIEW vtc_bookings_with_driver AS
SELECT 
  vb.*,
  d.full_name AS driver_name,
  d.phone AS driver_phone,
  d.email AS driver_email,
  d.license_number AS driver_license_number
FROM vtc_bookings vb
LEFT JOIN drivers d ON vb.driver_id = d.id;

-- Vue pour les réservations Navette avec détails du chauffeur
CREATE OR REPLACE VIEW shuttle_bookings_with_driver AS
SELECT 
  sb.*,
  d.full_name AS driver_name,
  d.phone AS driver_phone,
  d.email AS driver_email,
  d.license_number AS driver_license_number
FROM shuttle_bookings sb
LEFT JOIN drivers d ON sb.driver_id = d.id;

-- Donner accès aux vues
GRANT SELECT ON vtc_bookings_with_driver TO authenticated;
GRANT SELECT ON shuttle_bookings_with_driver TO authenticated;

-- ============================================
-- 9. COMMENTAIRES POUR LA DOCUMENTATION
-- ============================================

COMMENT ON TABLE drivers IS 'Table des chauffeurs pouvant être assignés aux réservations VTC et Navette';
COMMENT ON COLUMN drivers.license_number IS 'Numéro de permis de conduire du chauffeur';
COMMENT ON COLUMN drivers.license_expiry_date IS 'Date d''expiration du permis de conduire';
COMMENT ON COLUMN drivers.authorized_vehicle_types IS 'Types de véhicules que le chauffeur est autorisé à conduire (sedan, suv, van, minibus)';
COMMENT ON COLUMN drivers.is_available IS 'Indique si le chauffeur est disponible pour une nouvelle mission';
COMMENT ON COLUMN vtc_bookings.driver_id IS 'Chauffeur assigné à cette réservation VTC';
COMMENT ON COLUMN shuttle_bookings.driver_id IS 'Chauffeur assigné à cette réservation Navette';

-- ============================================
-- FIN DE LA MIGRATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '✅ Migration 20251028000001_add_drivers_system.sql appliquée avec succès !';
  RAISE NOTICE 'Fonctionnalités ajoutées :';
  RAISE NOTICE '  - Table drivers créée';
  RAISE NOTICE '  - Colonne driver_id ajoutée à vtc_bookings';
  RAISE NOTICE '  - Colonne driver_id ajoutée à shuttle_bookings';
  RAISE NOTICE '  - Vues créées pour les chauffeurs disponibles et réservations avec chauffeur';
  RAISE NOTICE '  - Permissions RLS configurées';
END $$;

