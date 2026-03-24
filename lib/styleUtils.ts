/**
 * Utilitaires pour les styles compatibles web/mobile
 */

import { Platform, ViewStyle } from 'react-native';

/**
 * Interface pour définir une shadow
 */
export interface ShadowStyle {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
}

/**
 * Crée un style de shadow compatible web et mobile
 * 
 * Sur mobile (iOS/Android): Utilise shadowColor, shadowOffset, shadowOpacity, shadowRadius, elevation
 * Sur web: Convertit en boxShadow CSS
 * 
 * @param color - Couleur de l'ombre (ex: '#000')
 * @param offsetX - Décalage horizontal (ex: 0)
 * @param offsetY - Décalage vertical (ex: 2)
 * @param opacity - Opacité de l'ombre (0-1, ex: 0.1)
 * @param radius - Rayon de flou (ex: 8)
 * @param elevation - Élévation Android (ex: 3)
 * @returns Style compatible avec toutes les plateformes
 */
export function createShadow(
  color: string = '#000',
  offsetX: number = 0,
  offsetY: number = 2,
  opacity: number = 0.1,
  radius: number = 8,
  elevation: number = 3
): ViewStyle {
  if (Platform.OS === 'web') {
    // Convertir en rgba
    const rgba = hexToRgba(color, opacity);
    return {
      // @ts-ignore - boxShadow n'est pas typé dans React Native mais fonctionne sur web
      boxShadow: `${offsetX}px ${offsetY}px ${radius}px ${rgba}`,
    } as ViewStyle;
  }

  // Style natif pour iOS et Android
  return {
    shadowColor: color,
    shadowOffset: { width: offsetX, height: offsetY },
    shadowOpacity: opacity,
    shadowRadius: radius,
    elevation: elevation, // Android uniquement
  };
}

/**
 * Convertit une couleur hex en rgba
 * @param hex - Couleur hexadécimale (ex: '#000' ou '#000000')
 * @param alpha - Opacité (0-1)
 * @returns Chaîne rgba
 */
function hexToRgba(hex: string, alpha: number): string {
  // Supprimer le # si présent
  hex = hex.replace('#', '');

  // Gérer les formats courts (#000) et longs (#000000)
  if (hex.length === 3) {
    hex = hex.split('').map(char => char + char).join('');
  }

  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);

  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Styles de shadow prédéfinis pour une cohérence dans l'application
 */
export const shadows = {
  /** Shadow légère pour les cartes */
  card: createShadow('#000', 0, 2, 0.1, 8, 3),
  
  /** Shadow vers le bas pour header fixe */
  cardBottom: createShadow('#000', 0, 3, 0.08, 6, 4),
  
  /** Shadow pour les éléments flottants */
  elevated: createShadow('#000', 0, 4, 0.15, 12, 5),
  
  /** Shadow subtile */
  subtle: createShadow('#000', 0, 1, 0.05, 4, 2),
  
  /** Shadow pour les boutons */
  button: createShadow('#000', 0, 2, 0.1, 4, 2),
  
  /** Shadow inversée (vers le haut) */
  top: createShadow('#000', 0, -2, 0.1, 8, 5),
};

/**
 * Exporte pour une utilisation facile
 * 
 * Exemple :
 * ```typescript
 * import { shadows, createShadow } from '@/lib/styleUtils';
 * 
 * const styles = StyleSheet.create({
 *   card: {
 *     ...shadows.card,
 *     backgroundColor: 'white',
 *   },
 *   custom: {
 *     ...createShadow('#FF0000', 0, 4, 0.2, 10, 4),
 *   }
 * });
 * ```
 */

