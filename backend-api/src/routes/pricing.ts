import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { Database } from '../types/database';

const router = express.Router();

// Types helpers
type PricingDiscount = Database['public']['Tables']['pricing_discounts']['Row'];
type PricingPackage = Database['public']['Tables']['pricing_packages']['Row'];
type PricingRule = Database['public']['Tables']['pricing_rules']['Row'];
type RentalDailyRate = Database['public']['Tables']['rental_daily_rates']['Row'];
type ShuttlePricing = Database['public']['Tables']['shuttle_pricing']['Row'];
type VehicleCategory = 'economique' | 'standard' | 'confort' | 'luxe' | 'premium';
type RentalCategory = 'basic' | 'premium';
type ShuttleCategory = 'basic' | 'premium';


// ============================================
// GESTION DES FORFAITS (PACKAGES)
// ============================================

// GET /api/pricing/packages - Liste des forfaits actifs
// Supporte les paramètres: vehicle_category, active_only
// Note: Si la table vehicle_packages existe, elle sera utilisée. Sinon, pricing_packages sera utilisée.
router.get('/packages', async (req: Request, res: Response) => {
  try {
    const { vehicle_category, active_only } = req.query;
    
    // Par défaut, filtrer uniquement les forfaits actifs (query params toujours string)
    const activeOnly = active_only === undefined || String(active_only) === 'true';
    
    // Utiliser pricing_packages (structure actuelle)
    // TODO: Si vehicle_packages existe avec vehicle_category, utiliser cette table à la place
    let query = supabaseAdmin
      .from('pricing_packages')
      .select('*');
    
    // Filtrer par statut actif si demandé
    if (activeOnly) {
      query = query.eq('is_active', true);
    }
    
    // Filtrer par catégorie de véhicule si fournie
    // Note: Cette colonne n'existe peut-être pas dans pricing_packages
    // Si elle n'existe pas, le filtre sera ignoré et tous les forfaits seront retournés
    if (vehicle_category) {
      query = query.eq('vehicle_category', vehicle_category);
    }
    
    // Trier par display_order (et vehicle_category si elle existe)
    query = query.order('display_order', { ascending: true });
    
    // Si vehicle_category existe, trier aussi par cette colonne
    if (vehicle_category) {
      try {
        query = query.order('vehicle_category', { ascending: true });
      } catch (e) {
        // Ignorer si la colonne n'existe pas
      }
    }

    const { data, error } = await query;

    if (error) {
      // Si l'erreur est due à une colonne manquante (vehicle_category), 
      // réessayer sans ce filtre
      if (error.message?.includes('column') && 
          error.message?.includes('does not exist') && 
          vehicle_category) {
        console.warn('[Pricing] Colonne vehicle_category non trouvée, filtre ignoré');
        // Réessayer sans le filtre vehicle_category
        let retryQuery = supabaseAdmin
          .from('pricing_packages')
          .select('*');
        
        if (activeOnly) {
          retryQuery = retryQuery.eq('is_active', true);
        }
        
        const { data: retryData, error: retryError } = await retryQuery
          .order('display_order', { ascending: true });
        
        if (retryError) throw retryError;
        return res.json({ success: true, data: retryData || [] });
      }
      throw error;
    }

    // Retourner les données dans le format attendu
    res.json({ success: true, data: data || [] });
  } catch (error: any) {
    console.error('[Pricing] Erreur lors de la récupération des forfaits:', error);
    res.status(500).json({ 
      success: false, 
      error: {
        message: 'Error fetching vehicle packages',
        code: 'VEHICLE_PACKAGES_FETCH_ERROR'
      }
    });
  }
});

// POST /api/pricing/packages - Créer un forfait
router.post('/packages', async (req: Request, res: Response) => {
  try {
    const { name, code, duration_hours, base_price, extra_hour_price, description, display_order } = req.body;

    // Validation
    if (!name || !code || !duration_hours || !base_price || !extra_hour_price) {
      return res.status(400).json({
        success: false,
        error: 'name, code, duration_hours, base_price et extra_hour_price sont requis'
      });
    }

    if (duration_hours <= 0 || base_price <= 0 || extra_hour_price <= 0) {
      return res.status(400).json({
        success: false,
        error: 'duration_hours, base_price et extra_hour_price doivent être positifs'
      });
    }

    const { data, error } = await supabaseAdmin
      .from('pricing_packages')
      .insert({
        name,
        code,
        duration_hours,
        base_price,
        extra_hour_price,
        description,
        display_order: display_order || 0,
      } as any)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data, message: 'Forfait créé avec succès' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/pricing/packages/:id - Modifier un forfait
router.put('/packages/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    // Validation des valeurs si présentes
    if (updateData.duration_hours !== undefined && updateData.duration_hours <= 0) {
      return res.status(400).json({
        success: false,
        error: 'duration_hours doit être positif'
      });
    }
    if (updateData.base_price !== undefined && updateData.base_price <= 0) {
      return res.status(400).json({
        success: false,
        error: 'base_price doit être positif'
      });
    }
    if (updateData.extra_hour_price !== undefined && updateData.extra_hour_price <= 0) {
      return res.status(400).json({
        success: false,
        error: 'extra_hour_price doit être positif'
      });
    }

    const { data, error } = await (supabaseAdmin
      .from('pricing_packages') as any)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ success: false, error: 'Forfait non trouvé' });
    }

    res.json({ success: true, data, message: 'Forfait mis à jour avec succès' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/pricing/packages/:id - Désactiver un forfait (soft delete)
router.delete('/packages/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await (supabaseAdmin
      .from('pricing_packages') as any)
      .update({ is_active: false })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ success: false, error: 'Forfait non trouvé' });
    }

    res.json({ success: true, message: 'Forfait désactivé avec succès' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GESTION DES PLANS TARIFAIRES
// ============================================

// GET /api/pricing/plans - Liste des plans tarifaires actifs
router.get('/plans', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('pricing_plans')
      .select('*')
      .eq('is_active', true)
      .order('plan_type', { ascending: true });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GESTION DES CODES PROMO
// ============================================

// GET /api/pricing/discounts - Liste des codes promo actifs
router.get('/discounts', async (req: Request, res: Response) => {
  try {
    const now = new Date().toISOString();
    const { data, error } = await supabaseAdmin
      .from('pricing_discounts')
      .select('*')
      .eq('is_active', true)
      .gte('valid_until', now)
      .lte('valid_from', now)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/pricing/discounts/validate - Valider un code promo
router.post('/discounts/validate', async (req: Request, res: Response) => {
  try {
    const { code, amount } = req.body;

    if (!code || amount === undefined) {
      return res.status(400).json({
        success: false,
        error: 'code et amount sont requis'
      });
    }

    if (amount <= 0) {
      return res.status(400).json({
        success: false,
        error: 'amount doit être positif'
      });
    }

    const now = new Date();
    const { data: discount, error } = await supabaseAdmin
      .from('pricing_discounts')
      .select('*')
      .eq('code', code.toUpperCase())
      .eq('is_active', true)
      .single();

    if (error || !discount) {
      return res.status(404).json({
        success: true,
        data: {
          valid: false,
          message: 'Code promo invalide ou introuvable'
        }
      });
    }

    const discountData = discount as PricingDiscount;

    // Vérifier la validité temporelle
    const validFrom = new Date(discountData.valid_from);
    const validUntil = new Date(discountData.valid_until);
    if (now < validFrom || now > validUntil) {
      return res.status(400).json({
        success: true,
        data: {
          valid: false,
          message: 'Code promo expiré'
        }
      });
    }

    // Vérifier la limite d'utilisation
    if (discountData.usage_limit && discountData.usage_count >= discountData.usage_limit) {
      return res.status(400).json({
        success: true,
        data: {
          valid: false,
          message: 'Code promo épuisé'
        }
      });
    }

    // Vérifier le montant minimum
    if (amount < discountData.min_amount) {
      return res.status(400).json({
        success: true,
        data: {
          valid: false,
          message: `Montant minimum requis : ${discountData.min_amount} XOF`
        }
      });
    }

    // Calculer le montant de la réduction
    let discountAmount = 0;
    if (discountData.discount_type === 'percentage') {
      discountAmount = amount * (discountData.discount_value / 100);
      if (discountData.max_discount) {
        discountAmount = Math.min(discountAmount, discountData.max_discount);
      }
    } else {
      discountAmount = discountData.discount_value;
    }

    const finalAmount = Math.max(0, amount - discountAmount);

    res.json({
      success: true,
      data: {
        valid: true,
        discount_amount: Math.round(discountAmount),
        final_amount: Math.round(finalAmount),
        message: 'Code promo appliqué avec succès'
      }
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GESTION DES RÈGLES DE TARIFICATION
// ============================================

// GET /api/pricing/rules - Liste des règles de tarification
router.get('/rules', async (req: Request, res: Response) => {
  try {
    const { rule_type } = req.query;

    let query = supabaseAdmin
      .from('pricing_rules')
      .select('*')
      .eq('is_active', true)
      .order('priority', { ascending: true });

    if (rule_type) {
      query = query.eq('rule_type', rule_type);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/pricing/rules - Créer une règle
router.post('/rules', async (req: Request, res: Response) => {
  try {
    const ruleData = req.body;

    // Validation selon le type de règle
    if (ruleData.rule_type === 'group_discount') {
      if (!ruleData.min_passengers || ruleData.discount_percentage === undefined) {
        return res.status(400).json({
          success: false,
          error: 'min_passengers et discount_percentage sont requis pour group_discount'
        });
      }
      if (ruleData.discount_percentage < 0 || ruleData.discount_percentage > 100) {
        return res.status(400).json({
          success: false,
          error: 'discount_percentage doit être entre 0 et 100'
        });
      }
    }

    const { data, error } = await supabaseAdmin
      .from('pricing_rules')
      .insert(ruleData)
      .select()
      .single();

    if (error) throw error;

    res.json({ success: true, data, message: 'Règle créée avec succès' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/pricing/rules/:id - Modifier une règle
router.put('/rules/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const { data, error } = await (supabaseAdmin
      .from('pricing_rules') as any)
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ success: false, error: 'Règle non trouvée' });
    }

    res.json({ success: true, data, message: 'Règle mise à jour avec succès' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================
// GESTION DES TARIFS JOURNALIERS DE LOCATION
// ============================================

// GET /api/pricing/rental-daily-rates - Liste des tarifs journaliers actifs
router.get('/rental-daily-rates', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('rental_daily_rates')
      .select('*')
      .eq('is_active', true)
      .order('category', { ascending: true });

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Fonction helper pour mapper la catégorie de véhicule vers la catégorie de location
function mapVehicleCategoryToRentalCategory(vehicleCategory: VehicleCategory): RentalCategory {
  // basic : économique, standard
  // premium : confort, luxe, premium
  if (vehicleCategory === 'economique' || vehicleCategory === 'standard') {
    return 'basic';
  }
  return 'premium';
}

// ============================================
// CALCUL DE PRIX
// ============================================

// Fonction helper pour vérifier si une règle doit être appliquée
function shouldApplyRule(rule: any, params: any): boolean {
  if (!rule.is_active) return false;

  switch (rule.rule_type) {
    case 'group_discount':
      return params.passengers >= (rule.min_passengers || 0);

    case 'time_period': {
      if (!params.start_datetime) return false;
      const startTime = new Date(params.start_datetime);
      const hour = startTime.getHours();
      const dayOfWeek = startTime.getDay();

      // Vérifier l'heure
      if (rule.start_time && rule.end_time) {
        const ruleStart = parseTime(rule.start_time);
        const ruleEnd = parseTime(rule.end_time);
        const inTimeRange = isTimeInRange(hour, ruleStart, ruleEnd);
        const inDayRange = !rule.day_of_week || rule.day_of_week.includes(dayOfWeek);
        return inTimeRange && inDayRange;
      }
      return false;
    }

    case 'seasonal': {
      if (!params.start_datetime || !rule.start_date || !rule.end_date) return false;
      const date = new Date(params.start_datetime);
      const startDate = new Date(rule.start_date);
      const endDate = new Date(rule.end_date);
      return date >= startDate && date <= endDate;
    }

    default:
      return false;
  }
}

// Helper pour parser le temps
function parseTime(timeString: string): number {
  const [hours] = timeString.split(':').map(Number);
  return hours;
}

// Helper pour vérifier si une heure est dans une plage
function isTimeInRange(hour: number, start: number, end: number): boolean {
  if (start <= end) {
    return hour >= start && hour < end;
  } else {
    // Plage qui traverse minuit (ex: 22h-6h)
    return hour >= start || hour < end;
  }
}

// Fonction helper pour appliquer une règle
function applyRule(rule: any, currentPrice: number, params: any): number {
  switch (rule.rule_type) {
    case 'group_discount':
      // Réduction en pourcentage
      return -(currentPrice * (rule.discount_percentage / 100));

    case 'time_period':
    case 'seasonal':
      // Multiplicateur (1.2 = +20%, 0.9 = -10%)
      return currentPrice * (rule.multiplier - 1);

    default:
      return 0;
  }
}

// POST /api/pricing/calculate - Calculer le prix pour une réservation
router.post('/calculate', async (req: Request, res: Response) => {
  try {
    const {
      package_id,
      package_code,
      duration_hours,
      extra_hours,
      passengers,
      passenger_count,
      start_datetime,
      discount_code,
    } = req.body;

    // Normaliser passenger_count
    const passengerCount = passengers || passenger_count || 1;

    let basePrice = 0;
    let packagePrice: any = null;

    // 1. Calculer le prix de base avec forfait
    if (package_id || package_code) {
      let pkgQuery = supabaseAdmin
        .from('pricing_packages')
        .select('*')
        .eq('is_active', true);

      if (package_id) {
        pkgQuery = pkgQuery.eq('id', package_id);
      } else if (package_code) {
        pkgQuery = pkgQuery.eq('code', package_code);
      } else {
        return res.status(400).json({
          success: false,
          error: 'package_id ou package_code est requis'
        });
      }

      const { data: pkg, error: pkgError } = await pkgQuery.single();

      if (pkgError) throw pkgError;
      if (!pkg) {
        return res.status(404).json({ success: false, error: 'Forfait non trouvé' });
      }

      const pkgData = pkg as PricingPackage;
      packagePrice = pkgData;
      
      const effectiveDuration = duration_hours || pkgData.duration_hours;
      if (effectiveDuration <= pkgData.duration_hours) {
        basePrice = pkgData.base_price;
      } else {
        const extraHoursCalc = effectiveDuration - pkgData.duration_hours;
        basePrice = pkgData.base_price + (extraHoursCalc * pkgData.extra_hour_price);
      }

      // Gérer extra_hours si fourni séparément
      if (extra_hours) {
        basePrice += extra_hours * pkgData.extra_hour_price;
      }
    } else {
      return res.status(400).json({
        success: false,
        error: 'package_id ou package_code est requis'
      });
    }

    // 2. Appliquer les règles de tarification (par ordre de priorité)
    let adjustedPrice = basePrice;
    const appliedRules: any[] = [];

    if (start_datetime) {
      const { data: activeRules, error: rulesError } = await supabaseAdmin
        .from('pricing_rules')
        .select('*')
        .eq('is_active', true)
        .order('priority', { ascending: true });

      if (!rulesError && activeRules) {
        for (const rule of activeRules) {
          const params = {
            passengers: passengerCount,
            start_datetime,
            duration_hours,
          };

          if (shouldApplyRule(rule, params)) {
            const ruleData = rule as PricingRule;
            const adjustment = applyRule(ruleData, adjustedPrice, params);
            adjustedPrice += adjustment;
            appliedRules.push({
              rule_id: ruleData.id,
              rule_name: ruleData.name,
              type: ruleData.rule_type,
              adjustment: Math.round(adjustment),
              multiplier: ruleData.multiplier || null,
            });
          }
        }
      }
    }

    // 3. Appliquer les codes promo
    let discountAmount = 0;
    let discountInfo: any = null;

    if (discount_code) {
      const now = new Date();
      const { data: discount, error: discountError } = await supabaseAdmin
        .from('pricing_discounts')
        .select('*')
        .eq('code', discount_code.toUpperCase())
        .eq('is_active', true)
        .single();

      if (!discountError && discount) {
        const discountData = discount as PricingDiscount;
        const validFrom = new Date(discountData.valid_from);
        const validUntil = new Date(discountData.valid_until);

        if (now >= validFrom && now <= validUntil) {
          if (!discountData.usage_limit || discountData.usage_count < discountData.usage_limit) {
            if (adjustedPrice >= discountData.min_amount) {
              if (discountData.discount_type === 'percentage') {
                discountAmount = adjustedPrice * (discountData.discount_value / 100);
                if (discountData.max_discount) {
                  discountAmount = Math.min(discountAmount, discountData.max_discount);
                }
              } else {
                discountAmount = discountData.discount_value;
              }

              discountInfo = {
                code: discountData.code,
                discount_amount: Math.round(discountAmount),
                discount_type: discountData.discount_type,
              };
            }
          }
        }
      }
    }

    // 4. Calculer le total final
    const total = Math.max(0, adjustedPrice - discountAmount);

    res.json({
      success: true,
      data: {
        base_price: Math.round(basePrice),
        package_price: packagePrice ? {
          id: packagePrice.id,
          name: packagePrice.name,
          code: packagePrice.code,
        } : null,
        duration_hours: duration_hours || null,
        rules_applied: appliedRules,
        discount_applied: discountInfo,
        subtotal: Math.round(adjustedPrice),
        total_discount: Math.round(discountAmount),
        total: Math.round(total),
        currency: 'XOF',
        breakdown: {
          base: Math.round(basePrice),
          rules_adjustments: Math.round(adjustedPrice - basePrice),
          discounts: -Math.round(discountAmount),
          total: Math.round(total),
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/pricing/calculate-rental - Calculer le prix pour une location ou une navette
// - Location : tarifs rental_daily_rates (par jour)
// - Navette : tarifs shuttle_pricing (base_price par trajet/jour, min_price minimum)
router.post('/calculate-rental', async (req: Request, res: Response) => {
  try {
    const {
      vehicle_category,
      rental_category,
      shuttle_category,
      booking_type,
      number_of_days,
      start_date,
      discount_code,
    } = req.body;

    const isNavette = booking_type === 'navette';

    // Validation
    if (!number_of_days || number_of_days < 1) {
      return res.status(400).json({
        success: false,
        error: 'number_of_days est requis et doit être au moins 1'
      });
    }

    if (number_of_days > 30) {
      return res.status(400).json({
        success: false,
        error: 'La durée maximale est de 30 jours'
      });
    }

    let basePrice: number;
    let rentalCategory: RentalCategory;
    let daily_rate: number;

    if (isNavette) {
      // Navette : utiliser shuttle_pricing (tarifs différents de la location)
      const shuttleCat: ShuttleCategory = (shuttle_category === 'premium' ? 'premium' : 'basic');
      const { data: shuttleRate, error: shuttleError } = await supabaseAdmin
        .from('shuttle_pricing')
        .select('*')
        .eq('category', shuttleCat)
        .eq('is_active', true)
        .single();

      if (shuttleError || !shuttleRate) {
        return res.status(404).json({
          success: false,
          error: `Tarif navette non trouvé pour la catégorie ${shuttleCat}`
        });
      }

      const shuttleData = shuttleRate as ShuttlePricing;
      rentalCategory = shuttleCat;
      daily_rate = shuttleData.base_price;
      // Prix navette : au moins min_price, sinon base_price × nombre de jours/trajets
      basePrice = Math.max(shuttleData.min_price, number_of_days * shuttleData.base_price);
    } else {
      // Location : utiliser rental_daily_rates
      if (rental_category) {
        if (rental_category !== 'basic' && rental_category !== 'premium') {
          return res.status(400).json({
            success: false,
            error: 'rental_category doit être "basic" ou "premium"'
          });
        }
        rentalCategory = rental_category;
      } else if (vehicle_category) {
        rentalCategory = mapVehicleCategoryToRentalCategory(vehicle_category as VehicleCategory);
      } else {
        return res.status(400).json({
          success: false,
          error: 'vehicle_category ou rental_category est requis pour une location'
        });
      }

      const { data: dailyRate, error: rateError } = await supabaseAdmin
        .from('rental_daily_rates')
        .select('*')
        .eq('category', rentalCategory)
        .eq('is_active', true)
        .single();

      if (rateError || !dailyRate) {
        return res.status(404).json({
          success: false,
          error: `Tarif journalier non trouvé pour la catégorie ${rentalCategory}`
        });
      }

      const rateData = dailyRate as RentalDailyRate;
      daily_rate = rateData.daily_rate;
      basePrice = number_of_days * rateData.daily_rate;
    }

    // Appliquer les codes promo
    let discountAmount = 0;
    let discountInfo: any = null;

    if (discount_code) {
      const now = new Date();
      const { data: discount, error: discountError } = await supabaseAdmin
        .from('pricing_discounts')
        .select('*')
        .eq('code', discount_code.toUpperCase())
        .eq('is_active', true)
        .single();

      if (!discountError && discount) {
        const discountData = discount as PricingDiscount;
        const validFrom = new Date(discountData.valid_from);
        const validUntil = new Date(discountData.valid_until);

        if (now >= validFrom && now <= validUntil) {
          if (!discountData.usage_limit || discountData.usage_count < discountData.usage_limit) {
            if (basePrice >= discountData.min_amount) {
              if (discountData.discount_type === 'percentage') {
                discountAmount = basePrice * (discountData.discount_value / 100);
                if (discountData.max_discount) {
                  discountAmount = Math.min(discountAmount, discountData.max_discount);
                }
              } else {
                discountAmount = discountData.discount_value;
              }

              discountInfo = {
                code: discountData.code,
                discount_amount: Math.round(discountAmount),
                discount_type: discountData.discount_type,
              };
            }
          }
        }
      }
    }

    // Calculer le total final
    const total = Math.max(0, basePrice - discountAmount);

    res.json({
      success: true,
      data: {
        base_price: Math.round(basePrice),
        daily_rate: daily_rate,
        rental_category: rentalCategory,
        number_of_days: number_of_days,
        booking_type: isNavette ? 'navette' : 'location',
        discount_applied: discountInfo,
        subtotal: Math.round(basePrice),
        total_discount: Math.round(discountAmount),
        total: Math.round(total),
        currency: 'XOF',
        breakdown: {
          daily_rate: daily_rate,
          number_of_days: number_of_days,
          base: Math.round(basePrice),
          discounts: -Math.round(discountAmount),
          total: Math.round(total),
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

