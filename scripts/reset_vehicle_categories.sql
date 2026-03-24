-- Vide la colonne category de tous les véhicules (NULL).
-- Vous repopulerez les catégories par API (PATCH /api/vehicles/:id avec { "category": "confort" } etc.).
-- À exécuter dans Supabase → SQL Editor.

-- 1. Autoriser NULL et supprimer la valeur par défaut
ALTER TABLE vehicles
  ALTER COLUMN category DROP NOT NULL,
  ALTER COLUMN category DROP DEFAULT;

-- 2. Supprimer la contrainte CHECK sur category (nom possible selon la version Postgres)
DO $$
DECLARE
  cname text;
BEGIN
  FOR cname IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.vehicles'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%category%'
  LOOP
    EXECUTE format('ALTER TABLE vehicles DROP CONSTRAINT %I', cname);
  END LOOP;
END $$;

-- 3. Réajouter une contrainte qui accepte NULL
ALTER TABLE vehicles ADD CONSTRAINT vehicles_category_check
  CHECK (category IS NULL OR category IN ('economique', 'standard', 'confort', 'luxe', 'premium'));

-- 4. Vider la catégorie pour tous les véhicules
UPDATE vehicles SET category = NULL;

-- Vérification
SELECT id, make, model, license_plate, category FROM vehicles ORDER BY make, model;
