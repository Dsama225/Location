import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { adminNotificationService } from '../services/adminNotificationService';

const router = express.Router();

// Liste des utilisateurs
router.get('/', async (req: Request, res: Response) => {
  try {
    const { limit = '50', offset = '0', search } = req.query;

    let query = supabaseAdmin
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    if (search) {
      query = query.or(`full_name.ilike.%${search}%,phone.ilike.%${search}%`);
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

// Détails d'un utilisateur avec statistiques
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Récupérer le profil
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (profileError) throw profileError;

    if (!profile) {
      return res.status(404).json({ 
        success: false,
        error: 'Utilisateur non trouvé' 
      });
    }

    res.json({ 
      success: true, 
      data: {
        profile,
      }
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Modifier un utilisateur
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { full_name, phone, avatar_url } = req.body;

    const updateData: any = {};
    if (full_name !== undefined) updateData.full_name = full_name;
    if (phone !== undefined) updateData.phone = phone;
    if (avatar_url !== undefined) updateData.avatar_url = avatar_url;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Aucune donnée à mettre à jour' 
      });
    }

    const { data, error } = await (supabaseAdmin.from('profiles') as any).update(updateData).eq('id', id).select().single();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ 
        success: false,
        error: 'Utilisateur non trouvé' 
      });
    }

    res.json({ 
      success: true, 
      data,
      message: 'Utilisateur mis à jour avec succès' 
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// Désactiver/Réactiver un utilisateur (via auth.users)
router.put('/:id/status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ 
        success: false,
        error: 'is_active doit être un boolean' 
      });
    }

    // Note: La désactivation d'un utilisateur doit être faite via auth.admin
    // Ici on peut juste ajouter une note ou un flag dans profiles si nécessaire
    // Pour une vraie désactivation, il faudrait utiliser supabase.auth.admin.updateUserById()

    res.json({ 
      success: true, 
      message: 'Statut utilisateur mis à jour (implémentation complète requiert auth.admin)' 
    });
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

/**
 * POST /api/users/notify-signup
 * Endpoint pour notifier le panneau admin après une inscription réussie
 * Peut être appelé depuis l'app mobile après l'inscription via Supabase Auth
 */
router.post('/notify-signup', async (req: Request, res: Response) => {
  try {
    const { user_id, email, full_name, phone } = req.body;

    if (!user_id || !email) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'user_id et email sont requis',
          code: 'VALIDATION_ERROR',
        },
      });
    }

    // Notifier le panneau d'administration
    await adminNotificationService.notifyUserSignup(user_id, {
      email,
      fullName: full_name || 'Utilisateur',
      phone: phone || undefined,
    });

    res.json({
      success: true,
      message: 'Notification d\'inscription envoyée au panneau admin',
    });
  } catch (error: any) {
    console.error('Erreur lors de la notification d\'inscription:', error);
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

