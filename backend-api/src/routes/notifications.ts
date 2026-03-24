import express, { Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase';
import { createClient } from '@supabase/supabase-js';
import { Database } from '../types/database';

type NotificationInsert = Database['public']['Tables']['notifications']['Insert'];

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
 * GET /api/notifications - Récupérer les notifications de l'utilisateur connecté
 * 
 * Query params:
 * - is_read: boolean (optionnel) - Filtrer par statut de lecture
 * - type: string (optionnel) - Filtrer par type de notification
 * - limit: number (optionnel, défaut: 50) - Nombre de résultats
 * - offset: number (optionnel, défaut: 0) - Pagination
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

    const { 
      is_read, 
      type, 
      limit = '50', 
      offset = '0' 
    } = req.query;

    let query = supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(parseInt(offset as string), parseInt(offset as string) + parseInt(limit as string) - 1);

    // Filtrer par statut de lecture si fourni
    if (is_read !== undefined) {
      const isReadBool = is_read === 'true' || (typeof is_read === 'boolean' && is_read);
      query = query.eq('is_read', isReadBool);
    }

    // Filtrer par type si fourni
    if (type) {
      query = query.eq('type', type);
    }

    const { data: notifications, error } = await query;

    if (error) throw error;

    // Compter le nombre total de notifications non lues
    const { count: unreadCount } = await supabaseAdmin
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    res.json({
      success: true,
      data: notifications || [],
      meta: {
        unread_count: unreadCount || 0,
        total: notifications?.length || 0
      }
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération des notifications:', error);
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
 * GET /api/notifications/unread-count - Récupérer le nombre de notifications non lues
 */
router.get('/unread-count', async (req: Request, res: Response) => {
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

    const { count, error } = await supabaseAdmin
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    if (error) throw error;

    res.json({
      success: true,
      data: {
        unread_count: count || 0
      }
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération du nombre de notifications non lues:', error);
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
 * GET /api/notifications/:id - Récupérer une notification spécifique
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

    const { data: notification, error } = await supabaseAdmin
      .from('notifications')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: {
            message: 'Notification non trouvée',
            code: 'NOT_FOUND'
          }
        });
      }
      throw error;
    }

    res.json({
      success: true,
      data: notification
    });
  } catch (error: any) {
    console.error('Erreur lors de la récupération de la notification:', error);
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
 * PATCH /api/notifications/:id/read - Marquer une notification comme lue
 */
router.patch('/:id/read', async (req: Request, res: Response) => {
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
    const { is_read = true } = req.body;

    // Vérifier que la notification appartient à l'utilisateur
    const { data: existingNotification, error: checkError } = await supabaseAdmin
      .from('notifications')
      .select('id, user_id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (checkError || !existingNotification) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Notification non trouvée',
          code: 'NOT_FOUND'
        }
      });
    }

    // Mettre à jour le statut de lecture
    const updateData: any = { is_read };
    if (is_read) {
      updateData.read_at = new Date().toISOString();
    } else {
      updateData.read_at = null;
    }

    const { data: notification, error } = await (supabaseAdmin as any)
      .from('notifications')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      data: notification,
      message: is_read ? 'Notification marquée comme lue' : 'Notification marquée comme non lue'
    });
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour de la notification:', error);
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
 * PATCH /api/notifications/read-all - Marquer toutes les notifications comme lues
 */
router.patch('/read-all', async (req: Request, res: Response) => {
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

    const { data: notifications, error } = await (supabaseAdmin as any)
      .from('notifications')
      .update({ 
        is_read: true,
        read_at: new Date().toISOString()
      })
      .eq('user_id', userId)
      .eq('is_read', false)
      .select();

    if (error) throw error;

    res.json({
      success: true,
      data: {
        updated_count: notifications?.length || 0
      },
      message: `${notifications?.length || 0} notification(s) marquée(s) comme lue(s)`
    });
  } catch (error: any) {
    console.error('Erreur lors de la mise à jour des notifications:', error);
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
 * DELETE /api/notifications/:id - Supprimer une notification
 */
router.delete('/:id', async (req: Request, res: Response) => {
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

    // Vérifier que la notification appartient à l'utilisateur
    const { data: existingNotification, error: checkError } = await supabaseAdmin
      .from('notifications')
      .select('id, user_id')
      .eq('id', id)
      .eq('user_id', userId)
      .single();

    if (checkError || !existingNotification) {
      return res.status(404).json({
        success: false,
        error: {
          message: 'Notification non trouvée',
          code: 'NOT_FOUND'
        }
      });
    }

    const { error } = await supabaseAdmin
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) throw error;

    res.json({
      success: true,
      message: 'Notification supprimée avec succès'
    });
  } catch (error: any) {
    console.error('Erreur lors de la suppression de la notification:', error);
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
 * POST /api/notifications/push-token - Enregistrer un token push pour l'utilisateur connecté
 * 
 * Body:
 * {
 *   token: string (Expo push token),
 *   platform: 'ios' | 'android' | 'web',
 *   device_id?: string (optionnel)
 * }
 */
router.post('/push-token', async (req: Request, res: Response) => {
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

    const { token, platform, device_id } = req.body;

    if (!token || !platform) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'token et platform sont requis',
          code: 'VALIDATION_ERROR'
        }
      });
    }

    if (!['ios', 'android', 'web'].includes(platform)) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'platform doit être ios, android ou web',
          code: 'VALIDATION_ERROR'
        }
      });
    }

    // Vérifier si le token existe déjà
    const { data: existingToken } = await (supabaseAdmin as any)
      .from('push_tokens')
      .select('id, user_id, is_active')
      .eq('token', token)
      .single();

    if (existingToken) {
      // Si le token existe mais appartient à un autre utilisateur, le mettre à jour
      // Sinon, réactiver le token s'il était désactivé
      if (existingToken.user_id !== userId) {
        await (supabaseAdmin as any)
          .from('push_tokens')
          .update({
            user_id: userId,
            platform,
            device_id,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq('token', token);
      } else if (!existingToken.is_active) {
        await (supabaseAdmin as any)
          .from('push_tokens')
          .update({
            is_active: true,
            platform,
            device_id,
            updated_at: new Date().toISOString(),
          })
          .eq('token', token);
      } else {
        // Mettre à jour les autres champs
        await (supabaseAdmin as any)
          .from('push_tokens')
          .update({
            platform,
            device_id,
            updated_at: new Date().toISOString(),
          })
          .eq('token', token);
      }
    } else {
      // Créer un nouveau token
      await (supabaseAdmin as any)
        .from('push_tokens')
        .insert({
          user_id: userId,
          token,
          platform,
          device_id,
          is_active: true,
        });
    }

    res.json({
      success: true,
      message: 'Token push enregistré avec succès',
    });
  } catch (error: any) {
    console.error('Erreur lors de l\'enregistrement du token push:', error);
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
 * DELETE /api/notifications/push-token/:token - Désactiver un token push (déconnexion)
 */
router.delete('/push-token/:token', async (req: Request, res: Response) => {
  try {
    const userId = await getUserIdFromToken(req);
    const { token } = req.params;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          message: 'Non authentifié. Veuillez vous connecter.',
          code: 'UNAUTHORIZED'
        }
      });
    }

    if (!token) {
      return res.status(400).json({
        success: false,
        error: {
          message: 'token est requis',
          code: 'VALIDATION_ERROR'
        }
      });
    }

    // Désactiver le token (ne pas le supprimer, juste le marquer comme inactif)
    await (supabaseAdmin as any)
      .from('push_tokens')
      .update({ is_active: false })
      .eq('token', token)
      .eq('user_id', userId);

    res.json({
      success: true,
      message: 'Token push désactivé avec succès',
    });
  } catch (error: any) {
    console.error('Erreur lors de la désactivation du token push:', error);
    res.status(500).json({
      success: false,
      error: {
        message: error.message || 'Erreur serveur',
        code: 'INTERNAL_ERROR'
      }
    });
  }
});

export default router;
