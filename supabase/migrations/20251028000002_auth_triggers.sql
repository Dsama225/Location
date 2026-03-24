    -- Migration : Triggers d'authentification
    -- Date : 2025-10-28
    -- Description : Création automatique des profils lors de l'inscription

    -- ============================================
    -- 1. FONCTION POUR CRÉER AUTOMATIQUEMENT UN PROFIL
    -- ============================================

    CREATE OR REPLACE FUNCTION public.handle_new_user()
    RETURNS TRIGGER AS $$
    BEGIN
    INSERT INTO public.profiles (id, full_name, phone)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'Utilisateur'),
        NEW.raw_user_meta_data->>'phone'
    )
    ON CONFLICT (id) DO NOTHING;
    
    RETURN NEW;
    END;
    $$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

    -- Attribuer la fonction à postgres pour qu'elle puisse contourner RLS
    -- Dans Supabase, les fonctions SECURITY DEFINER s'exécutent avec les privilèges du propriétaire
    ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

    -- ============================================
    -- 2. POLITIQUE RLS POUR PERMETTRE LA CRÉATION AUTOMATIQUE DES PROFILS
    -- ============================================

    -- IMPORTANT: Même avec SECURITY DEFINER, RLS s'applique toujours dans Supabase
    -- La solution est de créer une politique qui permet l'insertion pour le rôle postgres
    -- qui est le propriétaire de la fonction
    DROP POLICY IF EXISTS "Postgres can insert profiles" ON profiles;
    CREATE POLICY "Postgres can insert profiles"
    ON profiles FOR INSERT
    TO postgres
    WITH CHECK (true);

    -- Politique alternative pour permettre l'insertion si l'ID n'existe pas encore dans profiles
    -- mais existe dans auth.users (pour le trigger)
    -- Note: Cette politique ne vérifie pas auth.users directement pour éviter l'erreur de permission
    DROP POLICY IF EXISTS "System can create profiles" ON profiles;
    CREATE POLICY "System can create profiles"
    ON profiles FOR INSERT
    TO authenticated, anon
    WITH CHECK (true);

    -- ============================================
    -- 3. TRIGGER POUR CRÉER LE PROFIL À L'INSCRIPTION
    -- ============================================

    DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
    CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

    -- ============================================
    -- 4. COMMENTAIRES
    -- ============================================

    COMMENT ON FUNCTION public.handle_new_user() IS 
    'Fonction déclenchée automatiquement lors de la création d''un nouvel utilisateur dans auth.users. Crée un profil correspondant dans la table profiles.';

