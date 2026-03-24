import Constants from 'expo-constants';

/**
 * Configuration de l'API Backend
 *
 * ⚠️ En cas de timeout avec l'émulateur Android (10.0.2.2) :
 * - Définissez EXPO_PUBLIC_API_URL=http://VOTRE_IP:3002 (ex: http://192.168.100.19:3002)
 * - Vérifiez que le backend est démarré (npm run dev dans backend-api)
 * - Pour trouver votre IP : ipconfig (Windows) ou ifconfig (Mac/Linux)
 */

function isProduction(): boolean {
  return !__DEV__;
}

function getProductionBaseUrl(): string {
  return process.env.EXPO_PUBLIC_API_URL || 'https://api.votre-domaine.com';
}

function adaptEnvUrlForAndroid(envUrl: string, platform: typeof Constants.platform): string {
  if (!platform?.android || !envUrl.includes('localhost')) return envUrl;
  const adapted = envUrl.replace('localhost', '10.0.2.2');
  if (__DEV__) {
    console.log(`[API Config] 🔄 Adaptation Android: ${envUrl} → ${adapted}`);
  }
  return adapted;
}

function warnIosLocalhost(envUrl: string, platform: typeof Constants.platform): void {
  if (__DEV__ && platform?.ios && envUrl?.includes('localhost')) {
    console.warn(
      '[API Config] ⚠️ Sur iPhone physique, localhost = l’appareil, pas le PC. ' +
        'Définissez EXPO_PUBLIC_API_URL=http://VOTRE_IP:3002 dans .env (ipconfig), puis npx expo start -c'
    );
  }
}

function getDefaultDevUrl(platform: typeof Constants.platform): string {
  if (platform?.android) return 'http://10.0.2.2:3002';
  return 'http://localhost:3002';
}

function logPlatformDetection(platform: typeof Constants.platform, envUrl: string | undefined): void {
  if (!__DEV__) return;
  console.log('[API Config] 🔍 Détection de la plateforme:', {
    platform,
    envUrl,
    isAndroid: !!platform?.android,
    isIOS: !!platform?.ios,
  });
}

function getBaseUrl(): string {
  const platform = Constants.platform;
  const envUrl = process.env.EXPO_PUBLIC_API_URL;

  if (isProduction()) {
    return getProductionBaseUrl();
  }

  logPlatformDetection(platform, envUrl);

  if (envUrl) {
    warnIosLocalhost(envUrl, platform);
    if (__DEV__) {
      console.log(`[API Config] ✅ Utilisation de l'URL depuis .env: ${envUrl}`);
    }
    return adaptEnvUrlForAndroid(envUrl, platform);
  }

  return getDefaultDevUrl(platform);
}

export function getApiConfig() {
  return {
    BASE_URL: getBaseUrl(),
    TIMEOUT: 30000,
    TIMEOUT_OPTIONAL: 8000,
    HEADERS: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
  };
}

export const API_CONFIG = {
  BASE_URL: getBaseUrl(),
  TIMEOUT: 30000,
  TIMEOUT_OPTIONAL: 8000,
  HEADERS: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
};

export const API_ENDPOINTS = {
  shuttle: {
    appZones: '/api/shuttle/zones',
    appRoutes: '/api/shuttle/routes',
    routesByDepartureZone: (departureZoneId: string) =>
      `/api/shuttle/routes?departure_zone_id=${encodeURIComponent(departureZoneId)}`,
    routesByArrivalZone: (arrivalZoneId: string) =>
      `/api/shuttle/routes?arrival_zone_id=${encodeURIComponent(arrivalZoneId)}`,
  },
  vehicles: {
    list: '/api/vehicles',
    categories: '/api/vehicles/categories',
    category: (id: string) => `/api/vehicles/${encodeURIComponent(id)}/category`,
  },
} as const;

const HEALTH_TIMEOUT_MS = 5000;

function getHealthUrl(): string {
  return `${getApiConfig().BASE_URL}/health`;
}

function logConnectionAttempt(url: string): void {
  if (!__DEV__) return;
  console.log(`[API Config] Vérification de la connexion à: ${url}`);
  console.log(`[API Config] Plateforme:`, Constants.platform);
  console.log(`[API Config] EXPO_PUBLIC_API_URL:`, process.env.EXPO_PUBLIC_API_URL);
}

function parseHealthResponse(data: { success?: boolean; data?: { status?: string } }): boolean {
  return data.success === true || data.data?.status === 'ok';
}

function logConnectionError(error: unknown, url: string): void {
  const message = error instanceof Error ? error.message : String(error);
  console.error('[API Config] ❌ Erreur de connexion API:', {
    message,
    url,
    platform: Constants.platform,
    envUrl: process.env.EXPO_PUBLIC_API_URL,
  });
}

function logConnectionFailureTips(): void {
  if (!__DEV__) return;
  const platform = Constants.platform;
  const baseUrl = getApiConfig().BASE_URL;
  console.warn('\n⚠️  Le serveur backend ne semble pas être démarré!\n');
  console.warn('📋 Pour démarrer le serveur backend:\n');
  console.warn('   1. Ouvrez un nouveau terminal');
  console.warn('   2. cd backend-api');
  console.warn('   3. npm run dev\n');
  console.warn(`📍 Le serveur devrait être accessible sur: ${baseUrl}\n`);
  if (platform?.android) {
    console.warn('💡 Sur Android Emulator, utilisez: http://10.0.2.2:3002');
  } else if (platform?.ios) {
    console.warn('💡 Sur iOS Simulator, utilisez: http://localhost:3002');
  }
  console.warn('');
}

export async function checkApiConnection(): Promise<boolean> {
  const url = getHealthUrl();
  logConnectionAttempt(url);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      console.error(`[API Config] Health check échoué: HTTP ${response.status}`);
      return false;
    }

    const data = await response.json();
    if (__DEV__) console.log(`[API Config] Health check réussi:`, data);
    return parseHealthResponse(data);
  } catch (error) {
    clearTimeout(timeoutId);
    logConnectionError(error, url);
    logConnectionFailureTips();
    return false;
  }
}
