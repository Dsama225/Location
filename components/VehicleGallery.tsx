import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  ActivityIndicator,
  NativeSyntheticEvent,
  NativeScrollEvent,
  LayoutChangeEvent,
  Animated,
  Platform,
} from 'react-native';
import { Car } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { scaleWidth, scaleHeight, scaleFont } from '@/lib/responsive';
import { getVehicleGalleryUrls, type VehicleGallerySource } from '@/lib/vehicleGallery';

/** Véhicule ou objet véhicule-like (ex. booking.vehicles) pour la galerie. */
export type VehicleGalleryVehicle = VehicleGallerySource & { id: string };

interface VehicleGalleryProps {
  vehicle: VehicleGalleryVehicle | null;
  loading?: boolean;
  height?: number;
}

/**
 * Galerie d'images d'un véhicule (photo_url + extra_photo_urls).
 * Carousel horizontal moderne avec pagination animée, boutons de navigation et effets visuels.
 */
export default function VehicleGallery({
  vehicle,
  loading = false,
  height = scaleHeight(420),
}: VehicleGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const galleryUrls = vehicle ? getVehicleGalleryUrls(vehicle) : [];

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    const { width } = e.nativeEvent.layout;
    if (width > 0) {
      setContainerWidth(width);
    }
  }, []);

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (containerWidth === 0) return;
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / containerWidth);
    const newIndex = Math.max(0, Math.min(index, galleryUrls.length - 1));
    setActiveIndex(newIndex);
    
    // Animer la valeur de scroll pour les effets
    scrollX.setValue(x);
  }, [containerWidth, galleryUrls.length, scrollX]);


  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { height }]}>
        <ActivityIndicator size="large" color="#0D5D2E" />
        <Text style={styles.loadingText}>Chargement des images…</Text>
      </View>
    );
  }

  if (!vehicle || galleryUrls.length === 0) {
    return (
      <View style={[styles.container, styles.placeholder, { height }]}>
        <View style={styles.placeholderIcon}>
          <Car size={48} color="#8E8E93" strokeWidth={1.5} />
        </View>
        <Text style={styles.placeholderText}>Aucune image</Text>
      </View>
    );
  }

  return (
    <View style={[styles.wrapper, { height }]} onLayout={onLayout}>
      <View style={[styles.flatListWrapper, { height, minHeight: height }]}>
        <FlatList
          ref={flatListRef}
          data={galleryUrls}
          keyExtractor={(_, i) => `${vehicle.id}-img-${i}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          style={styles.flatList}
          contentContainerStyle={styles.flatListContent}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false, listener: onScroll }
        )}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({
          length: containerWidth || 0,
          offset: (containerWidth || 0) * index,
          index,
        })}
        renderItem={({ item, index }) => {
          if (containerWidth === 0) {
            return (
              <View style={[styles.slide, { width: '100%', height }]}>
                <View style={styles.imageContainer}>
                  <Image
                    source={{ uri: item }}
                    style={[styles.image, { height }]}
                    resizeMode="contain"
                  />
                </View>
              </View>
            );
          }

          const inputRange = [
            (index - 1) * containerWidth,
            index * containerWidth,
            (index + 1) * containerWidth,
          ];
          
          const scale = scrollX.interpolate({
            inputRange,
            outputRange: [0.95, 1, 0.95],
            extrapolate: 'clamp',
          });

          const opacity = scrollX.interpolate({
            inputRange,
            outputRange: [1, 1, 1], // Opacité complète pour toutes les images
            extrapolate: 'clamp',
          });

          return (
            <Animated.View 
              style={[
                styles.slide, 
                { 
                  width: containerWidth, 
                  height,
                  transform: [{ scale }],
                  opacity,
                }
              ]}
            >
              <View style={styles.imageContainer}>
                <Image
                  source={{ uri: item }}
                  style={[styles.image, { height }]}
                  resizeMode="contain"
                />
              </View>
            </Animated.View>
          );
        }}
        />
      </View>

      {/* Pagination moderne et compteur */}
      {galleryUrls.length > 1 && (
        <>
          <View style={styles.pagination}>
            {(() => {
              const MAX_DOTS = 5; // Nombre maximum de points affichés
              const totalImages = galleryUrls.length;
              
              // Si on a moins d'images que le maximum, afficher tous les points
              if (totalImages <= MAX_DOTS) {
                return galleryUrls.map((_, i) => {
                  const inputRange = [
                    (i - 1) * containerWidth,
                    i * containerWidth,
                    (i + 1) * containerWidth,
                  ];
                  
                  const dotWidth = scrollX.interpolate({
                    inputRange,
                    outputRange: [scaleWidth(8), scaleWidth(24), scaleWidth(8)],
                    extrapolate: 'clamp',
                  });

                  const dotOpacity = scrollX.interpolate({
                    inputRange,
                    outputRange: [0.4, 1, 0.4],
                    extrapolate: 'clamp',
                  });

                  return (
                    <Animated.View
                      key={i}
                      style={[
                        styles.dot,
                        {
                          width: i === activeIndex ? dotWidth : scaleWidth(8),
                          opacity: i === activeIndex ? dotOpacity : 0.5,
                        },
                        i === activeIndex && styles.dotActive,
                      ]}
                    />
                  );
                });
              }
              
              // Sinon, afficher seulement les points autour de l'index actif
              const halfRange = Math.floor(MAX_DOTS / 2);
              let startIndex = Math.max(0, activeIndex - halfRange);
              let endIndex = Math.min(totalImages - 1, activeIndex + halfRange);
              
              // Ajuster si on est proche du début ou de la fin
              if (endIndex - startIndex < MAX_DOTS - 1) {
                if (startIndex === 0) {
                  endIndex = Math.min(totalImages - 1, MAX_DOTS - 1);
                } else if (endIndex === totalImages - 1) {
                  startIndex = Math.max(0, totalImages - MAX_DOTS);
                }
              }
              
              const dotsToShow: number[] = [];
              for (let i = startIndex; i <= endIndex; i++) {
                dotsToShow.push(i);
              }
              
              return dotsToShow.map((i) => {
                const inputRange = [
                  (i - 1) * containerWidth,
                  i * containerWidth,
                  (i + 1) * containerWidth,
                ];
                
                const dotWidth = scrollX.interpolate({
                  inputRange,
                  outputRange: [scaleWidth(8), scaleWidth(24), scaleWidth(8)],
                  extrapolate: 'clamp',
                });

                const dotOpacity = scrollX.interpolate({
                  inputRange,
                  outputRange: [0.4, 1, 0.4],
                  extrapolate: 'clamp',
                });

                return (
                  <Animated.View
                    key={i}
                    style={[
                      styles.dot,
                      {
                        width: i === activeIndex ? dotWidth : scaleWidth(8),
                        opacity: i === activeIndex ? dotOpacity : 0.5,
                      },
                      i === activeIndex && styles.dotActive,
                    ]}
                  />
                );
              });
            })()}
          </View>

          {/* Compteur moderne */}
          {Platform.OS === 'ios' ? (
            <BlurView intensity={80} tint="dark" style={styles.counter}>
              <Text style={styles.counterText}>
                {activeIndex + 1} / {galleryUrls.length}
              </Text>
            </BlurView>
          ) : (
            <View style={styles.counter}>
              <Text style={styles.counterText}>
                {activeIndex + 1} / {galleryUrls.length}
              </Text>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    width: '100%',
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
  },
  flatListWrapper: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  flatList: {
    width: '100%',
    height: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  flatListContent: {
    // Pas de borderRadius ici car il est déjà sur le wrapper
  },
  container: {
    width: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: scaleHeight(12),
    fontSize: scaleFont(14),
    color: '#8E8E93',
  },
  placeholder: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
    overflow: 'hidden',
  },
  placeholderIcon: {
    opacity: 0.6,
  },
  placeholderText: {
    marginTop: scaleHeight(12),
    fontSize: scaleFont(15),
    color: '#8E8E93',
    fontWeight: '500',
  },
  slide: {
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 16,
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
  },
  pagination: {
    position: 'absolute',
    bottom: scaleHeight(24),
    alignSelf: 'center', // Centre la pagination et limite sa largeur au contenu
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: scaleWidth(8),
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(12),
    ...Platform.select({
      ios: {
        backgroundColor: 'rgba(0, 0, 0, 0.4)',
        borderRadius: 26,
      },
      android: {
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 26,
      },
    }),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  dot: {
    height: scaleWidth(7),
    borderRadius: scaleWidth(3.5),
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    minWidth: scaleWidth(7),
  },
  dotActive: {
    backgroundColor: '#FFFFFF',
    height: scaleWidth(7),
    minWidth: scaleWidth(24),
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  counter: {
    position: 'absolute',
    top: scaleHeight(18),
    right: scaleWidth(18),
    paddingHorizontal: scaleWidth(16),
    paddingVertical: scaleHeight(10),
    borderRadius: 22,
    backgroundColor: Platform.OS === 'ios' ? 'transparent' : 'rgba(0, 0, 0, 0.75)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
    minWidth: scaleWidth(60),
    alignItems: 'center',
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: scaleFont(13),
    fontWeight: '700',
    letterSpacing: 1,
  },
});
