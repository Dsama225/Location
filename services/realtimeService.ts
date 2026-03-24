import { supabase } from '@/lib/supabaseClient';
import { RealtimeChannel } from '@supabase/supabase-js';

/**
 * Service pour la synchronisation en temps réel avec Supabase
 * 
 * Utilise Supabase Realtime pour écouter les changements en temps réel
 * sur les tables de la base de données.
 * 
 * Ce service permet à l'application mobile de recevoir des mises à jour
 * en temps réel lorsque des changements sont effectués depuis le panneau admin.
 */
export const realtimeService = {
  /**
   * Écoute les changements sur la table des chauffeurs
   * @param callback Fonction appelée à chaque changement
   * @returns Channel Supabase pour pouvoir se désabonner
   */
  subscribeToDrivers(
    callback: (payload: any) => void
  ): RealtimeChannel {
    const channel = supabase
      .channel('drivers-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'drivers',
        },
        (payload) => {
          console.log('[Realtime] Changement sur drivers:', payload);
          callback(payload);
        }
      )
      .subscribe();

    return channel;
  },

  /**
   * Écoute les changements sur la table des véhicules
   * Permet de recevoir des notifications quand un véhicule est ajouté/modifié depuis le panneau admin
   * @param callback Fonction appelée à chaque changement
   * @returns Channel Supabase pour pouvoir se désabonner
   */
  subscribeToVehicles(
    callback: (payload: any) => void
  ): RealtimeChannel {
    const channel = supabase
      .channel('vehicles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vehicles',
        },
        (payload) => {
          console.log('[Realtime] Changement sur vehicles:', payload);
          callback(payload);
        }
      )
      .subscribe();

    return channel;
  },

  /**
   * Écoute les changements sur la table des réservations
   * Permet de recevoir des notifications quand une réservation est modifiée depuis le panneau admin
   * (ex: assignation d'un chauffeur, changement de statut)
   * @param callback Fonction appelée à chaque changement
   * @param userId Optionnel: filtrer les changements pour un utilisateur spécifique
   * @returns Channel Supabase pour pouvoir se désabonner
   */
  subscribeToBookings(
    callback: (payload: any) => void,
    userId?: string
  ): RealtimeChannel {
    const channel = supabase
      .channel('bookings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vtc_bookings',
          filter: userId ? `user_id=eq.${userId}` : undefined,
        },
        (payload) => {
          console.log('[Realtime] Changement sur bookings:', payload);
          callback(payload);
        }
      )
      .subscribe();

    return channel;
  },

  /**
   * Écoute les changements sur la table des images de véhicules
   * @param callback Fonction appelée à chaque changement
   * @returns Channel Supabase pour pouvoir se désabonner
   */
  subscribeToVehicleImages(
    callback: (payload: any) => void
  ): RealtimeChannel {
    const channel = supabase
      .channel('vehicle-images-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vehicle_images',
        },
        (payload) => {
          console.log('[Realtime] Changement sur vehicle_images:', payload);
          callback(payload);
        }
      )
      .subscribe();

    return channel;
  },

  /**
   * Se désabonner d'un channel
   * @param channel Channel Supabase à désabonner
   */
  unsubscribe(channel: RealtimeChannel): void {
    supabase.removeChannel(channel);
  },

  /**
   * Se désabonner de tous les channels
   */
  unsubscribeAll(): void {
    supabase.removeAllChannels();
  },
};

