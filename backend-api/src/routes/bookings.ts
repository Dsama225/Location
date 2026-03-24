import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { createClient } from '@supabase/supabase-js';
import { adminNotificationService } from '../services/adminNotificationService';
import { customerNotificationService } from '../services/customerNotificationService';

const router = express.Router();

/**
 * Middleware pour extraire le user_id depuis le token JWT
 */
async function getUserIdFromToken(req: Request): Promise<string | null> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.replace('Bearer ', '');
    
    // Créer un client Supabase avec la clé publique pour vérifier le token
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    
    if (!supabaseUrl || !supabaseAnonKey) {
      console.error('SUPABASE_URL ou SUPABASE_ANON_KEY manquant');
      return null;
    }

    const supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
    const { data: { user }, error } = await supabaseClient.auth.getUser(token);

    if (error || !user) {
      return null;
    }

    return user.id;
  } catch (error) {
    console.error('Erreur lors de la vérification du token:', error);
    return null;
  }
}

/**
 * POST /api/bookings - Créer une nouvelle réservation
 * 
 * Body attendu:
 * {
 *   vehicle_id: string,
 *   departure_point: string,
 *   destination: string,
 *   start_date: string (YYYY-MM-DD),
 *   start_time: string (HH:mm),
 *   end_date?: string (YYYY-MM-DD),
 *   end_time?: string (HH:mm),
 *   duration_hours: number,
 *   rental_mode: 'period' | 'package',
 *   package_id?: string,
 *   passengers?: number,
 *   discount_code?: string,
 *   calculated_price: {
 *     base_price: number,
 *     subtotal: number,
 *     total_discount: number,
 *     total: number
 *   }
 * }
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Récupérer le user_id depuis le token
    const userId = await getUserIdFromToken(req);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Non authentifié. Veuillez vous connecter.',
          code: 'UNAUTHORIZED'
        }
      });
    }

    const {
      vehicle_id,
      departure_point,
      destination,
      start_date,
      start_time,
      end_date,
      end_time,
      duration_hours,
      rental_mode,
      package_id,
      passengers = 1,
      discount_code,
      booking_type = 'vtc',
      is_round_trip = false,
      calculated_price,
    } = req.body;

    // Validation des champs requis
    if (!vehicle_id || !departure_point || !destination || !start_date || !start_time || !duration_hours || !rental_mode || !calculated_price) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Champs manquants requis',
          code: 'VALIDATION_ERROR',
          details: {
            required: ['vehicle_id', 'departure_point', 'destination', 'start_date', 'start_time', 'duration_hours', 'rental_mode', 'calculated_price']
          }
        }
      });
    }

    // Vérifier que le véhicule existe
    const { data: vehicle, error: vehicleError } = await supabaseAdmin
      .from('vehicles')
      .select('id, is_available, available_for_vtc')
      .eq('id', vehicle_id)
      .single();

    if (vehicleError || !vehicle) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Véhicule non trouvé',
          code: 'VEHICLE_NOT_FOUND'
        }
      });
    }

    if (!(vehicle as any).is_available) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Ce véhicule n\'est plus disponible',
          code: 'VEHICLE_UNAVAILABLE'
        }
      });
    }

    // Construire la date/heure de début
    const bookingDate = new Date(`${start_date}T${start_time}:00`);
    
    // Calculer les coordonnées GPS (pour l'instant, on met des valeurs par défaut)
    // TODO: Utiliser un service de géocodage pour obtenir les vraies coordonnées
    const pickupLat = 0; // À remplacer par un service de géocodage
    const pickupLng = 0; // À remplacer par un service de géocodage
    const dropoffLat = destination ? 0 : null;
    const dropoffLng = destination ? 0 : null;

    // Préparer les données de réservation
    const bookingData: any = {
      user_id: userId,
      vehicle_id: vehicle_id,
      driver_id: null, // Sera attribué par l'administrateur
      pickup_location: departure_point,
      pickup_lat: pickupLat,
      pickup_lng: pickupLng,
      dropoff_location: destination || null,
      dropoff_lat: dropoffLat,
      dropoff_lng: dropoffLng,
      booking_date: bookingDate.toISOString(),
      duration_hours: duration_hours,
      passenger_count: passengers,
      transport_type: 'individual',
      rental_mode: rental_mode,
      base_price: calculated_price.base_price || calculated_price.subtotal || 0,
      discount: calculated_price.total_discount > 0 ? (calculated_price.total_discount / calculated_price.subtotal) : 0,
      final_price: calculated_price.total || calculated_price.subtotal || 0,
      status: 'pending',
      booking_type: booking_type === 'navette' ? 'navette' : 'vtc',
      is_round_trip: !!is_round_trip,
    };

    // Insérer la réservation
    const { data: booking, error: insertError } = await supabaseAdmin
      .from('vtc_bookings')
      .insert(bookingData)
      .select()
      .single();

    if (insertError) {
      console.error('Erreur lors de la création de la réservation:', insertError);
      return res.status(500).json({
        success: false,
        error: {
          message: 'Erreur lors de la création de la réservation',
          code: 'DATABASE_ERROR',
          details: insertError.message
        }
      });
    }

    // Notifier le panneau d'administration de la nouvelle réservation
    if (booking && typeof booking === 'object' && 'id' in booking) {
      adminNotificationService.notifyBookingCreated((booking as any).id, {
        user_id: userId,
        vehicle_id: vehicle_id,
        status: (booking as any).status,
        final_price: (booking as any).final_price,
      }).catch(err => {
        // Ne pas faire échouer la réponse si la notification échoue
        console.error('Erreur lors de la notification au panneau admin:', err);
      });
    }

    // Retourner la réservation créée
    res.status(201).json({
      success: true,
      data: booking,
      message: 'Réservation créée avec succès. En attente de confirmation par l\'administrateur.'
    });
  } catch (error: any) {
    console.error('Erreur lors de la création de la réservation:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

/**
 * GET /api/bookings - Récupérer les réservations de l'utilisateur connecté
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = await getUserIdFromToken(req);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Non authentifié. Veuillez vous connecter.',
          code: 'UNAUTHORIZED'
        }
      });
    }

    const { status, limit = '50', offset = '0' } = req.query;

    let query = supabaseAdmin
      .from('vtc_bookings')
      .select(`
        *,
        vehicles (
          id,
          make,
          model,
          year,
          license_plate,
          photo_url,
          extra_photo_urls
        ),
        drivers (
          id,
          full_name,
          phone
        )
      `)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    if (status) {
      query = query.eq('status', status);
    }

    const { data: bookings, error } = await query;

    if (error) throw error;

    res.json({
      success: true,
      data: bookings || []
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération des réservations:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

/**
 * GET /api/bookings/:id - Récupérer une réservation spécifique
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const userId = await getUserIdFromToken(req);
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Non authentifié. Veuillez vous connecter.',
          code: 'UNAUTHORIZED'
        }
      });
    }

    const { id } = req.params;

    const { data: booking, error } = await supabaseAdmin
      .from('vtc_bookings')
      .select(`
        *,
        vehicles (
          id,
          make,
          model,
          year,
          license_plate,
          photo_url,
          extra_photo_urls,
          category
        ),
        drivers (
          id,
          full_name,
          phone
        )
      `)
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) throw error;

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND'
        }
      });
    }

    res.json({
      success: true,
      data: booking
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la réservation:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

/**
 * PATCH /api/bookings/:id/cancel - Annuler sa réservation (client, propriétaire uniquement)
 * Autorisé uniquement pour les statuts "pending" et "confirmed".
 */
router.patch('/:id/cancel', async (req: Request, res: Response) => {
  try {
    const userId = await getUserIdFromToken(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Non authentifié. Veuillez vous connecter.',
          code: 'UNAUTHORIZED'
        }
      });
    }

    const { id } = req.params;

    const { data: booking, error: fetchError } = await supabaseAdmin
      .from('vtc_bookings')
      .select('id, user_id, status')
      .eq('id', id)
      .single();

    if (fetchError || !booking) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND'
        }
      });
    }

    if ((booking as any).user_id !== userId) {
      return res.status(403).json({
        success: false,
        error: {
          message: 'Vous ne pouvez annuler que vos propres réservations.',
          code: 'FORBIDDEN'
        }
      });
    }

    const status = (booking as any).status;
    if (status !== 'pending' && status !== 'confirmed') {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Seules les réservations en attente ou confirmées peuvent être annulées.',
          code: 'INVALID_STATUS'
        }
      });
    }

    const { data: updatedBooking, error: updateError } = await (supabaseAdmin.from('vtc_bookings') as any)
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateError) throw updateError;

    if (updatedBooking) {
      adminNotificationService.notifyBookingUpdated(id, { status: 'cancelled', old_status: status }).catch(() => {});
      customerNotificationService.notifyBookingStatusChanged(
        id,
        userId,
        status,
        'cancelled',
        {}
      ).catch(() => {});
    }

    res.json({
      success: true,
      data: updatedBooking,
      message: 'Réservation annulée avec succès.',
    });
  } catch (error: any) {
    console.error('Erreur lors de l\'annulation de la réservation:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

/**
 * GET /api/bookings/admin - Récupérer toutes les réservations (Admin uniquement)
 */
router.get('/admin', async (req: Request, res: Response) => {
  try {
    console.log('[GET /api/bookings/admin] Requête reçue avec query params:', req.query);
    
    const {
      status,
      user_id,
      vehicle_id,
      driver_id,
      limit = '50',
      offset = '0',
    } = req.query;

    // Construire la requête de base
    let query = supabaseAdmin
      .from('vtc_bookings')
      .select(`
        *,
        vehicles (
          id,
          make,
          model,
          year,
          license_plate,
          photo_url,
          extra_photo_urls,
          category
        ),
        drivers (
          id,
          full_name,
          phone
        ),
        profiles (
          id,
          full_name,
          phone
        )
      `)
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    // Appliquer les filtres
    if (status) {
      query = query.eq('status', status);
      console.log('[GET /api/bookings/admin] Filtre status appliqué:', status);
    }
    if (user_id) {
      query = query.eq('user_id', user_id);
      console.log('[GET /api/bookings/admin] Filtre user_id appliqué:', user_id);
    }
    if (vehicle_id) {
      query = query.eq('vehicle_id', vehicle_id);
      console.log('[GET /api/bookings/admin] Filtre vehicle_id appliqué:', vehicle_id);
    }
    if (driver_id) {
      query = query.eq('driver_id', driver_id);
      console.log('[GET /api/bookings/admin] Filtre driver_id appliqué:', driver_id);
    }

    console.log('[GET /api/bookings/admin] Exécution de la requête Supabase...');
    const { data: bookings, error } = await query;

    if (error) {
      console.error('[GET /api/bookings/admin] Erreur Supabase:', error);
      throw error;
    }

    console.log(`[GET /api/bookings/admin] ${bookings?.length || 0} réservation(s) trouvée(s)`);

    // Compter le total pour la pagination
    let countQuery = supabaseAdmin.from('vtc_bookings').select('*', { count: 'exact', head: true });
    if (status) countQuery = countQuery.eq('status', status);
    if (user_id) countQuery = countQuery.eq('user_id', user_id);
    if (vehicle_id) countQuery = countQuery.eq('vehicle_id', vehicle_id);
    if (driver_id) countQuery = countQuery.eq('driver_id', driver_id);
    
    const { count, error: countError } = await countQuery;
    
    if (countError) {
      console.error('[GET /api/bookings/admin] Erreur lors du comptage:', countError);
      // Ne pas faire échouer la requête si le comptage échoue
    }

    const response = {
      success: true,
      data: bookings || [],
      pagination: {
        total: count || 0,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string),
        has_more: (count || 0) > parseInt(offset as string) + parseInt(limit as string),
      },
    };

    console.log('[GET /api/bookings/admin] Réponse envoyée:', {
      success: response.success,
      bookingsCount: response.data.length,
      total: response.pagination.total,
    });

    res.json(response);
  } catch (error: any) {
    console.error('[GET /api/bookings/admin] Erreur lors de la récupération des réservations:', error);
    console.error('[GET /api/bookings/admin] Stack trace:', error.stack);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: error.code || 'INTERNAL_ERROR',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
    });
  }
});

/**
 * GET /api/bookings/admin/:id - Récupérer une réservation spécifique (Admin)
 */
router.get('/admin/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data: booking, error } = await supabaseAdmin
      .from('vtc_bookings')
      .select(`
        *,
        vehicles (
          id,
          make,
          model,
          year,
          license_plate,
          photo_url,
          extra_photo_urls,
          category
        ),
        drivers (
          id,
          full_name,
          phone
        ),
        profiles (
          id,
          full_name,
          phone
        )
      `)
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!booking) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND',
        },
      });
    }

    res.json({
      success: true,
      data: booking,
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la réservation:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR',
      },
    });
  }
});

/**
 * PATCH /api/bookings/admin/:id/assign-driver - Attribuer un chauffeur
 */
router.patch('/admin/:id/assign-driver', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { driver_id } = req.body;

    if (!driver_id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'driver_id est requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // Vérifier que le chauffeur existe et récupérer ses informations
    const { data: driver, error: driverError } = await supabaseAdmin
      .from('drivers')
      .select('id, full_name, phone, is_available')
      .eq('id', driver_id)
      .single();

    if (driverError || !driver) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Chauffeur non trouvé',
          code: 'DRIVER_NOT_FOUND',
        },
      });
    }

    // Récupérer la réservation avec user_id avant la mise à jour
    const { data: bookingBeforeUpdate } = await supabaseAdmin
      .from('vtc_bookings')
      .select('id, user_id')
      .eq('id', id)
      .single();

    // Mettre à jour la réservation
    const { data: booking, error } = await (supabaseAdmin.from('vtc_bookings') as any)
      .update({
        driver_id: driver_id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Notifier le panneau d'administration du changement
    if (booking) {
      adminNotificationService.notifyBookingUpdated(id, {
        driver_id: driver_id,
      }).catch(err => {
        console.error('Erreur lors de la notification au panneau admin:', err);
      });
    }

    // Notifier le client de l'attribution du chauffeur
    if (booking && bookingBeforeUpdate) {
      const bookingData = bookingBeforeUpdate as any;
      customerNotificationService.notifyDriverAssigned(
        id,
        bookingData.user_id,
        {
          driver_id: driver_id,
          driver_name: (driver as any).full_name,
          driver_phone: (driver as any).phone,
        }
      ).catch((err: any) => {
        console.error('Erreur lors de la notification au client:', err);
      });
    }

    res.json({
      success: true,
      data: booking,
      message: 'Chauffeur attribué avec succès',
    });
  } catch (error: any) {
    console.error('Erreur lors de l\'attribution du chauffeur:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR',
      },
    });
  }
});

/**
 * PATCH /api/bookings/admin/:id/confirm - Confirmer une réservation
 */
router.patch('/admin/:id/confirm', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Vérifier que la réservation existe et a un chauffeur
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('vtc_bookings')
      .select(`
        id,
        driver_id,
        status,
        user_id,
        booking_date,
        vehicles (
          make,
          model
        )
      `)
      .eq('id', id)
      .single();

    if (bookingError || !booking) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND',
        },
      });
    }

    if (!(booking as any).driver_id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'Un chauffeur doit être attribué avant de confirmer la réservation',
          code: 'DRIVER_REQUIRED',
        },
      });
    }

    const oldStatus = (booking as any).status;
    const bookingData = booking as any;
    const vehicle = bookingData.vehicles;

    // Mettre à jour le statut
    const { data: updatedBooking, error } = await (supabaseAdmin.from('vtc_bookings') as any)
      .update({
        status: 'confirmed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Notifier le panneau d'administration du changement
    if (updatedBooking) {
      adminNotificationService.notifyBookingUpdated(id, {
        status: 'confirmed',
      }).catch(err => {
        console.error('Erreur lors de la notification au panneau admin:', err);
      });
    }

    // Notifier le client de la confirmation
    if (updatedBooking && bookingData.user_id) {
      customerNotificationService.notifyBookingConfirmed(
        id,
        bookingData.user_id,
        {
          vehicle_make: vehicle?.make,
          vehicle_model: vehicle?.model,
          booking_date: bookingData?.booking_date,
        }
      ).catch((err: any) => {
        console.error('Erreur lors de la notification au client:', err);
      });
    }

    res.json({
      success: true,
      data: updatedBooking,
      message: 'Réservation confirmée avec succès',
    });
  } catch (error: any) {
    console.error('Erreur lors de la confirmation:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR',
      },
    });
  }
});

/**
 * PATCH /api/bookings/admin/:id/status - Mettre à jour le statut
 */
router.patch('/admin/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: {
          message: `Statut invalide. Valeurs autorisées: ${validStatuses.join(', ')}`,
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // Récupérer l'ancien statut et les détails avant la mise à jour
    const { data: oldBooking } = await supabaseAdmin
      .from('vtc_bookings')
      .select(`
        status,
        user_id,
        booking_date,
        vehicles (
          make,
          model
        )
      `)
      .eq('id', id)
      .single();

    const { data: booking, error } = await (supabaseAdmin.from('vtc_bookings') as any)
      .update({
        status: status,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Notifier le panneau d'administration du changement de statut
    if (booking && oldBooking) {
      const oldBookingData = oldBooking as any;
      adminNotificationService.notifyBookingUpdated(id, {
        status: status,
        old_status: oldBookingData?.status || 'unknown',
      }).catch(err => {
        console.error('Erreur lors de la notification au panneau admin:', err);
      });
    }

    // Notifier le client du changement de statut
    if (booking && oldBooking) {
      const oldBookingData = oldBooking as any;
      const vehicle = oldBookingData.vehicles;
      
      customerNotificationService.notifyBookingStatusChanged(
        id,
        oldBookingData.user_id,
        oldBookingData?.status || 'unknown',
        status,
        {
          vehicle_make: vehicle?.make,
          vehicle_model: vehicle?.model,
          booking_date: oldBookingData?.booking_date,
        }
      ).catch((err: any) => {
        console.error('Erreur lors de la notification au client:', err);
      });
    }

    res.json({
      success: true,
      data: booking,
      message: 'Statut mis à jour avec succès',
    });
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour du statut:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR',
      },
    });
  }
});

export default router;
