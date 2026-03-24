/**
 * Types pour les notifications
 */

export type NotificationType =
  | 'vehicle_added'
  | 'booking_status_changed'
  | 'driver_assigned'
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'booking_completed'
  | 'general';

export interface Notification {
  id?: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: {
    vehicle_id?: string;
    vehicle_make?: string;
    vehicle_model?: string;
    vehicle_year?: number;
    vehicle_category?: string;
    booking_id?: string;
    driver_id?: string;
    driver_name?: string;
    driver_phone?: string;
    old_status?: string;
    new_status?: string;
    booking_date?: string;
    [key: string]: any; // Permet d'autres propriétés dans metadata
  };
  vehicle_id?: string | null;
  booking_id?: string | null;
  is_read: boolean;
  read_at?: string | null;
  created_at?: string;
  updated_at?: string;
}
