import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  TextInput,
  Modal,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ArrowLeft, Calendar, Users, Tag } from 'lucide-react-native';
import Button from '@/components/Button';
import TabsTabBar from '@/components/TabsTabBar';
import { scaleHeight, scaleWidth, scaleFont, getTabBarBottomPadding } from '@/lib/responsive';
import { pricingService, PricingPackage } from '@/services/pricingService';

// Interface pour les données de l'Étape 1 - Location
interface VTCRentalStep1Data {
  departure_point: string;
  destination: string;
  departure_lat?: number; // Coordonnées exactes du point de départ
  departure_lng?: number;
  destination_lat?: number; // Coordonnées exactes de la destination
  destination_lng?: number;
  rental_mode: 'period' | 'package';
  start_date: string; // Format: YYYY-MM-DD
  start_time: string; // Format: HH:mm
  end_date?: string; // Format: YYYY-MM-DD (pour tarification journalière)
  end_time?: string; // Format: HH:mm (pour tarification journalière)
  duration_hours?: number; // Durée en heures (pour tarification journalière)
  package_id?: string;
  passengers?: number;
  discount_code?: string;
}

export default function RentalFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    departure?: string;
    destination?: string;
    departureLat?: string;
    departureLng?: string;
    destinationLat?: string;
    destinationLng?: string;
  }>();

  // Initialiser avec les données de départ et destination depuis l'accueil (adresses + coordonnées exactes)
  const [departureAddress] = useState(params.departure || '');
  const [destinationAddress] = useState(params.destination || '');
  const departureCoords = (() => {
    const lat = params.departureLat != null ? parseFloat(params.departureLat) : NaN;
    const lng = params.departureLng != null ? parseFloat(params.departureLng) : NaN;
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  })();
  const destinationCoords = (() => {
    const lat = params.destinationLat != null ? parseFloat(params.destinationLat) : NaN;
    const lng = params.destinationLng != null ? parseFloat(params.destinationLng) : NaN;
    return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
  })();

  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [passengers, setPassengers] = useState(1);
  
  // États spécifiques à la location
  const [rentalMode, setRentalMode] = useState<'period' | 'package'>('period');
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [packages, setPackages] = useState<PricingPackage[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [packagesError, setPackagesError] = useState<string | null>(null);
  const [discountCode, setDiscountCode] = useState('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);

  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);

  // Charger les forfaits quand le mode est 'package'
  useEffect(() => {
    if (rentalMode === 'package') {
      loadPackages();
    }
  }, [rentalMode]);

  // Fonction pour charger les forfaits
  const loadPackages = async () => {
    setLoadingPackages(true);
    setPackagesError(null);
    try {
      const packagesData = await pricingService.getPackages();
      setPackages(packagesData);
    } catch (error: any) {
      const isOffline = error?.code === 'TIMEOUT_ERROR' || error?.code === 'NETWORK_ERROR' ||
        error?.message?.includes('timeout') || error?.message?.includes('trop de temps') ||
        error?.message?.includes('Network') || error?.message?.includes('connexion');
      setPackages([]);
      if (isOffline) {
        setPackagesError('Serveur indisponible. Utilisez le mode « À la durée » ou réessayez plus tard.');
        if (__DEV__) {
          console.warn('[RentalForm] Forfaits non chargés (backend indisponible):', error?.message);
        }
      } else {
        console.error('Erreur lors du chargement des forfaits:', error);
        setPackagesError(error?.message || 'Impossible de charger les forfaits.');
        Alert.alert(
          'Erreur de chargement',
          error?.message || 'Impossible de charger les forfaits disponibles.',
          [{ text: 'OK', style: 'cancel' }]
        );
      }
    } finally {
      setLoadingPackages(false);
    }
  };

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (selectedDate && event.type !== 'dismissed') {
        setDate(selectedDate);
        // Ouvrir automatiquement le time picker après la sélection de la date
        setTimeout(() => {
          setShowTimePicker(true);
        }, 300);
      }
    } else {
      // Pour iOS, onChange est appelé à chaque changement dans le spinner
      if (selectedDate) {
        setDate(selectedDate);
      }
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
      if (selectedTime && event.type !== 'dismissed') {
        const newDate = new Date(date);
        newDate.setHours(selectedTime.getHours());
        newDate.setMinutes(selectedTime.getMinutes());
        setDate(newDate);
      }
    } else {
      // Pour iOS, onChange est appelé à chaque changement dans le spinner
      if (selectedTime) {
        const newDate = new Date(date);
        newDate.setHours(selectedTime.getHours());
        newDate.setMinutes(selectedTime.getMinutes());
        setDate(newDate);
      }
    }
  };

  const handleEndDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndDatePicker(false);
      if (selectedDate && event.type !== 'dismissed') {
        if (endDate) {
          const newEndDate = new Date(selectedDate);
          newEndDate.setHours(endDate.getHours());
          newEndDate.setMinutes(endDate.getMinutes());
          setEndDate(newEndDate);
        } else {
          const newEndDate = new Date(selectedDate);
          newEndDate.setHours(date.getHours());
          newEndDate.setMinutes(date.getMinutes());
          setEndDate(newEndDate);
        }
        // Ouvrir automatiquement le time picker après la sélection de la date
        setTimeout(() => {
          setShowEndTimePicker(true);
        }, 300);
      }
    } else {
      if (selectedDate) {
        if (endDate) {
          const newEndDate = new Date(selectedDate);
          newEndDate.setHours(endDate.getHours());
          newEndDate.setMinutes(endDate.getMinutes());
          setEndDate(newEndDate);
        } else {
          const newEndDate = new Date(selectedDate);
          newEndDate.setHours(date.getHours());
          newEndDate.setMinutes(date.getMinutes());
          setEndDate(newEndDate);
        }
      }
    }
  };

  const handleEndTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndTimePicker(false);
      if (selectedTime && event.type !== 'dismissed') {
        if (endDate) {
          const newEndDate = new Date(endDate);
          newEndDate.setHours(selectedTime.getHours());
          newEndDate.setMinutes(selectedTime.getMinutes());
          setEndDate(newEndDate);
        } else {
          const newEndDate = new Date(date);
          newEndDate.setHours(selectedTime.getHours());
          newEndDate.setMinutes(selectedTime.getMinutes());
          newEndDate.setDate(newEndDate.getDate() + 1);
          setEndDate(newEndDate);
        }
      }
    } else {
      if (selectedTime) {
        if (endDate) {
          const newEndDate = new Date(endDate);
          newEndDate.setHours(selectedTime.getHours());
          newEndDate.setMinutes(selectedTime.getMinutes());
          setEndDate(newEndDate);
        } else {
          const newEndDate = new Date(date);
          newEndDate.setHours(selectedTime.getHours());
          newEndDate.setMinutes(selectedTime.getMinutes());
          newEndDate.setDate(newEndDate.getDate() + 1);
          setEndDate(newEndDate);
        }
      }
    }
  };

  const formatEndDateTime = () => {
    if (!endDate) return 'Sélectionner la date et l\'heure de retour';
    const dateStr = endDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeStr = endDate.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${dateStr} à ${timeStr}`;
  };

  // Calculer la durée en jours à partir des dates
  const calculateDurationDays = (): number | null => {
    if (!endDate) return null;
    const startDateTime = new Date(date);
    const endDateTime = new Date(endDate);
    const diffTime = endDateTime.getTime() - startDateTime.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : null;
  };

  const formatDateTime = () => {
    const dateStr = date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
    const timeStr = date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
    return `${dateStr} à ${timeStr}`;
  };

  // Validation de l'Étape 1 pour la location
  const validateLocationStep1 = (): { valid: boolean; errors: string[] } => {
    const errors: string[] = [];
    
    // Validation itinéraire (obligatoire)
    if (!departureAddress || departureAddress.trim() === '') {
      errors.push('Veuillez saisir un point de départ');
    }
    
    if (!destinationAddress || destinationAddress.trim() === '') {
      errors.push('Veuillez saisir une destination');
    }
    
    // Validation type de service
    if (!rentalMode || !['period', 'package'].includes(rentalMode)) {
      errors.push('Veuillez sélectionner un type de service');
    }
    
    // Validation période
    if (!date) {
      errors.push('Veuillez sélectionner une date de début');
    }
    
    // Validation selon le mode
    if (rentalMode === 'period') {
      if (!endDate) {
        errors.push('Veuillez sélectionner une date de retour');
      } else {
        const startDateTime = new Date(date);
        const endDateTime = new Date(endDate);
        
        if (endDateTime <= startDateTime) {
          errors.push('La date et l\'heure de retour doivent être après la date et l\'heure de départ');
        } else {
          const durationDays = calculateDurationDays();
          if (durationDays === null || durationDays < 1) {
            errors.push('La durée minimale est de 1 jour');
          } else if (durationDays > 30) {
            errors.push('La durée maximale est de 30 jours');
          }
        }
      }
    } else if (rentalMode === 'package') {
      if (!selectedPackageId) {
        errors.push('Veuillez sélectionner un forfait');
      }
    }
    
    // Validation date/heure (ne pas permettre les dates passées)
    const startDateTime = new Date(date);
    const now = new Date();
    if (startDateTime < now) {
      errors.push('La date et l\'heure de début doivent être dans le futur');
    }
    
    // Validation nombre de passagers (optionnel mais doit être positif si renseigné)
    if (passengers !== undefined && passengers < 1) {
      errors.push('Le nombre de passagers doit être au moins 1');
    }
    
    // Validation code promo (format basique)
    if (discountCode && discountCode.trim() !== '') {
      if (discountCode.trim().length < 3) {
        errors.push('Le code promo doit contenir au moins 3 caractères');
      }
    }
    
    return {
      valid: errors.length === 0,
      errors
    };
  };

  const handleContinue = () => {
    // Validation spécifique pour la location
    const validation = validateLocationStep1();
    if (!validation.valid) {
      setValidationErrors(validation.errors);
      Alert.alert('Erreurs de validation', validation.errors.join('\n'));
      return;
    }
    setValidationErrors([]);
    
    // Construire les données de l'Étape 1 (avec coordonnées exactes si fournies)
    const step1Data: VTCRentalStep1Data = {
      departure_point: departureAddress,
      destination: destinationAddress,
      ...(departureCoords && { departure_lat: departureCoords.lat, departure_lng: departureCoords.lng }),
      ...(destinationCoords && { destination_lat: destinationCoords.lat, destination_lng: destinationCoords.lng }),
      rental_mode: rentalMode,
      start_date: date.toISOString().split('T')[0],
      start_time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`,
      passengers: passengers,
      discount_code: discountCode.trim() || undefined,
    };
    
    if (rentalMode === 'period') {
      if (endDate) {
        step1Data.end_date = endDate.toISOString().split('T')[0];
        step1Data.end_time = `${endDate.getHours().toString().padStart(2, '0')}:${endDate.getMinutes().toString().padStart(2, '0')}`;
      }
    } else {
      step1Data.package_id = selectedPackageId;
    }
    
    // Calculer la durée en heures si mode period
    if (rentalMode === 'period' && endDate) {
      const startDateTime = new Date(date);
      const endDateTime = new Date(endDate);
      const diffTime = endDateTime.getTime() - startDateTime.getTime();
      const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
      step1Data.duration_hours = diffHours;
    }
    
    // Naviguer vers l'écran de sélection de véhicules
    const step1DataString = encodeURIComponent(JSON.stringify(step1Data));
    router.push(`/vehicle-selection?step1Data=${step1DataString}` as any);
  };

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
            <Text style={styles.headerTitle}>Formulaire de location</Text>
            <View style={styles.headerSpacer} />
          </View>
        </BlurView>
      ) : (
        <View style={styles.header}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color="#030303" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Formulaire de location</Text>
          <View style={styles.headerSpacer} />
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.formWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}>
        <ScrollView
          style={styles.formScrollView}
          contentContainerStyle={[styles.formContent, { paddingBottom: tabBarBottomPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          
          {/* Affichage des points de départ et destination (en lecture seule) */}
          {Platform.OS === 'ios' ? (
            <BlurView intensity={60} tint="light" style={styles.readOnlySectionBlur}>
              <View style={styles.readOnlySection}>
                <View style={styles.readOnlyItem}>
                  <Text style={styles.readOnlyLabel}>Point de départ</Text>
                  <Text style={styles.readOnlyValue}>{departureAddress || 'Non renseigné'}</Text>
                </View>
                <View style={styles.readOnlyItem}>
                  <Text style={styles.readOnlyLabel}>Destination</Text>
                  <Text style={styles.readOnlyValue}>{destinationAddress || 'Non renseigné'}</Text>
                </View>
              </View>
            </BlurView>
          ) : (
            <View style={styles.readOnlySection}>
              <View style={styles.readOnlyItem}>
                <Text style={styles.readOnlyLabel}>Point de départ</Text>
                <Text style={styles.readOnlyValue}>{departureAddress || 'Non renseigné'}</Text>
              </View>
              <View style={styles.readOnlyItem}>
                <Text style={styles.readOnlyLabel}>Destination</Text>
                <Text style={styles.readOnlyValue}>{destinationAddress || 'Non renseigné'}</Text>
              </View>
            </View>
          )}

          {/* Date et heure de départ */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Date & Heure de départ *</Text>
            <TouchableOpacity
              style={styles.dateTimeButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}>
              <Calendar size={20} color="#0D5D2E" />
              <Text style={styles.dateTimeText}>{formatDateTime()}</Text>
            </TouchableOpacity>
          </View>

          {/* Type de service (period/package) */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Type de service *</Text>
            <View style={styles.rentalModeContainer}>
              {Platform.OS === 'ios' ? (
                <>
                  <BlurView intensity={60} tint="light" style={[
                    styles.rentalModeButtonBlur,
                    rentalMode === 'period' && styles.rentalModeButtonActiveBlur,
                  ]}>
                    <TouchableOpacity
                      style={styles.rentalModeButtonTouchable}
                      onPress={() => {
                        setRentalMode('period');
                        setSelectedPackageId('');
                        setEndDate(null);
                      }}
                      activeOpacity={0.7}>
                      <Text
                        style={[
                          styles.rentalModeText,
                          rentalMode === 'period' && styles.rentalModeTextActive,
                        ]}>
                        Tarification journalière
                      </Text>
                      <Text style={styles.rentalModeSubtext}>
                        Tarif calculé selon le nombre de jours et la catégorie du véhicule (basic/premium)
                      </Text>
                    </TouchableOpacity>
                  </BlurView>
                  
                  <BlurView intensity={60} tint="light" style={[
                    styles.rentalModeButtonBlur,
                    rentalMode === 'package' && styles.rentalModeButtonActiveBlur,
                  ]}>
                    <TouchableOpacity
                      style={styles.rentalModeButtonTouchable}
                      onPress={() => {
                        setRentalMode('package');
                        setEndDate(null);
                      }}
                      activeOpacity={0.7}>
                      <Text
                        style={[
                          styles.rentalModeText,
                          rentalMode === 'package' && styles.rentalModeTextActive,
                        ]}>
                        Forfait
                      </Text>
                      <Text style={styles.rentalModeSubtext}>
                        Forfaits prédéfinis (demi-journée, journée, etc.)
                      </Text>
                    </TouchableOpacity>
                  </BlurView>
                </>
              ) : (
                <>
                  <TouchableOpacity
                    style={[
                      styles.rentalModeButton,
                      rentalMode === 'period' && styles.rentalModeButtonActive,
                    ]}
                    onPress={() => {
                      setRentalMode('period');
                      setSelectedPackageId('');
                      setEndDate(null);
                    }}
                    activeOpacity={0.7}>
                    <Text
                      style={[
                        styles.rentalModeText,
                        rentalMode === 'period' && styles.rentalModeTextActive,
                      ]}>
                      Tarification journalière
                    </Text>
                    <Text style={styles.rentalModeSubtext}>
                      Tarif calculé selon le nombre de jours et la catégorie du véhicule (basic/premium)
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={[
                      styles.rentalModeButton,
                      rentalMode === 'package' && styles.rentalModeButtonActive,
                    ]}
                    onPress={() => {
                      setRentalMode('package');
                      setEndDate(null);
                    }}
                    activeOpacity={0.7}>
                    <Text
                      style={[
                        styles.rentalModeText,
                        rentalMode === 'package' && styles.rentalModeTextActive,
                      ]}>
                      Forfait
                    </Text>
                    <Text style={styles.rentalModeSubtext}>
                      Forfaits prédéfinis (demi-journée, journée, etc.)
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>

          {/* Section spécifique à la location : Durée ou Forfait */}
          <View style={styles.inputSection}>
            {rentalMode === 'period' ? (
              <>
                <Text style={styles.label}>Date & Heure de retour *</Text>
                <TouchableOpacity
                  style={styles.dateTimeButton}
                  onPress={() => setShowEndDatePicker(true)}
                  activeOpacity={0.7}>
                  <Calendar size={20} color="#0D5D2E" />
                  <Text style={styles.dateTimeText}>{formatEndDateTime()}</Text>
                </TouchableOpacity>
                {endDate && (
                  <Text style={styles.helperText}>
                    Durée : {calculateDurationDays()} jour{calculateDurationDays() && calculateDurationDays()! > 1 ? 's' : ''}. Le prix sera calculé selon la catégorie du véhicule sélectionné (basic ou premium).
                  </Text>
                )}
                {!endDate && (
                  <Text style={styles.helperText}>
                    Durée minimale : 1 jour, maximale : 30 jours. Le prix sera calculé selon la catégorie du véhicule sélectionné (basic ou premium).
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text style={styles.label}>Forfait *</Text>
                {loadingPackages ? (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="small" color="#0D5D2E" />
                    <Text style={styles.loadingText}>Chargement des forfaits...</Text>
                  </View>
                ) : (
                  <View style={styles.packageContainer}>
                    {packagesError ? (
                      <View style={styles.packagesErrorContainer}>
                        <Text style={styles.packagesErrorText}>{packagesError}</Text>
                        <TouchableOpacity style={styles.packagesRetryButton} onPress={() => loadPackages()}>
                          <Text style={styles.packagesRetryButtonText}>Réessayer</Text>
                        </TouchableOpacity>
                      </View>
                    ) : packages.length === 0 ? (
                      <Text style={styles.helperText}>Aucun forfait disponible</Text>
                    ) : (
                      <View style={styles.packageGrid}>
                        {packages.slice(0, 4).map((pkg) => (
                          Platform.OS === 'ios' ? (
                            <View
                              key={pkg.id}
                              style={[
                                styles.packageCardBlurWrapper,
                                selectedPackageId === pkg.id && styles.packageCardActiveBlur,
                              ]}>
                              <BlurView
                                intensity={60}
                                tint="light"
                                style={[
                                  styles.packageCardBlur,
                                  selectedPackageId === pkg.id && { backgroundColor: '#0D5D2E' },
                                ]}>
                                <TouchableOpacity
                                  style={styles.packageCardTouchable}
                                  onPress={() => setSelectedPackageId(pkg.id)}
                                  activeOpacity={0.7}>
                                  <View style={styles.packageCardContent}>
                                    <View style={styles.packageCardHeader}>
                                      <Text
                                        style={[
                                          styles.packageCardName,
                                          selectedPackageId === pkg.id && styles.packageCardNameActive,
                                        ]}>
                                        {pkg.name}
                                      </Text>
                                      {selectedPackageId === pkg.id && (
                                        <View style={styles.packageCardBadge}>
                                          <Text style={styles.packageCardBadgeText}>✓</Text>
                                        </View>
                                      )}
                                    </View>
                                    <View style={styles.packageCardPriceContainer}>
                                      <Text
                                        style={[
                                          styles.packageCardPrice,
                                          selectedPackageId === pkg.id && styles.packageCardPriceActive,
                                        ]}>
                                        {pkg.base_price.toLocaleString()}
                                      </Text>
                                      <Text
                                        style={[
                                          styles.packageCardCurrency,
                                          selectedPackageId === pkg.id && styles.packageCardCurrencyActive,
                                        ]}>
                                        XOF
                                      </Text>
                                    </View>
                                    <View style={styles.packageCardDuration}>
                                      <Text
                                        style={[
                                          styles.packageCardDurationText,
                                          selectedPackageId === pkg.id && styles.packageCardDurationTextActive,
                                        ]}>
                                        {pkg.duration_hours}h
                                      </Text>
                                    </View>
                                    {pkg.description && (
                                      <Text
                                        style={[
                                          styles.packageCardDescription,
                                          selectedPackageId === pkg.id && styles.packageCardDescriptionActive,
                                        ]}
                                        numberOfLines={2}>
                                        {pkg.description}
                                      </Text>
                                    )}
                                  </View>
                                </TouchableOpacity>
                              </BlurView>
                            </View>
                          ) : (
                            <TouchableOpacity
                              key={pkg.id}
                              style={[
                                styles.packageCard,
                                selectedPackageId === pkg.id && styles.packageCardActive,
                              ]}
                              onPress={() => setSelectedPackageId(pkg.id)}
                              activeOpacity={0.7}>
                              <View style={styles.packageCardContent}>
                                <View style={styles.packageCardHeader}>
                                  <Text
                                    style={[
                                      styles.packageCardName,
                                      selectedPackageId === pkg.id && styles.packageCardNameActive,
                                    ]}>
                                    {pkg.name}
                                  </Text>
                                  {selectedPackageId === pkg.id && (
                                    <View style={styles.packageCardBadge}>
                                      <Text style={styles.packageCardBadgeText}>✓</Text>
                                    </View>
                                  )}
                                </View>
                                <View style={styles.packageCardPriceContainer}>
                                  <Text
                                    style={[
                                      styles.packageCardPrice,
                                      selectedPackageId === pkg.id && styles.packageCardPriceActive,
                                    ]}>
                                    {pkg.base_price.toLocaleString()}
                                  </Text>
                                  <Text
                                    style={[
                                      styles.packageCardCurrency,
                                      selectedPackageId === pkg.id && styles.packageCardCurrencyActive,
                                    ]}>
                                    XOF
                                  </Text>
                                </View>
                                <View style={styles.packageCardDuration}>
                                  <Text
                                    style={[
                                      styles.packageCardDurationText,
                                      selectedPackageId === pkg.id && styles.packageCardDurationTextActive,
                                    ]}>
                                    {pkg.duration_hours}h
                                  </Text>
                                </View>
                                {pkg.description && (
                                  <Text
                                    style={[
                                      styles.packageCardDescription,
                                      selectedPackageId === pkg.id && styles.packageCardDescriptionActive,
                                    ]}
                                    numberOfLines={2}>
                                    {pkg.description}
                                  </Text>
                                )}
                              </View>
                            </TouchableOpacity>
                          )
                        ))}
                      </View>
                    )}
                  </View>
                )}
              </>
            )}
          </View>

          {/* Nombre de passagers */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Nombre de passagers</Text>
            <View style={styles.passengersContainer}>
              <TouchableOpacity
                style={styles.passengerButton}
                onPress={() => setPassengers(Math.max(1, passengers - 1))}
                activeOpacity={0.7}>
                <Text style={styles.passengerButtonText}>-</Text>
              </TouchableOpacity>
              <View style={styles.passengerCount}>
                <Users size={20} color="#0D5D2E" />
                <Text style={styles.passengerCountText}>{passengers}</Text>
              </View>
              <TouchableOpacity
                style={styles.passengerButton}
                onPress={() => setPassengers(passengers + 1)}
                activeOpacity={0.7}>
                <Text style={styles.passengerButtonText}>+</Text>
              </TouchableOpacity>
            </View>
            {passengers > 1 && (
              <View style={styles.discountInfoContainer}>
                <Text style={styles.discountInfoText}>
                  Réduction groupe appliquée pour {passengers} passager{passengers > 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>

          {/* Code promo */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Code promo (optionnel)</Text>
            <View style={styles.discountCodeRow}>
              <Tag size={20} color="#0D5D2E" />
              <TextInput
                style={styles.discountCodeInput}
                value={discountCode}
                onChangeText={(text) => setDiscountCode(text.toUpperCase())}
                placeholder="Ex: WELCOME10"
                placeholderTextColor="#8E8E93"
                autoCapitalize="characters"
              />
            </View>
            <Text style={styles.helperText}>
              Entrez un code promo si vous en avez un
            </Text>
          </View>

          {/* Affichage des erreurs de validation */}
          {validationErrors.length > 0 && (
            <View style={styles.errorsContainer}>
              <Text style={styles.errorsTitle}>Veuillez corriger les erreurs suivantes :</Text>
              {validationErrors.map((error, index) => (
                <Text key={index} style={styles.errorText}>
                  • {error}
                </Text>
              ))}
            </View>
          )}

          {/* Bouton d'action */}
          <View style={styles.actionsContainer}>
            <Button
              title="Continuer vers la sélection"
              onPress={handleContinue}
              variant="primary"
              fullWidth
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Date Picker (Android) */}
      {Platform.OS === 'android' && showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}

      {/* Time Picker (Android) */}
      {Platform.OS === 'android' && showTimePicker && (
        <DateTimePicker
          value={date}
          mode="time"
          display="default"
          onChange={handleTimeChange}
        />
      )}

      {/* Date/Time Picker iOS */}
      <Modal
        visible={Platform.OS === 'ios' && (showDatePicker || showTimePicker)}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowDatePicker(false);
          setShowTimePicker(false);
        }}>
        <View style={styles.iosPickerModal}>
          <TouchableOpacity
            style={styles.iosPickerBackdrop}
            activeOpacity={1}
            onPress={() => {
              setShowDatePicker(false);
              setShowTimePicker(false);
            }}
          />
          <BlurView intensity={80} tint="light" style={styles.iosPickerContainerBlur}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity
                  onPress={() => {
                    setShowDatePicker(false);
                    setShowTimePicker(false);
                  }}>
                  <Text style={styles.iosPickerCancel}>Annuler</Text>
                </TouchableOpacity>
                <Text style={styles.iosPickerTitle}>
                  {showDatePicker ? 'Sélectionner la date' : 'Sélectionner l\'heure'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    if (showDatePicker) {
                      setShowDatePicker(false);
                      setShowTimePicker(true);
                    } else {
                      setShowTimePicker(false);
                    }
                  }}>
                  <Text style={styles.iosPickerDone}>
                    {showDatePicker ? 'Suivant' : 'Terminer'}
                  </Text>
                </TouchableOpacity>
              </View>
              {showDatePicker && (
                <View style={styles.pickerWrapper}>
                  <DateTimePicker
                    value={date}
                    mode="date"
                    display="spinner"
                    onChange={handleDateChange}
                    minimumDate={new Date()}
                    textColor="#030303"
                    accentColor="#0D5D2E"
                    themeVariant="light"
                  />
                </View>
              )}
              {showTimePicker && (
                <View style={styles.pickerWrapper}>
                  <DateTimePicker
                    value={date}
                    mode="time"
                    display="spinner"
                    onChange={handleTimeChange}
                    textColor="#030303"
                    accentColor="#0D5D2E"
                    themeVariant="light"
                  />
                </View>
              )}
            </View>
          </BlurView>
        </View>
      </Modal>

      {/* Date Picker pour date de retour (Android) */}
      {Platform.OS === 'android' && showEndDatePicker && (
        <DateTimePicker
          value={endDate || date}
          mode="date"
          display="default"
          onChange={handleEndDateChange}
          minimumDate={date}
        />
      )}

      {/* Time Picker pour heure de retour (Android) */}
      {Platform.OS === 'android' && showEndTimePicker && (
        <DateTimePicker
          value={endDate || date}
          mode="time"
          display="default"
          onChange={handleEndTimeChange}
        />
      )}

      {/* Date/Time Picker iOS pour date de retour */}
      <Modal
        visible={Platform.OS === 'ios' && (showEndDatePicker || showEndTimePicker)}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          setShowEndDatePicker(false);
          setShowEndTimePicker(false);
        }}>
        <View style={styles.iosPickerModal}>
          <TouchableOpacity
            style={styles.iosPickerBackdrop}
            activeOpacity={1}
            onPress={() => {
              setShowEndDatePicker(false);
              setShowEndTimePicker(false);
            }}
          />
          <BlurView intensity={80} tint="light" style={styles.iosPickerContainerBlur}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity
                  onPress={() => {
                    setShowEndDatePicker(false);
                    setShowEndTimePicker(false);
                  }}>
                  <Text style={styles.iosPickerCancel}>Annuler</Text>
                </TouchableOpacity>
                <Text style={styles.iosPickerTitle}>
                  {showEndDatePicker ? 'Sélectionner la date de retour' : 'Sélectionner l\'heure de retour'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    if (showEndDatePicker) {
                      setShowEndDatePicker(false);
                      setShowEndTimePicker(true);
                    } else {
                      setShowEndTimePicker(false);
                    }
                  }}>
                  <Text style={styles.iosPickerDone}>
                    {showEndDatePicker ? 'Suivant' : 'Terminer'}
                  </Text>
                </TouchableOpacity>
              </View>
              {showEndDatePicker && (
                <View style={styles.pickerWrapper}>
                  <DateTimePicker
                    value={endDate || date}
                    mode="date"
                    display="spinner"
                    onChange={handleEndDateChange}
                    minimumDate={date}
                    textColor="#030303"
                    accentColor="#0D5D2E"
                    themeVariant="light"
                  />
                </View>
              )}
              {showEndTimePicker && (
                <View style={styles.pickerWrapper}>
                  <DateTimePicker
                    value={endDate || date}
                    mode="time"
                    display="spinner"
                    onChange={handleEndTimeChange}
                    textColor="#030303"
                    accentColor="#0D5D2E"
                    themeVariant="light"
                  />
                </View>
              )}
            </View>
          </BlurView>
        </View>
      </Modal>

      <TabsTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  headerBlur: {
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingHorizontal: scaleWidth(20),
    paddingTop: Platform.OS === 'ios' ? scaleHeight(50) : scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  headerAndroid: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingHorizontal: scaleWidth(20),
    paddingTop: scaleHeight(20),
    paddingBottom: scaleHeight(16),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  backButton: {
    padding: scaleWidth(8),
  },
  headerTitle: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#030303',
  },
  headerSpacer: {
    width: scaleWidth(40),
  },
  formWrapper: {
    flex: 1,
  },
  formScrollView: {
    flex: 1,
  },
  formContent: {
    padding: scaleWidth(20),
    paddingBottom: scaleHeight(40),
  },
  readOnlySectionBlur: {
    borderRadius: 12,
    marginBottom: scaleHeight(24),
    overflow: 'hidden',
  },
  readOnlySection: {
    backgroundColor: '#fafef2',
    borderRadius: 12,
    padding: scaleWidth(16),
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 5,
  },
  readOnlyItem: {
    marginBottom: scaleHeight(12),
  },
  readOnlyLabel: {
    fontSize: scaleFont(12),
    fontWeight: '600',
    color: '#8E8E93',
    marginBottom: scaleHeight(4),
  },
  readOnlyValue: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: '#030303',
  },
  inputSection: {
    marginBottom: scaleHeight(20),
  },
  label: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#030303',
    marginBottom: scaleHeight(8),
  },
  dateTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(14),
    gap: scaleWidth(12),
  },
  dateTimeText: {
    fontSize: scaleFont(15),
    color: '#1C1C1E',
    flex: 1,
  },
  rentalModeContainer: {
    gap: scaleHeight(12),
  },
  rentalModeButton: {
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(16),
    borderRadius: 12,
    backgroundColor: 'rgba(13, 93, 46, 0.08)', // #0D5D2E with reduced opacity for Android
  },
  rentalModeButtonActive: {
    backgroundColor: '#0D5D2E',
  },
  rentalModeButtonBlur: {
    borderRadius: 12,
    backgroundColor: 'rgba(13, 93, 46, 0.08)', // #0D5D2E with reduced opacity
    overflow: 'hidden',
  },
  rentalModeButtonActiveBlur: {
    backgroundColor: '#0D5D2E',
  },
  rentalModeButtonTouchable: {
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(16),
  },
  rentalModeText: {
    fontSize: scaleFont(15),
    fontWeight: '600',
    color: '#0D5D2E',
    marginBottom: scaleHeight(4),
  },
  rentalModeTextActive: {
    color: '#FFFFFF',
  },
  rentalModeSubtext: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
  },
  helperText: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    marginTop: scaleHeight(4),
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scaleHeight(20),
    gap: scaleWidth(12),
  },
  loadingText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  packagesErrorContainer: {
    paddingVertical: scaleHeight(12),
    paddingHorizontal: scaleWidth(12),
    backgroundColor: '#FFF8E6',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E6D9B8',
    gap: scaleHeight(8),
  },
  packagesErrorText: {
    fontSize: scaleFont(14),
    color: '#8E6B00',
  },
  packagesRetryButton: {
    alignSelf: 'flex-start',
    paddingVertical: scaleHeight(6),
    paddingHorizontal: scaleWidth(12),
    backgroundColor: '#0D5D2E',
    borderRadius: 8,
  },
  packagesRetryButtonText: {
    fontSize: scaleFont(14),
    color: '#FFFFFF',
    fontWeight: '600',
  },
  packageContainer: {
    marginTop: scaleHeight(8),
  },
  packageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scaleWidth(12),
    justifyContent: 'space-between',
  },
  packageCard: {
    width: '48%',
    backgroundColor: '#fafef2',
    borderRadius: 16,
    padding: scaleWidth(16),
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
    minHeight: scaleHeight(160),
  },
  packageCardActive: {
    backgroundColor: '#0D5D2E',
    shadowColor: '#0D5D2E',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
    transform: [{ scale: 1.02 }],
  },
  packageCardBlurWrapper: {
    width: '48%',
    borderRadius: 16,
    backgroundColor: 'transparent',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },
  packageCardBlur: {
    width: '100%',
    borderRadius: 16,
    backgroundColor: '#fafef2',
    overflow: 'hidden',
    minHeight: scaleHeight(160),
  },
  packageCardActiveBlur: {
    shadowColor: '#0D5D2E',
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  packageCardTouchable: {
    padding: scaleWidth(16),
  },
  packageCardContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  packageCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: scaleHeight(12),
  },
  packageCardName: {
    fontSize: scaleFont(16),
    fontWeight: '700',
    color: '#1C1C1E',
    flex: 1,
    marginRight: scaleWidth(8),
  },
  packageCardNameActive: {
    color: '#FFFFFF',
  },
  packageCardBadge: {
    width: scaleWidth(24),
    height: scaleWidth(24),
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  packageCardBadgeText: {
    fontSize: scaleFont(14),
    fontWeight: '700',
    color: '#0D5D2E',
  },
  packageCardPriceContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: scaleHeight(8),
  },
  packageCardPrice: {
    fontSize: scaleFont(24),
    fontWeight: '700',
    color: '#0D5D2E',
    letterSpacing: -0.5,
  },
  packageCardPriceActive: {
    color: '#FFFFFF',
  },
  packageCardCurrency: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#0D5D2E',
    marginLeft: scaleWidth(4),
    opacity: 0.8,
  },
  packageCardCurrencyActive: {
    color: '#FFFFFF',
    opacity: 0.9,
  },
  packageCardDuration: {
    marginBottom: scaleHeight(8),
  },
  packageCardDurationText: {
    fontSize: scaleFont(13),
    fontWeight: '600',
    color: '#8E8E93',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  packageCardDurationTextActive: {
    color: '#FFFFFF',
    opacity: 0.9,
  },
  packageCardDescription: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    lineHeight: 16,
    marginTop: scaleHeight(4),
  },
  packageCardDescriptionActive: {
    color: '#FFFFFF',
    opacity: 0.85,
  },
  passengersContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(12),
  },
  discountCodeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(14),
    gap: scaleWidth(12),
  },
  passengerButton: {
    width: scaleWidth(40),
    height: scaleWidth(40),
    borderRadius: 20,
    backgroundColor: '#0D5D2E',
    justifyContent: 'center',
    alignItems: 'center',
  },
  passengerButtonText: {
    fontSize: scaleFont(20),
    fontWeight: '700',
    color: '#FFFFFF',
  },
  passengerCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
  },
  passengerCountText: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#030303',
  },
  discountInfoContainer: {
    marginTop: scaleHeight(8),
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(8),
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0D5D2E',
  },
  discountInfoText: {
    fontSize: scaleFont(13),
    color: '#0D5D2E',
    fontWeight: '600',
  },
  discountCodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(14),
    gap: scaleWidth(12),
  },
  discountCodeInput: {
    flex: 1,
    fontSize: scaleFont(15),
    color: '#030303',
  },
  errorsContainer: {
    backgroundColor: '#FFF3F3',
    borderRadius: 12,
    padding: scaleWidth(16),
    marginTop: scaleHeight(12),
  },
  errorsTitle: {
    fontSize: scaleFont(14),
    fontWeight: '600',
    color: '#FF6B6B',
    marginBottom: scaleHeight(8),
  },
  errorText: {
    fontSize: scaleFont(13),
    color: '#FF6B6B',
    marginTop: scaleHeight(4),
  },
  actionsContainer: {
    marginTop: scaleHeight(20),
  },
  iosPickerModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  iosPickerContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: scaleHeight(20),
    paddingTop: scaleHeight(10),
    maxHeight: '50%',
  },
  iosPickerContainerBlur: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '50%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: -4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 20,
  },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(20),
    paddingVertical: scaleHeight(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  iosPickerCancel: {
    fontSize: scaleFont(16),
    color: '#8E8E93',
  },
  iosPickerTitle: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#030303',
  },
  iosPickerDone: {
    fontSize: scaleFont(16),
    fontWeight: '600',
    color: '#0D5D2E',
  },
  pickerWrapper: {
    backgroundColor: '#FFFFFF',
    paddingVertical: scaleHeight(10),
  },
  iosPickerBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
});
