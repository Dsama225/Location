import { apiService } from './api';

/**
 * Service pour la gestion des utilisateurs
 */
export const userService = {
  /**
   * Récupère tous les utilisateurs avec filtres optionnels
   */
  async getAll(filters: {
    role?: string;
    is_active?: boolean;
    limit?: number;
    offset?: number;
  } = {}) {
    return await apiService.get('/api/users', filters);
  },

  /**
   * Récupère un utilisateur par son ID avec ses statistiques
   */
  async getById(id: string) {
    return await apiService.get(`/api/users/${id}`);
  },
};

