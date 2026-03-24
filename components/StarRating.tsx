import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { scaleWidth, scaleHeight, scaleFont } from '@/lib/responsive';

interface StarRatingProps {
  rating: number;
  onRatingChange?: (rating: number) => void;
  maxRating?: number;
  size?: number;
  readonly?: boolean;
  color?: string;
  emptyColor?: string;
}

export default function StarRating({
  rating,
  onRatingChange,
  maxRating = 5,
  size = 20,
  readonly = false,
  color = '#FFD700',
  emptyColor = '#E5E5E5',
}: StarRatingProps) {
  const handlePress = (selectedRating: number) => {
    if (!readonly && onRatingChange) {
      onRatingChange(selectedRating);
    }
  };

  return (
    <View style={styles.container}>
      {Array.from({ length: maxRating }, (_, index) => {
        const starValue = index + 1;
        const isFilled = starValue <= rating;

        return (
          <TouchableOpacity
            key={starValue}
            onPress={() => handlePress(starValue)}
            disabled={readonly}
            activeOpacity={readonly ? 1 : 0.7}
            style={styles.starButton}
          >
            <Star
              size={size}
              fill={isFilled ? color : 'none'}
              color={isFilled ? color : emptyColor}
              strokeWidth={isFilled ? 0 : 1.5}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scaleWidth(4),
  },
  starButton: {
    padding: scaleWidth(2),
  },
});
