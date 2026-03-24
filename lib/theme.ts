/**
 * Thème central de l'application — couleurs, espacements, typographie.
 * Utilise les helpers responsives pour une cohérence sur tous les écrans.
 */

import {
  scaleWidth,
  scaleHeight,
  scaleFont,
  getHorizontalPadding,
  getVerticalPadding,
  getCardPadding,
} from '@/lib/responsive';
import { Platform } from 'react-native';

// ——— Couleurs (une seule source de vérité)
export const colors = {
  // Primaire (vert marque)
  primary: '#0D5D2E',
  primaryLight: 'rgba(13, 93, 46, 0.12)',
  primaryBorder: 'rgba(13, 93, 46, 0.35)',
  primarySoft: '#E6F4EF',

  // Arrière-plans
  background: 'rgba(255, 255, 255, 0.95)',
  backgroundCard: '#FFFFFF',
  backgroundCardAlt: '#fafef2',

  // Texte
  text: '#1C1C1E',
  textSecondary: '#8E8E93',
  textDark: '#030303',

  // UI
  border: '#E5E5EA',
  borderLight: 'rgba(255, 255, 255, 0.95)',
  white: '#FFFFFF',

  // Statut
  success: '#0D5D2E',
  successBadge: '#34C759',
  warning: '#F8CC11',
  error: '#FF3B30',
  info: '#007AFF',

  // Tab bar
  tabIcon: '#1C1C1E',
  tabActiveBg: 'rgba(0, 0, 0, 0.06)',
} as const;

// ——— Espacements (responsives, calculés au chargement)
export const spacing = {
  horizontal: getHorizontalPadding(),
  vertical: getVerticalPadding(),
  card: getCardPadding(),
  screenPadding: scaleWidth(20),
  headerPaddingTop: scaleHeight(16),
  headerPaddingBottom: scaleHeight(16),
  gapXs: scaleWidth(4),
  gapSm: scaleWidth(8),
  gapMd: scaleWidth(12),
  gapLg: scaleWidth(16),
  gapXl: scaleWidth(24),
} as const;

// ——— Typographie (tailles scalées)
export const typography = {
  titleLarge: scaleFont(28, 24, 32),
  title: scaleFont(20, 18, 22),
  titleSmall: scaleFont(18),
  body: scaleFont(16),
  bodySmall: scaleFont(14),
  caption: scaleFont(12),
  captionSmall: scaleFont(11),
  overline: scaleFont(10, 9, 11),
} as const;

// ——— Rayons de bordure
export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

// ——— Ombres (cohérentes iOS/Android)
export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.1,
      shadowRadius: 8,
    },
    android: { elevation: 3 },
    default: {},
  }),
  cardStrong: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 12,
    },
    android: { elevation: 6 },
    default: {},
  }),
  button: Platform.select({
    ios: {
      shadowColor: '#0D5D2E',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
    },
    android: { elevation: 6 },
    default: {},
  }),
  subtle: Platform.select({
    ios: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
    },
    android: { elevation: 2 },
    default: {},
  }),
} as const;

// ——— Styles de base réutilisables (objets plats pour StyleSheet.create ou spread)
export const commonStyles = {
  screenContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  sectionTitle: {
    fontSize: typography.title,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: spacing.gapLg,
  },
  bodyText: {
    fontSize: typography.bodySmall,
    color: colors.textSecondary,
  },
  label: {
    fontSize: typography.bodySmall,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: spacing.gapSm,
  },
} as const;

export default { colors, spacing, typography, radii, shadows, commonStyles };
