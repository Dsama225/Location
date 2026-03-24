-- Migration : Ajout de la table pour stocker les tokens push des utilisateurs
-- Permet d'envoyer des notifications push même quand l'app est fermée

CREATE TABLE IF NOT EXISTS push_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  token text NOT NULL,
  platform text NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
  device_id text, -- Identifiant unique de l'appareil (optionnel)
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  -- Un utilisateur peut avoir plusieurs tokens (plusieurs appareils)
  -- Mais un token ne doit être associé qu'à un seul utilisateur à la fois
  UNIQUE(token)
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_active ON push_tokens(user_id, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);

-- Activer RLS
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;

-- Politiques RLS : les utilisateurs peuvent voir et gérer leurs propres tokens
CREATE POLICY "Users can view own push tokens"
  ON push_tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own push tokens"
  ON push_tokens FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own push tokens"
  ON push_tokens FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own push tokens"
  ON push_tokens FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_push_tokens_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour mettre à jour updated_at
CREATE TRIGGER update_push_tokens_updated_at
  BEFORE UPDATE ON push_tokens
  FOR EACH ROW
  EXECUTE FUNCTION update_push_tokens_updated_at();

COMMENT ON TABLE push_tokens IS 'Tokens push Expo pour envoyer des notifications même quand l''app est fermée';
COMMENT ON COLUMN push_tokens.token IS 'Token Expo Push (format: ExponentPushToken[...])';
COMMENT ON COLUMN push_tokens.platform IS 'Plateforme: ios, android, ou web';
COMMENT ON COLUMN push_tokens.is_active IS 'Si false, le token n''est plus utilisé (appareil désinstallé, etc.)';
