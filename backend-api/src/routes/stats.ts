import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const router = express.Router();

// Statistiques du dashboard
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    // Chauffeurs disponibles
    const { count: availableDrivers } = await supabaseAdmin
      .from('drivers')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)
      .eq('is_available', true);

    res.json({
      success: true,
      data: {
        available: {
          drivers: availableDrivers || 0,
        },
      },
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});


export default router;

