import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { vehicleService, Vehicle } from '@/services/vehicleService';
import { bookingService } from '@/services/bookingService';
import { scaleHeight, scaleWidth, scaleFont } from '@/lib/responsive';
import { API_CONFIG } from '@/config/api';
import { useAuth } from '@/hooks/useAuth';
import VehicleGallery from '@/components/VehicleGallery';
import TabsTabBar from '@/components/TabsTabBar';
import { BlurView } from 'expo-blur';
import BookingConfirmationModal from '@/components/BookingConfirmationModal';
import { Booking } from '@/services/bookingService';

// Interface pour les données de l'Étape 1 (Location ou Navette)
interface VTCRentalStep1Data {
  departure_point: string;
  destination: string;
  rental_mode: 'period' | 'package';
  start_date: string;
  start_time: string;
  end_date?: string;
  end_time?: string;
  duration_hours?: number;
  package_id?: string;
  passengers?: number;
  discount_code?: string;
  booking_type?: 'vtc' | 'navette';
  round_trip?: boolean;
  fixed_price?: number;
  predefined_route_id?: string;
}

// Interface pour le résultat du calcul de prix
interface CalculatedPrice {
  base_price: number;
  package_price?: number;
  vehicle_daily_rate: number;
  duration_hours: number;
  number_of_days?: number;
  rules_applied?: Array<{
    rule_id: string;
    rule_name: string;
    type: string;
    adjustment: number;
    multiplier?: number;
  }>;
  discount_applied?: {
    code: string;
    discount_amount: number;
    discount_type: 'percentage' | 'fixed';
  };
  subtotal: number;
  total_discount: number;
  total: number;
  currency: string;
  breakdown: {
    base: number;
    rules_adjustments: number;
    discounts: number;
    total: number;
  };
  calculation_method: 'rental_daily_rate' | 'package';
  rental_category?: 'basic' | 'premium';
  vehicle_category?: string;
}

export default function VehicleDetailsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    vehicleId?: string;
    step1Data?: string;
  }>();
  const { user, isAuthenticated } = useAuth();

  // Parser les données de l'étape 1 depuis les paramètres
  const step1Data: VTCRentalStep1Data | null = params.step1Data 
    ? JSON.parse(decodeURIComponent(params.step1Data))
    : null;

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [calculatedPrice, setCalculatedPrice] = useState<CalculatedPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [calculatingPrice, setCalculatingPrice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [showConfirmationModal, setShowConfirmationModal] = useState(false);
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  // Fonction utilitaire pour extraire un nombre d'un prix (peut être un nombre ou un objet)
  function extractPrice(price: any): number {
    if (typeof price === 'number') {
      return price;
    }
    if (typeof price === 'object' && price !== null) {
      // Essayer différentes propriétés communes
      return price.total || price.final || price.base || price.subtotal || price.value || price.price || 0;
    }
    return Number(price || 0);
  }

  // Charger le véhicule au montage
  useEffect(() => {
    if (params.vehicleId && step1Data) {
      loadVehicle();
    } else {
      Alert.alert('Erreur', 'Données manquantes. Retour à la sélection.');
      router.back();
    }
  }, []);

  // Calculer automatiquement le prix quand le véhicule est chargé
  useEffect(() => {
    if (vehicle && step1Data) {
      calculatePrice();
    }
  }, [vehicle]);

  /**
   * Charge les détails du véhicule
   */
  async function loadVehicle() {
    if (!params.vehicleId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const vehicleData = await vehicleService.getById(params.vehicleId);
      setVehicle(vehicleData);
    } catch (err: any) {
      console.error('[VehicleDetails] Erreur lors du chargement du véhicule:', err);
      setError(err.message || 'Impossible de charger les détails du véhicule');
    } finally {
      setLoading(false);
    }
  }

  /**
   * Calcule le prix de la réservation
   */
  async function calculatePrice() {
    if (!step1Data || !vehicle) {
      setPriceError('Les informations sont manquantes');
      return;
    }
    
    setCalculatingPrice(true);
    setPriceError(null);
    
    try {
      const isNavette = step1Data.booking_type === 'navette';
      const roundTrip = !!step1Data.round_trip;

      // Navette avec tarif fixe (trajet prédéfini) : pas d'appel API
      if (isNavette && step1Data.fixed_price != null && step1Data.fixed_price > 0) {
        const base = step1Data.fixed_price;
        const total = roundTrip ? base * 2 : base;
        const calculatedPriceData: CalculatedPrice = {
          base_price: base,
          vehicle_daily_rate: 0,
          duration_hours: step1Data.duration_hours || 1,
          subtotal: total,
          total_discount: 0,
          total,
          currency: 'XOF',
          breakdown: { base, rules_adjustments: 0, discounts: 0, total },
          calculation_method: 'rental_daily_rate',
          vehicle_category: vehicle.category,
        };
        setCalculatedPrice(calculatedPriceData);
        setCalculatingPrice(false);
        return;
      }

      const apiBaseUrl = API_CONFIG.BASE_URL;
      let url: string;
      let requestBody: any;
      
      // Préparer la requête selon le mode de tarification
      if (step1Data.rental_mode === 'period') {
        // Mode tarification journalière - utiliser /api/pricing/calculate-rental
        if (!step1Data.duration_hours) {
          throw new Error('La durée est requise pour le mode tarification journalière');
        }
        
        if (!vehicle.category) {
          throw new Error('Le véhicule n\'a pas de catégorie configurée');
        }
        
        // Navette standard : 1 jour ; Location : durée réelle
        const durationHours = step1Data.duration_hours || 24;
        const numberOfDays = Math.max(1, Math.ceil(durationHours / 24));
        
        url = `${apiBaseUrl}/api/pricing/calculate-rental`;
        requestBody = {
          number_of_days: numberOfDays,
          start_date: step1Data.start_date,
          ...(isNavette
            ? { booking_type: 'navette', shuttle_category: vehicle.shuttle_category || 'basic' }
            : { vehicle_category: vehicle.category }
          ),
          ...(isNavette && { duration_hours: durationHours }),
        };
        
        if (step1Data.discount_code && typeof step1Data.discount_code === 'string') {
          requestBody.discount_code = step1Data.discount_code.trim().toUpperCase();
        }
      } else if (step1Data.rental_mode === 'package') {
        // Mode forfait - utiliser /api/pricing/calculate
        if (!step1Data.package_id) {
          throw new Error('Le forfait est requis pour le mode forfait');
        }
        
        const start_datetime = `${step1Data.start_date}T${step1Data.start_time}:00`;
        
        url = `${apiBaseUrl}/api/pricing/calculate`;
        requestBody = {
          package_id: step1Data.package_id,
          duration_hours: step1Data.duration_hours,
          start_datetime: start_datetime,
        };
        
        if (step1Data.passengers) {
          requestBody.passengers = step1Data.passengers;
        }
        
        if (step1Data.discount_code && typeof step1Data.discount_code === 'string') {
          requestBody.discount_code = step1Data.discount_code.trim().toUpperCase();
        }
      } else {
        throw new Error('Mode de tarification invalide');
      }
      
      if (__DEV__) {
        console.log('[VehicleDetails] Calcul du prix - URL:', url);
        console.log('[VehicleDetails] Request body:', JSON.stringify(requestBody, null, 2));
      }
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      });
      
      // Vérifier si la réponse est OK avant de parser le JSON
      if (!response.ok) {
        const errorText = await response.text();
        console.error('[VehicleDetails] Erreur HTTP:', response.status, response.statusText);
        console.error('[VehicleDetails] Réponse:', errorText);
        throw new Error(`Erreur HTTP ${response.status}: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      if (__DEV__) {
        console.log('[VehicleDetails] Réponse API:', JSON.stringify(result, null, 2));
      }
      
      if (!result.success) {
        // Gérer les erreurs spécifiques selon la documentation
        const errorCode = result.error?.code;
        const errorMessage = result.error?.message || result.error || 'Erreur lors du calcul du prix';
        
        switch (errorCode) {
          case 'VEHICLE_NOT_FOUND':
            throw new Error('Le véhicule sélectionné n\'existe plus');
          case 'NO_VEHICLE_CATEGORY':
            throw new Error('Le véhicule n\'a pas de catégorie configurée');
          case 'NO_RENTAL_DAILY_RATE':
            throw new Error('Aucun tarif journalier trouvé pour cette catégorie');
          case 'PACKAGE_NOT_FOUND':
            throw new Error('Le forfait sélectionné n\'existe plus ou est inactif');
          case 'INVALID_DISCOUNT_CODE':
            throw new Error('Le code promo saisi est invalide');
          case 'DISCOUNT_EXPIRED':
            throw new Error('Ce code promo a expiré');
          case 'DISCOUNT_LIMIT_REACHED':
            throw new Error('Ce code promo a atteint sa limite d\'utilisation');
          default:
            throw new Error(errorMessage);
        }
      }
      
      // Adapter le résultat au format CalculatedPrice selon le mode
      const apiData = result.data;
      let calculatedPriceData: CalculatedPrice;
      
      if (step1Data.rental_mode === 'period') {
        let total = apiData.total;
        let subtotal = apiData.subtotal;
        if (isNavette && roundTrip) {
          total = total * 2;
          subtotal = subtotal * 2;
        }
        // Adapter le format de calculate-rental au format CalculatedPrice
        calculatedPriceData = {
          base_price: apiData.base_price,
          vehicle_daily_rate: apiData.daily_rate,
          duration_hours: step1Data.duration_hours || 0,
          number_of_days: apiData.number_of_days,
          discount_applied: apiData.discount_applied,
          subtotal,
          total_discount: apiData.total_discount,
          total,
          currency: apiData.currency || 'XOF',
          breakdown: {
            base: apiData.breakdown?.base || apiData.base_price,
            rules_adjustments: 0,
            discounts: apiData.breakdown?.discounts || -apiData.total_discount,
            total,
          },
          calculation_method: 'rental_daily_rate',
          rental_category: apiData.rental_category,
          vehicle_category: vehicle.category,
        };
      } else {
        // Format pour package
        // Pour les forfaits, la durée peut venir de :
        // 1. apiData.duration_hours (durée effective utilisée - peut être null)
        // 2. Le forfait sélectionné dans step1Data (via package_id)
        // 3. step1Data.duration_hours (durée demandée par l'utilisateur - peut être 0 pour les forfaits)
        const packagePrice = apiData.package_price;
        let packageDurationHours = apiData.duration_hours;
        
        // Si apiData.duration_hours est null ou 0, essayer de récupérer depuis le forfait
        if (!packageDurationHours && step1Data.package_id) {
          // Charger les informations du forfait pour obtenir sa durée
          try {
            const { pricingService } = await import('@/services/pricingService');
            const packages = await pricingService.getPackages();
            const selectedPackage = packages.find(pkg => pkg.id === step1Data.package_id);
            if (selectedPackage) {
              packageDurationHours = selectedPackage.duration_hours;
            }
          } catch (error) {
            console.warn('[VehicleDetails] Impossible de charger la durée du forfait:', error);
          }
        }
        
        // Si toujours pas de durée, utiliser step1Data.duration_hours ou 0
        if (!packageDurationHours) {
          packageDurationHours = step1Data.duration_hours || 0;
        }
        
        calculatedPriceData = {
          base_price: apiData.base_price || 0,
          package_price: apiData.package_price,
          vehicle_daily_rate: 0,
          duration_hours: packageDurationHours,
          rules_applied: apiData.rules_applied,
          discount_applied: apiData.discount_applied,
          subtotal: apiData.subtotal,
          total_discount: apiData.total_discount,
          total: apiData.total,
          currency: apiData.currency || 'XOF',
          breakdown: apiData.breakdown || {
            base: apiData.base_price,
            rules_adjustments: 0,
            discounts: -apiData.total_discount,
            total: apiData.total,
          },
          calculation_method: 'package',
        };
      }
      
      // Sauvegarder le résultat
      setCalculatedPrice(calculatedPriceData);
      
    } catch (err: any) {
      console.error('[VehicleDetails] Erreur lors du calcul du prix:', err);
      
      // Messages d'erreur plus explicites
      if (err.message?.includes('Network request failed') || 
          err.message?.includes('Failed to fetch') ||
          err.message?.includes('NetworkError')) {
        setPriceError('Erreur de connexion. Vérifiez votre connexion internet et que le serveur backend est démarré.');
      } else if (err.message?.includes('HTTP')) {
        setPriceError(err.message);
      } else {
        setPriceError(err.message || 'Erreur lors du calcul du prix');
      }
      
      setCalculatedPrice(null);
    } finally {
      setCalculatingPrice(false);
    }
  }

  /**
   * Gère la confirmation de la réservation
   */
  async function handleConfirmBooking() {
    if (!vehicle || !calculatedPrice) {
      Alert.alert('Erreur', 'Veuillez attendre le calcul du prix');
      return;
    }

    // Vérifier que l'utilisateur est connecté
    if (!isAuthenticated || !user) {
      Alert.alert(
        'Connexion requise',
        'Vous devez être connecté pour effectuer une réservation.',
        [
          {
            text: 'Annuler',
            style: 'cancel',
          },
          {
            text: 'Se connecter',
            onPress: () => router.push('/auth/login'),
          },
        ]
      );
      return;
    }

    if (!step1Data) {
      Alert.alert('Erreur', 'Données de réservation manquantes');
      return;
    }
    
    setConfirming(true);
    
    try {
      // Préparer les données de réservation
      // Calculer end_date/end_time si absents (à partir de start + duration)
        const durationH = calculatedPrice.duration_hours ?? step1Data.duration_hours ?? 0;
        const [endDate, endTime] = (() => {
          if (step1Data.end_date && step1Data.end_time) return [step1Data.end_date, step1Data.end_time];
          if (durationH <= 0) return [step1Data.start_date, step1Data.start_time];
          const start = new Date(`${step1Data.start_date}T${step1Data.start_time}:00`);
          const end = new Date(start.getTime() + durationH * 60 * 60 * 1000);
          return [
            end.toISOString().slice(0, 10),
            end.toTimeString().slice(0, 5),
          ];
        })();
        const bookingParams = {
        vehicle_id: vehicle.id,
        departure_point: step1Data.departure_point,
        destination: step1Data.destination,
        start_date: step1Data.start_date,
        start_time: step1Data.start_time,
        end_date: endDate,
        end_time: endTime,
        duration_hours: calculatedPrice.duration_hours,
        rental_mode: step1Data.rental_mode,
        package_id: step1Data.package_id,
        passengers: step1Data.passengers || 1,
        discount_code: step1Data.discount_code,
        booking_type: step1Data.booking_type || 'vtc',
        is_round_trip: !!step1Data.round_trip,
        calculated_price: {
          base_price: calculatedPrice.base_price,
          subtotal: calculatedPrice.subtotal,
          total_discount: calculatedPrice.total_discount,
          total: calculatedPrice.total,
        },
      };

      // Créer la réservation via l'API
      const booking = await bookingService.create(bookingParams);

      // Enrichir la réservation avec les informations du véhicule pour l'affichage dans le modal
      const enrichedBooking: Booking = {
        ...booking,
        vehicles: vehicle ? {
          id: vehicle.id,
          make: vehicle.make,
          model: vehicle.model,
          year: vehicle.year,
          license_plate: vehicle.license_plate,
          photo_url: vehicle.photo_url,
          extra_photo_urls: vehicle.extra_photo_urls,
          category: vehicle.category,
        } : undefined,
      };

      // Stocker la réservation enrichie et afficher le modal de confirmation
      setCreatedBooking(enrichedBooking);
      setShowConfirmationModal(true);
    } catch (err: any) {
      console.error('[VehicleDetails] Erreur lors de la création de la réservation:', err);
      
      // Messages d'erreur plus explicites
      let errorMessage = 'Impossible de créer la réservation';
      if (err.message?.includes('connecté') || err.message?.includes('authentifié')) {
        errorMessage = 'Vous devez être connecté pour créer une réservation';
      } else if (err.message?.includes('Non authentifié')) {
        errorMessage = 'Votre session a expiré. Veuillez vous reconnecter.';
      } else if (err.message) {
        errorMessage = err.message;
      }

      Alert.alert('Erreur', errorMessage);
    } finally {
      setConfirming(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0D5D2E" />
          <Text style={styles.loadingText}>Chargement des détails...</Text>
        </View>
      </View>
    );
  }

  if (error || !vehicle) {
    return (
      <View style={styles.container}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={80} tint="light" style={styles.headerBlur}>
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => router.back()}
              >
                <ArrowLeft size={24} color="#030303" />
              </TouchableOpacity>
            </View>
          </BlurView>
        ) : (
          <View style={styles.headerAndroid}>
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.backButton}
                onPress={() => router.back()}
              >
                <ArrowLeft size={24} color="#030303" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error || 'Véhicule non trouvé'}</Text>
          <TouchableOpacity 
            style={styles.retryButton}
            onPress={loadVehicle}
          >
            <Text style={styles.retryButtonText}>Réessayer</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      {Platform.OS === 'ios' ? (
        <BlurView intensity={80} tint="light" style={styles.headerBlur}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color="#030303" />
            </TouchableOpacity>
            
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle} numberOfLines={1} ellipsizeMode="tail">
                {vehicle.make} {vehicle.model}
              </Text>
            </View>
          </View>
        </BlurView>
      ) : (
        <View style={styles.headerAndroid}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => router.back()}
            >
              <ArrowLeft size={24} color="#030303" />
            </TouchableOpacity>
            
            <View style={styles.headerTitleContainer}>
              <Text style={styles.headerTitle} numberOfLines={1} ellipsizeMode="tail">
                {vehicle.make} {vehicle.model}
              </Text>
            </View>
          </View>
        </View>
      )}

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled={true}
        keyboardShouldPersistTaps="handled"
      >
        {/* Galerie véhicule (photo_url + extra_photo_urls) */}
        <View style={styles.vehicleImageContainer}>
          <VehicleGallery vehicle={vehicle} height={scaleHeight(420)} />
        </View>

        {/* Informations du véhicule */}
        <View style={styles.vehicleInfoSection}>
          <Text style={styles.vehicleName}>{vehicle.make} {vehicle.model}</Text>
          <Text style={styles.vehicleYear}>{vehicle.year}</Text>
          <View style={[
            styles.categoryBadge,
            vehicle.category?.toLowerCase() === 'confort' && styles.categoryBadgeConfort
          ]}>
            <Text style={[
              styles.categoryText,
              vehicle.category?.toLowerCase() === 'confort' && styles.categoryTextConfort
            ]}>
              {vehicle.category}
            </Text>
          </View>
        </View>

        {/* Détails du véhicule */}
        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Couleur</Text>
            <Text style={styles.detailValue}>{vehicle.color}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Places</Text>
            <Text style={styles.detailValue}>{vehicle.capacity}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Plaque</Text>
            <Text style={styles.detailValue}>{vehicle.license_plate}</Text>
          </View>
        </View>

        {/* Bloc "Détail de votre réservation" */}
        <View style={styles.reservationDetailsSection}>
          <Text style={styles.reservationDetailsTitle}>Détail de votre réservation</Text>
          
          {calculatingPrice && (
            <View style={styles.calculatingContainer}>
              <ActivityIndicator size="small" color="#0D5D2E" />
              <Text style={styles.calculatingText}>Calcul du prix en cours...</Text>
            </View>
          )}

          {priceError && (
            <View style={styles.priceErrorContainer}>
              <Text style={styles.priceErrorText}>{priceError}</Text>
              <TouchableOpacity 
                style={styles.retryButton}
                onPress={calculatePrice}
              >
                <Text style={styles.retryButtonText}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          )}

          {calculatedPrice && !calculatingPrice && (
            <View style={styles.priceBreakdown}>
              {calculatedPrice.calculation_method === 'rental_daily_rate' && (
                <>
                  <View style={styles.priceLine}>
                    <Text style={styles.priceLabel}>Tarif journalier :</Text>
                    <Text style={styles.priceValue}>
                      {extractPrice(calculatedPrice.vehicle_daily_rate).toLocaleString()} {calculatedPrice.currency}/jour
                    </Text>
                  </View>
                  {calculatedPrice.number_of_days && (
                    <View style={styles.priceLine}>
                      <Text style={styles.priceLabel}>Durée :</Text>
                      <Text style={styles.priceValue}>
                        {calculatedPrice.duration_hours} heures ({calculatedPrice.number_of_days} jour{calculatedPrice.number_of_days > 1 ? 's' : ''})
                      </Text>
                    </View>
                  )}
                </>
              )}

              {calculatedPrice.calculation_method === 'package' && (
                <>
                  {(() => {
                    const packagePrice = calculatedPrice.package_price;
                    const packageName = typeof packagePrice === 'object' && packagePrice !== null && (packagePrice as any).name
                      ? (packagePrice as any).name
                      : null;
                    
                    return packageName && (
                      <View style={styles.priceLine}>
                        <Text style={styles.priceLabel}>Forfait :</Text>
                        <Text style={[styles.priceValue, styles.packageName]}>
                          {packageName}
                        </Text>
                      </View>
                    );
                  })()}
                  <View style={styles.priceLine}>
                    <Text style={styles.priceLabel}>Prix du forfait :</Text>
                    <Text style={styles.priceValue}>
                      {(() => {
                        // package_price peut être un objet avec id, name, code
                        // Le prix réel du forfait est dans base_price
                        const packagePrice = calculatedPrice.package_price;
                        if (typeof packagePrice === 'object' && packagePrice !== null) {
                          // Si c'est un objet, utiliser base_price qui contient le prix réel du forfait
                          return extractPrice(calculatedPrice.base_price).toLocaleString();
                        }
                        // Sinon, essayer d'extraire le prix de package_price
                        return extractPrice(packagePrice).toLocaleString();
                      })()} {calculatedPrice.currency}
                    </Text>
                  </View>
                  <View style={styles.priceLine}>
                    <Text style={styles.priceLabel}>Durée de location :</Text>
                    <Text style={styles.priceValue}>
                      {calculatedPrice.duration_hours}h
                      {calculatedPrice.duration_hours >= 24 
                        ? ` (${Math.floor(calculatedPrice.duration_hours / 24)} jour${Math.floor(calculatedPrice.duration_hours / 24) > 1 ? 's' : ''})`
                        : ''}
                    </Text>
                  </View>
                </>
              )}

              {/* Afficher la réduction groupe si appliquée */}
              {calculatedPrice.rules_applied && calculatedPrice.rules_applied.length > 0 && (
                <>
                  {calculatedPrice.rules_applied
                    .filter((rule: any) => rule.type === 'group_discount' && rule.adjustment < 0)
                    .map((rule: any, index: number) => (
                      <View key={index} style={styles.priceLine}>
                        <Text style={styles.priceLabel}>
                          Réduction groupe ({rule.rule_name}) :
                        </Text>
                        <Text style={[styles.priceValue, styles.priceNegative]}>
                          {extractPrice(Math.abs(rule.adjustment)).toLocaleString()} {calculatedPrice.currency}
                        </Text>
                      </View>
                    ))}
                </>
              )}

              {calculatedPrice.discount_applied && (
                <View style={styles.priceLine}>
                  <Text style={styles.priceLabel}>
                    Code promo ({calculatedPrice.discount_applied.code}) :
                  </Text>
                  <Text style={[styles.priceValue, styles.priceNegative]}>
                    -{extractPrice(calculatedPrice.discount_applied.discount_amount).toLocaleString()} {calculatedPrice.currency}
                  </Text>
                </View>
              )}

              <View style={[styles.priceLine, styles.subtotalLine]}>
                <Text style={styles.priceLabel}>Sous-total :</Text>
                <Text style={styles.priceValue}>
                  {extractPrice(calculatedPrice.subtotal).toLocaleString()} {calculatedPrice.currency}
                </Text>
              </View>

              {calculatedPrice.total_discount > 0 && (
                <View style={styles.priceLine}>
                  <Text style={styles.priceLabel}>Total réductions :</Text>
                  <Text style={[styles.priceValue, styles.priceNegative]}>
                    -{extractPrice(calculatedPrice.total_discount).toLocaleString()} {calculatedPrice.currency}
                  </Text>
                </View>
              )}

              <View style={[styles.priceLine, styles.totalLine]}>
                <Text style={[styles.priceLabel, styles.totalLabel]}>Total :</Text>
                <Text style={[styles.priceValue, styles.totalValue]}>
                  {extractPrice(calculatedPrice.total).toLocaleString()} {calculatedPrice.currency}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Bouton Confirmer la réservation - Fixé en bas */}
      {vehicle && calculatedPrice && !calculatingPrice && !priceError && !loading && (
        <View style={styles.confirmButtonContainer} pointerEvents="box-none">
          <TouchableOpacity
            style={[styles.confirmButton, confirming && styles.confirmButtonDisabled]}
            onPress={handleConfirmBooking}
            disabled={confirming}
            activeOpacity={0.8}
          >
            {confirming ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.confirmButtonText}>Confirmer la réservation</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* TabBar identique aux autres écrans */}
      <TabsTabBar />

      {/* Modal de confirmation de réservation */}
      <BookingConfirmationModal
        visible={showConfirmationModal}
        onClose={() => {
          setShowConfirmationModal(false);
          setCreatedBooking(null);
        }}
        booking={createdBooking}
        onViewBookings={() => {
          setShowConfirmationModal(false);
          setCreatedBooking(null);
          router.push('/(tabs)/bookings');
        }}
        onGoHome={() => {
          setShowConfirmationModal(false);
          setCreatedBooking(null);
          router.push('/(tabs)');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF', // Fond blanc opaque pour éviter la transparence
  },
  headerBlur: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: Platform.OS === 'ios' ? scaleHeight(50) : scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  headerAndroid: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  backButton: {
    padding: scaleWidth(8),
    marginRight: scaleWidth(8),
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#030303',
  },
  scrollView: {
    flex: 1,
  },
  scrollViewContent: {
    paddingBottom: scaleHeight(220), // Espace supplémentaire pour le bouton de confirmation et la TabBar
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scaleHeight(40),
  },
  loadingText: {
    marginTop: scaleHeight(12),
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: scaleHeight(40),
    paddingHorizontal: scaleWidth(20),
  },
  errorText: {
    fontSize: scaleFont(14),
    color: '#FF3B30',
    marginBottom: scaleHeight(16),
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: scaleWidth(24),
    paddingVertical: scaleHeight(12),
    backgroundColor: '#0D5D2E',
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: scaleFont(14),
    fontWeight: '600',
  },
  vehicleImageContainer: {
    width: '100%',
    marginBottom: scaleHeight(16),
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
  vehicleInfoSection: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  vehicleName: {
    fontSize: scaleFont(28),
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(4),
  },
  vehicleYear: {
    fontSize: scaleFont(16),
    color: '#8E8E93',
    marginBottom: scaleHeight(12),
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(6),
    backgroundColor: '#E3F2FD',
    borderRadius: 12,
    // Ombre douce (+30%)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.26,
    shadowRadius: 10,
    elevation: 5,
  },
  categoryBadgeConfort: {
    backgroundColor: '#0D5D2E',
  },
  categoryText: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#030303',
    textTransform: 'capitalize',
  },
  categoryTextConfort: {
    color: '#FFFFFF',
  },
  detailsSection: {
    paddingHorizontal: scaleWidth(20),
    paddingVertical: scaleHeight(16),
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: scaleHeight(8),
  },
  detailLabel: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  detailValue: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#030303',
  },
  reservationDetailsSection: {
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(24),
    paddingBottom: scaleHeight(200), // Espace pour le bouton de confirmation et la tabbar
  },
  reservationDetailsTitle: {
    fontSize: scaleFont(20),
    fontWeight: '700',
    color: '#030303',
    marginBottom: scaleHeight(20),
  },
  calculatingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scaleHeight(20),
    gap: scaleWidth(12),
  },
  calculatingText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  priceErrorContainer: {
    paddingVertical: scaleHeight(20),
    alignItems: 'center',
  },
  priceErrorText: {
    fontSize: scaleFont(14),
    color: '#FF3B30',
    marginBottom: scaleHeight(16),
    textAlign: 'center',
  },
  priceBreakdown: {
    gap: scaleHeight(12),
  },
  priceLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  priceLabel: {
    fontSize: scaleFont(14),
    color: '#030303',
  },
  priceValue: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#030303',
  },
  packageName: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    color: '#0D5D2E',
  },
  priceNegative: {
    color: '#FF3B30',
  },
  subtotalLine: {
    marginTop: scaleHeight(8),
    paddingTop: scaleHeight(8),
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  totalLine: {
    marginTop: scaleHeight(8),
    paddingTop: scaleHeight(8),
    borderTopWidth: 1,
    borderTopColor: '#E5E5E5',
  },
  totalLabel: {
    fontSize: scaleFont(18),
    fontWeight: '700',
  },
  totalValue: {
    fontSize: scaleFont(18),
    fontWeight: '700',
    color: '#0D5D2E',
  },
  confirmButtonContainer: {
    position: 'absolute',
    bottom: scaleHeight(90, 85, 95), // Au-dessus de la tabbar
    left: 0,
    right: 0,
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(16),
    paddingBottom: scaleHeight(16),
    zIndex: 100,
    pointerEvents: 'box-none', // Permet au scroll de passer à travers le conteneur
  },
  confirmButton: {
    backgroundColor: '#0D5D2E',
    borderRadius: 12,
    paddingVertical: scaleHeight(16),
    alignItems: 'center',
    justifyContent: 'center',
    // Ombre douce (+30%)
    shadowColor: '#0D5D2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.39,
    shadowRadius: 10,
    elevation: 8,
  },
  confirmButtonDisabled: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontSize: scaleFont(16),
    fontWeight: '700',
  },
});
