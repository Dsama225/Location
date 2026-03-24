import { apiService } from './api';
import { API_CONFIG } from '@/config/api';

/**
 * Interface pour un plan tarifaire
 */
export interface PricingPlan {
  id: string;
  name: string;
  plan_type: string;
  hourly_rate: number;
  daily_rate: number | null;
  weekly_rate: number | null;
  monthly_rate: number | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Interface pour un forfait de tarification
 */
export interface PricingPackage {
  id: string;
  name: string;
  code: string;
  duration_hours: number;
  base_price: number;
  extra_hour_price: number;
  is_active: boolean;
  display_order: number;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Interface pour une règle de tarification
 */
export interface PricingRule {
  id: string;
  rule_type: 'group_discount' | 'time_period' | 'seasonal';
  name: string;
  description?: string;
  min_passengers?: number | null;
  discount_percentage?: number | null;
  start_time?: string | null;
  end_time?: string | null;
  day_of_week?: number[] | null;
  multiplier?: number | null;
  start_date?: string | null;
  end_date?: string | null;
  is_active: boolean;
  priority: number;
  created_at?: string;
  updated_at?: string;
}

/**
 * Interface pour un code promo
 */
export interface PricingDiscount {
  id: string;
  code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_amount: number;
  max_discount: number | null;
  valid_from: string;
  valid_until: string;
  usage_limit: number | null;
  usage_count: number;
  is_active: boolean;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

/**
 * Interface pour le calcul de prix complet
 */
export interface PricingCalculation {
  base_price: number;
  package_price: {
    id: string;
    name: string;
    code: string;
  } | null;
  duration_hours: number | null;
  rules_applied: Array<{
    rule_id: string;
    rule_name: string;
    type: string;
    adjustment: number;
    multiplier: number | null;
  }>;
  discount_applied: {
    code: string;
    discount_amount: number;
    discount_type: string;
  } | null;
  subtotal: number;
  total_discount: number;
  total: number;
  currency: string;
  breakdown: {
    base: number;
    rules_adjustments: number;
    discounts: number;
    total: number;
  };
}

/**
 * Interface pour un tarif journalier de location
 */
export interface RentalDailyRate {
  id: string;
  category: 'basic' | 'premium';
  daily_rate: number;
  description?: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

/**
 * Interface pour le calcul de prix de location
 */
export interface RentalPricingCalculation {
  base_price: number;
  daily_rate: number;
  rental_category: 'basic' | 'premium';
  number_of_days: number;
  discount_applied: {
    code: string;
    discount_amount: number;
    discount_type: string;
  } | null;
  subtotal: number;
  total_discount: number;
  total: number;
  currency: string;
  breakdown: {
    daily_rate: number;
    number_of_days: number;
    base: number;
    discounts: number;
    total: number;
  };
}

/**
 * Interface pour la validation d'un code promo
 */
export interface DiscountValidation {
  valid: boolean;
  discount_amount?: number;
  final_amount?: number;
  message: string;
}

/**
 * Service pour la gestion de la tarification
 */
export const pricingService = {

  /**
   * Récupère tous les plans tarifaires actifs
   */
  async getPlans(): Promise<PricingPlan[]> {
    const response = await apiService.get<PricingPlan[]>('/api/pricing/plans');
    // apiService.get() retourne déjà les données directement (data.data ou data)
    return Array.isArray(response) ? response : [];
  },

  /**
   * Récupère tous les forfaits actifs
   * @param vehicle_category - Filtre optionnel par catégorie de véhicule (economique, standard, confort, luxe, premium)
   * @param activeOnly - Filtrer uniquement les forfaits actifs (défaut: true)
   */
  async getPackages(
    vehicle_category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium',
    activeOnly: boolean = true
  ): Promise<PricingPackage[]> {
    const params: Record<string, any> = {
      active_only: activeOnly
    };
    if (vehicle_category) {
      params.vehicle_category = vehicle_category;
    }

    const maxRetries = 1;
    const timeout = API_CONFIG.TIMEOUT_OPTIONAL;
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await apiService.get<PricingPackage[]>('/api/pricing/packages', params, { timeout });
        return Array.isArray(response) ? response : [];
      } catch (error: any) {
        lastError = error;
        const isRetryable =
          (error.code === 'TIMEOUT_ERROR' || error.code === 'NETWORK_ERROR' ||
           error.message?.includes('timeout') || error.message?.includes('trop de temps') ||
           error.message?.includes('Network request failed') || error.message?.includes('Failed to fetch')) &&
          attempt < maxRetries;

        if (isRetryable) {
          await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
          continue;
        }

        if (error.code === 'TIMEOUT_ERROR' || error.code === 'NETWORK_ERROR') {
          const enhancedError = new Error(
            `Impossible de récupérer les forfaits: ${error.message}`
          ) as any;
          enhancedError.code = error.code;
          throw enhancedError;
        }
        throw error;
      }
    }

    if (lastError?.code === 'TIMEOUT_ERROR' || lastError?.code === 'NETWORK_ERROR') {
      const enhancedError = new Error(
        `Impossible de récupérer les forfaits: ${lastError.message}`
      ) as any;
      enhancedError.code = lastError.code;
      throw enhancedError;
    }
    throw lastError;
  },

  /**
   * Récupère les forfaits pour une catégorie spécifique
   * @param category - Catégorie de véhicule (economique, standard, confort, luxe, premium)
   */
  async getPackagesByCategory(
    category: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium'
  ): Promise<PricingPackage[]> {
    return this.getPackages(category, true);
  },

  /**
   * Récupère toutes les règles de tarification actives
   */
  async getRules(ruleType?: 'group_discount' | 'time_period' | 'seasonal'): Promise<PricingRule[]> {
    const params = ruleType ? { rule_type: ruleType } : {};
    const response = await apiService.get<PricingRule[]>('/api/pricing/rules', params);
    // apiService.get() retourne déjà les données directement (data.data ou data)
    return Array.isArray(response) ? response : [];
  },

  /**
   * Récupère tous les codes promo actifs
   */
  async getDiscounts(): Promise<PricingDiscount[]> {
    const response = await apiService.get<PricingDiscount[]>('/api/pricing/discounts');
    // apiService.get() retourne déjà les données directement (data.data ou data)
    return Array.isArray(response) ? response : [];
  },

  /**
   * Valide un code promo
   */
  async validateDiscount(code: string, amount: number): Promise<DiscountValidation> {
    const response = await apiService.post<DiscountValidation>('/api/pricing/discounts/validate', {
      code,
      amount,
    });
    // apiService.post() retourne déjà les données directement (data.data ou data)
    return response as DiscountValidation;
  },

  /**
   * Calcule le prix pour une réservation
   */
  async calculatePrice(params: {
    package_id?: string;
    package_code?: string;
    duration_hours?: number;
    extra_hours?: number;
    passengers?: number;
    passenger_count?: number;
    start_datetime?: string;
    discount_code?: string;
  }): Promise<PricingCalculation> {
    const response = await apiService.post<PricingCalculation>('/api/pricing/calculate', params);
    // apiService.post() retourne déjà les données directement (data.data ou data)
    return response as PricingCalculation;
  },

  /**
   * Récupère tous les tarifs journaliers de location actifs
   */
  async getRentalDailyRates(): Promise<RentalDailyRate[]> {
    const response = await apiService.get<RentalDailyRate[]>('/api/pricing/rental-daily-rates');
    // apiService.get() retourne déjà les données directement (data.data ou data)
    return Array.isArray(response) ? response : [];
  },

  /**
   * Calcule le prix pour une location (basé sur nombre de jours × tarif journalier)
   */
  async calculateRentalPrice(params: {
    vehicle_category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium';
    rental_category?: 'basic' | 'premium';
    number_of_days: number;
    start_date?: string;
    discount_code?: string;
  }): Promise<RentalPricingCalculation> {
    const response = await apiService.post<RentalPricingCalculation>('/api/pricing/calculate-rental', params);
    // apiService.post() retourne déjà les données directement (data.data ou data)
    return response as RentalPricingCalculation;
  },
};

