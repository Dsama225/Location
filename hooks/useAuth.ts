/**
 * Hook useAuth - Gestion de l'authentification
 * 
 * Ce hook gère l'état d'authentification de l'application :
 * - Écoute les changements de session
 * - Fournit la session, l'utilisateur et l'état de chargement
 * - Fournit une fonction de déconnexion
 */

import { useState, useEffect } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabaseClient';
import { signOut as authSignOut } from '@/lib/auth';

export function useAuth() {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Récupérer la session actuelle au chargement
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Écouter les changements d'authentification (connexion, déconnexion, etc.)
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Nettoyer l'abonnement lors du démontage
    return () => subscription.unsubscribe();
  }, []);

  return {
    session,
    user,
    loading,
    isAuthenticated: !!session,
    signOut: async () => {
      await authSignOut();
    },
  };
}

