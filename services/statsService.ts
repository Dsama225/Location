import { apiService } from './api';

/**
 * Service pour la gestion des statistiques
 */
export const statsService = {
  /**
   * Récupère les statistiques du dashboard
   */
  async getDashboard() {
    return await apiService.get('/api/stats/dashboard');
  },

};

