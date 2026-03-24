-- Migration: Données par défaut pour les tarifs navette
-- Les tarifs navette (shuttle_pricing) sont distincts des tarifs location (rental_daily_rates).
-- Utilisés lorsque booking_type = 'navette' dans le calcul de prix.

INSERT INTO shuttle_pricing (category, base_price, price_per_km, price_per_minute, min_price, is_active)
SELECT 'basic', 25000, 500, 200, 20000, true
WHERE NOT EXISTS (SELECT 1 FROM shuttle_pricing WHERE category = 'basic');

INSERT INTO shuttle_pricing (category, base_price, price_per_km, price_per_minute, min_price, is_active)
SELECT 'premium', 35000, 700, 280, 28000, true
WHERE NOT EXISTS (SELECT 1 FROM shuttle_pricing WHERE category = 'premium');
