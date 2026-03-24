import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import type { Region } from 'react-native-maps';
import { Platform } from 'react-native';

export interface UserLocation {
  address: string;
  latitude: number;
  longitude: number;
}

export interface HomeMapProps {
  initialRegion: Region;
  departure: UserLocation | null;
  destination: UserLocation | null;
  mapRef: React.RefObject<MapView | null>;
  onMapReady: () => void;
  onPress?: () => void;
  style?: object;
}

function HomeMap({
  initialRegion,
  departure,
  destination,
  mapRef,
  onMapReady,
  onPress,
  style,
}: HomeMapProps) {
  const mapOverlays = useMemo(
    () => (
      <>
        {departure && (
          <Marker
            coordinate={{
              latitude: departure.latitude,
              longitude: departure.longitude,
            }}
            title="Point de départ"
            pinColor="#0D5D2E"
          />
        )}
        {destination && (
          <Marker
            coordinate={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            title="Destination"
            pinColor="#F8CC11"
          />
        )}
        {departure && destination && (
          <Polyline
            coordinates={[
              { latitude: departure.latitude, longitude: departure.longitude },
              { latitude: destination.latitude, longitude: destination.longitude },
            ]}
            strokeColor="#0D5D2E"
            strokeWidth={3}
          />
        )}
      </>
    ),
    [departure, destination]
  );

  return (
    <MapView
      ref={mapRef}
      style={[styles.map, style]}
      provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
      initialRegion={initialRegion}
      showsUserLocation
      showsMyLocationButton={false}
      mapType="standard"
      loadingEnabled
      moveOnMarkerPress={false}
      scrollEnabled
      zoomEnabled
      pitchEnabled
      rotateEnabled
      onMapReady={onMapReady}
      onPress={onPress}
    >
      {mapOverlays}
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
    height: '100%',
  },
});

export default React.memo(HomeMap);
