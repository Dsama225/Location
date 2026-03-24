import { apiService, ApiRequestOptions } from './api';
import { supabase } from '@/lib/supabaseClient';

/**
 * Interface pour une réservation
 */
export interface Booking {
  id: string;
  user_id: string;
  vehicle_id: string | null;
  driver_id: string | null;
  pickup_location: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_location: string | null;
  dropoff_lat: number | null;
  dropoff_lng: number | null;
  booking_date: string;
  duration_hours: number;
  passenger_count: number;
  transport_type: 'individual' | 'collective';
  rental_mode: 'period' | 'package' | null;
  base_price: number;
  discount: number;
  final_price: number;
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  booking_type?: 'vtc' | 'navette';
  is_round_trip?: boolean;
  vehicles?: {
    id: string;
    make: string;
    model: string;
    year: number;
    license_plate: string;
    photo_url: string | null;
    extra_photo_urls?: string[] | null;
    category?: string;
  };
  drivers?: {
    id: string;
    full_name: string;
    phone: string;
  };
  review?: {
    id: string;
    rating: number;
    comment: string | null;
    created_at: string;
  };
}

/**
 * Interface pour créer une réservation
 */
export interface CreateBookingParams {
  vehicle_id: string;
  departure_point: string;
  destination: string;
  start_date: string; // YYYY-MM-DD
  start_time: string; // HH:mm
  end_date?: string; // YYYY-MM-DD
  end_time?: string; // HH:mm
  duration_hours: number;
  rental_mode: 'period' | 'package';
  package_id?: string;
  passengers?: number;
  discount_code?: string;
  booking_type?: 'vtc' | 'navette';
  is_round_trip?: boolean;
  calculated_price: {
    base_price: number;
    subtotal: number;
    total_discount: number;
    total: number;
  };
}

/**
 * Options pour récupérer les réservations
 */
export interface GetBookingsParams {
  status?: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  limit?: number;
  offset?: number;
  /** Timeout en ms pour les requêtes non critiques (ex: vérif. badge sur l'accueil). */
  timeout?: number;
}

/**
 * Récupère le token d'authentification depuis Supabase
 */
async function getAuthToken(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token || null;
  } catch (error) {
    console.error('Erreur lors de la récupération du token:', error);
    return null;
  }
}

/**
 * Service pour la gestion des réservations
 */
export const bookingService = {
  /**
   * Crée une nouvelle réservation
   */
  async create(params: CreateBookingParams): Promise<Booking> {
    const token = await getAuthToken();
    
    if (!token) {
      throw new Error('Vous devez être connecté pour créer une réservation');
    }

    // Utiliser apiService avec le token dans les headers
    // Note: apiService.request accepte des headers personnalisés
    const response = await apiService.request<{ success: boolean; data: Booking; message?: string }>('/api/bookings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: params,
    });

    // Si la réponse contient un objet avec success et data, extraire data
    if (response && typeof response === 'object' && 'data' in response) {
      return (response as any).data;
    }
    
    return response as Booking;
  },

  /**
   * Récupère les réservations de l'utilisateur connecté
   */
  async getAll(params?: GetBookingsParams): Promise<Booking[]> {
    const token = await getAuthToken();
    
    if (!token) {
      throw new Error('Vous devez être connecté pour voir vos réservations');
    }

    const queryParams: Record<string, string> = {};
    if (params?.status) queryParams.status = params.status;
    if (params?.limit) queryParams.limit = String(params.limit);
    if (params?.offset) queryParams.offset = String(params.offset);

    const url = `/api/bookings${Object.keys(queryParams).length > 0 ? '?' + new URLSearchParams(queryParams).toString() : ''}`;
    const requestOptions: ApiRequestOptions = {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    };
    if (params?.timeout != null) {
      requestOptions.timeout = params.timeout;
    }

    try {
      const response = await apiService.request<{ success: boolean; data: Booking[] }>(url, requestOptions);

      // Si la réponse contient un objet avec success et data, extraire data
      if (response && typeof response === 'object' && 'data' in response) {
        return (response as any).data || [];
      }
      
      return (Array.isArray(response) ? response : []) as Booking[];
    } catch (error: any) {
      // Si c'est une erreur réseau (backend non démarré), retourner un tableau vide silencieusement
      // Cela évite d'afficher des erreurs quand le backend n'est pas nécessaire pour le fonctionnement de base
      if (error.code === 'NETWORK_ERROR' || error.code === 'TIMEOUT_ERROR' || error.message?.includes('Network request failed')) {
        // En mode développement, on peut logger une fois pour informer
        if (__DEV__) {
          // Ne logger qu'une seule fois pour éviter le spam
          if (!(global as any).__backendWarningShown) {
            console.info('[BookingService] ℹ️  Backend non disponible - les réservations ne seront pas chargées. Pour démarrer: cd backend-api && npm run dev');
            (global as any).__backendWarningShown = true;
          }
        }
        return []; // Retourner un tableau vide au lieu de lancer une erreur
      }
      // Pour les autres erreurs, propager l'erreur
      throw error;
    }
  },

  /**
   * Annule une réservation (client propriétaire).
   * Autorisé uniquement pour les statuts "pending" et "confirmed".
   */
  async cancel(id: string): Promise<Booking> {
    const token = await getAuthToken();

    if (!token) {
      throw new Error('Vous devez être connecté pour annuler une réservation');
    }

    const response = await apiService.request<{ success: boolean; data: Booking; message?: string }>(
      `/api/bookings/${id}/cancel`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response && typeof response === 'object' && 'data' in response) {
      return (response as any).data;
    }

    return response as Booking;
  },

  /**
   * Récupère une réservation spécifique par son ID
   */
  async getById(id: string): Promise<Booking> {
    const token = await getAuthToken();
    
    if (!token) {
      throw new Error('Vous devez être connecté pour voir cette réservation');
    }

    const response = await apiService.request<{ success: boolean; data: Booking }>(`/api/bookings/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    // Si la réponse contient un objet avec success et data, extraire data
    if (response && typeof response === 'object' && 'data' in response) {
      return (response as any).data;
    }
    
    return response as Booking;
  },
};
