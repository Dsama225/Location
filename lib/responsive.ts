/**
 * Utilitaires pour la responsivité adaptative
 * Adapte les dimensions selon la taille de l'écran
 */

import { Dimensions, Platform, ScaledSize } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Dimensions de référence (iPhone 12/13 Pro - taille standard)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// Points de rupture pour différentes tailles d'écran
const BREAKPOINTS = {
  small: 360,    // Petits smartphones
  medium: 390,   // Smartphones standards
  large: 428,    // Grands smartphones (iPhone 14 Pro Max)
  tablet: 768,   // Tablettes
};

/**
 * Calcule une dimension adaptative basée sur la largeur de l'écran
 * @param baseSize - Taille de base (basée sur BASE_WIDTH)
 * @param minSize - Taille minimale (optionnel)
 * @param maxSize - Taille maximale (optionnel)
 * @returns Dimension adaptée
 */
export function scaleWidth(baseSize: number, minSize?: number, maxSize?: number): number {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  let scaledSize = baseSize * scale;

  if (minSize !== undefined && scaledSize < minSize) {
    scaledSize = minSize;
  }
  if (maxSize !== undefined && scaledSize > maxSize) {
    scaledSize = maxSize;
  }

  return Math.round(scaledSize);
}

/**
 * Calcule une dimension adaptative basée sur la hauteur de l'écran
 * @param baseSize - Taille de base (basée sur BASE_HEIGHT)
 * @param minSize - Taille minimale (optionnel)
 * @param maxSize - Taille maximale (optionnel)
 * @returns Dimension adaptée
 */
export function scaleHeight(baseSize: number, minSize?: number, maxSize?: number): number {
  const scale = SCREEN_HEIGHT / BASE_HEIGHT;
  let scaledSize = baseSize * scale;

  if (minSize !== undefined && scaledSize < minSize) {
    scaledSize = minSize;
  }
  if (maxSize !== undefined && scaledSize > maxSize) {
    scaledSize = maxSize;
  }

  return Math.round(scaledSize);
}

/**
 * Calcule une taille de police adaptative
 * @param baseSize - Taille de base
 * @param minSize - Taille minimale (optionnel)
 * @param maxSize - Taille maximale (optionnel)
 * @returns Taille de police adaptée
 */
export function scaleFont(baseSize: number, minSize?: number, maxSize?: number): number {
  const scale = SCREEN_WIDTH / BASE_WIDTH;
  let scaledSize = baseSize * scale;

  // Ajustement pour les écrans très petits
  if (SCREEN_WIDTH < BREAKPOINTS.small) {
    scaledSize = scaledSize * 0.9;
  }
  // Ajustement pour les tablettes
  if (SCREEN_WIDTH >= BREAKPOINTS.tablet) {
    scaledSize = scaledSize * 1.1;
  }

  if (minSize !== undefined && scaledSize < minSize) {
    scaledSize = minSize;
  }
  if (maxSize !== undefined && scaledSize > maxSize) {
    scaledSize = maxSize;
  }

  return Math.round(scaledSize);
}

/**
 * Calcule un pourcentage de la largeur de l'écran
 * @param percentage - Pourcentage (0-100)
 * @returns Dimension en pixels
 */
export function widthPercentage(percentage: number): number {
  return (SCREEN_WIDTH * percentage) / 100;
}

/**
 * Calcule un pourcentage de la hauteur de l'écran
 * @param percentage - Pourcentage (0-100)
 * @returns Dimension en pixels
 */
export function heightPercentage(percentage: number): number {
  return (SCREEN_HEIGHT * percentage) / 100;
}

/**
 * Détermine si l'écran est petit
 */
export function isSmallScreen(): boolean {
  return SCREEN_WIDTH < BREAKPOINTS.medium;
}

/**
 * Détermine si l'écran est une tablette
 */
export function isTablet(): boolean {
  return SCREEN_WIDTH >= BREAKPOINTS.tablet;
}

/**
 * Détermine si l'écran est grand
 */
export function isLargeScreen(): boolean {
  return SCREEN_WIDTH >= BREAKPOINTS.large;
}

/**
 * Obtient les dimensions actuelles de l'écran
 */
export function getScreenDimensions(): ScaledSize {
  return Dimensions.get('window');
}

/**
 * Padding horizontal adaptatif
 * Plus petit sur les petits écrans, plus grand sur les tablettes
 */
export function getHorizontalPadding(): number {
  if (isTablet()) {
    return scaleWidth(32);
  }
  if (isSmallScreen()) {
    return scaleWidth(16, 12, 20);
  }
  return scaleWidth(20, 16, 24);
}

/**
 * Padding vertical adaptatif
 */
export function getVerticalPadding(): number {
  if (isTablet()) {
    return scaleHeight(24);
  }
  if (isSmallScreen()) {
    return scaleHeight(12, 10, 16);
  }
  return scaleHeight(16, 12, 20);
}

/**
 * Dimension de carte adaptative
 */
export function getCardPadding(): number {
  if (isTablet()) {
    return scaleWidth(24);
  }
  if (isSmallScreen()) {
    return scaleWidth(16, 12, 20);
  }
  return scaleWidth(20, 16, 24);
}

/**
 * Obtient la hauteur de la TabBar avec safe area insets
 * Cette fonction doit être appelée avec useSafeAreaInsets() pour obtenir la valeur dynamique
 * @param bottomInset - Valeur de safe area bottom (depuis useSafeAreaInsets().bottom)
 * @returns Hauteur totale de la TabBar incluant le safe area
 */
export function getTabBarHeight(bottomInset: number = 0): number {
  // Aligné avec app/(tabs)/_layout.tsx : baseTabBarHeight
  const baseTabBarHeight = scaleHeight(56, 52, 60);
  return baseTabBarHeight + bottomInset;
}

/**
 * Obtient le padding bottom à utiliser pour les ScrollView afin d'éviter le chevauchement avec la TabBar.
 * Sur Android, insets.bottom est souvent 0 : on impose un minimum pour que les boutons ne soient pas cachés.
 * Valeurs réduites pour limiter l'espace vide en bas d'écran (surtout avec clavier / bottom sheet).
 * @param bottomInset - Valeur de safe area bottom (depuis useSafeAreaInsets().bottom)
 * @returns Padding bottom recommandé
 */
export function getTabBarBottomPadding(bottomInset: number = 0): number {
  const tabBarHeight = getTabBarHeight(bottomInset);
  const tabBarMarginBottom = scaleHeight(8, 6, 10);
  const breathing = scaleHeight(16, 14, 20); // Réduit pour moins d'espace vide
  let padding = tabBarMarginBottom + tabBarHeight + breathing;
  // Minimum raisonnable : éviter que le contenu soit caché par la tab bar sans créer un gouffre
  const minPadding = Platform.OS === 'android'
    ? scaleHeight(88, 80, 96)
    : scaleHeight(80, 72, 90);
  padding = Math.max(padding, minPadding);
  return padding;
}

/**
 * Exporte les dimensions de l'écran pour usage direct
 */
export const screenDimensions = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmall: isSmallScreen(),
  isTablet: isTablet(),
  isLarge: isLargeScreen(),
};

