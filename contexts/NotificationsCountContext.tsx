import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { notificationService } from '@/services/notificationService';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabaseClient';
import * as Notifications from 'expo-notifications';

interface NotificationsCountContextType {
  unreadCount: number;
  loading: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

const NotificationsCountContext = createContext<NotificationsCountContextType>({
  unreadCount: 0,
  loading: false,
  error: null,
  refresh: async () => {},
});

export function NotificationsCountProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setError(null);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const count = await notificationService.getUnreadCount();
      setUnreadCount(count);
    } catch (err: any) {
      const isOffline = err?.code === 'TIMEOUT_ERROR' || err?.code === 'NETWORK_ERROR';
      if (isOffline) {
        if (__DEV__) {
          console.warn('[NotificationsCountContext] Backend indisponible, compteur à 0:', err?.message);
        }
        setError(null);
      } else {
        console.error('[NotificationsCountContext] Erreur lors du chargement du compteur:', err);
        setError(err);
      }
      setUnreadCount(0);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Écoute Realtime globale : nouvelle notification → mettre à jour le compteur et afficher une notification locale
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      return;
    }
    const userId = user.id;
    const channel = supabase
      .channel(`notifications-count:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        async (payload) => {
          const row = payload.new as { id: string; title: string; message: string; type?: string; metadata?: Record<string, unknown> };
          refresh();
          try {
            await Notifications.scheduleNotificationAsync({
              content: {
                title: row.title || 'Notification',
                body: row.message || '',
                data: { notificationId: row.id, type: row.type, ...row.metadata },
                sound: true,
              },
              trigger: null,
            });
          } catch (e) {
            console.warn('[NotificationsCountContext] Notification locale:', e);
          }
        }
      )
      .subscribe();
    channelRef.current = channel;
    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
        channelRef.current = null;
      }
    };
  }, [isAuthenticated, user?.id, refresh]);

  return (
    <NotificationsCountContext.Provider value={{ unreadCount, loading, error, refresh }}>
      {children}
    </NotificationsCountContext.Provider>
  );
}

export function useNotificationsCount() {
  return useContext(NotificationsCountContext);
}
