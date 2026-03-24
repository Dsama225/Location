import { apiService } from './api';
import { API_ENDPOINTS } from '../config/api';

/**
 * Interface pour un véhicule
 */
export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: number;
  license_plate: string;
  capacity: number;
  vehicle_type: 'sedan' | 'suv' | 'van' | 'minibus';
  color: string;
  photo_url: string | null;
  /** URLs des images supplémentaires (max 6). Galerie = [photo_url, ...extra_photo_urls]. */
  extra_photo_urls?: string[] | null;
  hourly_rate: number;
  category: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium' | null;
  description: string | null;
  is_available: boolean;
  available_for_vtc: boolean;
  available_for_shuttle: boolean;
  shuttle_category: 'basic' | 'premium' | null;
  energy_type: 'thermique' | 'electrique' | null;
  created_at?: string;
  // Champs calculés optionnels
  daily_rate?: number;
  effective_daily_rate?: number;
}

/**
 * Filtres pour la recherche de véhicules
 */
export interface VehicleFilters {
  vehicle_type?: 'sedan' | 'suv' | 'van' | 'minibus';
  category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium';
  is_available?: boolean;
  available_for_vtc?: boolean;
  available_for_shuttle?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Service pour la gestion des véhicules
 */
export const vehicleService = {
  /**
   * Récupère tous les véhicules avec filtres optionnels
   */
  async getAll(filters: VehicleFilters = {}): Promise<Vehicle[]> {
    const response = await apiService.get<Vehicle[]>('/api/vehicles', filters);
    return response || [];
  },

  /**
   * Récupère un véhicule par son ID
   */
  async getById(id: string): Promise<Vehicle> {
    return apiService.get<Vehicle>(`/api/vehicles/${id}`);
  },

  /**
   * Récupère les véhicules disponibles pour VTC
   * Selon la documentation : Tous les véhicules VTC disponibles sont affichés
   */
  async getAvailableVtc(filters?: { category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium'; vehicle_type?: string }): Promise<Vehicle[]> {
    const params: any = {
      is_available: 'true',
      available_for_vtc: 'true'
    };
    if (filters?.category) params.category = filters.category;
    if (filters?.vehicle_type) params.vehicle_type = filters.vehicle_type;
    
    // Note: vehicle_type='vtc' n'est pas nécessaire car on filtre déjà par available_for_vtc=true
    // L'endpoint /api/vehicles/available/vtc gère déjà ce filtre
    
    try {
      const response = await apiService.get<Vehicle[]>('/api/vehicles/available/vtc', params);
      return response || [];
    } catch (error: any) {
      console.error('[VehicleService] Erreur lors du chargement des véhicules VTC:', error);
      // Re-lancer l'erreur avec plus de contexte
      throw error;
    }
  },

  /**
   * Récupère les véhicules disponibles pour Navette
   */
  async getAvailableShuttle(filters?: { shuttle_category?: 'basic' | 'premium' }): Promise<Vehicle[]> {
    const params: any = {};
    if (filters?.shuttle_category) params.shuttle_category = filters.shuttle_category;
    
    const response = await apiService.get<Vehicle[]>('/api/vehicles/available/shuttle', params);
    return response || [];
  },

  /**
   * Récupère la liste des catégories de véhicules (économique, standard, confort, luxe, premium).
   * Utile pour les filtres et formulaires sans dépendre des véhicules déjà chargés.
   */
  async getCategories(): Promise<string[]> {
    const response = await apiService.get<string[]>(API_ENDPOINTS.vehicles.categories);
    return response || [];
  },

  /**
   * Met à jour uniquement la catégorie d'un véhicule (PATCH /api/vehicles/:id/category).
   * La catégorie est normalisée côté serveur (ex. "Économique" → "economique", autre → "standard").
   * @throws Erreur si véhicule introuvable (404), category absente (400), ou erreur serveur (500).
   */
  async updateCategory(
    id: string,
    category: string
  ): Promise<Vehicle> {
    const data = await apiService.patch<Vehicle>(
      API_ENDPOINTS.vehicles.category(id),
      { category }
    );
    return data;
  },

  /**
   * Récupère toutes les images d'un véhicule
   */
  async getVehicleImages(vehicleId: string): Promise<Array<{
    id: string;
    vehicle_id: string;
    image_url: string;
    display_order: number;
    is_primary: boolean;
    created_at: string;
  }>> {
    const response = await apiService.get<Array<{
      id: string;
      vehicle_id: string;
      image_url: string;
      display_order: number;
      is_primary: boolean;
      created_at: string;
    }>>(`/api/vehicles/${vehicleId}/images`);
    return response || [];
  },
};
