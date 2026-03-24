-- Ajout du type de réservation pour distinguer Location (VTC) et Navette
-- booking_type: 'vtc' = location, 'navette' = navette

ALTER TABLE vtc_bookings
ADD COLUMN IF NOT EXISTS booking_type text NOT NULL DEFAULT 'vtc';

ALTER TABLE vtc_bookings
DROP CONSTRAINT IF EXISTS vtc_bookings_booking_type_check;

ALTER TABLE vtc_bookings
ADD CONSTRAINT vtc_bookings_booking_type_check
CHECK (booking_type IN ('vtc', 'navette'));

-- Option aller-retour pour navette (double le prix)
ALTER TABLE vtc_bookings
ADD COLUMN IF NOT EXISTS is_round_trip boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_vtc_bookings_booking_type ON vtc_bookings(booking_type);

COMMENT ON COLUMN vtc_bookings.booking_type IS 'Type de réservation: vtc (location) ou navette';
COMMENT ON COLUMN vtc_bookings.is_round_trip IS 'Pour les navettes: true si aller-retour (prix doublé)';
