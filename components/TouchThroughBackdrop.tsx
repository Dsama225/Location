import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  Extrapolation,
  type SharedValue,
} from 'react-native-reanimated';

/**
 * Backdrop qui laisse toujours passer les touches vers la carte (pointerEvents='none').
 * Utilisé avec BottomSheet pour que la map reste interactive.
 */
export interface TouchThroughBackdropProps {
  animatedIndex: SharedValue<number>;
  opacity?: number;
  disappearsOnIndex?: number;
  appearsOnIndex?: number;
  style?: object;
}

export function TouchThroughBackdrop({
  animatedIndex,
  opacity = 0.5,
  disappearsOnIndex = 0,
  appearsOnIndex = 1,
  style,
}: TouchThroughBackdropProps) {
  const animatedStyle = useAnimatedStyle(
    () => ({
      opacity: interpolate(
        animatedIndex.value,
        [-1, disappearsOnIndex, appearsOnIndex],
        [0, 0, opacity],
        Extrapolation.CLAMP
      ),
    }),
    [opacity, disappearsOnIndex, appearsOnIndex]
  );

  return (
    <Animated.View
      style={[styles.backdrop, animatedStyle, style]}
      pointerEvents="none"
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'black',
  },
});
