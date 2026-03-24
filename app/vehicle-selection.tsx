import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { vehicleService, Vehicle } from '@/services/vehicleService';
import { scaleHeight, scaleWidth, scaleFont } from '@/lib/responsive';
import VehicleGallery from '@/components/VehicleGallery';
import { BlurView } from 'expo-blur';
import TabsTabBar from '@/components/TabsTabBar';

// Interface pour les données de l'Étape 1 (Location ou Navette)
interface VTCRentalStep1Data {
  departure_point: string;
  destination: string;
  rental_mode: 'period' | 'package';
  start_date: string;
  start_time: string;
  duration_hours?: number;
  package_id?: string;
  passengers?: number;
  discount_code?: string;
  booking_type?: 'vtc' | 'navette';
  round_trip?: boolean;
  fixed_price?: number;
  predefined_route_id?: string;
}

// Labels français pour les catégories (affichage et filtres)
const CATEGORY_LABELS: Record<string, string> = {
  economique: 'Économique',
  standard: 'Standard',
  confort: 'Confort',
  luxe: 'Luxe',
  premium: 'Premium',
};

function getCategoryLabel(cat: string | undefined): string {
  if (!cat) return 'Non précisée';
  return CATEGORY_LABELS[cat.toLowerCase()] ?? cat;
}

export default function VehicleSelectionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    step1Data?: string;
  }>();

  // Parser les données de l'étape 1 depuis les paramètres
  const step1Data: VTCRentalStep1Data | null = params.step1Data 
    ? JSON.parse(decodeURIComponent(params.step1Data))
    : null;

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]); // Tous les véhicules non filtrés
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [apiCategories, setApiCategories] = useState<string[]>([]);

  // Catégories : union API (GET /api/vehicles/categories) + catégories des véhicules extraites des véhicules (valeurs renvoyées par l’API / base)
  const categories = useMemo(() => {
    const fromVehicles = Array.from(
      new Set(allVehicles.map(v => v.category).filter(Boolean))
    ) as string[];
    const merged = [...new Set([...apiCategories, ...fromVehicles])].sort();
    if (__DEV__ && (apiCategories.length > 0 || allVehicles.length > 0)) {
      console.log('[VehicleSelection] Catégories reçues de l’API:', merged, 'véhicules:', allVehicles.length);
    }
    return merged.map(cat => ({
        id: cat,
        label: getCategoryLabel(cat),
      }));
  }, [allVehicles, apiCategories]);

  /**
   * Applique les filtres sur les véhicules
   */
  function applyFilters(vehiclesList: Vehicle[], categoryFilter: string | null) {
    let filtered = [...vehiclesList];

    // Filtre par catégorie
    if (categoryFilter) {
      filtered = filtered.filter(v => v.category === categoryFilter);
    }

    setVehicles(filtered);
  }

  // Appliquer les filtres quand ils changent
  useEffect(() => {
    if (allVehicles.length > 0) {
      applyFilters(allVehicles, selectedFilter);
    }
  }, [selectedFilter, allVehicles]);

  // Charger les véhicules au montage
  useEffect(() => {
    if (step1Data) {
      loadAvailableVehicles();
    } else {
      Alert.alert('Erreur', 'Données manquantes. Retour à l\'accueil.');
      router.back();
    }
  }, []);


  /**
   * Charge les véhicules VTC disponibles
   * Selon la documentation : Tous les véhicules VTC disponibles sont affichés
   */
  async function loadAvailableVehicles() {
    setLoading(true);
    setError(null);
    
    try {
      // Test de connexion au backend avant de charger les véhicules
      if (__DEV__) {
        const { API_CONFIG } = await import('@/config/api');
        console.log('[VehicleSelection] Tentative de connexion à:', API_CONFIG.BASE_URL);
        
        // Test rapide de connexion
        try {
          const healthCheck = await fetch(`${API_CONFIG.BASE_URL}/health`);
          if (!healthCheck.ok) {
            throw new Error(`Backend non accessible (HTTP ${healthCheck.status})`);
          }
          const healthData = await healthCheck.json();
          console.log('[VehicleSelection] Backend accessible:', healthData);
        } catch (healthError: any) {
          console.error('[VehicleSelection] Erreur de connexion au backend:', healthError);
          throw new Error(
            `Impossible de se connecter au serveur backend.\n` +
            `URL: ${API_CONFIG.BASE_URL}\n` +
            `Vérifiez que le serveur est démarré et que l'URL est correcte.`
          );
        }
      }
      
      // Charger tous les véhicules VTC disponibles selon la documentation
      const vehiclesData = await vehicleService.getAvailableVtc();
      setAllVehicles(vehiclesData);
      setVehicles(vehiclesData);
      // Récupérer les catégories via API (GET /api/vehicles/categories) pour les filtres
      vehicleService.getCategories().then(setApiCategories).catch(() => {});
      // Les filtres seront appliqués automatiquement par le useEffect
    } catch (err: any) {
      console.error('[VehicleSelection] Erreur lors du chargement des véhicules:', err);
      
      // Messages d'erreur plus explicites selon le type d'erreur
      if (err.message?.includes('Network request failed') || 
          err.message?.includes('Failed to fetch') ||
          err.message?.includes('NetworkError') ||
          err.code === 'NETWORK_ERROR') {
        const { API_CONFIG } = await import('@/config/api');
        setError(
          `Erreur de connexion. Vérifiez votre connexion internet et que le serveur backend est démarré.\n` +
          `URL utilisée: ${API_CONFIG.BASE_URL}\n` +
          `Endpoint: /api/vehicles/available/vtc`
        );
      } else {
        setError(err.message || 'Impossible de charger les véhicules disponibles');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleVehicleSelection(vehicleId: string) {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) {
      setError('Véhicule non trouvé');
      return;
    }
    
    if (!step1Data) {
      Alert.alert('Erreur', 'Données manquantes. Retour à l\'accueil.');
      router.back();
      return;
    }
    
    // Naviguer vers l'écran de détails du véhicule
    // Passer les données nécessaires : step1Data et vehicleId
    const step1DataEncoded = encodeURIComponent(JSON.stringify(step1Data));
    router.push({
      pathname: '/vehicle-details',
      params: {
        vehicleId: vehicleId,
        step1Data: step1DataEncoded,
      },
    });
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
            
            <View style={styles.locationContainer}>
              <Text style={styles.locationText} numberOfLines={1} ellipsizeMode="tail">
                {step1Data?.destination || 'Sélection de véhicule'}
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
            
            <View style={styles.locationContainer}>
              <Text style={styles.locationText} numberOfLines={1} ellipsizeMode="tail">
                {step1Data?.destination || 'Sélection de véhicule'}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Filters */}
      {categories.length > 0 && (
        <View style={styles.filtersWrapper}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={60} tint="light" style={styles.filtersBlur}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersContainer}
                contentContainerStyle={styles.filtersContent}
              >
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedFilter === null && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedFilter(null)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedFilter === null && styles.filterTextActive
                    ]}
                  >
                    Tous
                  </Text>
                </TouchableOpacity>
                
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.filterButton,
                      selectedFilter === category.id && styles.filterButtonActive
                    ]}
                    onPress={() => setSelectedFilter(selectedFilter === category.id ? null : category.id)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selectedFilter === category.id && styles.filterTextActive
                      ]}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </BlurView>
          ) : (
            <View style={styles.filtersAndroid}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.filtersContainer}
                contentContainerStyle={styles.filtersContent}
              >
                <TouchableOpacity
                  style={[
                    styles.filterButton,
                    selectedFilter === null && styles.filterButtonActive
                  ]}
                  onPress={() => setSelectedFilter(null)}
                >
                  <Text
                    style={[
                      styles.filterText,
                      selectedFilter === null && styles.filterTextActive
                    ]}
                  >
                    Tous
                  </Text>
                </TouchableOpacity>
                
                {categories.map((category) => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.filterButton,
                      selectedFilter === category.id && styles.filterButtonActive
                    ]}
                    onPress={() => setSelectedFilter(selectedFilter === category.id ? null : category.id)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        selectedFilter === category.id && styles.filterTextActive
                      ]}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      {/* Popular Section */}
      <View style={styles.popularHeader}>
        <Text style={styles.popularTitle}>Sélectionnez un véhicule</Text>
      </View>

      {/* Liste des véhicules en cartes */}
      <ScrollView 
        style={styles.vehicleList}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {error && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity 
              style={styles.retryButton}
              onPress={loadAvailableVehicles}
            >
              <Text style={styles.retryButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        )}

        {loading && !error && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0D5D2E" />
            <Text style={styles.loadingText}>Chargement des véhicules...</Text>
          </View>
        )}

        {!loading && !error && vehicles.length === 0 && (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aucun véhicule disponible</Text>
          </View>
        )}

        {!loading && !error && vehicles.map((vehicle) => (
          <TouchableOpacity
            key={vehicle.id}
            style={styles.vehicleCard}
            onPress={() => handleVehicleSelection(vehicle.id)}
            activeOpacity={0.7}
          >
            {Platform.OS === 'ios' ? (
              <BlurView intensity={80} tint="light" style={styles.vehicleCardBlur}>
                {/* Galerie véhicule */}
                <View style={styles.vehicleImageContainer}>
                  <VehicleGallery
                    vehicle={vehicle}
                    height={scaleHeight(320)}
                  />
                </View>

                {/* Informations du véhicule sous l'image */}
                <View style={styles.vehicleInfoSection}>
                  <View style={styles.vehicleNameRow}>
                    <Text style={styles.vehicleName}>
                      {vehicle.make} {vehicle.model}
                    </Text>
                    {vehicle.license_plate && (
                      <Text style={styles.vehiclePlate}>
                        {vehicle.license_plate}
                      </Text>
                    )}
                  </View>
                  {vehicle.category && (
                    <View style={[
                      styles.vehicleCategoryBadge,
                      String(vehicle.category).toLowerCase() === 'confort' && styles.vehicleCategoryBadgeConfort
                    ]}>
                      <Text style={[
                        styles.vehicleCategory,
                        String(vehicle.category).toLowerCase() === 'confort' && styles.vehicleCategoryConfort
                      ]}>
                        {getCategoryLabel(vehicle.category)}
                      </Text>
                    </View>
                  )}
                </View>
              </BlurView>
            ) : (
              <>
                {/* Galerie véhicule */}
                <View style={styles.vehicleImageContainer}>
                  <VehicleGallery
                    vehicle={vehicle}
                    height={scaleHeight(320)}
                  />
                </View>

                {/* Informations du véhicule sous l'image */}
                <View style={styles.vehicleInfoSection}>
                  <View style={styles.vehicleNameRow}>
                    <Text style={styles.vehicleName}>
                      {vehicle.make} {vehicle.model}
                    </Text>
                    {vehicle.license_plate && (
                      <Text style={styles.vehiclePlate}>
                        {vehicle.license_plate}
                      </Text>
                    )}
                  </View>
                  {vehicle.category && (
                    <View style={[
                      styles.vehicleCategoryBadge,
                      String(vehicle.category).toLowerCase() === 'confort' && styles.vehicleCategoryBadgeConfort
                    ]}>
                      <Text style={[
                        styles.vehicleCategory,
                        String(vehicle.category).toLowerCase() === 'confort' && styles.vehicleCategoryConfort
                      ]}>
                        {getCategoryLabel(vehicle.category)}
                      </Text>
                    </View>
                  )}
                </View>
              </>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* TabBar identique aux autres écrans */}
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
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 0,
  },
  backButton: {
    padding: scaleWidth(8),
  },
  locationContainer: {
    flex: 1,
    alignItems: 'center',
  },
  locationLabel: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    marginBottom: scaleHeight(4),
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(4),
  },
  locationText: {
    fontSize: scaleFont(18),
    fontWeight: '600',
    color: '#030303',
  },
  notificationButton: {
    padding: scaleWidth(8),
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: scaleHeight(6),
    right: scaleWidth(6),
    width: scaleWidth(8),
    height: scaleWidth(8),
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  filtersWrapper: {
    height: scaleHeight(48),
    marginBottom: scaleHeight(16) * 0.7,
  },
  filtersBlur: {
    height: '100%',
    paddingHorizontal: scaleWidth(20),
  },
  filtersAndroid: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: scaleWidth(20),
  },
  filtersContainer: {
    height: '100%',
  },
  filtersContent: {
    paddingHorizontal: 0,
    gap: scaleWidth(12) * 0.7,
    alignItems: 'center',
  },
  filterButton: {
    paddingHorizontal: scaleWidth(16) * 0.7,
    paddingVertical: scaleHeight(8) * 0.7,
    borderRadius: 20 * 0.7,
    backgroundColor: Platform.OS === 'ios' ? 'rgba(255, 255, 255, 0.95)' : '#FFFFFF',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
    // Ombre douce (+30%)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.195,
    shadowRadius: 5,
    elevation: 4,
  },
  filterButtonActive: {
    backgroundColor: '#0D5D2E',
  },
  filterText: {
    fontSize: scaleFont(14) * 0.7,
    color: '#8E8E93',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: scaleFont(14) * 0.7,
  },
  popularHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scaleWidth(0),
    marginBottom: scaleHeight(16),
    marginLeft: '5%',
  },
  popularTitle: {
    fontSize: scaleFont(24),
    fontWeight: '700',
    color: '#030303',
  },
  seeAllText: {
    fontSize: scaleFont(14),
    color: '#0D5D2E',
    fontWeight: '600',
  },
  vehicleList: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: scaleHeight(100), // Padding bottom uniforme pour laisser de l'espace pour la TabBar
    paddingTop: scaleHeight(8),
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
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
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
    // Ombre douce (+30%)
    shadowColor: '#0D5D2E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.39,
    shadowRadius: 10,
    elevation: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: scaleFont(14),
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
  },
  emptyText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    textAlign: 'center',
  },
  // Cadre vert (thème app), bordures arrondies 20% (style moderne)
  vehicleCard: {
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(10),
    marginBottom: scaleHeight(16),
    marginHorizontal: scaleWidth(20),
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#0D5D2E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  vehicleCardBlur: {
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(10),
    ...Platform.select({
      ios: {
        shadowColor: '#0D5D2E',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 12,
      },
      android: { elevation: 4 },
    }),
  },
  vehicleImageContainer: {
    position: 'relative',
    width: '100%',
    marginBottom: 0,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F8FAFC',
    minHeight: scaleHeight(200),
  },
  vehicleInfoSection: {
    padding: scaleWidth(16),
    paddingTop: scaleHeight(12),
    borderTopWidth: 0,
  },
  vehicleNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scaleHeight(4),
  },
  vehicleName: {
    fontSize: scaleFont(20),
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: '#030303',
    flex: 1,
  },
  vehiclePlate: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    fontWeight: '500',
    marginLeft: scaleWidth(12),
  },
  vehicleCategoryBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: scaleWidth(10),
    paddingVertical: scaleHeight(4),
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    marginTop: scaleHeight(4),
  },
  vehicleCategoryBadgeConfort: {
    backgroundColor: '#0D5D2E',
  },
  vehicleCategory: {
    fontSize: scaleFont(12),
    color: '#8E8E93',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  vehicleCategoryConfort: {
    color: '#FFFFFF',
  },
});
