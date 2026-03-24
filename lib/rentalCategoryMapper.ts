/**
 * Catégories véhicule reconnues par l'API (valeurs normalisées en base).
 * Utilisé pour la validation côté client et le mapping location (basic/premium).
 */
export const VALID_VEHICLE_CATEGORIES = [
  'economique',
  'standard',
  'confort',
  'luxe',
  'premium',
] as const;

export type VehicleCategory = (typeof VALID_VEHICLE_CATEGORIES)[number];

/**
 * Vérifie si la chaîne est une catégorie véhicule reconnue.
 * Le serveur accepte aussi "économique" (accent) et normalise toute autre valeur en "standard".
 */
export function isValidVehicleCategory(
  category: string | null | undefined
): category is VehicleCategory {
  if (category == null || typeof category !== 'string') return false;
  const v = category.trim().toLowerCase();
  if (v === 'économique') return true;
  return (VALID_VEHICLE_CATEGORIES as readonly string[]).includes(v);
}

/**
 * Map catégorie véhicule -> catégorie de location (basic / premium).
 * basic : économique, standard
 * premium : confort, luxe, premium
 */
export function mapVehicleCategoryToRentalCategory(
  vehicleCategory: string
): 'basic' | 'premium' {
  const v = vehicleCategory.trim().toLowerCase();
  if (v === 'economique' || v === 'économique' || v === 'standard') {
    return 'basic';
  }
  return 'premium';
}
