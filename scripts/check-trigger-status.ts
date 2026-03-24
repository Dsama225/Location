/**
 * Script pour vérifier le statut du trigger et des politiques RLS
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Charger les variables d'environnement
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

async function checkTriggerStatus() {
  console.log('🔍 Vérification du statut du trigger...\n');

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Variables d\'environnement manquantes');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  console.log('📋 Vérification des politiques RLS sur la table profiles...\n');

  // Vérifier les politiques RLS
  const { data: policies, error: policiesError } = await supabase
    .rpc('exec_sql', {
      query: `
        SELECT 
          schemaname,
          tablename,
          policyname,
          permissive,
          roles,
          cmd,
          qual,
          with_check
        FROM pg_policies
        WHERE tablename = 'profiles'
        ORDER BY policyname;
      `
    });

  if (policiesError) {
    console.log('⚠️  Impossible de récupérer les politiques via RPC');
    console.log('   (C\'est normal, cette fonction n\'existe peut-être pas)\n');
  } else {
    console.log('📊 Politiques RLS trouvées:');
    if (policies && policies.length > 0) {
      policies.forEach((policy: any) => {
        console.log(`   - ${policy.policyname} (${policy.cmd})`);
      });
    } else {
      console.log('   Aucune politique trouvée');
    }
    console.log('');
  }

  console.log('💡 Instructions pour vérifier manuellement dans Supabase:\n');
  console.log('1. Ouvrez le Dashboard Supabase');
  console.log('2. Allez dans "SQL Editor"');
  console.log('3. Exécutez cette requête pour vérifier le trigger:');
  console.log(`
    SELECT 
      trigger_name,
      event_manipulation,
      event_object_table,
      action_statement
    FROM information_schema.triggers
    WHERE event_object_table = 'users'
    AND trigger_schema = 'auth';
  `);
  console.log('\n4. Exécutez cette requête pour vérifier la fonction:');
  console.log(`
    SELECT 
      routine_name,
      routine_type,
      security_type
    FROM information_schema.routines
    WHERE routine_schema = 'public'
    AND routine_name = 'handle_new_user';
  `);
  console.log('\n5. Exécutez cette requête pour vérifier les politiques:');
  console.log(`
    SELECT 
      policyname,
      cmd,
      roles,
      qual,
      with_check
    FROM pg_policies
    WHERE tablename = 'profiles';
  `);
  console.log('\n6. Si le trigger n\'existe pas, exécutez la migration:');
  console.log('   supabase/migrations/20251028000002_auth_triggers.sql\n');
}

checkTriggerStatus().catch((error) => {
  console.error('❌ Erreur:', error);
  process.exit(1);
});

