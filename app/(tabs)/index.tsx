import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { ComponentRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Easing,
  Image,
  Keyboard,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useRouter, useFocusEffect } from 'expo-router';
import MapView from 'react-native-maps';
import * as Location from 'expo-location';
import { Navigation, MapPin, ArrowRight, Car, Bus, Calendar, ChevronUp } from 'lucide-react-native';
import BottomSheet, { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import type { BottomSheetScrollViewMethods, BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import AddressAutocomplete from '@/components/AddressAutocomplete';
import HomeMap from '@/components/HomeMap';
import type { UserLocation } from '@/components/HomeMap';
import { TouchThroughBackdrop } from '@/components/TouchThroughBackdrop';
import NotificationIcon from '@/components/NotificationIcon';
import { scaleHeight, scaleWidth, scaleFont, getTabBarBottomPadding } from '@/lib/responsive';
import { colors, spacing, typography, radii, shadows } from '@/lib/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/hooks/useAuth';
import { API_CONFIG } from '@/config/api';
import { bookingService } from '@/services/bookingService';

function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user } = useAuth();
  const profileName = useMemo(
    () =>
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      (user?.email ? user.email.split('@')[0] : '') ||
      '',
    [user]
  );
  const [departure, setDeparture] = useState<UserLocation | null>(null);
  const [destination, setDestination] = useState<UserLocation | null>(null);
  const [departureAddress, setDepartureAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [hasBookings, setHasBookings] = useState(false);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [isAddressInputFocused, setIsAddressInputFocused] = useState(false);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const departureFocusRef = useRef(false);
  const destinationFocusRef = useRef(false);
  const mapOpacityAnim = useRef(new Animated.Value(1)).current;
  const cadreChevronAnim = useRef(new Animated.Value(0)).current;
  const bottomSheetRef = useRef<ComponentRef<typeof BottomSheet>>(null);
  const bottomSheetIndexRef = useRef(0);
  const closeCadreTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formScrollRef = useRef<BottomSheetScrollViewMethods | null>(null);

  // Nettoyage du timeout d’animation du cadre
  useEffect(() => {
    return () => {
      if (closeCadreTimeoutRef.current) {
        clearTimeout(closeCadreTimeoutRef.current);
        closeCadreTimeoutRef.current = null;
      }
    };
  }, []);

  // Animation cadre + chevron : bounce haut-bas et pulsation du gras synchronisés
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(cadreChevronAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(cadreChevronAnim, {
          toValue: 0,
          duration: 800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [cadreChevronAnim]);

  // Padding bottom pour éviter le chevauchement avec la TabBar
  const tabBarBottomPadding = getTabBarBottomPadding(insets.bottom);

  // Si l'utilisateur a déjà des réservations, afficher le bouton d'accès direct
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) {
        setHasBookings(false);
        return;
      }
      let cancelled = false;
      setLoadingBookings(true);
      bookingService
        .getAll({ timeout: API_CONFIG.TIMEOUT_OPTIONAL })
        .then((list) => {
          if (!cancelled) setHasBookings(list.length > 0);
        })
        .catch((err) => {
          // Ignorer silencieusement les erreurs réseau/timeout (backend non démarré)
          const isOffline = err?.code === 'NETWORK_ERROR' || err?.code === 'TIMEOUT_ERROR' || err?.message?.includes('Network request failed');
          if (!isOffline) {
            console.warn('[HomeScreen] Erreur lors de la vérification des réservations:', err);
          }
          if (!cancelled) setHasBookings(false);
        })
        .finally(() => {
          if (!cancelled) setLoadingBookings(false);
        });
      return () => {
        cancelled = true;
      };
    }, [isAuthenticated])
  );
  
  const [region, setRegion] = useState({
    latitude: 5.3599, // Abidjan par défaut
    longitude: -4.0083,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  });
  const mapRef = useRef<MapView>(null);
  const mapReadyRef = useRef(false);

  const getCurrentLocation = useCallback(async () => {
    try {
      setLoadingLocation(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permission refusée',
          'L\'accès à la localisation est nécessaire pour détecter votre position.'
        );
        setLoadingLocation(false);
        return;
      }

      // Sur Android : essayer d'abord la position en cache (instantané), puis affiner avec la position GPS
      let location: Location.LocationObject | null = null;
      if (Platform.OS === 'android') {
        const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 60000 });
        if (lastKnown?.coords) {
          location = lastKnown;
          // Centrer la carte immédiatement sur la position connue
          const { latitude, longitude } = lastKnown.coords;
          const newRegion = { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 };
          setRegion(newRegion);
          requestAnimationFrame(() => {
            setTimeout(() => mapRef.current?.animateToRegion(newRegion, 300), 100);
          });
        }
      }

      if (!location) {
        const timeoutMs = Platform.OS === 'android' ? 8000 : 12000;
        location = await Promise.race([
          Location.getCurrentPositionAsync({
            accuracy: Platform.OS === 'android' ? Location.Accuracy.High : Location.Accuracy.Balanced,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('LOCATION_TIMEOUT')), timeoutMs)
          ),
        ]).catch(async (err) => {
          if (err?.message === 'LOCATION_TIMEOUT' && Platform.OS === 'android') {
            const last = await Location.getLastKnownPositionAsync({ maxAge: 300000 });
            if (last) return last;
          }
          throw err;
        });
      } else if (Platform.OS === 'android') {
        // Affiner avec la position GPS en arrière-plan (sans bloquer l'UI)
        Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        }).then((fresh) => {
          const { latitude, longitude } = fresh.coords;
          setRegion((r) => ({ ...r, latitude, longitude }));
          mapRef.current?.animateToRegion(
            { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 },
            400
          );
          setDeparture((d) => (d ? { ...d, latitude, longitude } : null));
          setDepartureAddress((prev) => (prev ? prev : `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`));
        }).catch(() => {});
      }

      const { latitude, longitude } = location.coords;

      // Attendre le géocodage inverse pour que l'adresse corresponde aux coordonnées
      let address: string;
      try {
        const reverseGeocode = await Location.reverseGeocodeAsync({
          latitude,
          longitude,
        });
        const a = reverseGeocode[0];
        if (a?.formattedAddress?.trim()) {
          address = a.formattedAddress.trim();
        } else if (a) {
          const parts = [
            a.streetNumber && a.street ? `${a.streetNumber} ${a.street}` : a.street,
            a.name,
            a.district,
            a.postalCode,
            a.city,
            a.subregion,
            a.region,
            a.country,
          ].filter(Boolean) as string[];
          address = parts.length > 0 ? parts.join(', ') : `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        } else {
          address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        }
      } catch {
        address = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
      }

      const currentLocation: UserLocation = {
        address,
        latitude,
        longitude,
      };
      setDeparture(currentLocation);
      setDepartureAddress(address);

      const newRegion = {
        latitude,
        longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };
      setRegion(newRegion);
      requestAnimationFrame(() => {
        mapRef.current?.animateToRegion(newRegion, 400);
      });
    } catch (error) {
      console.error('Erreur lors de la récupération de la position:', error);
      Alert.alert('Erreur', 'Impossible de récupérer votre position.');
    } finally {
      setLoadingLocation(false);
    }
  }, []);

  const fitMapToMarkers = useCallback(() => {
    if (!departure || !destination || !mapRef.current) return;

    mapRef.current.fitToCoordinates(
      [
        { latitude: departure.latitude, longitude: departure.longitude },
        { latitude: destination.latitude, longitude: destination.longitude },
      ],
      {
        edgePadding: { top: 100, right: 50, bottom: 300, left: 50 },
        animated: true,
      }
    );
  }, [departure, destination]);


  // Sur Android, attendre que la carte soit prête avant de centrer sur la position (évite animateToRegion ignoré)
  const handleMapReady = useCallback(() => {
    if (mapReadyRef.current) return;
    mapReadyRef.current = true;
    const delay = Platform.OS === 'android' ? 200 : 0;
    setTimeout(() => getCurrentLocation(), delay);
  }, [getCurrentLocation]);


  // Mise à jour de la carte quand les positions changent (optimisé)
  useEffect(() => {
    if (!mapRef.current) return;
    
    if (departure && destination) {
      // Utiliser requestAnimationFrame pour une animation plus fluide
      requestAnimationFrame(() => {
        fitMapToMarkers();
      });
    } else if (departure) {
      requestAnimationFrame(() => {
        mapRef.current?.animateToRegion(
          {
            ...region,
            latitude: departure.latitude,
            longitude: departure.longitude,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          },
          400 // Durée réduite pour plus de réactivité
        );
      });
    }
  }, [departure, destination]);

  const handleDepartureSelect = useCallback((location: UserLocation) => {
    setDeparture(location);
    setDepartureAddress(location.address);
  }, []);

  const handleDestinationSelect = useCallback((location: UserLocation) => {
    setDestination(location);
    setDestinationAddress(location.address);
  }, []);

  const handleAddressFocus = useCallback((field: 'departure' | 'destination') => {
    if (field === 'departure') departureFocusRef.current = true;
    else destinationFocusRef.current = true;
    setIsAddressInputFocused(true);
  }, []);

  const handleAddressBlur = useCallback((field: 'departure' | 'destination') => {
    if (field === 'departure') departureFocusRef.current = false;
    else destinationFocusRef.current = false;
    const stillFocused = departureFocusRef.current || destinationFocusRef.current;
    setIsAddressInputFocused(stillFocused);
    if (!stillFocused) {
      setTimeout(() => {
        if (!departureFocusRef.current && !destinationFocusRef.current) {
          bottomSheetRef.current?.snapToIndex(0);
        }
      }, 100);
    }
  }, []);


  const validateAddresses = useCallback(() => {
    if (!departureAddress || departureAddress.trim() === '') {
      Alert.alert('Information manquante', 'Veuillez renseigner le point de départ.');
      return false;
    }
    if (!destinationAddress || destinationAddress.trim() === '') {
      Alert.alert('Information manquante', 'Veuillez renseigner la destination.');
      return false;
    }
    return true;
  }, [departureAddress, destinationAddress]);

  const buildBookingParams = useCallback((): Record<string, string> => {
    const params: Record<string, string> = {
      departure: departureAddress,
      destination: destinationAddress,
    };

    if (departure?.latitude != null && departure?.longitude != null) {
      params.departureLat = String(departure.latitude);
      params.departureLng = String(departure.longitude);
    }
    if (destination?.latitude != null && destination?.longitude != null) {
      params.destinationLat = String(destination.latitude);
      params.destinationLng = String(destination.longitude);
    }

    return params;
  }, [departure, destination, departureAddress, destinationAddress]);

  const handleLocationVehicle = useCallback(() => {
    if (!validateAddresses()) return;

    const params = buildBookingParams();

    router.push({
      pathname: '/rental-form',
      params,
    } as any);
  }, [buildBookingParams, router, validateAddresses]);

  const handleNavette = useCallback(() => {
    if (!validateAddresses()) return;

    const params = buildBookingParams();

    router.push({
      pathname: '/shuttle-form',
      params,
    } as any);
  }, [buildBookingParams, router, validateAddresses]);



  // Étendre le sheet quand un champ adresse est focus (meilleure visibilité + clavier)
  useEffect(() => {
    if (isAddressInputFocused) {
      bottomSheetRef.current?.snapToIndex(1);
    }
  }, [isAddressInputFocused]);

  // Snap points fixes : bloc limité à 35 % (replié) et 50 % (ouvert) de la hauteur écran.
  // On ne recalcule plus en fonction du clavier pour éviter les instabilités et les crashes.
  const snapPoints = useMemo<(string | number)[]>(() => ['35%', '50%'], []);

  // Racine : iOS = KeyboardAvoidingView. Android = View (on évite KAV pour ne pas doubler avec adjustResize si actif).
  const Wrapper = Platform.OS === 'ios' ? KeyboardAvoidingView : View;
  const wrapperProps =
    Platform.OS === 'ios'
      ? { style: styles.keyboardAvoidingRoot, behavior: 'padding' as const, keyboardVerticalOffset: 0 }
      : { style: styles.keyboardAvoidingRoot };

  // Plus de marge dynamique liée au clavier : on laisse le système gérer (adjustResize / insets).
  const androidSheetMarginBottom = 0;

  // Backdrop qui laisse toujours passer les touches vers la carte (carte non figée).
  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <TouchThroughBackdrop
        animatedIndex={props.animatedIndex}
        opacity={0.4}
        disappearsOnIndex={0}
        appearsOnIndex={1}
      />
    ),
    []
  );

  return (
    <Wrapper {...wrapperProps}>
      <View style={styles.container}>
          {/* Carte : remplit tout le conteneur (qui se réduit au-dessus du clavier sur Android si adjustResize actif) */}
          <Animated.View style={[styles.mapContainer, { opacity: mapOpacityAnim }]}>
            <HomeMap
              initialRegion={region}
              departure={departure}
              destination={destination}
              mapRef={mapRef}
              onMapReady={handleMapReady}
              onPress={() => {
                Keyboard.dismiss();
                bottomSheetRef.current?.snapToIndex(0);
                departureFocusRef.current = false;
                destinationFocusRef.current = false;
                setIsAddressInputFocused(false);
              }}
            />
          </Animated.View>

          {/* Bottom sheet : pointerEvents="box-none" pour laisser les touches atteindre la carte */}
          <View
            pointerEvents="box-none"
            style={[styles.bottomSheetWrapper, androidSheetMarginBottom > 0 && { marginBottom: androidSheetMarginBottom }]}>
            <View pointerEvents="box-none" style={styles.bottomSheetContainer}>
              <BottomSheet
                ref={bottomSheetRef}
                index={0}
                snapPoints={snapPoints}
                enablePanDownToClose={true}
                bottomInset={0}
                backdropComponent={renderBackdrop}
                keyboardBehavior={Platform.OS === 'ios' ? 'fillParent' : undefined}
                keyboardBlurBehavior="restore"
                android_keyboardInputMode="adjustResize"
                enableOverDrag={false}
                handleIndicatorStyle={styles.sheetHandleIndicator}
                backgroundStyle={styles.sheetBackground}
                style={styles.sheetStyle}
                onChange={(index) => {
              const safeIndex = index === -1 ? 0 : index;
              bottomSheetIndexRef.current = safeIndex;

              if (closeCadreTimeoutRef.current) {
                clearTimeout(closeCadreTimeoutRef.current);
                closeCadreTimeoutRef.current = null;
              }

              if (index < 0) {
                setIsBottomSheetOpen(false);
              } else {
                setIsBottomSheetOpen(true);
              }

              if (safeIndex === 0 || index < 0) {
                setIsAddressInputFocused(false);
                departureFocusRef.current = false;
                destinationFocusRef.current = false;
              }
            }}
                onAnimate={(fromIndex, toIndex) => {
                  if (toIndex >= 0) {
                    if (closeCadreTimeoutRef.current) {
                      clearTimeout(closeCadreTimeoutRef.current);
                      closeCadreTimeoutRef.current = null;
                    }
                    bottomSheetIndexRef.current = toIndex;
                    setIsBottomSheetOpen(true);
                  }
                }}
              >
                <BottomSheetScrollView
                  ref={formScrollRef}
                  contentContainerStyle={[
                    styles.formContent,
                    {
                      paddingBottom: tabBarBottomPadding + scaleHeight(16),
                    },
                  ]}
                  keyboardShouldPersistTaps="always"
                  showsVerticalScrollIndicator
                  bounces={false}
                  overScrollMode="never"
                >
            {/* ——— Module d'accueil : Réservez votre trajet ——— */}
            <View style={styles.bookTripSection}>
              {/* En-tête accueil : message personnalisé */}
              <View style={styles.bookTripWelcome}>
                <Text style={styles.bookTripWelcomeText}>
                  {profileName ? `Bonjour ${profileName}` : 'Bonjour'}
                </Text>
                <Text style={styles.bookTripWelcomeSubtext}>Où souhaitez-vous aller ?</Text>
              </View>

              {/* Titre de section */}
              <View style={styles.bookTripHeader}>
                <Text style={styles.bookTripTitle}>Réservez votre trajet</Text>
                <Text style={styles.bookTripSubtitle}>
                  Départ et destination, puis choisissez location ou navette
                </Text>
              </View>

              {/* Carte formulaire : départ + destination */}
              <View style={styles.bookTripFormCardWrapper}>
                {Platform.OS === 'ios' ? (
                  <BlurView intensity={80} tint="light" style={styles.bookTripFormCardBlur}>
                    <View style={styles.bookTripFormCardInner}>
                      <View style={styles.bookTripField}>
                        <View style={styles.bookTripFieldLabelRow}>
                          <MapPin size={16} color={colors.white} strokeWidth={2} />
                          <Text style={styles.bookTripFieldLabel}>Point de départ</Text>
                        </View>
                        <View style={styles.bookTripFieldInput}>
                          <AddressAutocomplete
                            placeholder="Où partez-vous ?"
                            value={departureAddress}
                            onLocationSelect={handleDepartureSelect}
                            onChangeText={setDepartureAddress}
                            onFocus={() => handleAddressFocus('departure')}
                            onBlur={() => handleAddressBlur('departure')}
                            inputContainerStyle={styles.bookTripInputBox}
                            useBottomSheetInput
                          />
                        </View>
                      </View>
                      {departureAddress && destinationAddress ? (
                        <View style={styles.bookTripConnector}>
                          <View style={styles.bookTripConnectorDot} />
                          <View style={styles.bookTripConnectorLine} />
                          <View style={styles.bookTripConnectorDot} />
                        </View>
                      ) : null}
                      <View style={styles.bookTripField}>
                        <View style={styles.bookTripFieldLabelRow}>
                          <MapPin size={16} color={colors.white} strokeWidth={2} />
                          <Text style={styles.bookTripFieldLabel}>Destination</Text>
                        </View>
                        <View style={styles.bookTripFieldInput}>
                          <AddressAutocomplete
                            placeholder="Où allez-vous ?"
                            value={destinationAddress}
                            onLocationSelect={handleDestinationSelect}
                            onChangeText={setDestinationAddress}
                            onFocus={() => handleAddressFocus('destination')}
                            onBlur={() => handleAddressBlur('destination')}
                            inputContainerStyle={styles.bookTripInputBox}
                            useBottomSheetInput
                          />
                        </View>
                      </View>
                    </View>
                  </BlurView>
                ) : (
                  <View style={styles.bookTripFormCard}>
                    <View style={styles.bookTripFormCardInner}>
                      <View style={styles.bookTripField}>
                        <View style={styles.bookTripFieldLabelRow}>
                          <MapPin size={16} color={colors.white} strokeWidth={2} />
                          <Text style={styles.bookTripFieldLabel}>Point de départ</Text>
                        </View>
                        <View style={styles.bookTripFieldInput}>
                          <AddressAutocomplete
                            placeholder="Où partez-vous ?"
                            value={departureAddress}
                            onLocationSelect={handleDepartureSelect}
                            onChangeText={setDepartureAddress}
                            onFocus={() => handleAddressFocus('departure')}
                            onBlur={() => handleAddressBlur('departure')}
                            inputContainerStyle={styles.bookTripInputBox}
                            useBottomSheetInput
                          />
                        </View>
                      </View>
                      {departureAddress && destinationAddress ? (
                        <View style={styles.bookTripConnector}>
                          <View style={styles.bookTripConnectorDot} />
                          <View style={styles.bookTripConnectorLine} />
                          <View style={styles.bookTripConnectorDot} />
                        </View>
                      ) : null}
                      <View style={styles.bookTripField}>
                        <View style={styles.bookTripFieldLabelRow}>
                          <MapPin size={16} color={colors.white} strokeWidth={2} />
                          <Text style={styles.bookTripFieldLabel}>Destination</Text>
                        </View>
                        <View style={styles.bookTripFieldInput}>
                          <AddressAutocomplete
                            placeholder="Où allez-vous ?"
                            value={destinationAddress}
                            onLocationSelect={handleDestinationSelect}
                            onChangeText={setDestinationAddress}
                            onFocus={() => handleAddressFocus('destination')}
                            onBlur={() => handleAddressBlur('destination')}
                            inputContainerStyle={styles.bookTripInputBox}
                            useBottomSheetInput
                          />
                        </View>
                      </View>
                    </View>
                  </View>
                )}
              </View>

              {/* Actions principales */}
              <View style={styles.bookTripActions}>
                <TouchableOpacity
                  style={styles.bookTripButtonPrimary}
                  onPress={handleLocationVehicle}
                  activeOpacity={0.85}>
                  <View style={styles.bookTripButtonContent}>
                    <View style={styles.bookTripButtonIconPrimary}>
                      <Car size={22} color={colors.white} strokeWidth={2.5} />
                    </View>
                    <View style={styles.bookTripButtonTextWrap}>
                      <Text style={styles.bookTripButtonTitlePrimary}>Location véhicule</Text>
                      <Text style={styles.bookTripButtonSubtitlePrimary}>Réservez un véhicule</Text>
                    </View>
                    <ArrowRight size={20} color={colors.white} strokeWidth={2.5} />
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.bookTripButtonSecondary}
                  onPress={handleNavette}
                  activeOpacity={0.85}>
                  <View style={styles.bookTripButtonContent}>
                    <View style={styles.bookTripButtonIconSecondary}>
                      <Bus size={22} color={colors.primary} strokeWidth={2.5} />
                    </View>
                    <View style={styles.bookTripButtonTextWrap}>
                      <Text style={styles.bookTripButtonTitleSecondary}>Navette</Text>
                      <Text style={styles.bookTripButtonSubtitleSecondary}>Service de navette</Text>
                    </View>
                    <ArrowRight size={20} color={colors.primary} strokeWidth={2.5} />
                  </View>
                </TouchableOpacity>

                {isAuthenticated && hasBookings ? (
                  <TouchableOpacity
                    style={styles.bookTripButtonMyBookings}
                    onPress={() => router.push('/(tabs)/bookings')}
                    activeOpacity={0.85}>
                    <View style={styles.bookTripButtonContent}>
                      <View style={styles.bookTripButtonIconSecondary}>
                        <Calendar size={22} color={colors.primary} strokeWidth={2.5} />
                      </View>
                      <View style={styles.bookTripButtonTextWrap}>
                        <Text style={styles.bookTripButtonTitleMyBookings}>Mes réservations</Text>
                        <Text style={styles.bookTripButtonSubtitleSecondary}>
                          Accéder à mes réservations
                        </Text>
                      </View>
                      <ArrowRight size={20} color={colors.primary} strokeWidth={2.5} />
                    </View>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
            </BottomSheetScrollView>
              </BottomSheet>
            </View>
          </View>

          {/* Logo et icône de notification sur la même ligne */}
        <View style={[styles.topBarContainer, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/images/next.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <View style={styles.notificationIconContainer}>
            <NotificationIcon size={28} color="#f9db4c" />
          </View>
        </View>

        {/* Cadre (icône) : masqué lorsque le bloc formulaire est visible */}
        <View
          style={[
            styles.topBarOùAllezVous,
            isBottomSheetOpen && styles.topBarOùAllezVousMasked,
          ]}
          pointerEvents={isBottomSheetOpen ? 'none' : 'box-none'}
        >
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => {
              bottomSheetRef.current?.snapToIndex(1);
              setIsAddressInputFocused(true);
            }}
          >
            <Animated.View
              style={{
                transform: [
                  { translateY: cadreChevronAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 6] }) },
                ],
              }}>
              {Platform.OS === 'ios' ? (
                <BlurView intensity={90} tint="light" style={styles.topBarOùAllezVousBlur}>
                  <View style={styles.topBarOùAllezVousBlurTint} />
                  <View style={styles.bottomBarContent}>
                    <Animated.View
                      style={{
                        transform: [
                          { scale: cadreChevronAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) },
                        ],
                      }}>
                      <ChevronUp size={28} color={colors.primary} strokeWidth={3.5} />
                    </Animated.View>
                  </View>
                </BlurView>
              ) : (
                <View style={styles.topBarOùAllezVousAndroid}>
                  <View style={styles.bottomBarContent}>
                    <Animated.View
                      style={{
                        transform: [
                          { scale: cadreChevronAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) },
                        ],
                      }}>
                      <ChevronUp size={28} color={colors.primary} strokeWidth={3.5} />
                    </Animated.View>
                  </View>
                </View>
              )}
            </Animated.View>
          </TouchableOpacity>
        </View>

        {/* Bouton de localisation - position fixe au-dessus du sheet */}
        <View style={styles.locationButtonContainer}>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={getCurrentLocation}
            activeOpacity={0.8}>
            {loadingLocation ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Navigation size={22} color={colors.white} strokeWidth={2.5} />
            )}
          </TouchableOpacity>
        </View>

      </View>
    </Wrapper>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingRoot: {
    flex: 1,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  mapContainer: {
    flex: 1,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  map: {
    width: '100%',
    height: '100%',
  },
  topBarContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1003,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(16),
    marginTop: -24,
  },
  logoContainer: {
    flex: 0,
  },
  logoImage: {
    width: 105,
    height: 105,
  },
  notificationIconContainer: {
    flex: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topBarOùAllezVous: {
    position: 'absolute',
    left: scaleWidth(24),
    right: scaleWidth(24),
    bottom: '15%',
    zIndex: 1002,
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  topBarOùAllezVousMasked: {
    opacity: 0,
    zIndex: -1,
  },
  topBarOùAllezVousBlur: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarOùAllezVousBlurTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(246, 222, 51, 0.35)',
    borderRadius: radii.lg,
  },
  topBarOùAllezVousAndroid: {
    backgroundColor: colors.background,
    borderRadius: radii.xl,
    paddingVertical: scaleHeight(14),
    paddingHorizontal: scaleWidth(24),
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
  },
  bottomBarContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBarTitle: {
    fontSize: scaleFont(15, 13, 17),
    fontWeight: '700',
    color: '#1C1C1E',
    letterSpacing: -0.2,
  },
  bottomBarHint: {
    fontSize: scaleFont(12, 11, 13),
    color: '#8E8E93',
    marginTop: scaleHeight(4),
    fontWeight: '500',
  },
  locationButtonContainer: {
    position: 'absolute',
    right: scaleWidth(16),
    bottom: '42%',
    zIndex: 1003,
  },
  locationButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.xl,
    width: scaleWidth(56),
    height: scaleWidth(56),
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.button,
  },
  bottomSheetWrapper: {
    flex: 1,
    zIndex: 1000,
    ...(Platform.OS === 'android' ? { elevation: 100 } : {}),
  },
  bottomSheetContainer: {
    flex: 1,
    ...Platform.select({
      android: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 1000,
        elevation: 100,
      },
    }),
  },
  sheetStyle: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
      },
      android: { elevation: 12 },
      default: {},
    }),
  },
  sheetBackground: {
    backgroundColor: colors.backgroundCard,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
  },
  sheetHandleIndicator: {
    backgroundColor: colors.border,
    width: scaleWidth(40),
  },
  formContent: {
    flexGrow: 1,
    padding: spacing.screenPadding,
    paddingTop: scaleHeight(56),
  },
  // ——— Module d'accueil (bookTrip) ———
  bookTripSection: {},
  bookTripWelcome: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.gapMd,
    paddingHorizontal: spacing.gapLg,
    marginBottom: spacing.gapSm,
  },
  bookTripWelcomeText: {
    fontSize: typography.titleSmall,
    fontWeight: '700',
    color: colors.text,
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  bookTripWelcomeSubtext: {
    fontSize: typography.bodySmall,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: scaleHeight(4),
    textAlign: 'center',
  },
  bookTripHeader: {
    marginBottom: spacing.gapXl,
    alignItems: 'center',
  },
  bookTripTitle: {
    fontSize: typography.titleLarge,
    fontWeight: '700',
    color: colors.text,
    marginBottom: spacing.gapSm,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  bookTripSubtitle: {
    fontSize: typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: spacing.gapMd,
  },
  bookTripFormCardWrapper: {
    marginBottom: spacing.gapXl,
    borderRadius: radii.xl,
    overflow: 'hidden',
    ...shadows.subtle,
    ...Platform.select({
      android: {
        borderWidth: 1.5,
        borderColor: colors.primaryBorder,
      },
      default: {},
    }),
  },
  bookTripFormCardBlur: {
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  bookTripFormCard: {
    borderRadius: radii.xl,
    backgroundColor: colors.primary,
    overflow: 'hidden',
  },
  bookTripFormCardInner: {
    paddingTop: spacing.gapMd,
    paddingBottom: spacing.screenPadding,
    paddingHorizontal: spacing.screenPadding,
  },
  bookTripField: {
    marginBottom: spacing.gapLg,
  },
  bookTripFieldLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: scaleHeight(10),
    gap: spacing.gapSm,
  },
  bookTripFieldLabel: {
    fontSize: typography.bodySmall,
    fontWeight: '600',
    color: colors.white,
  },
  bookTripFieldInput: {
    marginTop: spacing.gapXs,
  },
  bookTripInputBox: {
    backgroundColor: colors.white,
    borderRadius: radii.sm,
  },
  bookTripConnector: {
    alignItems: 'center',
    marginVertical: spacing.gapSm,
    height: scaleHeight(32),
    justifyContent: 'center',
  },
  bookTripConnectorLine: {
    width: 2,
    height: scaleHeight(20),
    backgroundColor: colors.white,
    opacity: 0.5,
  },
  bookTripConnectorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.white,
    marginVertical: scaleHeight(2),
  },
  bookTripActions: {
    gap: spacing.gapMd,
  },
  bookTripButtonPrimary: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    padding: spacing.gapLg,
    ...shadows.cardStrong,
  },
  bookTripButtonSecondary: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    padding: spacing.gapLg,
  },
  bookTripButtonMyBookings: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.md,
    padding: spacing.gapLg,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
  },
  bookTripButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gapMd,
  },
  bookTripButtonIconPrimary: {
    width: scaleWidth(44),
    height: scaleWidth(44),
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookTripButtonIconSecondary: {
    width: scaleWidth(44),
    height: scaleWidth(44),
    borderRadius: radii.sm,
    backgroundColor: colors.backgroundCard,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bookTripButtonTextWrap: {
    flex: 1,
  },
  bookTripButtonTitlePrimary: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.white,
    marginBottom: scaleHeight(2),
  },
  bookTripButtonSubtitlePrimary: {
    fontSize: typography.caption,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  bookTripButtonTitleSecondary: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.text,
    marginBottom: scaleHeight(2),
  },
  bookTripButtonSubtitleSecondary: {
    fontSize: typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  bookTripButtonTitleMyBookings: {
    fontSize: typography.body,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: scaleHeight(2),
  },
});

export default HomeScreen;
