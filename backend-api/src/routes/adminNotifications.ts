import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { customerNotificationService } from '../services/customerNotificationService';

const router = express.Router();

/**
 * Routes pour recevoir des notifications du panneau d'administration
 * 
 * Ces endpoints permettent au panneau admin (port 3001) de notifier
 * le backend API (port 3002) des changements effectués côté admin.
 */

/**
 * POST /api/admin-notifications/vehicle-added
 * Notifie qu'un véhicule a été ajouté depuis le panneau admin
 */
router.post('/vehicle-added', async (req: Request, res: Response) => {
  try {
    const { vehicle_id, vehicle_data } = req.body;

    if (!vehicle_id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'vehicle_id est requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    console.log(`[AdminNotification] ✅ Véhicule ajouté: ${vehicle_id}`);

    // Récupérer les détails du véhicule pour la notification
    const { data: vehicle, error: vehicleError } = await supabaseAdmin
      .from('vehicles')
      .select('make, model, year, category')
      .eq('id', vehicle_id)
      .single();

    if (!vehicleError && vehicle) {
      // Notifier tous les clients de l'ajout du nouveau véhicule
      const vehicleData = vehicle as any;
      customerNotificationService.notifyVehicleAdded(vehicle_id, {
        make: vehicleData.make,
        model: vehicleData.model,
        year: vehicleData.year,
        category: vehicleData.category,
      }).catch(err => {
        console.error('[AdminNotification] Erreur lors de la notification aux clients:', err);
        // Ne pas faire échouer la réponse si la notification échoue
      });
    }

    res.json({
      success: true,
      message: 'Notification de véhicule ajouté reçue',
      vehicle_id,
    });
  } catch (error: any) {
    console.error('[AdminNotification] Erreur lors de la réception de la notification véhicule:', error);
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
 * POST /api/admin-notifications/vehicle-updated
 * Notifie qu'un véhicule a été modifié depuis le panneau admin
 */
router.post('/vehicle-updated', async (req: Request, res: Response) => {
  try {
    const { vehicle_id, changes } = req.body;

    if (!vehicle_id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'vehicle_id est requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    console.log(`[AdminNotification] ✅ Véhicule modifié: ${vehicle_id}`, changes);

    res.json({
      success: true,
      message: 'Notification de véhicule modifié reçue',
      vehicle_id,
    });
  } catch (error: any) {
    console.error('[AdminNotification] Erreur lors de la réception de la notification véhicule:', error);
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
 * POST /api/admin-notifications/driver-assigned
 * Notifie qu'un chauffeur a été assigné à une réservation depuis le panneau admin
 */
router.post('/driver-assigned', async (req: Request, res: Response) => {
  try {
    const { booking_id, driver_id, driver_data } = req.body;

    if (!booking_id || !driver_id) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'booking_id et driver_id sont requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    console.log(`[AdminNotification] ✅ Chauffeur assigné: booking=${booking_id}, driver=${driver_id}`);

    // Vérifier que la réservation existe
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('vtc_bookings')
      .select('id, user_id, status')
      .eq('id', booking_id)
      .single();

    if (bookingError || !booking) {
      console.error('[AdminNotification] Réservation non trouvée:', booking_id);
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND',
        },
      });
    }

    // Notifier le client de l'attribution du chauffeur
    const bookingData = booking as any;
    customerNotificationService.notifyDriverAssigned(
      booking_id,
      bookingData.user_id,
      {
        driver_id: driver_id,
        driver_name: driver_data?.full_name || 'Votre chauffeur',
        driver_phone: driver_data?.phone,
      }
    ).catch(err => {
      console.error('[AdminNotification] Erreur lors de la notification au client:', err);
      // Ne pas faire échouer la réponse si la notification échoue
    });

    res.json({
      success: true,
      message: 'Notification de chauffeur assigné reçue',
      booking_id,
      driver_id,
    });
  } catch (error: any) {
    console.error('[AdminNotification] Erreur lors de la réception de la notification chauffeur:', error);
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
 * POST /api/admin-notifications/booking-status-changed
 * Notifie qu'une réservation a changé de statut depuis le panneau admin
 */
router.post('/booking-status-changed', async (req: Request, res: Response) => {
  try {
    const { booking_id, old_status, new_status } = req.body;

    if (!booking_id || !new_status) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'booking_id et new_status sont requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    console.log(`[AdminNotification] ✅ Statut de réservation changé: booking=${booking_id}, ${old_status} → ${new_status}`);

    // Vérifier que la réservation existe et récupérer les détails
    const { data: booking, error: bookingError } = await supabaseAdmin
      .from('vtc_bookings')
      .select(`
        id,
        user_id,
        status,
        booking_date,
        vehicles (
          make,
          model
        )
      `)
      .eq('id', booking_id)
      .single();

    if (bookingError || !booking) {
      console.error('[AdminNotification] Réservation non trouvée:', booking_id);
      return res.status(404).json({
        success: false,
        error: {
          message: 'Réservation non trouvée',
          code: 'BOOKING_NOT_FOUND',
        },
      });
    }

    // Notifier le client du changement de statut
    const bookingData = booking as any;
    const vehicle = bookingData.vehicles;
    
    customerNotificationService.notifyBookingStatusChanged(
      booking_id,
      bookingData.user_id,
      old_status || bookingData.status,
      new_status,
      {
        vehicle_make: vehicle?.make,
        vehicle_model: vehicle?.model,
        booking_date: bookingData.booking_date,
      }
    ).catch(err => {
      console.error('[AdminNotification] Erreur lors de la notification au client:', err);
      // Ne pas faire échouer la réponse si la notification échoue
    });

    res.json({
      success: true,
      message: 'Notification de changement de statut reçue',
      booking_id,
      old_status,
      new_status,
    });
  } catch (error: any) {
    console.error('[AdminNotification] Erreur lors de la réception de la notification statut:', error);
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
 * GET /api/admin-notifications/health
 * Health check pour vérifier que les notifications fonctionnent
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Service de notifications admin opérationnel',
    timestamp: new Date().toISOString(),
  });
});

export default router;
