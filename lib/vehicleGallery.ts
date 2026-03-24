/**
 * Galerie véhicule : photo_url + extra_photo_urls
 * API Mobile – Récupération des images pour la galerie (Next Location)
 */

export interface VehicleGallerySource {
  id?: string;
  photo_url: string | null;
  extra_photo_urls?: string[] | null;
}

/**
 * Retourne toutes les URLs d'images d'un véhicule pour la galerie.
 * Ordre : photo principale en premier, puis les supplémentaires.
 * @param vehicle Véhicule (API ou liste)
 * @returns URLs des images (0 à 7 : 1 principale + 6 max supplémentaires)
 */
function normalizeExtraUrls(extra: unknown): string[] {
  if (extra == null) return [];
  if (Array.isArray(extra)) return extra as string[];
  if (typeof extra === 'string') {
    try {
      const parsed = JSON.parse(extra) as unknown;
      return Array.isArray(parsed) ? (parsed as string[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export function getVehicleGalleryUrls<T extends VehicleGallerySource>(vehicle: T): string[] {
  const main = vehicle.photo_url ? [vehicle.photo_url] : [];
  const extra = normalizeExtraUrls(vehicle.extra_photo_urls);
  return [...main, ...extra].filter((url): url is string => Boolean(url && typeof url === 'string'));
}

/**
 * Retourne l'URL miniature pour la grille (première image de la galerie).
 */
export function getVehicleThumbnailUrl<T extends VehicleGallerySource>(vehicle: T): string | null {
  const urls = getVehicleGalleryUrls(vehicle);
  return urls[0] ?? null;
}
