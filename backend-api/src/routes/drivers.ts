import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';

const router = express.Router();

// Liste des chauffeurs
router.get('/', async (req: Request, res: Response) => {
  try {
    const { is_active, is_available, limit = '50', offset = '0' } = req.query;

    let query = supabaseAdmin
      .from('drivers')
      .select('*')
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    if (is_active !== undefined) {
      query = query.eq('is_active', is_active === 'true');
    }

    if (is_available !== undefined) {
      query = query.eq('is_available', is_available === 'true');
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Chauffeurs disponibles
router.get('/available', async (req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('drivers')
      .select('*')
      .eq('is_active', true)
      .eq('is_available', true);

    if (error) throw error;

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Détails d'un chauffeur
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('drivers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ 
        success: false,
        error: 'Chauffeur non trouvé' 
      });
    }

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Créer un chauffeur
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      full_name,
      phone,
      email,
      license_number,
      license_expiry_date,
      years_of_experience = 0,
      notes,
    } = req.body;

    if (!full_name || !phone || !license_number) {
      return res.status(400).json({ 
        success: false,
        error: 'full_name, phone et license_number sont requis' 
      });
    }

    const { data, error } = await (supabaseAdmin.from('drivers') as any).insert({
      full_name,
      phone,
      email: email || null,
      license_number,
      license_expiry_date: license_expiry_date || null,
      years_of_experience: years_of_experience || 0,
      notes: notes || null,
      is_active: true,
      is_available: true,
    }).select().single();

    if (error) throw error;

    res.status(201).json({ 
      success: true, 
      data,
      message: 'Chauffeur créé avec succès' 
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Modifier un chauffeur
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const { data, error } = await (supabaseAdmin.from('drivers') as any).update(updateData).eq('id', id).select().single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ 
        success: false,
        error: 'Chauffeur non trouvé' 
      });
    }

    res.json({ 
      success: true, 
      data,
      message: 'Chauffeur mis à jour avec succès' 
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Supprimer un chauffeur
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAdmin
      .from('drivers')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ 
      success: true, 
      message: 'Chauffeur supprimé avec succès' 
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

export default router;

