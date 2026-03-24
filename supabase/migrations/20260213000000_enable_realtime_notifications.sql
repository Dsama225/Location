-- Activer Supabase Realtime pour la table notifications
-- Nécessaire pour que l'app reçoive les INSERT en temps réel (ex: chauffeur assigné)
-- Voir : https://supabase.com/docs/guides/realtime/postgres-changes

ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
