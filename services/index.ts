/**
 * Export centralisé de tous les services API
 * 
 * Permet d'importer tous les services depuis un seul endroit :
 * 
 * @example
 * import { driverService, pricingService } from '@/services';
 */

export { apiService } from './api';
export { driverService } from './driverService';
export { pricingService } from './pricingService';
export { userService } from './userService';
export { statsService } from './statsService';
export { realtimeService } from './realtimeService';
export {
  handleApiError,
  getErrorMessage,
  isNetworkError,
  isTimeoutError,
} from './errorHandler';
export type { ErrorInfo } from './errorHandler';

