/**
 * Script pour vérifier que le backend API est prêt
 * Usage: npx ts-node scripts/check-backend-ready.ts
 */

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Charger les variables d'environnement
dotenv.config();

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3002';

async function checkBackend() {
  console.log('🔍 Vérification du backend API...\n');
  console.log(`📍 URL testée: ${API_URL}/health\n`);

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    const response = await fetch(`${API_URL}/health`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`❌ Le serveur répond mais avec une erreur: HTTP ${response.status}`);
      return false;
    }

    const data = await response.json();
    console.log('✅ Backend API est accessible !');
    console.log('📊 Réponse:', JSON.stringify(data, null, 2));
    return true;
  } catch (error: any) {
    if (error.name === 'AbortError') {
      console.error('❌ Timeout: Le serveur ne répond pas dans les 5 secondes');
    } else {
      console.error('❌ Erreur de connexion:', error.message);
    }

    console.log('\n📋 Solutions:');
    console.log('1. Vérifiez que le backend est démarré:');
    console.log('   cd backend-api');
    console.log('   npm run dev');
    console.log('\n2. Vérifiez que le serveur écoute sur le bon port:');
    console.log(`   ${API_URL}/health`);
    console.log('\n3. Si vous utilisez un appareil physique, vérifiez votre IP:');
    console.log('   Windows: ipconfig');
    console.log('   Mac/Linux: ifconfig');
    console.log('\n4. Vérifiez votre configuration dans .env:');
    console.log(`   EXPO_PUBLIC_API_URL=${API_URL}`);

    return false;
  }
}

checkBackend()
  .then((isReady) => {
    process.exit(isReady ? 0 : 1);
  })
  .catch((error) => {
    console.error('Erreur fatale:', error);
    process.exit(1);
  });
