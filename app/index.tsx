import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { View, StyleSheet } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { AnimatedLogoSplash } from '@/components/AnimatedLogoSplash';

/** Durée minimale d'affichage du splash (ms) */
const MIN_SPLASH_DURATION_MS = 1200;
/** Délai max (ms) avant de continuer si Supabase ne répond pas */
const SESSION_TIMEOUT_MS = 3000;
/** Délai de sécurité : navigation forcée quoi qu'il arrive (évite écran figé sur Android) */
const SAFETY_MAX_MS = 5000;

export default function Index() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const splashHiddenRef = useRef(false);

  // Cacher le splash natif dès que cet écran est monté pour afficher notre UI tout de suite
  useEffect(() => {
    const t = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
    }, 50);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const startTime = Date.now();
    let sessionTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let safetyTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let subscription: { unsubscribe: () => void } | null = null;

    const hideSplashAndNavigate = (sess: Session | null) => {
      if (splashHiddenRef.current) return;
      const elapsed = Date.now() - startTime;
      const remaining = Math.max(0, MIN_SPLASH_DURATION_MS - elapsed);

      const doHide = () => {
        if (splashHiddenRef.current) return;
        splashHiddenRef.current = true;
        setLoading(false);
        SplashScreen.hideAsync().catch(() => {});
        try {
          if (sess) {
            router.replace('/(tabs)');
          } else {
            router.replace('/auth/login');
          }
        } catch (e) {
          if (__DEV__) console.warn('[Index] router.replace error', e);
          try {
            router.replace('/auth/login');
          } catch (_) {}
        }
      };

      if (remaining > 0) {
        setTimeout(doHide, remaining);
      } else {
        doHide();
      }
    };

    // 1. Timeout de sécurité en premier : garantit la navigation même si Supabase plante
    safetyTimeoutId = setTimeout(() => {
      if (splashHiddenRef.current) return;
      if (__DEV__) console.warn('[Index] Safety timeout - navigation forcée');
      hideSplashAndNavigate(null);
    }, SAFETY_MAX_MS);

    // 2. Chargement Supabase et session (import dynamique pour ne pas bloquer le montage du composant)
    const timeoutPromise = new Promise<{ data: { session: Session | null } }>((resolve) => {
      sessionTimeoutId = setTimeout(() => {
        if (__DEV__) console.warn('[Index] getSession timeout - continuation en mode non connecté');
        resolve({ data: { session: null } });
      }, SESSION_TIMEOUT_MS);
    });

    import('@/lib/supabaseClient')
      .then(({ supabase }) => {
        const sessionPromise = supabase.auth.getSession().catch((err) => {
          if (__DEV__) console.error('[Index] getSession error', err);
          return { data: { session: null as Session | null }, error: err };
        });

        return Promise.race([sessionPromise, timeoutPromise]).then((res) => {
          const sess = res?.data?.session ?? null;
          if (sessionTimeoutId) clearTimeout(sessionTimeoutId);
          setSession(sess);
          hideSplashAndNavigate(sess);
          return supabase;
        });
      })
      .then((supabase) => {
        if (supabase) {
          const {
            data: { subscription: sub },
          } = supabase.auth.onAuthStateChange((_event, sess) => {
            setSession(sess);
            if (splashHiddenRef.current) {
              try {
                if (sess) router.replace('/(tabs)');
                else router.replace('/auth/login');
              } catch (_) {}
            }
          });
          subscription = sub;
        }
      })
      .catch((err) => {
        if (sessionTimeoutId) clearTimeout(sessionTimeoutId);
        if (__DEV__) console.error('[Index] Erreur chargement Supabase:', err);
        hideSplashAndNavigate(null);
      });

    return () => {
      if (sessionTimeoutId) clearTimeout(sessionTimeoutId);
      if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
      subscription?.unsubscribe();
    };
  }, [router]);

  if (loading) {
    return (
      <View style={styles.container}>
        <AnimatedLogoSplash />
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
});
