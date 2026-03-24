import { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, ActivityIndicator, useWindowDimensions, Platform, Animated, Easing, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { Asset } from 'expo-asset';
import { CarSilhouette } from './CarSilhouette';

const splashSvg = require('@/assets/images/next-animated.svg');

/** Paramètres du splash Android : voiture entre carrefour (jaune/vert) et "NEXT" */
const ANDROID_SPLASH = {
  /** Position verticale de la bande de passage (entre carrefour et NEXT), en % */
  carStripTopPercent: 47,
  /** Hauteur de la bande en px */
  carStripHeight: 36,
  /** Taille de la voiture (largeur, hauteur) */
  carWidth: 52,
  carHeight: 26,
  /** Durée d’une traversée gauche → droite (ms) */
  animationDuration: 2600,
  /** Décalage hors écran (px) pour départ/arrivée */
  offset: 64,
};

export function AnimatedLogoSplash() {
  const [uri, setUri] = useState<string | null>(null);
  const { width: screenWidth } = useWindowDimensions();
  const isAndroid = Platform.OS === 'android';
  const config = isAndroid ? ANDROID_SPLASH : { carStripTopPercent: 48, carStripHeight: 32, carWidth: 48, carHeight: 24, animationDuration: 2500, offset: 60 };

  const translateX = useRef(new Animated.Value(-config.offset)).current;

  useEffect(() => {
    const run = () => {
      Animated.timing(translateX, {
        toValue: screenWidth + config.offset,
        duration: config.animationDuration,
        useNativeDriver: true,
        easing: Easing.inOut(Easing.ease),
      }).start(({ finished }) => {
        if (finished) {
          translateX.setValue(-config.offset);
          run();
        }
      });
    };
    run();
  }, [screenWidth, config.animationDuration, config.offset]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const asset = Asset.fromModule(splashSvg);
        await asset.downloadAsync();
        if (!cancelled && asset.localUri) {
          setUri(asset.localUri);
        }
      } catch {
        if (!cancelled) setUri(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!uri) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#0D5D2E" />
      </View>
    );
  }

  const html = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<style>*{margin:0;padding:0}html,body{width:100%;height:100%;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}object{max-width:90%;max-height:90%;width:auto;height:auto}</style>
</head>
<body>
<object data="${uri}" type="image/svg+xml"></object>
</body>
</html>`;

  const carStripStyle: ViewStyle[] = [
    styles.carStrip,
    {
      top: `${config.carStripTopPercent}%` as unknown as number,
      height: config.carStripHeight,
    },
  ];

  return (
    <View style={styles.container}>
      <WebView
        source={{ html }}
        style={styles.webview}
        scrollEnabled={false}
        scalesPageToFit
        originWhitelist={['*']}
      />
      {/* Android (et autres) : bande entre carrefour et NEXT, voiture qui traverse sans masquer le logo (Animated RN, pas Reanimated/Worklets) */}
      <View style={carStripStyle} pointerEvents="none">
        <Animated.View style={[styles.carWrap, { transform: [{ translateX }] }]}>
          <CarSilhouette width={config.carWidth} height={config.carHeight} color="#0D5D2E" />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
  },
  webview: {
    flex: 1,
    width: '100%',
    backgroundColor: 'transparent',
  },
  carStrip: {
    position: 'absolute',
    left: 0,
    right: 0,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  carWrap: {
    position: 'absolute',
    left: 0,
  },
});
