// Ce fichier doit correspondre à votre types/database.ts de l'application mobile
// Vous pouvez le copier depuis votre application ou le régénérer depuis Supabase

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string
          phone: string | null
          avatar_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name: string
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          phone?: string | null
          avatar_url?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      vehicles: {
        Row: {
          id: string
          make: string
          model: string
          year: number
          license_plate: string
          capacity: number
          vehicle_type: 'sedan' | 'suv' | 'van' | 'minibus'
          color: string
          photo_url: string | null
          hourly_rate: number
          category: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium'
          description: string | null
          is_available: boolean
          available_for_vtc: boolean
          available_for_shuttle: boolean
          shuttle_category: 'basic' | 'premium' | null
          energy_type: 'thermique' | 'electrique' | null
          created_at: string
        }
        Insert: {
          id?: string
          make: string
          model: string
          year: number
          license_plate: string
          capacity?: number
          vehicle_type: 'sedan' | 'suv' | 'van' | 'minibus'
          color: string
          photo_url?: string | null
          hourly_rate?: number
          category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium'
          description?: string | null
          is_available?: boolean
          available_for_vtc?: boolean
          available_for_shuttle?: boolean
          shuttle_category?: 'basic' | 'premium' | null
          energy_type?: 'thermique' | 'electrique' | null
          created_at?: string
        }
        Update: {
          id?: string
          make?: string
          model?: string
          year?: number
          license_plate?: string
          capacity?: number
          vehicle_type?: 'sedan' | 'suv' | 'van' | 'minibus'
          color?: string
          photo_url?: string | null
          hourly_rate?: number
          category?: 'economique' | 'standard' | 'confort' | 'luxe' | 'premium'
          description?: string | null
          is_available?: boolean
          available_for_vtc?: boolean
          available_for_shuttle?: boolean
          shuttle_category?: 'basic' | 'premium' | null
          energy_type?: 'thermique' | 'electrique' | null
          created_at?: string
        }
      }
      drivers: {
        Row: {
          id: string
          full_name: string
          phone: string
          email: string | null
          avatar_url: string | null
          license_number: string
          license_expiry_date: string | null
          years_of_experience: number
          is_active: boolean
          is_available: boolean
          authorized_vehicle_types: string[]
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          full_name: string
          phone: string
          email?: string | null
          avatar_url?: string | null
          license_number: string
          license_expiry_date?: string | null
          years_of_experience?: number
          is_active?: boolean
          is_available?: boolean
          authorized_vehicle_types?: string[]
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string
          phone?: string
          email?: string | null
          avatar_url?: string | null
          license_number?: string
          license_expiry_date?: string | null
          years_of_experience?: number
          is_active?: boolean
          is_available?: boolean
          authorized_vehicle_types?: string[]
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      vtc_bookings: {
        Row: {
          id: string
          user_id: string
          vehicle_id: string | null
          driver_id: string | null
          pickup_location: string
          pickup_lat: number
          pickup_lng: number
          dropoff_location: string | null
          dropoff_lat: number | null
          dropoff_lng: number | null
          booking_date: string
          duration_hours: number
          passenger_count: number
          transport_type: 'individual' | 'collective'
          rental_mode: 'period' | 'package' | null
          base_price: number
          discount: number
          final_price: number
          status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          vehicle_id?: string | null
          driver_id?: string | null
          pickup_location: string
          pickup_lat: number
          pickup_lng: number
          dropoff_location?: string | null
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          booking_date: string
          duration_hours: number
          passenger_count?: number
          transport_type: 'individual' | 'collective'
          rental_mode?: 'period' | 'package' | null
          base_price: number
          discount?: number
          final_price: number
          status?: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          vehicle_id?: string | null
          driver_id?: string | null
          pickup_location?: string
          pickup_lat?: number
          pickup_lng?: number
          dropoff_location?: string | null
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          booking_date?: string
          duration_hours?: number
          passenger_count?: number
          transport_type?: 'individual' | 'collective'
          rental_mode?: 'period' | 'package' | null
          base_price?: number
          discount?: number
          final_price?: number
          status?: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      shuttle_bookings: {
        Row: {
          id: string
          user_id: string
          vehicle_id: string | null
          driver_id: string | null
          pickup_zone_id: string | null
          dropoff_zone_id: string | null
          pickup_custom_location: string | null
          pickup_custom_lat: number | null
          pickup_custom_lng: number | null
          dropoff_custom_location: string | null
          dropoff_custom_lat: number | null
          dropoff_custom_lng: number | null
          booking_date: string
          passenger_count: number
          is_round_trip: boolean
          requested_shuttle_category: 'basic' | 'premium'
          price_per_person: number
          base_price: number
          final_price: number
          status: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          vehicle_id?: string | null
          driver_id?: string | null
          pickup_zone_id?: string | null
          dropoff_zone_id?: string | null
          pickup_custom_location?: string | null
          pickup_custom_lat?: number | null
          pickup_custom_lng?: number | null
          dropoff_custom_location?: string | null
          dropoff_custom_lat?: number | null
          dropoff_custom_lng?: number | null
          booking_date: string
          passenger_count: number
          is_round_trip?: boolean
          requested_shuttle_category: 'basic' | 'premium'
          price_per_person: number
          base_price: number
          final_price: number
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          vehicle_id?: string | null
          driver_id?: string | null
          pickup_zone_id?: string | null
          dropoff_zone_id?: string | null
          pickup_custom_location?: string | null
          pickup_custom_lat?: number | null
          pickup_custom_lng?: number | null
          dropoff_custom_location?: string | null
          dropoff_custom_lat?: number | null
          dropoff_custom_lng?: number | null
          booking_date?: string
          passenger_count?: number
          is_round_trip?: boolean
          requested_shuttle_category?: 'basic' | 'premium'
          price_per_person?: number
          base_price?: number
          final_price?: number
          status?: 'pending' | 'confirmed' | 'completed' | 'cancelled'
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      shuttle_zones: {
        Row: {
          id: string
          name: string
          description: string | null
          latitude: number | null
          longitude: number | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          latitude?: number | null
          longitude?: number | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          latitude?: number | null
          longitude?: number | null
          is_active?: boolean
          created_at?: string
        }
      }
      shuttle_routes: {
        Row: {
          id: string
          name: string
          departure_zone_id: string
          arrival_zone_id: string
          departure_point: string
          arrival_point: string
          fixed_price: number
          currency: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          departure_zone_id: string
          arrival_zone_id: string
          departure_point: string
          arrival_point: string
          fixed_price: number
          currency?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          departure_zone_id?: string
          arrival_zone_id?: string
          departure_point?: string
          arrival_point?: string
          fixed_price?: number
          currency?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      pricing_packages: {
        Row: {
          id: string
          name: string
          code: string
          duration_hours: number
          base_price: number
          extra_hour_price: number
          is_active: boolean
          display_order: number
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          code: string
          duration_hours: number
          base_price: number
          extra_hour_price: number
          is_active?: boolean
          display_order?: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          code?: string
          duration_hours?: number
          base_price?: number
          extra_hour_price?: number
          is_active?: boolean
          display_order?: number
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      pricing_rules: {
        Row: {
          id: string
          rule_type: 'group_discount' | 'time_period' | 'seasonal'
          name: string
          description: string | null
          min_passengers: number | null
          discount_percentage: number | null
          start_time: string | null
          end_time: string | null
          day_of_week: number[] | null
          multiplier: number | null
          start_date: string | null
          end_date: string | null
          is_active: boolean
          priority: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          rule_type: 'group_discount' | 'time_period' | 'seasonal'
          name: string
          description?: string | null
          min_passengers?: number | null
          discount_percentage?: number | null
          start_time?: string | null
          end_time?: string | null
          day_of_week?: number[] | null
          multiplier?: number | null
          start_date?: string | null
          end_date?: string | null
          is_active?: boolean
          priority?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          rule_type?: 'group_discount' | 'time_period' | 'seasonal'
          name?: string
          description?: string | null
          min_passengers?: number | null
          discount_percentage?: number | null
          start_time?: string | null
          end_time?: string | null
          day_of_week?: number[] | null
          multiplier?: number | null
          start_date?: string | null
          end_date?: string | null
          is_active?: boolean
          priority?: number
          created_at?: string
          updated_at?: string
        }
      }
      pricing_plans: {
        Row: {
          id: string
          name: string
          plan_type: 'vtc' | 'shuttle'
          hourly_rate: number
          daily_rate: number | null
          weekly_rate: number | null
          monthly_rate: number | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          plan_type: 'vtc' | 'shuttle'
          hourly_rate: number
          daily_rate?: number | null
          weekly_rate?: number | null
          monthly_rate?: number | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          plan_type?: 'vtc' | 'shuttle'
          hourly_rate?: number
          daily_rate?: number | null
          weekly_rate?: number | null
          monthly_rate?: number | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      pricing_discounts: {
        Row: {
          id: string
          code: string
          discount_type: 'percentage' | 'fixed'
          discount_value: number
          min_amount: number
          max_discount: number | null
          valid_from: string
          valid_until: string
          usage_limit: number | null
          usage_count: number
          is_active: boolean
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          code: string
          discount_type: 'percentage' | 'fixed'
          discount_value: number
          min_amount?: number
          max_discount?: number | null
          valid_from: string
          valid_until: string
          usage_limit?: number | null
          usage_count?: number
          is_active?: boolean
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          code?: string
          discount_type?: 'percentage' | 'fixed'
          discount_value?: number
          min_amount?: number
          max_discount?: number | null
          valid_from?: string
          valid_until?: string
          usage_limit?: number | null
          usage_count?: number
          is_active?: boolean
          description?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      shuttle_pricing: {
        Row: {
          id: string
          category: 'basic' | 'premium'
          base_price: number
          price_per_km: number | null
          price_per_minute: number | null
          min_price: number
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category: 'basic' | 'premium'
          base_price: number
          price_per_km?: number | null
          price_per_minute?: number | null
          min_price: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category?: 'basic' | 'premium'
          base_price?: number
          price_per_km?: number | null
          price_per_minute?: number | null
          min_price?: number
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      rental_daily_rates: {
        Row: {
          id: string
          category: 'basic' | 'premium'
          daily_rate: number
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          category: 'basic' | 'premium'
          daily_rate: number
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          category?: 'basic' | 'premium'
          daily_rate?: number
          description?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: 'vehicle_added' | 'booking_status_changed' | 'driver_assigned' | 'booking_confirmed' | 'booking_cancelled' | 'booking_completed' | 'general'
          title: string
          message: string
          metadata: Json
          booking_id: string | null
          vehicle_id: string | null
          is_read: boolean
          read_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: 'vehicle_added' | 'booking_status_changed' | 'driver_assigned' | 'booking_confirmed' | 'booking_cancelled' | 'booking_completed' | 'general'
          title: string
          message: string
          metadata?: Json
          booking_id?: string | null
          vehicle_id?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: 'vehicle_added' | 'booking_status_changed' | 'driver_assigned' | 'booking_confirmed' | 'booking_cancelled' | 'booking_completed' | 'general'
          title?: string
          message?: string
          metadata?: Json
          booking_id?: string | null
          vehicle_id?: string | null
          is_read?: boolean
          read_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

