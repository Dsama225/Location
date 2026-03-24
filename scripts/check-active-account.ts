/**
 * Script pour vérifier le compte principal actif dans l'application
 * Utilise Supabase Auth pour récupérer les informations de la session actuelle
 */

import { supabase } from '../lib/supabase';
import { Database } from '../types/database';

type Profile = Database['public']['Tables']['profiles']['Row'];

async function checkActiveAccount() {
  try {
    console.log('🔍 Vérification du compte actif...\n');

    // Vérifier la session actuelle
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('❌ Erreur lors de la récupération de la session:', sessionError.message);
      return;
    }

    if (!session) {
      console.log('⚠️  Aucun utilisateur connecté actuellement.');
      console.log('   L\'application redirige vers /auth/login lorsque aucun utilisateur n\'est connecté.\n');
      return;
    }

    const user = session.user;

    console.log('✅ Compte principal actif trouvé:\n');
    console.log('📧 Email:', user.email);
    console.log('🆔 User ID:', user.id);
    console.log('📅 Créé le:', new Date(user.created_at).toLocaleString('fr-FR'));
    console.log('🔄 Dernière mise à jour:', new Date(user.updated_at || user.created_at).toLocaleString('fr-FR'));
    
    if (user.user_metadata) {
      console.log('\n📋 Métadonnées utilisateur:');
      if (user.user_metadata.full_name) {
        console.log('   Nom complet:', user.user_metadata.full_name);
      }
      if (user.user_metadata.phone) {
        console.log('   Téléphone:', user.user_metadata.phone);
      }
    }

    // Récupérer le profil complet depuis la table profiles
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single<Profile>();

    if (profileError && profileError.code !== 'PGRST116') {
      console.error('\n⚠️  Erreur lors de la récupération du profil:', profileError.message);
    } else if (profile) {
      console.log('\n👤 Profil complet:');
      console.log('   Nom complet:', profile.full_name);
      if (profile.phone) {
        console.log('   Téléphone:', profile.phone);
      }
      if (profile.avatar_url) {
        console.log('   Avatar:', profile.avatar_url);
      }
      console.log('   Créé le:', new Date(profile.created_at).toLocaleString('fr-FR'));
      if (profile.updated_at) {
        console.log('   Mis à jour le:', new Date(profile.updated_at).toLocaleString('fr-FR'));
      }
    }

    console.log('\n📊 Informations de session:');
    console.log('   Token expire le:', new Date(session.expires_at! * 1000).toLocaleString('fr-FR'));
    console.log('   Access token:', session.access_token.substring(0, 20) + '...');

  } catch (error: any) {
    console.error('❌ Erreur inattendue:', error.message);
  }
}

// Exécuter le script
checkActiveAccount();



