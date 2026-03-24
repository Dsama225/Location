import { apiService } from './api';
import { API_ENDPOINTS } from '@/config/api';

export interface ShuttleZone {
  id: string;
  name: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_active: boolean;
  created_at?: string;
}

export interface ShuttleRoute {
  id: string;
  name: string;
  departure_point: string;
  arrival_point: string;
  fixed_price: number;
  currency?: string;
  is_active?: boolean;
  departure_zone_id?: string;
  arrival_zone_id?: string;
}

function parseShuttleResponse<T>(response: T[] | { success: boolean; data: T[] }): T[] {
  if (Array.isArray(response)) return response;
  if (response && typeof response === 'object' && 'data' in response) return (response as any).data ?? [];
  return [];
}

export const shuttleService = {
  /**
   * Récupère la liste des zones navette (API_ENDPOINTS.shuttle.appZones).
   * Utilisé quand le client a saisi un point de départ : ces zones = point d'arrivée.
   */
  async getZones(): Promise<ShuttleZone[]> {
    const response = await apiService.get<ShuttleZone[] | { success: boolean; data: ShuttleZone[] }>(
      API_ENDPOINTS.shuttle.appZones
    );
    return parseShuttleResponse(response);
  },

  /**
   * Récupère la liste des itinéraires (API_ENDPOINTS.shuttle.appRoutes).
   * - Sans option : tous les itinéraires (quand aucun point de départ n'est renseigné).
   * - Avec departureZoneId : itinéraires dont la zone de départ est <id>.
   * - Avec arrivalZoneId : itinéraires dont la zone d'arrivée est <id> (point d'arrivée choisi par le client).
   */
  async getRoutes(options?: { departureZoneId?: string; arrivalZoneId?: string }): Promise<ShuttleRoute[]> {
    let url: string = API_ENDPOINTS.shuttle.appRoutes;
    if (options?.departureZoneId) {
      url = API_ENDPOINTS.shuttle.routesByDepartureZone(options.departureZoneId);
    } else if (options?.arrivalZoneId) {
      url = API_ENDPOINTS.shuttle.routesByArrivalZone(options.arrivalZoneId);
    }
    const response = await apiService.get<ShuttleRoute[] | { success: boolean; data: ShuttleRoute[] }>(url);
    return parseShuttleResponse(response);
  },
};
