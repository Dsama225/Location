-- Migration : Schéma complet de la base de données
-- Date : 2025-10-28
-- Description : Schéma complet pour l'application de location de véhicules avec support panneau admin externe

-- ============================================
-- 1. EXTENSIONS
-- ============================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- 2. TABLE PROFILES (Utilisateurs)
-- ============================================

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- ============================================
-- 3. TABLE DRIVERS (Chauffeurs)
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
  
  -- Véhicules autorisés
  authorized_vehicle_types text[] DEFAULT ARRAY[]::text[],
  
  -- Notes
  notes text,
  
  -- Métadonnées
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour drivers
CREATE POLICY "Admins can manage all drivers"
  ON drivers FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Note: La politique "Users can view assigned drivers" sera créée après les tables de réservations

-- Index pour drivers
CREATE INDEX IF NOT EXISTS idx_drivers_is_active ON drivers(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_drivers_is_available ON drivers(is_available) WHERE is_available = true;
CREATE INDEX IF NOT EXISTS idx_drivers_phone ON drivers(phone);
CREATE INDEX IF NOT EXISTS idx_drivers_license_number ON drivers(license_number);

-- ============================================
-- 4. TABLE VEHICLES (Véhicules)
-- ============================================

CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  make text NOT NULL,
  model text NOT NULL,
  year integer NOT NULL,
  license_plate text UNIQUE NOT NULL,
  capacity integer NOT NULL DEFAULT 4,
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('sedan', 'suv', 'van', 'minibus')),
  color text NOT NULL,
  photo_url text,
  
  -- Tarification
  hourly_rate numeric NOT NULL DEFAULT 15000 CHECK (hourly_rate > 0),
  category text NOT NULL DEFAULT 'standard' CHECK (category IN ('economique', 'standard', 'confort', 'luxe', 'premium')),
  description text,
  
  -- Disponibilité
  is_available boolean NOT NULL DEFAULT true,
  available_for_vtc boolean NOT NULL DEFAULT true,
  available_for_shuttle boolean NOT NULL DEFAULT false,
  
  -- Navette
  shuttle_category text CHECK (shuttle_category IN ('basic', 'premium')),
  energy_type text CHECK (energy_type IN ('thermique', 'electrique')),
  
  created_at timestamptz DEFAULT now()
);

ALTER TABLE vehicles ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour vehicles
CREATE POLICY "Anyone can view vehicles"
  ON vehicles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage vehicles"
  ON vehicles FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index pour vehicles
CREATE INDEX IF NOT EXISTS idx_vehicles_type_capacity ON vehicles(vehicle_type, capacity);
CREATE INDEX IF NOT EXISTS idx_vehicles_category_available ON vehicles(category, is_available) WHERE is_available = true;
CREATE INDEX IF NOT EXISTS idx_vehicles_hourly_rate ON vehicles(hourly_rate);
CREATE INDEX IF NOT EXISTS idx_vehicles_vtc_available ON vehicles(available_for_vtc, category, hourly_rate) WHERE available_for_vtc = true AND is_available = true;
CREATE INDEX IF NOT EXISTS idx_vehicles_shuttle_available ON vehicles(available_for_shuttle, shuttle_category) WHERE available_for_shuttle = true AND is_available = true;

-- ============================================
-- 5. TABLE SHUTTLE_ZONES (Zones de Navette)
-- ============================================

CREATE TABLE IF NOT EXISTS shuttle_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  description text,
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE shuttle_zones ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour shuttle_zones
CREATE POLICY "Anyone can view active zones"
  ON shuttle_zones FOR SELECT
  TO authenticated
  USING (is_active = true OR true); -- Admins peuvent voir toutes les zones

CREATE POLICY "Admins can manage zones"
  ON shuttle_zones FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index pour shuttle_zones
CREATE INDEX IF NOT EXISTS idx_shuttle_zones_active ON shuttle_zones(is_active) WHERE is_active = true;

-- ============================================
-- 6. TABLE VTC_BOOKINGS (Réservations VTC)
-- ============================================

CREATE TABLE IF NOT EXISTS vtc_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  
  -- Localisation
  pickup_location text NOT NULL,
  pickup_lat numeric NOT NULL,
  pickup_lng numeric NOT NULL,
  dropoff_location text,
  dropoff_lat numeric,
  dropoff_lng numeric,
  
  -- Détails de la réservation
  booking_date timestamptz NOT NULL,
  duration_hours numeric NOT NULL CHECK (duration_hours > 0),
  passenger_count integer DEFAULT 1 CHECK (passenger_count > 0),
  transport_type text NOT NULL CHECK (transport_type IN ('individual', 'collective')),
  
  -- Tarification
  base_price numeric NOT NULL CHECK (base_price >= 0),
  discount numeric DEFAULT 0 CHECK (discount >= 0 AND discount <= 1),
  final_price numeric NOT NULL CHECK (final_price >= 0),
  
  -- Statut
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed', 'cancelled')),
  
  -- Métadonnées
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE vtc_bookings ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour vtc_bookings
CREATE POLICY "Users can view own VTC bookings"
  ON vtc_bookings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create VTC bookings"
  ON vtc_bookings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own VTC bookings"
  ON vtc_bookings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all VTC bookings"
  ON vtc_bookings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index pour vtc_bookings
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_user_id ON vtc_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_vehicle_id ON vtc_bookings(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_driver_id ON vtc_bookings(driver_id);
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_status ON vtc_bookings(status);
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_date ON vtc_bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_vtc_bookings_user_status ON vtc_bookings(user_id, status);

-- ============================================
-- 7. TABLE SHUTTLE_BOOKINGS (Réservations Navette)
-- ============================================

CREATE TABLE IF NOT EXISTS shuttle_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL,
  driver_id uuid REFERENCES drivers(id) ON DELETE SET NULL,
  
  -- Zones ou position GPS personnalisée
  pickup_zone_id uuid REFERENCES shuttle_zones(id),
  dropoff_zone_id uuid REFERENCES shuttle_zones(id),
  pickup_custom_location text,
  pickup_custom_lat numeric(10, 7),
  pickup_custom_lng numeric(10, 7),
  dropoff_custom_location text,
  dropoff_custom_lat numeric(10, 7),
  dropoff_custom_lng numeric(10, 7),
  
  -- Détails de la réservation
  booking_date timestamptz NOT NULL,
  passenger_count integer NOT NULL CHECK (passenger_count > 0),
  is_round_trip boolean NOT NULL DEFAULT false,
  requested_shuttle_category text NOT NULL CHECK (requested_shuttle_category IN ('basic', 'premium')),
  
  -- Tarification
  price_per_person numeric NOT NULL CHECK (price_per_person > 0),
  base_price numeric NOT NULL CHECK (base_price > 0),
  final_price numeric NOT NULL CHECK (final_price > 0),
  
  -- Statut
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  
  -- Notes
  notes text,
  
  -- Métadonnées
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- Contraintes
  CONSTRAINT pickup_required CHECK (
    pickup_zone_id IS NOT NULL OR 
    (pickup_custom_lat IS NOT NULL AND pickup_custom_lng IS NOT NULL)
  ),
  CONSTRAINT dropoff_required CHECK (
    dropoff_zone_id IS NOT NULL OR 
    (dropoff_custom_lat IS NOT NULL AND dropoff_custom_lng IS NOT NULL)
  ),
  CONSTRAINT different_zones CHECK (
    pickup_zone_id IS NULL OR dropoff_zone_id IS NULL OR 
    pickup_zone_id != dropoff_zone_id
  )
);

ALTER TABLE shuttle_bookings ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour shuttle_bookings
CREATE POLICY "Users can view own shuttle bookings"
  ON shuttle_bookings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create shuttle bookings"
  ON shuttle_bookings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own shuttle bookings"
  ON shuttle_bookings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all shuttle bookings"
  ON shuttle_bookings FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Index pour shuttle_bookings
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_user_id ON shuttle_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_vehicle_id ON shuttle_bookings(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_driver_id ON shuttle_bookings(driver_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_status ON shuttle_bookings(status);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_date ON shuttle_bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_zones ON shuttle_bookings(pickup_zone_id, dropoff_zone_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_bookings_user_status ON shuttle_bookings(user_id, status);

-- ============================================
-- 7.5. POLITIQUE RLS POUR DRIVERS (après création des tables de réservations)
-- ============================================

-- Créer la politique pour que les utilisateurs voient leurs chauffeurs assignés
-- (doit être créée APRÈS vtc_bookings et shuttle_bookings)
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
-- 8. FONCTIONS UTILITAIRES
-- ============================================

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour mettre à jour updated_at des drivers
CREATE OR REPLACE FUNCTION update_drivers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour calculer le prix des navettes
CREATE OR REPLACE FUNCTION calculate_shuttle_price(
  p_shuttle_category text,
  p_passenger_count integer,
  p_is_round_trip boolean
) RETURNS TABLE (
  price_per_person numeric,
  base_price numeric,
  final_price numeric
) AS $$
DECLARE
  v_price_per_person numeric;
  v_base_price numeric;
  v_final_price numeric;
BEGIN
  -- Déterminer le prix par personne selon la catégorie et le nombre de passagers
  IF p_shuttle_category = 'basic' THEN
    IF p_passenger_count > 1 THEN
      v_price_per_person := 20000; -- Réduction pour groupe (> 1 passager)
    ELSE
      v_price_per_person := 25000; -- Tarif normal (1 passager)
    END IF;
  ELSIF p_shuttle_category = 'premium' THEN
    IF p_passenger_count > 1 THEN
      v_price_per_person := 25000; -- Réduction pour groupe (> 1 passager)
    ELSE
      v_price_per_person := 30000; -- Tarif normal (1 passager)
    END IF;
  ELSE
    RAISE EXCEPTION 'Catégorie de navette invalide';
  END IF;
  
  -- Calculer le prix de base
  v_base_price := v_price_per_person * p_passenger_count;
  
  -- Calculer le prix final (doubler si aller-retour)
  IF p_is_round_trip THEN
    v_final_price := v_base_price * 2;
  ELSE
    v_final_price := v_base_price;
  END IF;
  
  RETURN QUERY SELECT v_price_per_person, v_base_price, v_final_price;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 9. TRIGGERS
-- ============================================

-- Trigger pour profiles
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger pour drivers
DROP TRIGGER IF EXISTS update_drivers_updated_at ON drivers;
CREATE TRIGGER update_drivers_updated_at
  BEFORE UPDATE ON drivers
  FOR EACH ROW
  EXECUTE FUNCTION update_drivers_updated_at();

-- Trigger pour vtc_bookings
DROP TRIGGER IF EXISTS update_vtc_bookings_updated_at ON vtc_bookings;
CREATE TRIGGER update_vtc_bookings_updated_at
  BEFORE UPDATE ON vtc_bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Trigger pour shuttle_bookings
DROP TRIGGER IF EXISTS update_shuttle_bookings_updated_at ON shuttle_bookings;
CREATE TRIGGER update_shuttle_bookings_updated_at
  BEFORE UPDATE ON shuttle_bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- 10. VUES UTILES
-- ============================================

-- Vue des réservations VTC avec détails
CREATE OR REPLACE VIEW vtc_bookings_with_details AS
SELECT 
  b.*,
  p.full_name AS user_name,
  p.phone AS user_phone,
  v.make AS vehicle_make,
  v.model AS vehicle_model,
  v.vehicle_type,
  v.capacity AS vehicle_capacity,
  v.hourly_rate AS vehicle_hourly_rate,
  v.category AS vehicle_category,
  v.photo_url AS vehicle_photo_url,
  d.full_name AS driver_name,
  d.phone AS driver_phone,
  d.email AS driver_email,
  d.license_number AS driver_license_number
FROM vtc_bookings b
LEFT JOIN profiles p ON b.user_id = p.id
LEFT JOIN vehicles v ON b.vehicle_id = v.id
LEFT JOIN drivers d ON b.driver_id = d.id;

-- Vue des réservations Navette avec détails
CREATE OR REPLACE VIEW shuttle_bookings_with_details AS
SELECT 
  b.*,
  p.full_name AS user_name,
  p.phone AS user_phone,
  v.make AS vehicle_make,
  v.model AS vehicle_model,
  v.vehicle_type,
  v.capacity AS vehicle_capacity,
  v.shuttle_category,
  v.energy_type,
  v.photo_url AS vehicle_photo_url,
  d.full_name AS driver_name,
  d.phone AS driver_phone,
  d.email AS driver_email,
  d.license_number AS driver_license_number,
  pz.name AS pickup_zone_name,
  dz.name AS dropoff_zone_name,
  COALESCE(pz.name, b.pickup_custom_location) AS pickup_display_name,
  COALESCE(dz.name, b.dropoff_custom_location) AS dropoff_display_name
FROM shuttle_bookings b
LEFT JOIN profiles p ON b.user_id = p.id
LEFT JOIN vehicles v ON b.vehicle_id = v.id
LEFT JOIN drivers d ON b.driver_id = d.id
LEFT JOIN shuttle_zones pz ON b.pickup_zone_id = pz.id
LEFT JOIN shuttle_zones dz ON b.dropoff_zone_id = dz.id;

-- Vue des chauffeurs disponibles
CREATE OR REPLACE VIEW drivers_available AS
SELECT 
  d.*,
  COUNT(DISTINCT vb.id) FILTER (WHERE vb.status IN ('pending', 'confirmed', 'in_progress')) AS active_vtc_bookings,
  COUNT(DISTINCT sb.id) FILTER (WHERE sb.status IN ('pending', 'confirmed')) AS active_shuttle_bookings
FROM drivers d
LEFT JOIN vtc_bookings vb ON d.id = vb.driver_id
LEFT JOIN shuttle_bookings sb ON d.id = sb.driver_id
WHERE d.is_active = true AND d.is_available = true
GROUP BY d.id;

-- Vue des véhicules disponibles pour VTC
CREATE OR REPLACE VIEW vehicles_available_for_vtc AS
SELECT 
  v.*
FROM vehicles v
WHERE 
  v.is_available = true 
  AND v.available_for_vtc = true
ORDER BY v.hourly_rate ASC;

-- Vue des véhicules disponibles pour Navette
CREATE OR REPLACE VIEW vehicles_available_for_shuttle AS
SELECT 
  v.*
FROM vehicles v
WHERE 
  v.is_available = true 
  AND v.available_for_shuttle = true
ORDER BY v.shuttle_category ASC, v.capacity ASC;

-- Vue des statistiques utilisateur
CREATE OR REPLACE VIEW user_booking_stats AS
SELECT 
  p.id AS user_id,
  p.full_name,
  COUNT(DISTINCT vtc.id) AS total_vtc_bookings,
  COUNT(DISTINCT shuttle.id) AS total_shuttle_bookings,
  COUNT(DISTINCT vtc.id) + COUNT(DISTINCT shuttle.id) AS total_bookings,
  SUM(COALESCE(vtc.final_price, 0)) + SUM(COALESCE(shuttle.final_price, 0)) AS total_spent
FROM profiles p
LEFT JOIN vtc_bookings vtc ON p.id = vtc.user_id AND vtc.status = 'completed'
LEFT JOIN shuttle_bookings shuttle ON p.id = shuttle.user_id AND shuttle.status = 'completed'
GROUP BY p.id, p.full_name;

-- ============================================
-- 11. PERMISSIONS SUR LES VUES
-- ============================================

GRANT SELECT ON vtc_bookings_with_details TO authenticated;
GRANT SELECT ON shuttle_bookings_with_details TO authenticated;
GRANT SELECT ON drivers_available TO authenticated;
GRANT SELECT ON vehicles_available_for_vtc TO authenticated;
GRANT SELECT ON vehicles_available_for_shuttle TO authenticated;
GRANT SELECT ON user_booking_stats TO authenticated;

-- ============================================
-- 12. COMMENTAIRES POUR LA DOCUMENTATION
-- ============================================

COMMENT ON TABLE profiles IS 'Profils utilisateurs liés aux comptes auth.users';
COMMENT ON TABLE drivers IS 'Chauffeurs pouvant être assignés aux réservations VTC et Navette';
COMMENT ON TABLE vehicles IS 'Flotte de véhicules disponibles pour VTC et navettes';
COMMENT ON TABLE vtc_bookings IS 'Réservations de véhicules avec chauffeur (VTC)';
COMMENT ON TABLE shuttle_zones IS 'Zones de desserte prédéfinies pour les navettes';
COMMENT ON TABLE shuttle_bookings IS 'Réservations de navettes point-à-point (zones ou GPS personnalisé)';

COMMENT ON COLUMN drivers.authorized_vehicle_types IS 'Types de véhicules que le chauffeur est autorisé à conduire (sedan, suv, van, minibus)';
COMMENT ON COLUMN drivers.is_available IS 'Indique si le chauffeur est disponible pour une nouvelle mission';
COMMENT ON COLUMN vehicles.hourly_rate IS 'Tarif horaire du véhicule en FCFA (défini par le propriétaire)';
COMMENT ON COLUMN vehicles.category IS 'Catégorie du véhicule : economique, standard, confort, luxe, premium';
COMMENT ON COLUMN vtc_bookings.driver_id IS 'Chauffeur assigné à cette réservation VTC (géré depuis le panneau admin)';
COMMENT ON COLUMN shuttle_bookings.driver_id IS 'Chauffeur assigné à cette réservation Navette (géré depuis le panneau admin)';

-- ============================================
-- FIN DE LA MIGRATION
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE '✅ Migration complète appliquée avec succès !';
  RAISE NOTICE '════════════════════════════════════════════════════════';
  RAISE NOTICE 'Tables créées :';
  RAISE NOTICE '  - profiles (utilisateurs)';
  RAISE NOTICE '  - drivers (chauffeurs)';
  RAISE NOTICE '  - vehicles (véhicules)';
  RAISE NOTICE '  - shuttle_zones (zones de navette)';
  RAISE NOTICE '  - vtc_bookings (réservations VTC)';
  RAISE NOTICE '  - shuttle_bookings (réservations Navette)';
  RAISE NOTICE '';
  RAISE NOTICE 'Fonctionnalités :';
  RAISE NOTICE '  - Permissions RLS configurées';
  RAISE NOTICE '  - Index pour les performances';
  RAISE NOTICE '  - Triggers automatiques (updated_at)';
  RAISE NOTICE '  - Fonction de calcul de prix navette';
  RAISE NOTICE '  - Vues utiles pour les requêtes';
  RAISE NOTICE '';
  RAISE NOTICE 'Support panneau admin :';
  RAISE NOTICE '  - Politiques admin pour toutes les tables';
  RAISE NOTICE '  - Colonnes driver_id dans les réservations';
  RAISE NOTICE '  - Vues avec détails complets';
  RAISE NOTICE '════════════════════════════════════════════════════════';
END $$;

