import { supabaseAdmin } from '../config/supabase';
import { Database } from '../types/database';
import { pushNotificationService } from './pushNotificationService';

type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];

/**
 * Service de notification pour les clients
 * 
 * Ce service permet de créer des notifications dans la table notifications
 * pour informer les clients des événements importants (nouveaux véhicules,
 * changements de statut de réservation, attribution de chauffeurs, etc.)
 */
class CustomerNotificationService {
  /**
   * Notifie tous les clients qu'un nouveau véhicule a été ajouté
   */
  async notifyVehicleAdded(
    vehicleId: string,
    vehicleData: {
      make: string;
      model: string;
      year?: number;
      category?: string;
    }
  ): Promise<void> {
    try {
      // Récupérer tous les utilisateurs actifs
      const { data: users, error: usersError } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .limit(1000); // Limite pour éviter de surcharger

      if (usersError) {
        console.error('[CustomerNotification] Erreur lors de la récupération des utilisateurs:', usersError);
        return;
      }

      if (!users || users.length === 0) {
        console.log('[CustomerNotification] Aucun utilisateur à notifier');
        return;
      }

      // Créer une notification pour chaque utilisateur
      // Type assertion nécessaire car Supabase retourne { id: string }[] pour .select('id')
      const notifications: NotificationInsert[] = (users as Array<{ id: string }>)
        .filter((user): user is { id: string } => !!user.id)
        .map((user) => ({
          user_id: user.id,
          type: 'vehicle_added' as const,
          title: 'Nouveau véhicule disponible',
          message: `Un nouveau ${vehicleData.make} ${vehicleData.model}${vehicleData.year ? ` ${vehicleData.year}` : ''} est maintenant disponible à la location.`,
          metadata: {
            vehicle_id: vehicleId,
            vehicle_make: vehicleData.make,
            vehicle_model: vehicleData.model,
            vehicle_year: vehicleData.year,
            vehicle_category: vehicleData.category,
          },
          vehicle_id: vehicleId,
          is_read: false,
        }));

      if (notifications.length === 0) {
        console.log('[CustomerNotification] Aucune notification à envoyer (tous les utilisateurs n\'ont pas d\'id)');
        return;
      }

      // Insérer les notifications par batch (Supabase limite à 1000 par requête)
      const batchSize = 1000;
      for (let i = 0; i < notifications.length; i += batchSize) {
        const batch = notifications.slice(i, i + batchSize);
        const { error } = await (supabaseAdmin as any)
          .from('notifications')
          .insert(batch);

        if (error) {
          console.error(`[CustomerNotification] Erreur lors de l'insertion du batch ${i / batchSize + 1}:`, error);
        }
      }

      console.log(`[CustomerNotification] ✅ ${notifications.length} notification(s) de véhicule ajouté envoyée(s)`);
    } catch (error: any) {
      console.error('[CustomerNotification] Erreur lors de la notification de véhicule ajouté:', error);
    }
  }

  /**
   * Notifie un client qu'un chauffeur a été assigné à sa réservation
   */
  async notifyDriverAssigned(
    bookingId: string,
    userId: string,
    driverData: {
      driver_id: string;
      driver_name: string;
      driver_phone?: string;
    }
  ): Promise<void> {
    try {
      if (!userId) {
        console.warn('[CustomerNotification] Utilisateur sans id, notification ignorée');
        return;
      }

      const notification: NotificationInsert = {
        user_id: userId,
        type: 'driver_assigned',
        title: 'Chauffeur assigné',
        message: `Votre chauffeur ${driverData.driver_name}${driverData.driver_phone ? ` (${driverData.driver_phone})` : ''} a été assigné à votre réservation.`,
        metadata: {
          booking_id: bookingId,
          driver_id: driverData.driver_id,
          driver_name: driverData.driver_name,
          driver_phone: driverData.driver_phone,
        },
        booking_id: bookingId,
        is_read: false,
      };

      const { error } = await (supabaseAdmin as any)
        .from('notifications')
        .insert(notification);

      if (error) {
        console.error('[CustomerNotification] Erreur lors de la notification de chauffeur assigné:', error);
        return;
      }

      console.log(`[CustomerNotification] ✅ Notification de chauffeur assigné envoyée pour la réservation ${bookingId}`);

      // Envoyer aussi une notification push distante (même si l'app est fermée)
      await pushNotificationService.sendToUser(
        userId,
        notification.title,
        notification.message,
        (notification.metadata as Record<string, any>) || undefined
      ).catch(err => {
        console.warn('[CustomerNotification] Erreur lors de l\'envoi de la push distante:', err);
        // Ne pas faire échouer si la push échoue
      });
    } catch (error: any) {
      console.error('[CustomerNotification] Erreur lors de la notification de chauffeur assigné:', error);
    }
  }

  /**
   * Notifie un client qu'une réservation a été confirmée
   */
  async notifyBookingConfirmed(
    bookingId: string,
    userId: string,
    bookingData: {
      vehicle_make?: string;
      vehicle_model?: string;
      booking_date?: string;
    }
  ): Promise<void> {
    try {
      if (!userId) {
        console.warn('[CustomerNotification] Utilisateur sans id, notification ignorée');
        return;
      }

      const vehicleInfo = bookingData.vehicle_make && bookingData.vehicle_model
        ? ` pour ${bookingData.vehicle_make} ${bookingData.vehicle_model}`
        : '';

      const notification: NotificationInsert = {
        user_id: userId,
        type: 'booking_confirmed',
        title: 'Réservation confirmée',
        message: `Votre réservation${vehicleInfo} a été confirmée avec succès.`,
        metadata: {
          booking_id: bookingId,
          vehicle_make: bookingData.vehicle_make,
          vehicle_model: bookingData.vehicle_model,
          booking_date: bookingData.booking_date,
        },
        booking_id: bookingId,
        is_read: false,
      };

      const { error } = await (supabaseAdmin as any)
        .from('notifications')
        .insert(notification);

      if (error) {
        console.error('[CustomerNotification] Erreur lors de la notification de réservation confirmée:', error);
        return;
      }

      console.log(`[CustomerNotification] ✅ Notification de réservation confirmée envoyée pour la réservation ${bookingId}`);

      // Envoyer aussi une notification push distante
      await pushNotificationService.sendToUser(
        userId,
        notification.title,
        notification.message,
        (notification.metadata as Record<string, any>) || undefined
      ).catch(err => {
        console.warn('[CustomerNotification] Erreur lors de l\'envoi de la push distante:', err);
      });
    } catch (error: any) {
      console.error('[CustomerNotification] Erreur lors de la notification de réservation confirmée:', error);
    }
  }

  /**
   * Notifie un client d'un changement de statut de réservation
   */
  async notifyBookingStatusChanged(
    bookingId: string,
    userId: string,
    oldStatus: string,
    newStatus: string,
    bookingData: {
      vehicle_make?: string;
      vehicle_model?: string;
      booking_date?: string;
    }
  ): Promise<void> {
    try {
      if (!userId) {
        console.warn('[CustomerNotification] Utilisateur sans id, notification ignorée');
        return;
      }

      // Déterminer le type de notification et le message selon le nouveau statut
      let notificationType: NotificationInsert['type'];
      let title: string;
      let message: string;

      switch (newStatus.toLowerCase()) {
        case 'confirmed':
          notificationType = 'booking_confirmed';
          title = 'Réservation confirmée';
          message = 'Votre réservation a été confirmée.';
          break;
        case 'cancelled':
          notificationType = 'booking_cancelled';
          title = 'Réservation annulée';
          message = 'Votre réservation a été annulée.';
          break;
        case 'completed':
          notificationType = 'booking_completed';
          title = 'Réservation terminée';
          message = 'Votre réservation est terminée. Merci de votre confiance !';
          break;
        default:
          notificationType = 'booking_status_changed';
          title = 'Statut de réservation modifié';
          message = `Le statut de votre réservation est passé de "${oldStatus}" à "${newStatus}".`;
      }

      const vehicleInfo = bookingData.vehicle_make && bookingData.vehicle_model
        ? ` (${bookingData.vehicle_make} ${bookingData.vehicle_model})`
        : '';

      const notification: NotificationInsert = {
        user_id: userId,
        type: notificationType,
        title,
        message: `${message}${vehicleInfo}`,
        metadata: {
          booking_id: bookingId,
          old_status: oldStatus,
          new_status: newStatus,
          vehicle_make: bookingData.vehicle_make,
          vehicle_model: bookingData.vehicle_model,
          booking_date: bookingData.booking_date,
        },
        booking_id: bookingId,
        is_read: false,
      };

      const { error } = await (supabaseAdmin as any)
        .from('notifications')
        .insert(notification);

      if (error) {
        console.error('[CustomerNotification] Erreur lors de la notification de changement de statut:', error);
        return;
      }

      console.log(`[CustomerNotification] ✅ Notification de changement de statut envoyée pour la réservation ${bookingId} (${oldStatus} → ${newStatus})`);

      // Envoyer aussi une notification push distante
      await pushNotificationService.sendToUser(
        userId,
        notification.title,
        notification.message,
        (notification.metadata as Record<string, any>) || undefined
      ).catch(err => {
        console.warn('[CustomerNotification] Erreur lors de l\'envoi de la push distante:', err);
      });
    } catch (error: any) {
      console.error('[CustomerNotification] Erreur lors de la notification de changement de statut:', error);
    }
  }
}

// Instance singleton
export const customerNotificationService = new CustomerNotificationService();
