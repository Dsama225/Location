import { apiService } from './api';
import { API_CONFIG } from '@/config/api';
import { supabase } from '@/lib/supabaseClient';
import * as Notifications from 'expo-notifications';

/**
 * Interface pour une notification
 */
export interface Notification {
  id: string;
  user_id: string;
  type: 'vehicle_added' | 'booking_status_changed' | 'driver_assigned' | 'booking_confirmed' | 'booking_cancelled' | 'booking_completed' | 'general';
  title: string;
  message: string;
  metadata: Record<string, any>;
  booking_id: string | null;
  vehicle_id: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Service pour gérer les notifications
 */
class NotificationService {
  /**
   * Récupère le token d'authentification depuis Supabase
   */
  private async getAuthToken(): Promise<string | null> {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      return session?.access_token || null;
    } catch (error) {
      console.error('[NotificationService] Erreur lors de la récupération du token:', error);
      return null;
    }
  }

  /**
   * Récupère toutes les notifications de l'utilisateur connecté
   */
  async getAll(options?: { unread_only?: boolean; limit?: number; offset?: number }): Promise<Notification[]> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('Non authentifié');
      }

      const params = new URLSearchParams();
      if (options?.unread_only) {
        params.append('unread_only', 'true');
      }
      if (options?.limit) {
        params.append('limit', options.limit.toString());
      }
      if (options?.offset) {
        params.append('offset', options.offset.toString());
      }

      const queryString = params.toString();
      const url = `/api/notifications${queryString ? `?${queryString}` : ''}`;

      const response = await apiService.request<{ success: boolean; data: Notification[] }>(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        timeout: API_CONFIG.TIMEOUT_OPTIONAL,
      });

      // apiService.request retourne directement data.data ou data selon la structure
      if (response && typeof response === 'object') {
        // Si la réponse contient success et data
        if ('success' in response && 'data' in response) {
          const typedResponse = response as { success: boolean; data: Notification[] };
          if (!typedResponse.success || !typedResponse.data) {
            throw new Error('Erreur lors de la récupération des notifications');
          }
          return typedResponse.data;
        }
        // Si la réponse est directement un tableau
        if (Array.isArray(response)) {
          return response;
        }
      }

      throw new Error('Format de réponse inattendu');
    } catch (error: any) {
      const isOffline = error?.code === 'TIMEOUT_ERROR' || error?.code === 'NETWORK_ERROR' || error?.message?.includes('timeout');
      if (isOffline) {
        if (__DEV__) {
          console.warn('[NotificationService] Backend indisponible (liste notifications):', error?.message || error);
        }
        return [];
      }
      console.error('[NotificationService] Erreur lors de la récupération des notifications:', error);
      throw error;
    }
  }

  /**
   * Récupère le nombre de notifications non lues
   */
  async getUnreadCount(): Promise<number> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        return 0;
      }

      const response = await apiService.request<{ success: boolean; data: { unread_count: number } }>(
        '/api/notifications/unread-count',
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
          timeout: API_CONFIG.TIMEOUT_OPTIONAL,
        }
      );

      // La réponse de apiService.request retourne directement les données ou l'objet complet
      if (response && typeof response === 'object') {
        if ('success' in response && 'data' in response) {
          if (!response.success || !response.data) {
            return 0;
          }
          return response.data.unread_count;
        }
        // Si la réponse contient directement unread_count
        if ('unread_count' in response) {
          return (response as any).unread_count;
        }
      }

      return 0;
    } catch (error: any) {
      const isOffline = error?.code === 'TIMEOUT_ERROR' || error?.code === 'NETWORK_ERROR';
      if (isOffline && __DEV__) {
        console.warn('[NotificationService] Backend indisponible (compteur notifications):', error?.message || error);
      } else if (!isOffline) {
        console.error('[NotificationService] Erreur lors de la récupération du nombre de notifications non lues:', error);
      }
      return 0;
    }
  }

  /**
   * Marque une notification comme lue
   */
  async markAsRead(notificationId: string): Promise<void> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('Non authentifié');
      }

      await apiService.request<{ success: boolean }>(
        `/api/notifications/${notificationId}/read`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error: any) {
      console.error('[NotificationService] Erreur lors de la mise à jour de la notification:', error);
      throw error;
    }
  }

  /**
   * Marque toutes les notifications comme lues
   */
  async markAllAsRead(): Promise<void> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('Non authentifié');
      }

      await apiService.request<{ success: boolean }>(
        '/api/notifications/read-all',
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error: any) {
      console.error('[NotificationService] Erreur lors de la mise à jour des notifications:', error);
      throw error;
    }
  }

  /**
   * Supprime une notification
   */
  async delete(notificationId: string): Promise<void> {
    try {
      const token = await this.getAuthToken();
      if (!token) {
        throw new Error('Non authentifié');
      }

      await apiService.request<{ success: boolean }>(
        `/api/notifications/${notificationId}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error: any) {
      console.error('[NotificationService] Erreur lors de la suppression de la notification:', error);
      throw error;
    }
  }

}

export const notificationService = new NotificationService();
