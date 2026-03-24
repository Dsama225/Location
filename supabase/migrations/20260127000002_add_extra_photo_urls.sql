-- Images supplémentaires des véhicules (Next Admin Panel : formulaire « Modifier le véhicule »)
-- Jusqu'à 6 URLs. Galerie mobile : [photo_url, ...extra_photo_urls]

ALTER TABLE vehicles
  ADD COLUMN IF NOT EXISTS extra_photo_urls text[] DEFAULT '{}';

COMMENT ON COLUMN vehicles.extra_photo_urls IS 'URLs des images supplémentaires (max 6). Stockage Supabase Storage.';
