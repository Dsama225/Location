import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const router = express.Router();

/**
 * Interface zone (alignée avec shuttle_zones - gérée depuis Next Admin Panel)
 */
export interface ShuttleZone {
  id: string;
  name: string;
  description?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  is_active: boolean;
  created_at?: string;
}

/**
 * Interface trajet prédéfini (alignée avec shuttle_routes - gérée depuis Next Admin Panel)
 */
export interface ShuttleRoute {
  id: string;
  name: string;
  departure_point: string;
  arrival_point: string;
  fixed_price: number;
  currency?: string;
  is_active?: boolean;
  departure_zone_id?: string;
  arrival_zone_id?: string;
}

/**
 * GET /api/shuttle/zones
 * Récupère les zones actives (configurées dans Next Admin Panel, stockées dans Supabase).
 */
router.get('/zones', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('shuttle_zones')
      .select('id, name, description, latitude, longitude, is_active, created_at')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (error) {
      console.error('[Shuttle] Erreur GET /zones:', error);
      return res.status(500).json({
        success: false,
        error: { message: error.message, code: 'SHUTTLE_ZONES_ERROR' },
      });
    }

    return res.json({
      success: true,
      data: (data || []) as ShuttleZone[],
    });
  } catch (err: any) {
    console.error('[Shuttle] Erreur GET /zones:', err);
    return res.status(500).json({
      success: false,
      error: { message: 'Erreur lors de la récupération des zones', code: 'SHUTTLE_ZONES_ERROR' },
    });
  }
});

/**
 * GET /api/shuttle/routes
 * Récupère les itinéraires prédéfinis (trajets navette).
 * Paramètres optionnels:
 *   - ?departure_zone_id=xxx : filtrer par zone de départ
 *   - ?arrival_zone_id=xxx   : filtrer par zone d'arrivée (ex. pour afficher les trajets vers une zone)
 */
router.get('/routes', async (req: Request, res: Response) => {
  try {
    const { departure_zone_id, arrival_zone_id } = req.query;

    let routesQuery = supabaseAdmin
      .from('shuttle_routes')
      .select('id, name, departure_zone_id, arrival_zone_id, departure_point, arrival_point, fixed_price, currency, is_active')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (departure_zone_id && typeof departure_zone_id === 'string') {
      routesQuery = routesQuery.eq('departure_zone_id', departure_zone_id);
    }
    if (arrival_zone_id && typeof arrival_zone_id === 'string') {
      routesQuery = routesQuery.eq('arrival_zone_id', arrival_zone_id);
    }

    const { data, error } = await routesQuery;

    if (error) {
      console.error('[Shuttle] Erreur GET /routes:', error);
      return res.status(500).json({
        success: false,
        error: { message: error.message, code: 'SHUTTLE_ROUTES_ERROR' },
      });
    }

    const routes: ShuttleRoute[] = (data || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      departure_point: r.departure_point,
      arrival_point: r.arrival_point,
      fixed_price: Number(r.fixed_price),
      currency: r.currency || 'XOF',
      is_active: r.is_active,
      departure_zone_id: r.departure_zone_id,
      arrival_zone_id: r.arrival_zone_id,
    }));

    return res.json({
      success: true,
      data: routes,
    });
  } catch (err: any) {
    console.error('[Shuttle] Erreur GET /routes:', err);
    return res.status(500).json({
      success: false,
      error: { message: 'Erreur lors de la récupération des trajets', code: 'SHUTTLE_ROUTES_ERROR' },
    });
  }
});

export default router;
