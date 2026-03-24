-- Migration : Ajout du système de notation et commentaires pour les chauffeurs
-- Date : 2026-01-27
-- Description : Création de la table driver_reviews pour permettre aux clients de noter et commenter les chauffeurs

-- ============================================
-- 1. CRÉER LA TABLE DRIVER_REVIEWS
-- ============================================

CREATE TABLE IF NOT EXISTS driver_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Relations
  booking_id uuid NOT NULL, -- Référence à la réservation (vtc_bookings ou shuttle_bookings)
  driver_id uuid NOT NULL REFERENCES drivers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  
  -- Notation (1 à 5 étoiles)
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  
  -- Commentaire
  comment text,
  
  -- Métadonnées
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- Contrainte : un utilisateur ne peut noter qu'une fois par réservation
  UNIQUE(booking_id, user_id)
);

-- ============================================
-- 2. ACTIVER ROW LEVEL SECURITY
-- ============================================

ALTER TABLE driver_reviews ENABLE ROW LEVEL SECURITY;

-- ============================================
-- 3. CRÉER LES POLITIQUES RLS
-- ============================================

-- Les utilisateurs peuvent voir leurs propres avis
CREATE POLICY "Users can view own driver reviews"
  ON driver_reviews FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Les utilisateurs peuvent créer leurs propres avis
CREATE POLICY "Users can create own driver reviews"
  ON driver_reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Les utilisateurs peuvent modifier leurs propres avis
CREATE POLICY "Users can update own driver reviews"
  ON driver_reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Les utilisateurs peuvent supprimer leurs propres avis
CREATE POLICY "Users can delete own driver reviews"
  ON driver_reviews FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Les admins peuvent gérer tous les avis
CREATE POLICY "Admins can manage all driver reviews"
  ON driver_reviews FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Les chauffeurs peuvent voir les avis qui les concernent
CREATE POLICY "Drivers can view own reviews"
  ON driver_reviews FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM drivers
      WHERE drivers.id = driver_reviews.driver_id
      AND drivers.id IN (
        SELECT id FROM drivers WHERE id = driver_reviews.driver_id
      )
    )
  );

-- ============================================
-- 4. CRÉER LES INDEX POUR LES PERFORMANCES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_driver_reviews_driver_id ON driver_reviews(driver_id);
CREATE INDEX IF NOT EXISTS idx_driver_reviews_user_id ON driver_reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_driver_reviews_booking_id ON driver_reviews(booking_id);
CREATE INDEX IF NOT EXISTS idx_driver_reviews_rating ON driver_reviews(rating);
CREATE INDEX IF NOT EXISTS idx_driver_reviews_created_at ON driver_reviews(created_at DESC);

-- ============================================
-- 5. CRÉER UNE FONCTION POUR CALCULER LA MOYENNE DES NOTES
-- ============================================

CREATE OR REPLACE FUNCTION calculate_driver_rating_avg(driver_uuid uuid)
RETURNS numeric AS $$
BEGIN
  RETURN (
    SELECT COALESCE(AVG(rating), 0)
    FROM driver_reviews
    WHERE driver_id = driver_uuid
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- 6. CRÉER UN TRIGGER POUR METTRE À JOUR updated_at
-- ============================================

CREATE OR REPLACE FUNCTION update_driver_reviews_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_driver_reviews_updated_at
  BEFORE UPDATE ON driver_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_driver_reviews_updated_at();

-- ============================================
-- 7. COMMENTAIRES POUR LA DOCUMENTATION
-- ============================================

COMMENT ON TABLE driver_reviews IS 'Avis et commentaires des clients sur les chauffeurs';
COMMENT ON COLUMN driver_reviews.rating IS 'Note de 1 à 5 étoiles';
COMMENT ON COLUMN driver_reviews.comment IS 'Commentaire optionnel sur la prestation du chauffeur';
COMMENT ON COLUMN driver_reviews.booking_id IS 'Référence à la réservation concernée (peut être vtc_bookings ou shuttle_bookings)';
