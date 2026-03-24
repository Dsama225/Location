/**
 * Fonctions d'authentification Supabase
 * 
 * Ce module contient toutes les fonctions d'authentification pour l'application mobile.
 * Il respecte les bonnes pratiques Supabase + Expo :
 * - Utilise uniquement la clé publique (anon key)
 * - Ne gère pas les rôles ou statuts (réservé au panneau d'administration)
 * - Ne fait pas d'insertion manuelle dans la table users/profiles
 * - Laisse le trigger Supabase créer automatiquement le profil
 */

import { supabase } from './supabaseClient';
import { AuthError, Session, User } from '@supabase/supabase-js';
import { Database } from '@/types/database';

// Type pour le profil utilisateur (table métier profiles)
type UserProfile = Database['public']['Tables']['profiles']['Row'];

/**
 * Interface pour les paramètres d'inscription
 */
export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

/**
 * Interface pour les paramètres de connexion
 */
export interface SignInParams {
  email: string;
  password: string;
}

/**
 * Interface pour la réponse d'inscription
 */
export interface SignUpResponse {
  user: User | null;
  session: Session | null;
  error: AuthError | null;
}

/**
 * Interface pour la réponse de connexion
 */
export interface SignInResponse {
  session: Session | null;
  error: AuthError | null;
}

/**
 * Interface pour la réponse de récupération de profil
 */
export interface GetProfileResponse {
  profile: UserProfile | null;
  error: Error | null;
}

/**
 * Inscription d'un nouvel utilisateur
 * 
 * @param params - Paramètres d'inscription (email, password, fullName, phone)
 * @returns Promise avec la réponse contenant user, session et error
 * 
 * Notes importantes :
 * - Le profil est créé automatiquement par le trigger PostgreSQL
 * - Aucune insertion manuelle dans la table profiles n'est nécessaire
 * - Les métadonnées (full_name, phone) sont stockées dans user_metadata
 * - Le trigger utilise ces métadonnées pour créer le profil
 */
export async function signUp(params: SignUpParams): Promise<SignUpResponse> {
  try {
    const { email, password, fullName, phone } = params;

    // Validation des paramètres
    if (!email || !password || !fullName) {
      return {
        user: null,
        session: null,
        error: {
          name: 'ValidationError',
          message: 'Email, mot de passe et nom complet sont requis',
          status: 400,
        } as AuthError,
      };
    }

    // Validation de l'email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        user: null,
        session: null,
        error: {
          name: 'ValidationError',
          message: 'Format d\'email invalide',
          status: 400,
        } as AuthError,
      };
    }

    // Validation du mot de passe
    if (password.length < 6) {
      return {
        user: null,
        session: null,
        error: {
          name: 'ValidationError',
          message: 'Le mot de passe doit contenir au moins 6 caractères',
          status: 400,
        } as AuthError,
      };
    }

    // Inscription via Supabase Auth
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          phone: phone?.trim() || null,
        },
      },
    });

    if (error) {
      console.error('Erreur lors de l\'inscription:', {
        message: error.message,
        code: error.code,
        status: error.status,
      });
      return {
        user: data.user,
        session: data.session,
        error,
      };
    }

    // Le profil est créé automatiquement par le trigger PostgreSQL
    // Aucune action supplémentaire n'est nécessaire
    
    return {
      user: data.user,
      session: data.session,
      error: null,
    };
  } catch (error: any) {
    console.error('Erreur inattendue lors de l\'inscription:', error);
    return {
      user: null,
      session: null,
      error: {
        name: 'UnexpectedError',
        message: error.message || 'Une erreur inattendue est survenue',
        status: 500,
      } as AuthError,
    };
  }
}

/**
 * Connexion d'un utilisateur existant
 * 
 * @param params - Paramètres de connexion (email, password)
 * @returns Promise avec la réponse contenant session et error
 * 
 * Notes importantes :
 * - La session est stockée automatiquement par Supabase
 * - Aucune vérification ou création de profil n'est nécessaire
 * - Le profil existe déjà (créé par le trigger lors de l'inscription)
 */
export async function signIn(params: SignInParams): Promise<SignInResponse> {
  try {
    const { email, password } = params;

    // Validation des paramètres
    if (!email || !password) {
      return {
        session: null,
        error: {
          name: 'ValidationError',
          message: 'Email et mot de passe sont requis',
          status: 400,
        } as AuthError,
      };
    }

    // Connexion via Supabase Auth
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error) {
      console.error('Erreur lors de la connexion:', {
        message: error.message,
        code: error.code,
        status: error.status,
        name: error.name,
      });
      
      // Log supplémentaire pour les erreurs réseau
      if (error.message?.includes('Network request failed') || 
          error.message?.includes('Failed to fetch') ||
          error.status === 0) {
        console.error('[Auth] Erreur réseau détectée:', {
          supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
          errorDetails: error,
        });
      }
      
      return {
        session: null,
        error,
      };
    }

    // La session est stockée automatiquement par Supabase
    // Le profil existe déjà (créé par le trigger)
    
    return {
      session: data.session,
      error: null,
    };
  } catch (error: any) {
    console.error('Erreur inattendue lors de la connexion:', error);
    return {
      session: null,
      error: {
        name: 'UnexpectedError',
        message: error.message || 'Une erreur inattendue est survenue',
        status: 500,
      } as AuthError,
    };
  }
}

/**
 * Déconnexion de l'utilisateur actuel
 * 
 * @returns Promise<void>
 */
export async function signOut(): Promise<{ error: Error | null }> {
  try {
    // Récupérer le token push avant la déconnexion pour le désactiver
    let pushToken: string | null = null;
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        // Le token push est stocké dans l'app, on essaie de le récupérer depuis AsyncStorage ou le state
        // Pour l'instant, on laisse le token actif et il sera désactivé automatiquement s'il devient invalide
        // TODO: Stocker le token push dans AsyncStorage pour pouvoir le désactiver lors de la déconnexion
      }
    } catch (pushError) {
      // Ignorer les erreurs de récupération du token push
      console.warn('Impossible de récupérer le token push pour désactivation:', pushError);
    }

    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('Erreur lors de la déconnexion:', error);
      return { error };
    }

    // Note: Le token push reste actif pour permettre les notifications même après déconnexion
    // Il sera désactivé automatiquement s'il devient invalide lors de la prochaine notification
    // Pour une désactivation immédiate, il faudrait stocker le token dans AsyncStorage
    
    return { error: null };
  } catch (error: any) {
    console.error('Erreur inattendue lors de la déconnexion:', error);
    return { error: error as Error };
  }
}

/**
 * Récupération du profil utilisateur connecté
 * 
 * @returns Promise avec le profil utilisateur ou une erreur
 * 
 * Notes importantes :
 * - Lit uniquement le profil de l'utilisateur courant
 * - Utilise la table métier profiles (pas auth.users)
 * - Gère les erreurs de chargement
 */
export async function getUserProfile(): Promise<GetProfileResponse> {
  try {
    // Récupérer l'utilisateur authentifié
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        profile: null,
        error: userError || new Error('Aucun utilisateur connecté'),
      };
    }

    // Récupérer le profil depuis la table métier profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single<UserProfile>();

    if (profileError) {
      // Si le profil n'existe pas (code PGRST116), ce n'est pas une erreur critique
      // Le trigger devrait l'avoir créé, mais on gère le cas où il n'existe pas
      if (profileError.code === 'PGRST116') {
        console.warn('Profil non trouvé pour l\'utilisateur:', user.id);
        return {
          profile: null,
          error: new Error('Profil non trouvé'),
        };
      }
      
      console.error('Erreur lors de la récupération du profil:', profileError);
      return {
        profile: null,
        error: profileError as Error,
      };
    }

    return {
      profile: profile,
      error: null,
    };
  } catch (error: any) {
    console.error('Erreur inattendue lors de la récupération du profil:', error);
    return {
      profile: null,
      error: error as Error,
    };
  }
}

/**
 * Récupération de la session actuelle
 * 
 * @returns Promise avec la session ou null
 */
export async function getSession(): Promise<Session | null> {
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    if (error) {
      console.error('Erreur lors de la récupération de la session:', error);
      return null;
    }
    return session;
  } catch (error) {
    console.error('Erreur inattendue lors de la récupération de la session:', error);
    return null;
  }
}

/**
 * Récupération de l'utilisateur actuel
 * 
 * @returns Promise avec l'utilisateur ou null
 */
export async function getCurrentUser(): Promise<User | null> {
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return null;
    }
    return user;
  } catch (error) {
    console.error('Erreur lors de la récupération de l\'utilisateur:', error);
    return null;
  }
}
