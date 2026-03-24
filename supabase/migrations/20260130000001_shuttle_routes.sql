-- Migration: Table des itinéraires navette (trajets prédéfinis entre zones)
-- Les zones sont dans shuttle_zones (gérées depuis Next Admin Panel).
-- Les itinéraires permettent d'afficher des trajets avec tarif fixe dans l'app.

CREATE TABLE IF NOT EXISTS shuttle_routes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  departure_zone_id uuid NOT NULL REFERENCES shuttle_zones(id) ON DELETE CASCADE,
  arrival_zone_id uuid NOT NULL REFERENCES shuttle_zones(id) ON DELETE CASCADE,
  departure_point text NOT NULL,
  arrival_point text NOT NULL,
  fixed_price numeric NOT NULL CHECK (fixed_price > 0),
  currency text DEFAULT 'XOF',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shuttle_routes_different_zones CHECK (departure_zone_id != arrival_zone_id)
);

CREATE INDEX IF NOT EXISTS idx_shuttle_routes_departure ON shuttle_routes(departure_zone_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_routes_arrival ON shuttle_routes(arrival_zone_id);
CREATE INDEX IF NOT EXISTS idx_shuttle_routes_active ON shuttle_routes(is_active) WHERE is_active = true;

ALTER TABLE shuttle_routes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active shuttle routes" ON shuttle_routes;
CREATE POLICY "Anyone can view active shuttle routes"
  ON shuttle_routes FOR SELECT
  TO authenticated
  USING (is_active = true);

DROP POLICY IF EXISTS "Admins can manage shuttle routes" ON shuttle_routes;
CREATE POLICY "Admins can manage shuttle routes"
  ON shuttle_routes FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
