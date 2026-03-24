import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Vehicle } from '@/services/vehicleService';
import { scaleWidth, scaleHeight, scaleFont, screenDimensions } from '@/lib/responsive';
import { Car } from 'lucide-react-native';
import { getVehicleThumbnailUrl } from '@/lib/vehicleGallery';

interface VehicleImageGridProps {
  vehicles: Vehicle[];
  onVehiclePress: (vehicleId: string) => void;
  loading?: boolean;
}

/**
 * Composant de grille d'images de véhicules (style Instagram)
 * - React Native : Utilise FlatList avec numColumns={2}
 * - Web : Utilise CSS Grid avec gridTemplateColumns: repeat(2, 1fr)
 */
export default function VehicleImageGrid({
  vehicles,
  onVehiclePress,
  loading = false,
}: VehicleImageGridProps) {

  // Render pour Web avec CSS Grid
  if (Platform.OS === 'web') {
    return (
      <View style={styles.webContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#0D5D2E" />
            <Text style={styles.loadingText}>Chargement...</Text>
          </View>
        ) : vehicles.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>Aucun véhicule disponible</Text>
          </View>
        ) : (
          <View
            style={[
              styles.webGrid,
              {
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: `${scaleWidth(16)}px`,
                padding: `0 ${scaleWidth(20)}px ${scaleHeight(16)}px`,
              } as Record<string, unknown>,
            ]}
          >
            {vehicles.map((vehicle) => {
              const thumb = getVehicleThumbnailUrl(vehicle);
              return (
              <TouchableOpacity
                key={vehicle.id}
                style={[
                  styles.webGridItem,
                  {
                    aspectRatio: 1,
                    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.1)',
                    cursor: 'pointer',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                  } as Record<string, unknown>,
                ]}
                onPress={() => onVehiclePress(vehicle.id)}
                activeOpacity={0.8}
                // @ts-ignore - Event handlers pour le web
                onMouseEnter={(e: any) => {
                  if (e.target) {
                    e.target.style.transform = 'scale(1.02)';
                    e.target.style.boxShadow = '0px 4px 12px rgba(0, 0, 0, 0.15)';
                  }
                }}
                onMouseLeave={(e: any) => {
                  if (e.target) {
                    e.target.style.transform = 'scale(1)';
                    e.target.style.boxShadow = '0px 2px 8px rgba(0, 0, 0, 0.1)';
                  }
                }}
              >
                <View style={styles.imageWrapper}>
                  {thumb ? (
                    <Image
                      source={{ uri: thumb }}
                      style={styles.gridImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <View style={styles.imagePlaceholder}>
                      <Car size={32} color="#8E8E93" />
                      <Text style={styles.placeholderText}>Pas d'image</Text>
                    </View>
                  )}
                  
                  {/* Overlay avec informations du véhicule */}
                  <View style={styles.imageOverlay}>
                    <View style={styles.overlayContent}>
                      <Text style={styles.vehicleNameOverlay} numberOfLines={1}>
                        {vehicle.make} {vehicle.model}
                      </Text>
                      {(vehicle.effective_daily_rate || vehicle.hourly_rate) && (
                        <Text style={styles.priceOverlay} numberOfLines={1}>
                          {vehicle.effective_daily_rate
                            ? `${vehicle.effective_daily_rate.toLocaleString()} XOF/j`
                            : vehicle.hourly_rate
                              ? `${(vehicle.hourly_rate * 8).toLocaleString()} XOF/j`
                              : ''}
                        </Text>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
            })}
          </View>
        )}
      </View>
    );
  }

  // Render item pour FlatList (React Native)
  const renderGridItem = ({ item }: { item: Vehicle }) => {
    const thumb = getVehicleThumbnailUrl(item);
    return (
    <TouchableOpacity
      style={styles.gridItem}
      onPress={() => onVehiclePress(item.id)}
      activeOpacity={0.8}
    >
      <View style={styles.imageWrapper}>
        {thumb ? (
          <Image
            source={{ uri: thumb }}
            style={styles.gridImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Car size={32} color="#8E8E93" />
            <Text style={styles.placeholderText}>Pas d'image</Text>
          </View>
        )}
        
        {/* Overlay avec informations du véhicule */}
        <View style={styles.imageOverlay}>
          <View style={styles.overlayContent}>
            <Text style={styles.vehicleNameOverlay} numberOfLines={1}>
              {item.make} {item.model}
            </Text>
            {(item.effective_daily_rate || item.hourly_rate) && (
              <Text style={styles.priceOverlay} numberOfLines={1}>
                {item.effective_daily_rate
                  ? `${item.effective_daily_rate.toLocaleString()} XOF/j`
                  : item.hourly_rate
                    ? `${(item.hourly_rate * 8).toLocaleString()} XOF/j`
                    : ''}
              </Text>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
  };

  // Render pour React Native avec FlatList
  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#0D5D2E" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : vehicles.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Aucun véhicule disponible</Text>
        </View>
      ) : (
        <FlatList
          data={vehicles}
          renderItem={renderGridItem}
          keyExtractor={(item) => item.id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          scrollEnabled={false} // Le scroll est géré par le parent ScrollView
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  webContainer: {
    width: '100%',
  },
  // Styles pour React Native FlatList
  listContent: {
    paddingHorizontal: scaleWidth(20),
    paddingBottom: scaleHeight(16),
  },
  row: {
    justifyContent: 'space-between',
    paddingHorizontal: scaleWidth(4), // Petit padding pour l'espacement entre colonnes
  },
  gridItem: {
    flex: 1,
    marginHorizontal: scaleWidth(4),
    marginBottom: scaleHeight(16),
    aspectRatio: 1, // Format carré comme Instagram
    borderRadius: 16,
    overflow: 'visible',
    backgroundColor: '#fafef2',
    paddingHorizontal: scaleWidth(8),
    paddingVertical: scaleHeight(8),
    // Ombre douce (+30%) : 0px 8px 42px rgba(0, 0, 0, 0.39)
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.39,
    shadowRadius: 42,
    elevation: 10,
    maxWidth: (screenDimensions.width - scaleWidth(60)) / 2, // Largeur maximale pour 2 colonnes
  },
  // Styles pour Web CSS Grid
  webGrid: {
    width: '100%',
  },
  webGridItem: {
    borderRadius: 16,
    overflow: 'visible',
    backgroundColor: '#fafef2',
    paddingHorizontal: scaleWidth(8),
    paddingVertical: scaleHeight(8),
  },
  imageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
    borderRadius: 12,
    overflow: 'hidden',
  },
  gridImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fafef2',
    borderRadius: 12,
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fafef2',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  placeholderText: {
    marginTop: scaleHeight(8),
    fontSize: scaleFont(12),
    color: '#8E8E93',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: scaleWidth(12),
    paddingVertical: scaleHeight(10),
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
  },
  overlayContent: {
    flexDirection: 'column',
  },
  vehicleNameOverlay: {
    fontSize: scaleFont(14),
    fontFamily: 'Inter-Bold',
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: scaleHeight(2),
  },
  priceOverlay: {
    fontSize: scaleFont(12),
    fontWeight: '600',
    color: '#F8CC11',
  },
  loadingContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: scaleHeight(12),
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  emptyContainer: {
    paddingVertical: scaleHeight(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: scaleFont(14),
    color: '#8E8E93',
    textAlign: 'center',
  },
});
