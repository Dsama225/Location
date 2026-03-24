-- Ajout du type de service de réservation (journalier vs forfait) sur les réservations VTC
-- rental_mode: 'period' (tarification journalière) | 'package' (forfait)

ALTER TABLE vtc_bookings
ADD COLUMN IF NOT EXISTS rental_mode text;

DO $$
BEGIN
  -- Ajouter la contrainte uniquement si elle n'existe pas déjà
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'vtc_bookings_rental_mode_check'
  ) THEN
    ALTER TABLE vtc_bookings
    ADD CONSTRAINT vtc_bookings_rental_mode_check
    CHECK (rental_mode IS NULL OR rental_mode IN ('period', 'package'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_vtc_bookings_rental_mode ON vtc_bookings(rental_mode);

