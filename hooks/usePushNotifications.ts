import { useState, useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform, Alert } from 'react-native';
import Constants from 'expo-constants';
import { useAuth } from './useAuth';

/**
 * Configuration du handler de notifications
 * Définit comment les notifications doivent être affichées.
 * En Expo Go (SDK 53+), les notifications push distantes sont désactivées : on évite de planter au chargement.
 */
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
} catch (_) {
  // Expo Go : fonctionnalité retirée, ignorer silencieusement
}

export function usePushNotifications() {
  const { isAuthenticated } = useAuth();
  const [expoPushToken, setExpoPushToken] = useState<string | null>(null);
  const [notification, setNotification] = useState<Notifications.Notification | null>(null);
  const notificationListener = useRef<Notifications.Subscription | null>(null);
  const responseListener = useRef<Notifications.Subscription | null>(null);

  // Désactiver le token push quand l'utilisateur se déconnecte
  useEffect(() => {
    if (!isAuthenticated && expoPushToken) {
      // Utilisateur déconnecté mais token encore en mémoire → désactiver le token
      const deactivateToken = async () => {
        try {
          const { supabase } = await import('@/lib/supabaseClient');
          const { data: { session } } = await supabase.auth.getSession();
          
          // Si vraiment déconnecté (pas de session), désactiver le token
          if (!session && expoPushToken) {
            const { apiService } = await import('@/services/api');
            // Note: On ne peut pas appeler l'API sans token, donc on laisse le token actif
            // Il sera désactivé automatiquement si invalide lors de la prochaine notification
            console.log('ℹ️ Utilisateur déconnecté, token push restera actif jusqu\'à la prochaine connexion');
          }
          setExpoPushToken(null);
        } catch (error) {
          console.warn('⚠️ Erreur lors de la désactivation du token:', error);
        }
      };
      deactivateToken();
      return;
    }
  }, [isAuthenticated, expoPushToken]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    // En Expo Go (SDK 53+), ne pas appeler les APIs push pour éviter l'erreur "removed from Expo Go"
    if (isRunningInExpoGo()) {
      return;
    }

    // Enregistrer le token push et l'envoyer au backend
    registerForPushNotificationsAsync().then(async token => {
      if (token) {
        setExpoPushToken(token);
        console.log('📱 Token push obtenu:', token);
        
        // Envoyer le token au backend pour l'associer à l'utilisateur
        try {
          const { supabase } = await import('@/lib/supabaseClient');
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session?.access_token) {
            const { apiService } = await import('@/services/api');
            await apiService.request('/api/notifications/push-token', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`,
              },
              body: {
                token,
                platform: Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web',
              },
            });
            console.log('✅ Token push enregistré sur le backend');
          }
        } catch (error: any) {
          console.warn('⚠️ Erreur lors de l\'enregistrement du token push sur le backend:', error);
          // Ne pas bloquer si l'enregistrement échoue
        }
      }
    });

    // Écouter les notifications reçues quand l'app est ouverte
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      setNotification(notification);
      console.log('📬 Notification reçue:', notification);
      
      // Afficher une alerte pour les notifications reçues
      if (notification.request.content.title && notification.request.content.body) {
        Alert.alert(
          notification.request.content.title,
          notification.request.content.body,
          [{ text: 'OK' }]
        );
      }
    });

    // Écouter les interactions avec les notifications (quand l'utilisateur clique dessus)
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 Notification cliquée:', response);
      const data = response.notification.request.content.data;
      // Vous pouvez naviguer vers une page spécifique ici si nécessaire
    });

    return () => {
      // Les subscriptions ont une méthode .remove() pour se désabonner
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, [isAuthenticated]);

  return { expoPushToken, notification };
}

/**
 * Vérifie si l'app s'exécute dans Expo Go
 * @returns true si dans Expo Go, false sinon
 */
function isRunningInExpoGo(): boolean {
  try {
    // Constants.executionEnvironment peut être 'storeClient' (Expo Go), 'standalone', ou 'bare'
    return Constants.executionEnvironment === 'storeClient';
  } catch {
    // Si Constants n'est pas disponible, on assume qu'on n'est pas dans Expo Go
    return false;
  }
}

/**
 * Enregistre l'appareil pour recevoir des notifications push
 */
async function registerForPushNotificationsAsync(): Promise<string | null> {
  // Détecter si on est dans Expo Go
  const isExpoGo = isRunningInExpoGo();
  
  if (isExpoGo) {
    console.log('ℹ️ Expo Go détecté : Les notifications push distantes ne sont pas disponibles. Les notifications locales fonctionnent toujours.');
    // Ne pas essayer d'obtenir le token push dans Expo Go pour éviter l'erreur
    // Les notifications locales (scheduleNotificationAsync) fonctionnent toujours
    return null;
  }

  // Configuration pour Android
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF231F7C',
      sound: 'default',
    });
  }

  // Demander les permissions
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.warn('⚠️ Permissions de notification refusées');
    Alert.alert(
      'Permissions requises',
      'Les notifications push nécessitent des permissions. Veuillez les activer dans les paramètres de l\'application.',
      [{ text: 'OK' }]
    );
    return null;
  }
  
  // Obtenir le token push (uniquement dans un development build ou production)
  try {
    const token = (await Notifications.getExpoPushTokenAsync()).data;
    console.log('✅ Token push obtenu:', token);
    return token;
  } catch (error: any) {
    console.error('❌ Erreur lors de l\'obtention du token push:', error);
    return null;
  }
}

/**
 * Envoie une notification locale (pour test)
 */
export async function sendLocalNotification(title: string, body: string, data?: any) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data: data || {},
      sound: true,
    },
    trigger: null, // null = envoyer immédiatement
  });
}
