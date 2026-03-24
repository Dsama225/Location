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
          booking_type: 'vtc' | 'navette'
          is_round_trip: boolean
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
          booking_type?: 'vtc' | 'navette'
          is_round_trip?: boolean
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
          booking_type?: 'vtc' | 'navette'
          is_round_trip?: boolean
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
      driver_reviews: {
        Row: {
          id: string
          booking_id: string
          driver_id: string
          user_id: string
          rating: number
          comment: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          booking_id: string
          driver_id: string
          user_id: string
          rating: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          booking_id?: string
          driver_id?: string
          user_id?: string
          rating?: number
          comment?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      drivers_available: {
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
          active_vtc_bookings: number | null
          active_shuttle_bookings: number | null
        }
      }
      vtc_bookings_with_driver: {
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
          base_price: number
          discount: number
          final_price: number
          status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled'
          created_at: string
          updated_at: string
          driver_name: string | null
          driver_phone: string | null
          driver_email: string | null
          driver_license_number: string | null
        }
      }
      shuttle_bookings_with_driver: {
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
          driver_name: string | null
          driver_phone: string | null
          driver_email: string | null
          driver_license_number: string | null
        }
      }
    }
    Functions: {
      calculate_shuttle_price: {
        Args: {
          p_shuttle_category: 'basic' | 'premium'
          p_passenger_count: number
          p_is_round_trip: boolean
        }
        Returns: {
          price_per_person: number
          base_price: number
          final_price: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
