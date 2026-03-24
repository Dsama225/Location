/**
 * Script pour vérifier si le trigger est correctement configuré
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

async function verifyTriggerSetup() {
  console.log('🔍 Vérification de la configuration du trigger...\n');

  if (!supabaseUrl || !supabaseAnonKey) {
    console.error('❌ Variables d\'environnement manquantes');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  // Test : Créer un utilisateur et vérifier immédiatement le profil
  const timestamp = Date.now();
  const testEmail = `verify-${timestamp}@testmail.com`;
  const testPassword = 'TestPassword123!';

  console.log('📋 Test de création d\'utilisateur...');
  console.log(`   Email: ${testEmail}\n`);

  try {
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: testEmail,
      password: testPassword,
      options: {
        data: {
          full_name: 'Test Verification',
          phone: '+33612345678',
        },
      },
    });

    if (authError) {
      console.error('❌ Erreur lors de l\'inscription:', authError.message);
      process.exit(1);
    }

    if (!authData.user) {
      console.error('❌ Aucun utilisateur créé');
      process.exit(1);
    }

    console.log('✅ Utilisateur créé');
    console.log(`   User ID: ${authData.user.id}\n`);

    // Attendre un peu plus longtemps pour le trigger
    console.log('⏳ Attente de l\'exécution du trigger (2 secondes)...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Vérifier le profil
    console.log('📋 Vérification du profil...\n');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError) {
      if (profileError.code === 'PGRST116') {
        console.error('❌ Le profil n\'existe pas');
        console.error('   Le trigger ne s\'est pas exécuté\n');
      } else {
        console.error('❌ Erreur lors de la vérification:', profileError.message);
        console.error('   Code:', profileError.code);
      }
    } else if (profile) {
      console.log('✅ Profil trouvé !');
      console.log(`   ID: ${profile.id}`);
      console.log(`   Nom: ${profile.full_name}`);
      console.log(`   Téléphone: ${profile.phone || 'Non renseigné'}`);
      console.log(`   Créé le: ${new Date(profile.created_at).toLocaleString('fr-FR')}\n`);
      console.log('✅ Le trigger fonctionne correctement !\n');
    }

    // Instructions
    console.log('📝 Si le profil n\'existe pas, suivez ces étapes:\n');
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
    console.log('\n4. Si le trigger n\'existe pas, exécutez la migration:');
    console.log('   Fichier: supabase/migrations/20251028000002_auth_triggers.sql\n');

  } catch (error: any) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

verifyTriggerSetup().catch((error) => {
  console.error('❌ Erreur fatale:', error);
  process.exit(1);
});

