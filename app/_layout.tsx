import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider, DefaultTheme } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { BookingsCountProvider } from '@/contexts/BookingsCountContext';
import { NotificationsCountProvider } from '@/contexts/NotificationsCountContext';
import { usePushNotifications } from '@/hooks/usePushNotifications';

SplashScreen.preventAutoHideAsync();

/** Délai max (ms) après lequel on cache le splash natif même si l'écran index n'a pas monté (évite blocage) */
const FALLBACK_HIDE_SPLASH_MS = 4000;

const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: 'transparent',
  },
};

export default function RootLayout() {
  useFrameworkReady();
  // Initialiser les notifications push
  usePushNotifications();

  // Filet de sécurité : cacher le splash natif après FALLBACK_HIDE_SPLASH_MS si l'écran index ne l'a pas fait
  useEffect(() => {
    const t = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, FALLBACK_HIDE_SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider value={theme}>
        <BookingsCountProvider>
          <NotificationsCountProvider>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="auth/login" options={{ headerShown: false }} />
            <Stack.Screen name="auth/register" options={{ headerShown: false }} />
            <Stack.Screen name="auth/forgot-password" options={{ headerShown: false }} />
            <Stack.Screen name="auth/reset-password" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="rental-form" options={{ headerShown: false }} />
            <Stack.Screen name="vehicle-selection" options={{ headerShown: false }} />
            <Stack.Screen name="vehicle-details" options={{ headerShown: false }} />
            <Stack.Screen name="shuttle-form" options={{ headerShown: false }} />
            <Stack.Screen name="notifications" options={{ headerShown: false }} />
            <Stack.Screen name="+not-found" />
          </Stack>
          <StatusBar style="dark" />
          </NotificationsCountProvider>
        </BookingsCountProvider>
      </ThemeProvider>
    </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
