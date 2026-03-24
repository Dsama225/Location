/**
 * Gestionnaire d'erreurs API
 * 
 * Centralise la gestion et le formatage des erreurs API
 */

export interface ErrorInfo {
  message: string;
  code: string;
  details?: any;
  status?: number;
}

/**
 * Traite une erreur API et retourne une information d'erreur formatée
 */
export const handleApiError = (error: any): ErrorInfo => {
  // Erreur réseau
  if (
    error.message?.includes('Network request failed') ||
    error.message?.includes('Failed to fetch') ||
    error.code === 'NETWORK_ERROR'
  ) {
    return {
      message: 'Erreur de connexion. Vérifiez votre connexion internet.',
      code: 'NETWORK_ERROR',
    };
  }

  // Erreur timeout
  if (
    error.message?.includes('timeout') ||
    error.message?.includes('trop de temps') ||
    error.code === 'TIMEOUT_ERROR'
  ) {
    return {
      message: 'La requête a pris trop de temps. Réessayez.',
      code: 'TIMEOUT_ERROR',
    };
  }

  // Erreur API standard (avec réponse)
  if (error.status || error.code || error.details) {
    return {
      message: error.message || 'Une erreur est survenue',
      code: error.code || `HTTP_${error.status || 'UNKNOWN'}`,
      details: error.details,
      status: error.status,
    };
  }

  // Erreur inconnue
  return {
    message: error.message || 'Une erreur inattendue est survenue',
    code: 'UNKNOWN_ERROR',
  };
};

/**
 * Affiche une erreur de manière conviviale
 * Utile pour les Alert ou les notifications
 */
export const getErrorMessage = (error: any): string => {
  const errorInfo = handleApiError(error);
  return errorInfo.message;
};

/**
 * Vérifie si une erreur est de type réseau
 */
export const isNetworkError = (error: any): boolean => {
  return handleApiError(error).code === 'NETWORK_ERROR';
};

/**
 * Vérifie si une erreur est de type timeout
 */
export const isTimeoutError = (error: any): boolean => {
  return handleApiError(error).code === 'TIMEOUT_ERROR';
};

