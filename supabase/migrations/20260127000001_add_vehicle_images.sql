-- Table pour stocker plusieurs images par véhicule
CREATE TABLE IF NOT EXISTS vehicle_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now(),
  
  CONSTRAINT fk_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_vehicle_images_vehicle_id ON vehicle_images(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_vehicle_images_display_order ON vehicle_images(vehicle_id, display_order);

-- RLS (Row Level Security)
ALTER TABLE vehicle_images ENABLE ROW LEVEL SECURITY;

-- Politique : Tout le monde peut voir les images
CREATE POLICY "Anyone can view vehicle images"
  ON vehicle_images FOR SELECT
  TO authenticated
  USING (true);

-- Politique : Les admins peuvent gérer les images
CREATE POLICY "Admins can manage vehicle images"
  ON vehicle_images FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Fonction pour s'assurer qu'il n'y a qu'une seule image primaire par véhicule
CREATE OR REPLACE FUNCTION ensure_single_primary_image()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_primary = true THEN
    -- Désactiver les autres images primaires pour ce véhicule
    UPDATE vehicle_images
    SET is_primary = false
    WHERE vehicle_id = NEW.vehicle_id
      AND id != NEW.id
      AND is_primary = true;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour s'assurer qu'il n'y a qu'une seule image primaire
CREATE TRIGGER trigger_ensure_single_primary_image
  BEFORE INSERT OR UPDATE ON vehicle_images
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_primary_image();
