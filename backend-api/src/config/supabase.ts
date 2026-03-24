import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Database } from '../types/database';
import dotenv from 'dotenv';

// Charger les variables d'environnement en premier
dotenv.config();

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error(
    '❌ Variables d\'environnement manquantes : SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY sont requis\n' +
    '📝 Créez un fichier .env dans le dossier backend-api avec :\n' +
    '   SUPABASE_URL=https://xxxxx.supabase.co\n' +
    '   SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...\n' +
    '   PORT=3002\n' +
    '   CORS_ORIGIN=http://localhost:3001'
  );
}

// Client Supabase avec service_role (bypass RLS)
export const supabaseAdmin: SupabaseClient<Database> = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

console.log('✅ Client Supabase Admin configuré');

