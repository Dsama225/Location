import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import { supabaseAdmin } from '../config/supabase';

/**
 * Service pour envoyer des notifications push distantes via Expo
 * Permet d'envoyer des notifications même quand l'app est fermée
 */
class PushNotificationService {
  private expo: Expo;

  constructor() {
    this.expo = new Expo({
      accessToken: process.env.EXPO_ACCESS_TOKEN, // Optionnel, pour les comptes Expo
    });
  }

  /**
   * Récupère tous les tokens push actifs d'un utilisateur
   */
  async getUserPushTokens(userId: string): Promise<string[]> {
    try {
      const { data, error } = await (supabaseAdmin as any)
        .from('push_tokens')
        .select('token')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (error) {
        console.error('[PushNotification] Erreur lors de la récupération des tokens:', error);
        return [];
      }

      return (data || []).map((row: { token: string }) => row.token);
    } catch (error) {
      console.error('[PushNotification] Erreur lors de la récupération des tokens:', error);
      return [];
    }
  }

  /**
   * Envoie une notification push à un utilisateur
   */
  async sendToUser(
    userId: string,
    title: string,
    body: string,
    data?: Record<string, any>
  ): Promise<void> {
    try {
      const tokens = await this.getUserPushTokens(userId);

      if (tokens.length === 0) {
        console.log(`[PushNotification] Aucun token push actif pour l'utilisateur ${userId}`);
        return;
      }

      // Filtrer les tokens valides Expo
      const validTokens = tokens.filter(token => Expo.isExpoPushToken(token));

      if (validTokens.length === 0) {
        console.warn(`[PushNotification] Aucun token Expo valide pour l'utilisateur ${userId}`);
        return;
      }

      // Créer les messages
      const messages: ExpoPushMessage[] = validTokens.map(token => ({
        to: token,
        sound: 'default',
        title,
        body,
        data: data || {},
        badge: 1, // Incrémenter le badge
      }));

      // Envoyer par chunks (Expo limite à 100 messages par requête)
      const chunks = this.expo.chunkPushNotifications(messages);
      const tickets = [];

      for (const chunk of chunks) {
        try {
          const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
          tickets.push(...ticketChunk);
        } catch (error) {
          console.error('[PushNotification] Erreur lors de l\'envoi d\'un chunk:', error);
        }
      }

      // Vérifier les erreurs dans les tickets
      for (let i = 0; i < tickets.length; i++) {
        const ticket = tickets[i];
        if (ticket.status === 'error') {
          console.error(`[PushNotification] Erreur pour le token ${validTokens[i]}:`, ticket.message);
          
          // Si le token est invalide, le désactiver
          if (ticket.details?.error === 'DeviceNotRegistered' || 
              ticket.details?.error === 'InvalidCredentials') {
            await this.deactivateToken(validTokens[i]);
          }
        }
      }

      console.log(`[PushNotification] ✅ ${validTokens.length} notification(s) push envoyée(s) à l'utilisateur ${userId}`);
    } catch (error: any) {
      console.error('[PushNotification] Erreur lors de l\'envoi de la notification push:', error);
    }
  }

  /**
   * Désactive un token push (appareil désinstallé, token invalide, etc.)
   */
  async deactivateToken(token: string): Promise<void> {
    try {
      await (supabaseAdmin as any)
        .from('push_tokens')
        .update({ is_active: false })
        .eq('token', token);
      
      console.log(`[PushNotification] Token désactivé: ${token.substring(0, 20)}...`);
    } catch (error) {
      console.error('[PushNotification] Erreur lors de la désactivation du token:', error);
    }
  }
}

export const pushNotificationService = new PushNotificationService();
