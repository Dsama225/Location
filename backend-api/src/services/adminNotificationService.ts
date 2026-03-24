import dotenv from 'dotenv';

dotenv.config();

/**
 * Service de notification pour communiquer avec le panneau d'administration
 * 
 * Ce service permet au backend API (port 3002) d'envoyer des notifications
 * au panneau d'administration (port 3001) lors d'événements importants.
 */
class AdminNotificationService {
  private adminPanelUrl: string;
  private enabled: boolean;

  constructor() {
    // URL du panneau d'administration (port 3001)
    this.adminPanelUrl = process.env.ADMIN_PANEL_URL || 'http://localhost:3001';
    // Activer/désactiver les notifications (utile pour les tests)
    this.enabled = process.env.ADMIN_NOTIFICATIONS_ENABLED !== 'false';
  }

  /**
   * Envoie une notification au panneau d'administration
   */
  private async sendNotification(endpoint: string, data: any): Promise<void> {
    if (!this.enabled) {
      console.log('[AdminNotification] Notifications désactivées, notification ignorée:', endpoint);
      return;
    }

    try {
      const url = `${this.adminPanelUrl}/api/notifications${endpoint}`;
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': process.env.ADMIN_API_KEY || 'dev-key', // Clé API pour sécuriser les communications
        },
        body: JSON.stringify({
          timestamp: new Date().toISOString(),
          source: 'mobile-app-api',
          ...data,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`[AdminNotification] Erreur ${response.status} lors de l'envoi à ${url}:`, errorText);
        // Ne pas faire échouer l'opération principale si la notification échoue
        return;
      }

      console.log(`[AdminNotification] ✅ Notification envoyée avec succès: ${endpoint}`);
    } catch (error: any) {
      // Ne pas faire échouer l'opération principale si la notification échoue
      console.error(`[AdminNotification] Erreur lors de l'envoi de la notification à ${endpoint}:`, error.message);
    }
  }

  /**
   * Notifie le panneau admin lorsqu'un nouvel utilisateur s'inscrit
   */
  async notifyUserSignup(userId: string, userData: { email: string; fullName: string; phone?: string }): Promise<void> {
    await this.sendNotification('/user-signup', {
      event: 'user_signup',
      user_id: userId,
      user_data: userData,
    });
  }

  /**
   * Notifie le panneau admin lorsqu'une nouvelle réservation est créée
   */
  async notifyBookingCreated(bookingId: string, bookingData: {
    user_id: string;
    vehicle_id: string;
    status: string;
    final_price: number;
  }): Promise<void> {
    await this.sendNotification('/booking-created', {
      event: 'booking_created',
      booking_id: bookingId,
      booking_data: bookingData,
    });
  }

  /**
   * Notifie le panneau admin lorsqu'une réservation est mise à jour
   */
  async notifyBookingUpdated(bookingId: string, changes: {
    status?: string;
    driver_id?: string;
    [key: string]: any;
  }): Promise<void> {
    await this.sendNotification('/booking-updated', {
      event: 'booking_updated',
      booking_id: bookingId,
      changes,
    });
  }
}

// Instance singleton
export const adminNotificationService = new AdminNotificationService();
