import { useState, useEffect, useCallback } from 'react';
import { notificationService, Notification } from '@/services/notificationService';
import { useAuth } from './useAuth';
import * as Notifications from 'expo-notifications';
import { supabase } from '@/lib/supabaseClient';

/**
 * Hook pour gérer les notifications
 */
export function useNotifications() {
  const { isAuthenticated } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  /**
   * Charge les notifications
   */
  const loadNotifications = useCallback(async (unreadOnly = false) => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [allNotifications, count] = await Promise.all([
        notificationService.getAll({ unread_only: unreadOnly, limit: 50 }),
        notificationService.getUnreadCount(),
      ]);

      setNotifications(allNotifications);
      setUnreadCount(count);
    } catch (err: any) {
      const isTimeoutOrNetwork =
        err?.code === 'NETWORK_ERROR' ||
        err?.code === 'TIMEOUT_ERROR' ||
        err?.message?.includes('timeout') ||
        err?.message?.includes('Network request failed');
      if (isTimeoutOrNetwork) {
        setNotifications([]);
        setUnreadCount(0);
        setError(null);
        if (__DEV__) {
          console.warn('[useNotifications] Backend indisponible, notifications non chargées:', err?.message || err);
        }
      } else {
        console.error('[useNotifications] Erreur lors du chargement des notifications:', err);
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  /**
   * Marque une notification comme lue
   */
  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);
      // Mettre à jour l'état local
      setNotifications((prev) =>
        prev.map((notif) =>
          notif.id === notificationId
            ? { ...notif, is_read: true, read_at: new Date().toISOString() }
            : notif
        )
      );
      // Mettre à jour le compteur
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err: any) {
      console.error('[useNotifications] Erreur lors de la mise à jour de la notification:', err);
      throw err;
    }
  }, []);

  /**
   * Marque toutes les notifications comme lues
   */
  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      // Mettre à jour l'état local
      setNotifications((prev) =>
        prev.map((notif) => ({
          ...notif,
          is_read: true,
          read_at: new Date().toISOString(),
        }))
      );
      setUnreadCount(0);
    } catch (err: any) {
      console.error('[useNotifications] Erreur lors de la mise à jour des notifications:', err);
      throw err;
    }
  }, []);

  /**
   * Supprime une notification
   */
  const deleteNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationService.delete(notificationId);
      // Mettre à jour l'état local
      const deletedNotification = notifications.find((n) => n.id === notificationId);
      setNotifications((prev) => prev.filter((notif) => notif.id !== notificationId));
      // Mettre à jour le compteur si la notification était non lue
      if (deletedNotification && !deletedNotification.is_read) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (err: any) {
      console.error('[useNotifications] Erreur lors de la suppression de la notification:', err);
      throw err;
    }
  }, [notifications]);

  /**
   * Recharge les notifications
   */
  const refresh = useCallback(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Charger les notifications au montage et quand l'authentification change
  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  // Écouter les nouvelles notifications en temps réel avec Supabase Realtime
  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    // Récupérer l'ID de l'utilisateur connecté
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session?.user?.id) return;

      const userId = session.user.id;

      // S'abonner aux nouvelles notifications pour cet utilisateur
      const channel = supabase
        .channel(`notifications:${userId}`)
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'notifications',
            filter: `user_id=eq.${userId}`,
          },
          async (payload) => {
            console.log('📬 Nouvelle notification reçue en temps réel:', payload);
            
            const newNotification = payload.new as Notification;
            
            // Envoyer une notification push native locale
            await Notifications.scheduleNotificationAsync({
              content: {
                title: newNotification.title,
                body: newNotification.message,
                data: {
                  notificationId: newNotification.id,
                  type: newNotification.type,
                  ...newNotification.metadata,
                },
                sound: true,
              },
              trigger: null, // null = envoyer immédiatement
            });

            // Recharger les notifications
            loadNotifications();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    });
  }, [isAuthenticated, loadNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refresh,
    loadNotifications,
  };
}
