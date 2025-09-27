/**
 * Main API Client Export
 * Clean interface for HTTP operations with full TypeScript support
 */

import HttpClient from './services/http-client';
import TokenManager from './services/token-manager';
import AbortControllerManager from './services/abort-controller-manager';

// Create singleton instances
const httpClient = HttpClient.getInstance();
const tokenManager = TokenManager.getInstance();
const abortManager = AbortControllerManager.getInstance();

/**
 * Main API object with all HTTP methods
 */
export const api = {
  // Basic HTTP methods with full generic support
  get: httpClient.get.bind(httpClient),
  post: httpClient.post.bind(httpClient),
  put: httpClient.put.bind(httpClient),
  patch: httpClient.patch.bind(httpClient),
  delete: httpClient.delete.bind(httpClient),
  
  // Specialized methods
  getPaginated: httpClient.getPaginated.bind(httpClient),
  upload: httpClient.upload.bind(httpClient),
  uploadMultiple: httpClient.uploadMultiple.bind(httpClient),
  
  // Request control
  cancelRequest: httpClient.cancelRequest.bind(httpClient),
  cancelComponent: httpClient.cancelComponent.bind(httpClient),
  cancelAllRequests: httpClient.cancelAllRequests.bind(httpClient),
  createControllerForComponent: httpClient.createControllerForComponent.bind(httpClient),
  
  // Service status and configuration
  getStatus: httpClient.getStatus.bind(httpClient),
  configureRetry: httpClient.configureRetry.bind(httpClient),
  getAxiosInstance: httpClient.getAxiosInstance.bind(httpClient),
} as const;

/**
 * Authentication utilities
 */
export const auth = {
  // Token management
  setTokens: httpClient.setAuthTokens.bind(httpClient),
  clearTokens: httpClient.clearAuthTokens.bind(httpClient),
  isAuthenticated: httpClient.isAuthenticated.bind(httpClient),
  
  // Token info (for debugging)
  getTokenInfo: tokenManager.getTokenInfo.bind(tokenManager),
  getAccessToken: tokenManager.getAccessToken.bind(tokenManager),
  getRefreshToken: tokenManager.getRefreshToken.bind(tokenManager),
} as const;

/**
 * Request cancellation utilities
 */
export const requestControl = {
  create: abortManager.create.bind(abortManager),
  get: abortManager.get.bind(abortManager),
  cancel: abortManager.cancel.bind(abortManager),
  cancelGroup: abortManager.cancelGroup.bind(abortManager),
  cancelAll: abortManager.cancelAll.bind(abortManager),
  createForComponent: abortManager.createForComponent.bind(abortManager),
  cancelComponent: abortManager.cancelComponent.bind(abortManager),
  createWithTimeout: abortManager.createWithTimeout.bind(abortManager),
  getStatus: abortManager.getStatus.bind(abortManager),
  cleanup: abortManager.cleanupAborted.bind(abortManager),
} as const;

// Export all types for easy consumption
export type {
  // Core types
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  RequestConfig,
  HttpMethod,
  
  // Upload types
  UploadOptions,
  UploadProgress,
  FileUploadResponse,
  
  // Auth types
  AuthTokens,
  RefreshTokenResponse,
  
  // Error types
  ApiError,
  
  // Service types
  ServiceStatus,
} from './types';

// Export error classes
export {
  ApiRequestError,
  NetworkError,
  TimeoutError,
  AbortError,
} from './types';

// Export services for advanced usage
export {
  HttpClient,
  TokenManager,
  AbortControllerManager,
};

// Default export - main API client
export default api;
