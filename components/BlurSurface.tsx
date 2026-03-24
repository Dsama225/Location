/**
 * Surface avec effet blur sur iOS et fond opaque sur Android.
 * Évite la duplication Platform.OS ? BlurView : View dans toute l'app.
 */

import { View, ViewProps, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors } from '@/lib/theme';

interface BlurSurfaceProps extends ViewProps {
  /** Intensité du blur (iOS uniquement). Défaut 80. */
  intensity?: number;
  /** Teinte du blur. Défaut 'light'. */
  tint?: 'light' | 'dark' | 'default';
  /** Couleur de fond sur Android (quand pas de BlurView). Défaut theme.background */
  androidBackground?: string;
  children: React.ReactNode;
}

export function BlurSurface({
  intensity = 80,
  tint = 'light',
  androidBackground = colors.background,
  style,
  children,
  ...rest
}: BlurSurfaceProps) {
  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={intensity}
        tint={tint}
        style={[styles.blur, style]}
        {...rest}
      >
        {children}
      </BlurView>
    );
  }
  return (
    <View style={[styles.android, { backgroundColor: androidBackground }, style]} {...rest}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  blur: {
    overflow: 'hidden',
  },
  android: {
    overflow: 'hidden',
  },
});

export default BlurSurface;
