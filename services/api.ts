import { API_CONFIG } from '../config/api';

/**
 * Types pour les réponses API
 */
export interface ApiResponse<T = any> {
  data?: T;
  success?: boolean;
  error?: {
    message: string;
    code?: string;
    details?: any;
  };
}

/**
 * Options pour les requêtes API
 */
export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  headers?: Record<string, string>;
  body?: any;
  timeout?: number;
}

/**
 * Service API Client centralisé
 * 
 * Gère toutes les communications avec le backend API
 */
class ApiService {
  private baseURL: string;
  private defaultTimeout: number;

  constructor() {
    this.baseURL = API_CONFIG.BASE_URL;
    this.defaultTimeout = API_CONFIG.TIMEOUT;
    
    // Log de la configuration au démarrage
    if (__DEV__) {
      const platform = require('expo-constants').default.platform;
      console.log('[API Service] ✅ Configuration initialisée:', {
        baseURL: this.baseURL,
        timeout: this.defaultTimeout,
        platform: platform,
        envUrl: process.env.EXPO_PUBLIC_API_URL,
        isAndroid: !!platform?.android,
        isIOS: !!platform?.ios,
      });
      
      // Avertissement si l'URL semble incorrecte pour la plateforme
      if (platform?.android && this.baseURL.includes('localhost')) {
        console.warn('[API Service] ⚠️  ATTENTION: Vous êtes sur Android mais utilisez localhost!');
        console.warn('[API Service] 💡 L\'URL devrait être: http://10.0.2.2:3002');
        console.warn('[API Service] 💡 Ou définissez EXPO_PUBLIC_API_URL=http://10.0.2.2:3002 dans .env');
      }
    }
  }

  /**
   * Effectue une requête HTTP vers l'API
   */
  async request<T = any>(
    endpoint: string,
    options: ApiRequestOptions = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    // Log de débogage pour voir l'URL complète utilisée
    if (__DEV__) {
      console.log(`[API] ${options.method || 'GET'} ${url}`);
    }
    
    const {
      method = 'GET',
      headers = {},
      body,
      timeout = this.defaultTimeout,
    } = options;

    const config: RequestInit = {
      method,
      headers: {
        ...API_CONFIG.HEADERS,
        ...headers,
      },
    };

    if (body && method !== 'GET') {
      config.body = JSON.stringify(body);
    }

    try {
      // Créer un AbortController pour gérer le timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      config.signal = controller.signal;

      const response = await fetch(url, config);
      clearTimeout(timeoutId);
      
      // Log de succès en mode développement
      if (__DEV__ && response.ok) {
        console.log(`[API] ✅ ${method} ${url} - ${response.status}`);
      }

      // Gérer les réponses non-JSON (comme les erreurs 404)
      let data: ApiResponse<T>;
      try {
        data = await response.json();
      } catch (e) {
        // Si la réponse n'est pas du JSON, créer une réponse d'erreur
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        throw new Error('Réponse invalide du serveur');
      }

      // Vérifier si la réponse contient une erreur
      if (!response.ok || data.error) {
        const errorMessage =
          data.error?.message ||
          `HTTP ${response.status}: ${response.statusText}`;
        const error = new Error(errorMessage) as any;
        error.status = response.status;
        error.code = data.error?.code;
        error.details = data.error?.details;
        throw error;
      }

      // Retourner les données (data.data ou data directement)
      return (data.data !== undefined ? data.data : data) as T;
    } catch (error: any) {
      // Gérer les erreurs d'abort (timeout)
      if (error.name === 'AbortError' || 
          error.message?.includes('timeout') || 
          error.message?.includes('timed out') ||
          error.message?.includes('trop de temps')) {
        const timeoutError = new Error(
          `La requête a pris trop de temps (timeout de ${timeout}ms). Vérifiez que le serveur backend est démarré et accessible à ${url}`
        ) as any;
        timeoutError.code = 'TIMEOUT_ERROR';
        throw timeoutError;
      }

      // Gérer les erreurs réseau
      if (error.message?.includes('Network request failed') || 
          error.message?.includes('Failed to fetch') ||
          error.message?.includes('NetworkError') ||
          error.code === 'NETWORK_ERROR' ||
          error.status === 0 ||
          (error.message && typeof error.message === 'string' && 
           (error.message.includes('connexion') || error.message.includes('connection')))) {
        
        const platform = require('expo-constants').default.platform;
        const isAndroid = platform?.android;
        const isIOS = platform?.ios;
        
        let platformSpecificInstructions = '';
        if (isAndroid) {
          platformSpecificInstructions = `\n• Sur Android Emulator, utilisez: http://10.0.2.2:3002\n• Vérifiez que votre IP locale est correcte si vous utilisez un appareil physique`;
        } else if (isIOS) {
          platformSpecificInstructions = `\n• Sur iOS Simulator, localhost devrait fonctionner normalement\n• Vérifiez que le serveur backend est bien démarré sur votre Mac/PC`;
        }
        
        const networkError = new Error(
          `❌ Erreur de connexion réseau\n\n` +
          `📍 URL tentée: ${url}\n` +
          `🔧 Base URL configurée: ${this.baseURL}\n` +
          `📱 Plateforme: ${isAndroid ? 'Android' : isIOS ? 'iOS' : 'Web'}\n\n` +
          `✅ Solutions à vérifier:\n` +
          `1. Démarrez le serveur backend:\n` +
          `   cd backend-api\n` +
          `   npm run dev\n\n` +
          `2. Vérifiez que le serveur répond sur:\n` +
          `   http://localhost:3002/health\n\n` +
          `3. Vérifiez votre configuration:\n` +
          `   • EXPO_PUBLIC_API_URL dans .env: ${process.env.EXPO_PUBLIC_API_URL || 'non défini'}\n` +
          `   • Le serveur écoute sur le port 3002${platformSpecificInstructions}\n\n` +
          `4. Si le problème persiste:\n` +
          `   • Vérifiez votre pare-feu Windows/Mac\n` +
          `   • Redémarrez le serveur backend\n` +
          `   • Vérifiez les logs du serveur backend`
        ) as any;
        networkError.code = 'NETWORK_ERROR';
        networkError.status = error.status || 0;
        // Log de débogage avec l'URL complète (seulement en mode développement strict)
        // Réduire le niveau de log pour éviter le spam dans la console quand le backend n'est pas démarré
        if (__DEV__) {
          // Utiliser console.warn au lieu de console.error pour les erreurs réseau attendues
          console.warn(`[API] ⚠️  Connexion réseau échouée [${endpoint}]`, {
            url: url,
            baseURL: this.baseURL,
            hint: 'Le serveur backend n\'est peut-être pas démarré. Pour démarrer: cd backend-api && npm run dev',
          });
        }
        throw networkError;
      }

      // Gérer les erreurs de parsing JSON
      if (error.message?.includes('JSON') || error.message?.includes('parse')) {
        const parseError = new Error(
          'Erreur lors du traitement de la réponse du serveur.'
        ) as any;
        parseError.code = 'PARSE_ERROR';
        console.warn(`API Parse Error [${endpoint}]:`, parseError.message);
        throw parseError;
      }

      // Propager les autres erreurs sans stack trace complète
      const errorMessage = error.message || 'Une erreur est survenue';
      console.warn(`API Error [${endpoint}]:`, errorMessage);
      const cleanError = new Error(errorMessage) as any;
      cleanError.code = error.code || 'UNKNOWN_ERROR';
      cleanError.status = error.status;
      throw cleanError;
    }
  }

  /**
   * Effectue une requête GET
   * @param options.timeout - Timeout en ms (ex: pour requêtes non critiques)
   */
  async get<T = any>(
    endpoint: string,
    params?: Record<string, any>,
    options?: { timeout?: number }
  ): Promise<T> {
    let url = endpoint;
    if (params && Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(
        Object.entries(params).reduce((acc, [key, value]) => {
          if (value !== null && value !== undefined) {
            acc[key] = String(value);
          }
          return acc;
        }, {} as Record<string, string>)
      ).toString();
      url = `${endpoint}?${queryString}`;
    }
    return this.request<T>(url, { method: 'GET', timeout: options?.timeout });
  }

  /**
   * Effectue une requête POST
   */
  async post<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data,
    });
  }

  /**
   * Effectue une requête PUT
   */
  async put<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data,
    });
  }

  /**
   * Effectue une requête PATCH
   */
  async patch<T = any>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data,
    });
  }

  /**
   * Effectue une requête DELETE
   */
  async delete<T = any>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Export d'une instance singleton
export const apiService = new ApiService();

