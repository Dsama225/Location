-- Migration : Correction du trigger avec gestion d'erreurs robuste
-- Date : 2025-10-28
-- Description : Améliore le trigger pour qu'il ne fasse pas échouer la création d'utilisateur

-- ============================================
-- 1. FONCTION AMÉLIORÉE AVEC GESTION D'ERREURS
-- ============================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Essayer d'insérer le profil
  -- Si cela échoue, on log l'erreur mais on ne fait pas échouer la transaction
  BEGIN
    INSERT INTO public.profiles (id, full_name, phone)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'full_name', 'Utilisateur'),
      NULLIF(NEW.raw_user_meta_data->>'phone', '')
    )
    ON CONFLICT (id) DO NOTHING;
  EXCEPTION
    WHEN OTHERS THEN
      -- Logger l'erreur mais ne pas faire échouer la transaction
      -- Le profil pourra être créé manuellement plus tard si nécessaire
      RAISE WARNING 'Erreur lors de la création du profil pour l''utilisateur %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- S'assurer que la fonction appartient à postgres
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

-- ============================================
-- 2. S'ASSURER QUE LES POLITIQUES RLS SONT CORRECTES
-- ============================================

-- Politique pour permettre à postgres d'insérer (pour le trigger)
DROP POLICY IF EXISTS "Postgres can insert profiles" ON profiles;
CREATE POLICY "Postgres can insert profiles"
ON profiles FOR INSERT
TO postgres
WITH CHECK (true);

-- Politique pour permettre l'insertion système
DROP POLICY IF EXISTS "System can create profiles" ON profiles;
CREATE POLICY "System can create profiles"
ON profiles FOR INSERT
TO authenticated, anon
WITH CHECK (true);

-- ============================================
-- 3. VÉRIFIER QUE LE TRIGGER EXISTE
-- ============================================

-- Le trigger devrait déjà exister, mais on s'assure qu'il est bien configuré
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

