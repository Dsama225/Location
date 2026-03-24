/**
 * Client Supabase pour l'application Expo
 * 
 * Ce fichier initialise le client Supabase avec la configuration appropriée
 * pour une application mobile Expo utilisant uniquement la clé publique (anon key).
 * 
 * IMPORTANT : Ne jamais exposer la clé service_role dans l'application mobile.
 */

import 'react-native-url-polyfill/auto';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Database } from '@/types/database';

// Récupération des variables d'environnement Expo
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Vérification de la configuration
if (!supabaseUrl || !supabaseAnonKey) {
  const missingVars = [];
  if (!supabaseUrl) missingVars.push('EXPO_PUBLIC_SUPABASE_URL');
  if (!supabaseAnonKey) missingVars.push('EXPO_PUBLIC_SUPABASE_ANON_KEY');
  
  console.error(
    '❌ ERREUR DE CONFIGURATION SUPABASE\n' +
    `Variables d'environnement manquantes : ${missingVars.join(', ')}\n\n` +
    '📝 Pour corriger :\n' +
    '1. Créez un fichier .env à la racine du projet\n' +
    '2. Ajoutez les variables suivantes :\n' +
    '   EXPO_PUBLIC_SUPABASE_URL=https://votre-projet.supabase.co\n' +
    '   EXPO_PUBLIC_SUPABASE_ANON_KEY=votre_cle_anon_publique\n' +
    '3. Redémarrez l\'application avec : npx expo start --clear'
  );
  
  throw new Error(
    `Configuration Supabase manquante. Variables requises : ${missingVars.join(', ')}`
  );
}

// Vérification du format de l'URL
if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
  console.error(
    '❌ FORMAT D\'URL SUPABASE INVALIDE\n' +
    `URL actuelle : ${supabaseUrl}\n\n` +
    'L\'URL doit être au format : https://xxxxx.supabase.co'
  );
  throw new Error('Format d\'URL Supabase invalide');
}

// Pattern Singleton pour garantir une seule instance du client Supabase
// Cela évite l'avertissement "Multiple GoTrueClient instances detected"
let supabaseInstance: SupabaseClient<Database> | null = null;

/**
 * Obtient ou crée l'instance unique du client Supabase
 * 
 * Configuration :
 * - autoRefreshToken: true - Rafraîchit automatiquement le token
 * - persistSession: true - Persiste la session localement
 * - detectSessionInUrl: false - Pas de détection d'URL (mobile)
 * - storageKey: 'sb-auth-token' - Clé de stockage unique
 */
function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabaseInstance) {
    const url = supabaseUrl!;
    const key = supabaseAnonKey!;
    // Log de configuration en développement
    if (__DEV__) {
      console.log('[Supabase Client] Initialisation du client Supabase:');
      console.log(`   URL: ${url}`);
      console.log(`   Anon Key: ${key.substring(0, 20)}...`);
      console.log(`   Platform: ${typeof window !== 'undefined' ? 'Web' : 'Mobile'}`);
    }
    
    supabaseInstance = createClient<Database>(url, key, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        storageKey: 'sb-auth-token',
        storage: Platform.OS === 'web' && typeof window !== 'undefined'
          ? window.localStorage
          : AsyncStorage,
      },
      global: {
        headers: {
          'x-client-info': 'expo-location-app',
        },
      },
    });
    
    if (__DEV__) {
      console.log('[Supabase Client] Client Supabase initialisé avec succès');
    }
  }
  return supabaseInstance;
}

// Export du client singleton (jamais null car getSupabaseClient() throw si config manquante)
export const supabase: SupabaseClient<Database> = getSupabaseClient();
