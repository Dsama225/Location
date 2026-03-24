import { apiService } from './api';

/**
 * Service pour la gestion des chauffeurs
 */
export const driverService = {
  /**
   * Récupère tous les chauffeurs avec filtres optionnels
   */
  async getAll(filters: {
    is_available?: boolean;
    limit?: number;
    offset?: number;
  } = {}) {
    return await apiService.get('/api/drivers', filters);
  },

  /**
   * Récupère les chauffeurs disponibles
   */
  async getAvailable() {
    return await apiService.get('/api/drivers/available');
  },

  /**
   * Récupère un chauffeur par son ID
   */
  async getById(id: string) {
    return await apiService.get(`/api/drivers/${id}`);
  },
};

