import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const router = express.Router();

// Liste des véhicules avec filtres
router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      vehicle_type,
      category,
      is_available,
      available_for_vtc,
      available_for_shuttle,
      limit = '50',
      offset = '0',
    } = req.query;

    let query = supabaseAdmin
      .from('vehicles')
      .select('*')
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    if (vehicle_type) {
      query = query.eq('vehicle_type', vehicle_type);
    }

    if (category) {
      query = query.eq('category', category);
    }

    if (is_available !== undefined) {
      query = query.eq('is_available', is_available === 'true');
    }

    if (available_for_vtc !== undefined) {
      query = query.eq('available_for_vtc', available_for_vtc === 'true');
    }

    if (available_for_shuttle !== undefined) {
      query = query.eq('available_for_shuttle', available_for_shuttle === 'true');
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Catégories véhicule valides (normalisées en base)
const VALID_CATEGORIES = ['economique', 'standard', 'confort', 'luxe', 'premium'] as const;

/** Normalise la catégorie envoyée par le client (ex: "Économique" -> "economique", autre -> "standard"). */
function normalizeVehicleCategory(value: string): (typeof VALID_CATEGORIES)[number] {
  const v = value.trim().toLowerCase();
  if (v === 'economique' || v === 'économique') return 'economique';
  if (VALID_CATEGORIES.includes(v as any)) return v as (typeof VALID_CATEGORIES)[number];
  return 'standard';
}

// Fonction helper pour mapper la catégorie de véhicule vers la catégorie de location
function mapVehicleCategoryToRentalCategory(vehicleCategory: string): 'basic' | 'premium' {
  // basic : économique, standard
  // premium : confort, luxe, premium
  if (vehicleCategory === 'economique' || vehicleCategory === 'standard') {
    return 'basic';
  }
  return 'premium';
}

// GET /api/vehicles/categories — liste des catégories de véhicules (pour filtres, formulaires)
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    res.json({ success: true, data: [...VALID_CATEGORIES] });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Colonnes véhicule (incluant category pour l’affichage dans la sélection)
const VEHICLE_SELECT_COLUMNS =
  'id, make, model, year, license_plate, capacity, vehicle_type, color, photo_url, hourly_rate, category, description, is_available, available_for_vtc, available_for_shuttle, shuttle_category, energy_type, created_at, extra_photo_urls';

// Véhicules disponibles pour VTC
router.get('/available/vtc', async (req: Request, res: Response) => {
  try {
    const { category, vehicle_type } = req.query;

    let query = supabaseAdmin
      .from('vehicles')
      .select(VEHICLE_SELECT_COLUMNS)
      .eq('is_available', true)
      .eq('available_for_vtc', true)
      .order('category', { ascending: true })
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    if (vehicle_type) {
      query = query.eq('vehicle_type', vehicle_type);
    }

    const { data: vehicles, error } = await query;

    if (error) throw error;

    // Récupérer tous les tarifs journaliers actifs
    const { data: dailyRates, error: ratesError } = await supabaseAdmin
      .from('rental_daily_rates')
      .select('*')
      .eq('is_active', true);

    if (ratesError) {
      console.error('[Vehicles] Erreur lors de la récupération des tarifs journaliers:', ratesError);
    }

    // Créer un map des tarifs par catégorie
    const ratesMap = new Map<string, number>();
    if (dailyRates) {
      dailyRates.forEach((rate: any) => {
        ratesMap.set(rate.category, parseFloat(rate.daily_rate));
      });
    }

    // Renvoyer category telle quelle (null si vide en base) ; tarif location via basic quand category absente
    const vehiclesWithRates = vehicles?.map((vehicle: any) => {
      const cat = vehicle.category ?? null;
      const rentalCategory = cat ? mapVehicleCategoryToRentalCategory(cat) : 'basic';
      const dailyRate = ratesMap.get(rentalCategory);
      return {
        ...vehicle,
        category: cat,
        effective_daily_rate: dailyRate || null,
      };
    }) || [];

    res.json({ success: true, data: vehiclesWithRates });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Véhicules disponibles pour Navette
router.get('/available/shuttle', async (req: Request, res: Response) => {
  try {
    const { shuttle_category } = req.query;

    let query = supabaseAdmin
      .from('vehicles')
      .select('*')
      .eq('is_available', true)
      .eq('available_for_shuttle', true)
      .order('shuttle_category', { ascending: true })
      .order('created_at', { ascending: false });

    if (shuttle_category) {
      query = query.eq('shuttle_category', shuttle_category);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Récupérer toutes les images d'un véhicule
router.get('/:id/images', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('vehicle_images')
      .select('*')
      .eq('vehicle_id', id)
      .order('display_order', { ascending: true })
      .order('is_primary', { ascending: false })
      .order('created_at', { ascending: true });

    if (error) throw error;

    // Si aucune image dans vehicle_images, utiliser photo_url du véhicule comme fallback
    if (!data || data.length === 0) {
      const { data: vehicle, error: vehicleError } = await supabaseAdmin
        .from('vehicles')
        .select('photo_url')
        .eq('id', id)
        .single();

      if (vehicleError) throw vehicleError;

      const photoUrl = (vehicle as { photo_url: string | null } | null)?.photo_url;
      if (photoUrl) {
        return res.json({
          success: true,
          data: [{
            id: 'fallback',
            vehicle_id: id,
            image_url: photoUrl,
            display_order: 0,
            is_primary: true,
            created_at: new Date().toISOString(),
          }],
        });
      }

      return res.json({ success: true, data: [] });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Détails d'un véhicule
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('vehicles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        success: false,
        error: 'Véhicule non trouvé',
      });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// PATCH /api/vehicles/:id/category — met à jour uniquement la catégorie du véhicule
router.patch('/:id/category', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body as { category?: string | null };

    if (body.category === undefined || body.category === null || String(body.category).trim() === '') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'category is required',
          code: 'CATEGORY_REQUIRED',
        },
      });
    }

    const category = normalizeVehicleCategory(String(body.category));

    const { data, error } = await supabaseAdmin
      .from('vehicles')
      .update({ category })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Vehicle not found',
          code: 'VEHICLE_NOT_FOUND',
        },
      });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur lors de la mise à jour de la catégorie',
        code: 'VEHICLE_CATEGORY_UPDATE_ERROR',
      },
    });
  }
});

// Mise à jour partielle d'un véhicule (ex. autres champs pour le panneau admin)
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const body = req.body as Record<string, unknown>;
    const updates: Record<string, unknown> = {};

    if (body.category !== undefined) {
      updates.category = normalizeVehicleCategory(String(body.category));
    }
    if (body.make !== undefined) updates.make = body.make;
    if (body.model !== undefined) updates.model = body.model;
    if (body.year !== undefined) updates.year = body.year;
    if (body.license_plate !== undefined) updates.license_plate = body.license_plate;
    if (body.capacity !== undefined) updates.capacity = body.capacity;
    if (body.vehicle_type !== undefined) updates.vehicle_type = body.vehicle_type;
    if (body.color !== undefined) updates.color = body.color;
    if (body.photo_url !== undefined) updates.photo_url = body.photo_url;
    if (body.hourly_rate !== undefined) updates.hourly_rate = body.hourly_rate;
    if (body.description !== undefined) updates.description = body.description;
    if (body.is_available !== undefined) updates.is_available = body.is_available;
    if (body.available_for_vtc !== undefined) updates.available_for_vtc = body.available_for_vtc;
    if (body.available_for_shuttle !== undefined) updates.available_for_shuttle = body.available_for_shuttle;
    if (body.shuttle_category !== undefined) updates.shuttle_category = body.shuttle_category;
    if (body.energy_type !== undefined) updates.energy_type = body.energy_type;
    if (body.extra_photo_urls !== undefined) updates.extra_photo_urls = body.extra_photo_urls;

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Aucun champ à mettre à jour',
      });
    }

    const { data, error } = await supabaseAdmin
      .from('vehicles')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    if (!data) {
      return res.status(404).json({
        success: false,
        error: 'Véhicule non trouvé',
      });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

export default router;
