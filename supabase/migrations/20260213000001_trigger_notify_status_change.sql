-- Trigger pour notifier automatiquement les changements de statut de réservation
-- Fonctionne même si le panneau admin modifie directement dans Supabase (sans passer par l'API)

-- Fonction pour créer une notification quand le statut change
CREATE OR REPLACE FUNCTION notify_booking_status_change()
RETURNS TRIGGER AS $$
DECLARE
  vehicle_make text;
  vehicle_model text;
  notification_type text;
  notification_title text;
  notification_message text;
BEGIN
  -- Ignorer si le statut n'a pas changé
  IF OLD.status = NEW.status THEN
    RETURN NEW;
  END IF;

  -- Récupérer les informations du véhicule
  SELECT v.make, v.model INTO vehicle_make, vehicle_model
  FROM vehicles v
  WHERE v.id = NEW.vehicle_id
  LIMIT 1;

  -- Déterminer le type de notification et le message selon le nouveau statut
  CASE LOWER(NEW.status)
    WHEN 'confirmed' THEN
      notification_type := 'booking_confirmed';
      notification_title := 'Réservation confirmée';
      notification_message := 'Votre réservation a été confirmée.';
    WHEN 'cancelled' THEN
      notification_type := 'booking_cancelled';
      notification_title := 'Réservation annulée';
      notification_message := 'Votre réservation a été annulée.';
    WHEN 'completed' THEN
      notification_type := 'booking_completed';
      notification_title := 'Réservation terminée';
      notification_message := 'Votre réservation est terminée. Merci de votre confiance !';
    ELSE
      notification_type := 'booking_status_changed';
      notification_title := 'Statut de réservation modifié';
      notification_message := format('Le statut de votre réservation est passé de "%s" à "%s".', OLD.status, NEW.status);
  END CASE;

  -- Ajouter les informations du véhicule au message si disponibles
  IF vehicle_make IS NOT NULL AND vehicle_model IS NOT NULL THEN
    notification_message := notification_message || format(' (%s %s)', vehicle_make, vehicle_model);
  END IF;

  -- Insérer la notification dans la table notifications
  INSERT INTO notifications (
    user_id,
    type,
    title,
    message,
    metadata,
    booking_id,
    is_read,
    created_at,
    updated_at
  ) VALUES (
    NEW.user_id,
    notification_type,
    notification_title,
    notification_message,
    jsonb_build_object(
      'booking_id', NEW.id,
      'old_status', OLD.status,
      'new_status', NEW.status,
      'vehicle_make', vehicle_make,
      'vehicle_model', vehicle_model,
      'booking_date', NEW.booking_date
    ),
    NEW.id,
    false,
    NOW(),
    NOW()
  );

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- En cas d'erreur, logger et continuer (ne pas faire échouer la mise à jour du statut)
    RAISE WARNING 'Erreur lors de la création de la notification pour la réservation %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger sur vtc_bookings
DROP TRIGGER IF EXISTS trigger_notify_booking_status_change ON vtc_bookings;
CREATE TRIGGER trigger_notify_booking_status_change
  AFTER UPDATE OF status ON vtc_bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION notify_booking_status_change();

-- Faire de même pour shuttle_bookings si nécessaire
DROP TRIGGER IF EXISTS trigger_notify_shuttle_booking_status_change ON shuttle_bookings;
CREATE TRIGGER trigger_notify_shuttle_booking_status_change
  AFTER UPDATE OF status ON shuttle_bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION notify_booking_status_change();

COMMENT ON FUNCTION notify_booking_status_change() IS 'Crée automatiquement une notification quand le statut d''une réservation change, même si la modification vient directement de Supabase (sans passer par l''API)';
