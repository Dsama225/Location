import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, Platform, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { colors, spacing, typography, radii } from '@/lib/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  fullWidth = false,
}: ButtonProps) {
  const buttonContent = (
    <>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.white : colors.primary} />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'primary' && styles.primaryButtonText,
            variant === 'secondary' && styles.secondaryButtonText,
            variant === 'outline' && styles.outlineButtonText,
          ]}>
          {title}
        </Text>
      )}
    </>
  );

  // For buttons without borders (outline and secondary), use BlurView with reduced opacity
  if ((variant === 'outline' || variant === 'secondary') && !disabled && !loading) {
    return (
      <TouchableOpacity
        style={[
          styles.button,
          variant === 'outline' && styles.outlineButtonTouchable,
          fullWidth && styles.fullWidth,
          (disabled || loading) && styles.disabledButton,
        ]}
        onPress={onPress}
        disabled={disabled || loading}
        activeOpacity={0.8}>
        {Platform.OS === 'ios' ? (
          <BlurView intensity={60} tint="light" style={[styles.buttonBlur, variant === 'outline' && styles.outlineButtonBlur, variant === 'secondary' && styles.secondaryButtonBlur]}>
            {buttonContent}
          </BlurView>
        ) : (
          <View style={[styles.buttonBlur, variant === 'outline' && styles.outlineButtonBlur, variant === 'secondary' && styles.secondaryButtonBlur]}>
            {buttonContent}
          </View>
        )}
      </TouchableOpacity>
    );
  }

  // Primary button and disabled/loading states use regular styling
  return (
    <TouchableOpacity
      style={[
        styles.button,
        variant === 'primary' && styles.primaryButton,
        variant === 'secondary' && styles.secondaryButton,
        variant === 'outline' && styles.outlineButton,
        variant === 'outline' && styles.outlineButtonTouchable,
        (disabled || loading) && styles.disabledButton,
        fullWidth && styles.fullWidth,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}>
      {buttonContent}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: spacing.gapLg,
    paddingHorizontal: spacing.gapXl,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    backgroundColor: colors.background,
  },
  outlineButton: {
    backgroundColor: 'transparent',
  },
  outlineButtonTouchable: {
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  buttonBlur: {
    paddingVertical: spacing.gapLg,
    paddingHorizontal: spacing.gapXl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    borderRadius: radii.sm,
  },
  outlineButtonBlur: {
    backgroundColor: colors.primaryLight,
    borderRadius: radii.lg,
  },
  secondaryButtonBlur: {
    backgroundColor: 'rgba(13, 93, 46, 0.05)',
  },
  disabledButton: {
    opacity: 0.5,
  },
  fullWidth: {
    width: '100%',
  },
  buttonText: {
    fontSize: typography.body,
    fontWeight: '600',
  },
  primaryButtonText: {
    color: colors.white,
  },
  secondaryButtonText: {
    color: colors.primary,
  },
  outlineButtonText: {
    color: colors.primary,
  },
});
