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
  Keyboard,
  KeyboardAvoidingView,
  Switch,
  Modal,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ArrowLeft, Calendar, Users, MapPin, Route } from 'lucide-react-native';
import Button from '@/components/Button';
import TabsTabBar from '@/components/TabsTabBar';
import { scaleHeight, scaleWidth, scaleFont, getTabBarBottomPadding } from '@/lib/responsive';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import { shuttleService, ShuttleRoute, ShuttleZone } from '@/services/shuttleService';

// Données Étape 1 pour la navette (compatible vehicle-selection / vehicle-details)
export interface ShuttleStep1Data {
  booking_type: 'navette';
  departure_point: string;
  destination: string;
  departure_lat?: number;
  departure_lng?: number;
  destination_lat?: number;
  destination_lng?: number;
  rental_mode: 'period';
  start_date: string;
  start_time: string;
  duration_hours: number;
  passengers: number;
  round_trip: boolean;
  predefined_route_id?: string;
  fixed_price?: number;
}

type ShuttleMode = 'standard' | 'predefined';

interface LocationPoint {
  address: string;
  latitude: number;
  longitude: number;
}

export default function ShuttleFormScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    departure?: string;
    destination?: string;
    departureLat?: string;
    departureLng?: string;
    destinationLat?: string;
    destinationLng?: string;
  }>();

  const [departureAddress, setDepartureAddress] = useState(params.departure || '');
  const [destinationAddress, setDestinationAddress] = useState(params.destination || '');
  const [departure, setDeparture] = useState<LocationPoint | null>(() => {
    const lat = params.departureLat != null ? parseFloat(params.departureLat) : NaN;
    const lng = params.departureLng != null ? parseFloat(params.departureLng) : NaN;
    if (Number.isFinite(lat) && Number.isFinite(lng) && params.departure) {
      return { address: params.departure, latitude: lat, longitude: lng };
    }
    return null;
  });
  const [destination, setDestination] = useState<LocationPoint | null>(() => {
    const lat = params.destinationLat != null ? parseFloat(params.destinationLat) : NaN;
    const lng = params.destinationLng != null ? parseFloat(params.destinationLng) : NaN;
    if (Number.isFinite(lat) && Number.isFinite(lng) && params.destination) {
      return { address: params.destination, latitude: lat, longitude: lng };
    }
    return null;
  });

  const [mode, setMode] = useState<ShuttleMode>('standard');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [passengers, setPassengers] = useState(1);
  const [roundTrip, setRoundTrip] = useState(false);

  const [predefinedDeparture, setPredefinedDeparture] = useState('');
  const [zones, setZones] = useState<ShuttleZone[]>([]);
  const [loadingZones, setLoadingZones] = useState(false);
  const [selectedArrivalZoneId, setSelectedArrivalZoneId] = useState<string | null>(null);
  const [routes, setRoutes] = useState<ShuttleRoute[]>([]);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<ShuttleRoute | null>(null);

  const hasDeparturePoint = predefinedDeparture.trim().length > 0;

  const insets = useSafeAreaInsets();
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = () => setKeyboardVisible(true);
    const hide = () => setKeyboardVisible(false);
    const subShow = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', show);
    const subHide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', hide);
    return () => {
      subShow.remove();
      subHide.remove();
    };
  }, []);

  useEffect(() => {
    if (mode === 'predefined') {
      loadZones();
      setSelectedArrivalZoneId(null);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'predefined') return;
    if (hasDeparturePoint) {
      setSelectedArrivalZoneId(null);
      setRoutes([]);
      setSelectedRoute(null);
    } else {
      loadAllRoutes();
    }
  }, [mode, hasDeparturePoint]);

  useEffect(() => {
    if (mode === 'predefined' && hasDeparturePoint && selectedArrivalZoneId) {
      loadRoutesByArrival(selectedArrivalZoneId);
    } else if (mode === 'predefined' && hasDeparturePoint && !selectedArrivalZoneId) {
      setRoutes([]);
      setSelectedRoute(null);
    }
  }, [mode, hasDeparturePoint, selectedArrivalZoneId]);

  async function loadZones() {
    setLoadingZones(true);
    setSelectedArrivalZoneId(null);
    try {
      const data = await shuttleService.getZones();
      setZones(data);
    } catch (e) {
      console.error('Erreur chargement zones:', e);
      setZones([]);
    } finally {
      setLoadingZones(false);
    }
  }

  async function loadAllRoutes() {
    setLoadingRoutes(true);
    setSelectedRoute(null);
    try {
      const data = await shuttleService.getRoutes();
      setRoutes(data);
    } catch (e) {
      console.error('Erreur chargement itinéraires:', e);
      setRoutes([]);
    } finally {
      setLoadingRoutes(false);
    }
  }

  async function loadRoutesByArrival(arrivalZoneId: string) {
    setLoadingRoutes(true);
    setSelectedRoute(null);
    try {
      const data = await shuttleService.getRoutes({ arrivalZoneId });
      setRoutes(data);
    } catch (e) {
      console.error('Erreur chargement trajets vers la zone:', e);
      setRoutes([]);
    } finally {
      setLoadingRoutes(false);
    }
  }

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
      if (selectedDate && event.type !== 'dismissed') {
        setDate(selectedDate);
        setTimeout(() => setShowTimePicker(true), 300);
      }
    } else if (selectedDate) {
      setDate(selectedDate);
    }
  };

  const handleTimeChange = (event: any, selectedTime?: Date) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
      if (selectedTime && event.type !== 'dismissed') {
        const d = new Date(date);
        d.setHours(selectedTime.getHours());
        d.setMinutes(selectedTime.getMinutes());
        setDate(d);
      }
    } else if (selectedTime) {
      const d = new Date(date);
      d.setHours(selectedTime.getHours());
      d.setMinutes(selectedTime.getMinutes());
      setDate(d);
    }
  };

  const formatDateTime = () => {
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }) + ' à ' + date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const goToVehicleSelection = () => {
    const errors: string[] = [];
    let departure_point = departureAddress;
    let destination_point = destinationAddress;
    let fixed_price: number | undefined;

    if (mode === 'standard') {
      if (!departure_point || departure_point.trim() === '') {
        errors.push('Veuillez saisir le point de départ');
      }
      if (!destination_point || destination_point.trim() === '') {
        errors.push('Veuillez saisir le point d\'arrivée');
      }
    } else {
      if (!selectedRoute) {
        errors.push('Veuillez sélectionner un trajet prédéfini');
      }
      if (hasDeparturePoint && !selectedArrivalZoneId) {
        errors.push('Veuillez sélectionner une zone d\'arrivée');
      }
      if (selectedRoute) {
        departure_point = hasDeparturePoint ? predefinedDeparture.trim() : selectedRoute.departure_point;
        destination_point = selectedRoute.arrival_point;
        fixed_price = selectedRoute.fixed_price;
      }
    }

    const now = new Date();
    if (date < now) {
      errors.push('La date et l\'heure doivent être dans le futur');
    }
    if (passengers < 1) {
      errors.push('Le nombre de passagers doit être au moins 1');
    }

    if (errors.length > 0) {
      Alert.alert('Erreurs', errors.join('\n'));
      return;
    }

    const step1Data: ShuttleStep1Data = {
      booking_type: 'navette',
      departure_point,
      destination: destination_point,
      ...(departure && { departure_lat: departure.latitude, departure_lng: departure.longitude }),
      ...(destination && mode === 'standard' && { destination_lat: destination.latitude, destination_lng: destination.longitude }),
      rental_mode: 'period',
      start_date: date.toISOString().split('T')[0],
      start_time: `${date.getHours().toString().padStart(2, '0')}:${date.getMinutes().toString().padStart(2, '0')}`,
      duration_hours: 1,
      passengers,
      round_trip: roundTrip,
      ...(selectedRoute && { predefined_route_id: selectedRoute.id, fixed_price }),
    };

    const step1DataString = encodeURIComponent(JSON.stringify(step1Data));
    router.push(`/vehicle-selection?step1Data=${step1DataString}` as any);
  };

  return (
    <View style={styles.container}>
      {Platform.OS === 'ios' ? (
        <BlurView intensity={80} tint="light" style={styles.headerBlur}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <ArrowLeft size={24} color="#030303" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Demande de navette</Text>
            <View style={styles.headerSpacer} />
          </View>
        </BlurView>
      ) : (
        <View style={styles.headerAndroid}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <ArrowLeft size={24} color="#030303" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Demande de navette</Text>
            <View style={styles.headerSpacer} />
          </View>
        </View>
      )}

      <KeyboardAvoidingView
        style={styles.formWrapper}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          style={styles.formScrollView}
          contentContainerStyle={[
            styles.formContent,
            {
              paddingBottom: keyboardVisible
                ? scaleHeight(20) // 
                : scaleHeight(12) + tabBarBottomPadding,
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Mode : Standard / Trajets prédéfinis */}
          <View style={styles.inputSection}>
            <Text style={styles.label}>Mode de trajet</Text>
            <View style={styles.modeRow}>
              <TouchableOpacity
                style={[styles.modeButton, mode === 'standard' && styles.modeButtonActive]}
                onPress={() => setMode('standard')}
              >
                <MapPin size={18} color={mode === 'standard' ? '#FFF' : '#0D5D2E'} />
                <Text style={[styles.modeText, mode === 'standard' && styles.modeTextActive]}>Standard</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modeButton, mode === 'predefined' && styles.modeButtonActive]}
                onPress={() => setMode('predefined')}
              >
                <Route size={18} color={mode === 'predefined' ? '#FFF' : '#0D5D2E'} />
                <Text style={[styles.modeText, mode === 'predefined' && styles.modeTextActive]}>Trajets prédéfinis</Text>
              </TouchableOpacity>
            </View>
          </View>

          {mode === 'standard' && (
            <>
              <View style={styles.inputSection}>
                <Text style={styles.label}>Point de départ *</Text>
                <AddressAutocomplete
                  value={departureAddress}
                  onLocationSelect={(loc) => {
                    setDeparture(loc);
                    setDepartureAddress(loc.address);
                  }}
                  onChangeText={setDepartureAddress}
                  placeholder="Adresse de départ"
                />
              </View>
              <View style={styles.inputSection}>
                <Text style={styles.label}>Point d'arrivée *</Text>
                <AddressAutocomplete
                  value={destinationAddress}
                  onLocationSelect={(loc) => {
                    setDestination(loc);
                    setDestinationAddress(loc.address);
                  }}
                  onChangeText={setDestinationAddress}
                  placeholder="Adresse d'arrivée"
                />
              </View>
            </>
          )}

          {mode === 'predefined' && (
            <>
              <View style={styles.inputSection}>
                <Text style={styles.label}>Point de départ (optionnel)</Text>
                <AddressAutocomplete
                  value={predefinedDeparture}
                  onLocationSelect={(loc) => setPredefinedDeparture(loc.address)}
                  onChangeText={setPredefinedDeparture}
                  placeholder="D'où partez-vous ? (laisser vide pour voir tous les itinéraires)"
                />
                <Text style={styles.helperText}>
                  {hasDeparturePoint
                    ? 'Choisissez une zone d\'arrivée ci-dessous, puis un trajet.'
                    : 'Si vous laissez vide, tous les itinéraires prédéfinis s\'affichent.'}
                </Text>
              </View>
              {hasDeparturePoint && (
                <View style={styles.inputSection}>
                  <Text style={styles.label}>Zone d'arrivée *</Text>
                  {loadingZones ? (
                    <ActivityIndicator size="small" color="#0D5D2E" style={{ padding: scaleHeight(16) }} />
                  ) : zones.length === 0 ? (
                    <View style={styles.emptyRoutes}>
                      <Text style={styles.emptyRoutesText}>Aucune zone disponible.</Text>
                      <Text style={styles.emptyRoutesSubtext}>Configurez les zones dans le Next Admin Panel.</Text>
                    </View>
                  ) : (
                    <View style={styles.zonesList}>
                      {zones.map((z) => (
                        <TouchableOpacity
                          key={z.id}
                          style={[styles.routeCard, selectedArrivalZoneId === z.id && styles.routeCardActive]}
                          onPress={() => setSelectedArrivalZoneId(z.id)}
                        >
                          <Text style={[styles.routeName, selectedArrivalZoneId === z.id && styles.routeNameActive]} numberOfLines={1}>
                            {z.name}
                          </Text>
                          {z.description ? (
                            <Text style={styles.helperText} numberOfLines={1}>{z.description}</Text>
                          ) : null}
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>
              )}
              <View style={styles.inputSection}>
                <Text style={styles.label}>Trajet prédéfini *</Text>
                {hasDeparturePoint && !selectedArrivalZoneId ? (
                  <Text style={styles.helperText}>Sélectionnez d'abord une zone d'arrivée.</Text>
                ) : loadingRoutes ? (
                  <ActivityIndicator size="small" color="#0D5D2E" style={{ padding: scaleHeight(16) }} />
                ) : routes.length === 0 ? (
                  <View style={styles.emptyRoutes}>
                    <Text style={styles.emptyRoutesText}>
                      {hasDeparturePoint ? 'Aucun trajet vers cette zone.' : 'Aucun itinéraire disponible.'}
                    </Text>
                    <Text style={styles.emptyRoutesSubtext}>Configurez les itinéraires dans le Next Admin Panel.</Text>
                  </View>
                ) : (
                  <View style={styles.routesList}>
                    {routes.map((r) => (
                      <TouchableOpacity
                        key={r.id}
                        style={[styles.routeCard, selectedRoute?.id === r.id && styles.routeCardActive]}
                        onPress={() => setSelectedRoute(r)}
                      >
                        <Text style={[styles.routeName, selectedRoute?.id === r.id && styles.routeNameActive]} numberOfLines={1}>
                          {r.name || `${r.departure_point} → ${r.arrival_point}`}
                        </Text>
                        <Text style={[styles.routePrice, selectedRoute?.id === r.id && styles.routePriceActive]}>
                          {r.fixed_price.toLocaleString()} {r.currency || 'XOF'}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </>
          )}

          <View style={styles.inputSection}>
            <Text style={styles.label}>Date & Heure de départ *</Text>
            <TouchableOpacity style={styles.dateTimeButton} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
              <Calendar size={20} color="#0D5D2E" />
              <Text style={styles.dateTimeText}>{formatDateTime()}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputSection}>
            <Text style={styles.label}>Nombre de passagers</Text>
            <View style={styles.passengersRow}>
              <TouchableOpacity
                style={styles.passengerButton}
                onPress={() => setPassengers(Math.max(1, passengers - 1))}
              >
                <Text style={styles.passengerButtonText}>-</Text>
              </TouchableOpacity>
              <View style={styles.passengerCount}>
                <Users size={20} color="#0D5D2E" />
                <Text style={styles.passengerCountText}>{passengers}</Text>
              </View>
              <TouchableOpacity
                style={styles.passengerButton}
                onPress={() => setPassengers(passengers + 1)}
              >
                <Text style={styles.passengerButtonText}>+</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputSection}>
            <View style={styles.roundTripRow}>
              <TouchableOpacity
                onPress={() => setRoundTrip(!roundTrip)}
                activeOpacity={0.7}
                style={styles.roundTripLabelTouchable}
              >
                <Text style={styles.label}>Aller–Retour</Text>
              </TouchableOpacity>
              <Switch
                value={roundTrip}
                onValueChange={setRoundTrip}
                trackColor={{ false: '#8ED4AE', true: '#0D5D2E' }}
                thumbColor="#FFF"
              />
            </View>
            <Text style={styles.helperText}>Si activé, le prix de la navette sera doublé.</Text>
          </View>

          <View style={styles.actionsContainer}>
            <Button
              title="Sélectionner le véhicule"
              onPress={goToVehicleSelection}
              variant="primary"
              fullWidth
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {Platform.OS === 'android' && showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display="default"
          onChange={handleDateChange}
          minimumDate={new Date()}
        />
      )}
      {Platform.OS === 'android' && showTimePicker && (
        <DateTimePicker value={date} mode="time" display="default" onChange={handleTimeChange} />
      )}

      <Modal
        visible={Platform.OS === 'ios' && (showDatePicker || showTimePicker)}
        transparent
        animationType="slide"
        onRequestClose={() => { setShowDatePicker(false); setShowTimePicker(false); }}
      >
        <View style={styles.iosPickerModal}>
          <TouchableOpacity
            style={styles.iosPickerBackdrop}
            activeOpacity={1}
            onPress={() => { setShowDatePicker(false); setShowTimePicker(false); }}
          />
          <BlurView intensity={80} tint="light" style={styles.iosPickerContainerBlur}>
            <View style={styles.iosPickerContainer}>
              <View style={styles.iosPickerHeader}>
                <TouchableOpacity onPress={() => { setShowDatePicker(false); setShowTimePicker(false); }}>
                  <Text style={styles.iosPickerCancel}>Annuler</Text>
                </TouchableOpacity>
                <Text style={styles.iosPickerTitle}>
                  {showDatePicker ? 'Date' : 'Heure'}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    if (showDatePicker) {
                      setShowDatePicker(false);
                      setShowTimePicker(true);
                    } else {
                      setShowTimePicker(false);
                    }
                  }}
                >
                  <Text style={styles.iosPickerDone}>{showDatePicker ? 'Suivant' : 'Terminer'}</Text>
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

      <TabsTabBar />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'rgba(255, 255, 255, 0.95)' },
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
  },
  backButton: { padding: scaleWidth(8) },
  headerTitle: { fontSize: scaleFont(18), fontWeight: '600', color: '#030303' },
  headerSpacer: { width: scaleWidth(40) },
  formWrapper: { flex: 1 },
  formScrollView: { flex: 1 },
  formContent: {
    padding: scaleWidth(20),
  },
  inputSection: { marginBottom: scaleHeight(20) },
  label: { fontSize: scaleFont(14), fontWeight: '600', color: '#030303', marginBottom: scaleHeight(8) },
  modeRow: { flexDirection: 'row', gap: scaleWidth(12) },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scaleWidth(8),
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(16),
    borderRadius: 12,
    backgroundColor: 'rgba(13, 93, 46, 0.08)',
  },
  modeButtonActive: { backgroundColor: '#0D5D2E' },
  modeText: { fontSize: scaleFont(14), fontWeight: '600', color: '#0D5D2E' },
  modeTextActive: { color: '#FFFFFF' },
  dateTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(14),
    gap: scaleWidth(12),
  },
  dateTimeText: { fontSize: scaleFont(15), color: '#1C1C1E', flex: 1 },
  passengersRow: { flexDirection: 'row', alignItems: 'center', gap: scaleWidth(16) },
  passengerButton: {
    width: scaleWidth(44),
    height: scaleWidth(44),
    borderRadius: 22,
    backgroundColor: '#fafef2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  passengerButtonText: { fontSize: scaleFont(20), fontWeight: '600', color: '#0D5D2E' },
  passengerCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(8),
    minWidth: scaleWidth(60),
  },
  passengerCountText: { fontSize: scaleFont(18), fontWeight: '600', color: '#030303' },
  roundTripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roundTripLabelTouchable: {
    flex: 1,
    paddingVertical: scaleHeight(8),
    marginRight: scaleWidth(12),
  },
  helperText: { fontSize: scaleFont(12), color: '#8E8E93', marginTop: scaleHeight(4) },
  emptyRoutes: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: scaleHeight(20),
    alignItems: 'center',
  },
  emptyRoutesText: { fontSize: scaleFont(14), color: '#030303', fontWeight: '500' },
  emptyRoutesSubtext: { fontSize: scaleFont(12), color: '#8E8E93', marginTop: scaleHeight(4) },
  zonesList: { gap: scaleHeight(12) },
  routesList: { gap: scaleHeight(12) },
  routeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fafef2',
    borderRadius: 12,
    padding: scaleWidth(16),
    borderWidth: 2,
    borderColor: 'transparent',
  },
  routeCardActive: { borderColor: '#0D5D2E', backgroundColor: 'rgba(13, 93, 46, 0.08)' },
  routeName: { fontSize: scaleFont(14), fontWeight: '600', color: '#030303', flex: 1 },
  routeNameActive: { color: '#0D5D2E' },
  routePrice: { fontSize: scaleFont(14), fontWeight: '600', color: '#0D5D2E', marginLeft: scaleWidth(12) },
  routePriceActive: { color: '#0D5D2E' },
  actionsContainer: { marginTop: scaleHeight(20) },
  iosPickerModal: { flex: 1, justifyContent: 'flex-end' },
  iosPickerBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.4)' },
  iosPickerContainerBlur: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.95)',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '50%',
    overflow: 'hidden',
  },
  iosPickerContainer: { backgroundColor: '#FFF', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: scaleHeight(20) },
  iosPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(20),
    paddingVertical: scaleHeight(16),
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  iosPickerCancel: { fontSize: scaleFont(16), color: '#8E8E93' },
  iosPickerTitle: { fontSize: scaleFont(16), fontWeight: '600', color: '#030303' },
  iosPickerDone: { fontSize: scaleFont(16), fontWeight: '600', color: '#0D5D2E' },
  pickerWrapper: { backgroundColor: '#FFF', paddingVertical: scaleHeight(10) },
});
