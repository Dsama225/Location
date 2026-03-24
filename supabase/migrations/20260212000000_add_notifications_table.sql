-- Migration : Ajout de la table notifications pour les clients
-- Date : 2026-02-12
-- Description : Table pour stocker les notifications envoyées aux clients

-- ============================================
-- TABLE NOTIFICATIONS
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  
  -- Type de notification
  type text NOT NULL CHECK (type IN (
    'vehicle_added',
    'booking_status_changed',
    'driver_assigned',
    'booking_confirmed',
    'booking_cancelled',
    'booking_completed',
    'general'
  )),
  
  -- Contenu de la notification
  title text NOT NULL,
  message text NOT NULL,
  
  -- Données supplémentaires (JSON)
  metadata jsonb DEFAULT '{}'::jsonb,
  
  -- Références optionnelles
  booking_id uuid REFERENCES vtc_bookings(id) ON DELETE SET NULL,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE SET NULL,
  
  -- Statut de lecture
  is_read boolean NOT NULL DEFAULT false,
  read_at timestamptz,
  
  -- Métadonnées
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_booking_id ON notifications(booking_id) WHERE booking_id IS NOT NULL;

-- Activer RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Politiques RLS pour notifications
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_notifications_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at
CREATE TRIGGER update_notifications_updated_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_notifications_updated_at();

-- Trigger pour mettre à jour read_at quand is_read devient true
CREATE OR REPLACE FUNCTION update_notification_read_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_read = true AND OLD.is_read = false THEN
    NEW.read_at = now();
  END IF;
  IF NEW.is_read = false THEN
    NEW.read_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_notification_read_at
  BEFORE UPDATE ON notifications
  FOR EACH ROW
  EXECUTE FUNCTION update_notification_read_at();

COMMENT ON TABLE notifications IS 'Table pour stocker les notifications envoyées aux clients';
COMMENT ON COLUMN notifications.type IS 'Type de notification: vehicle_added, booking_status_changed, driver_assigned, etc.';
COMMENT ON COLUMN notifications.metadata IS 'Données supplémentaires au format JSON (ex: nom du chauffeur, détails du véhicule, etc.)';
COMMENT ON COLUMN notifications.is_read IS 'Indique si la notification a été lue par l''utilisateur';
