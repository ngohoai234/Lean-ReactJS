/**
 * Core API Types and Interfaces
 * Provides type safety for all API operations
 */

// Base API Response Structure
export interface BaseApiResponse {
  success: boolean;
  message?: string;
  timestamp: string;
}

// Generic API Response
export interface ApiResponse<T = unknown> extends BaseApiResponse {
  data: T;
  meta?: Record<string, unknown>;
}

// Error Response Structure
export interface ApiError extends BaseApiResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
    validationErrors?: Record<string, string[]>;
  };
  statusCode: number;
}

// Pagination Types
export interface PaginationParams {
  page?: number;
  limit?: number;
  sort?: string;
  order?: 'asc' | 'desc';
  search?: string;
}

export interface PaginationMeta {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> extends BaseApiResponse {
  data: T[];
  pagination: PaginationMeta;
}

// Upload Types
export interface UploadProgress {
  loaded: number;
  total: number;
  percentage: number;
  speed?: number;
  estimatedTime?: number;
}

export interface UploadOptions {
  onProgress?: (progress: UploadProgress) => void;
  onComplete?: (response: any) => void;
  onError?: (error: ApiError) => void;
  signal?: AbortSignal;
  metadata?: Record<string, string>;
}

export interface FileUploadResponse {
  fileId: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  url: string;
  thumbnailUrl?: string;
}

// Authentication Types
export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  tokenType?: string;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

// Request Configuration
export interface RequestConfig {
  timeout?: number;
  retries?: number;
  retryDelay?: number;
  retryCondition?: (error: any) => boolean;
  signal?: AbortSignal;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  skipAuth?: boolean;
  skipRetry?: boolean;
}

// HTTP Methods
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

// Request Queue Item
export interface QueuedRequest {
  id: string;
  method: HttpMethod;
  url: string;
  data?: unknown;
  config?: RequestConfig;
  resolve: (value: any) => void;
  reject: (error: any) => void;
  timestamp: number;
}

// Service Status
export interface ServiceStatus {
  isOnline: boolean;
  lastCheck: Date;
  retryCount: number;
  queueSize: number;
}

// Token Info (for debugging - no client-side expiration)
export interface TokenInfo {
  hasAccessToken: boolean;
  hasRefreshToken: boolean;
  tokenPreview: string | null;
}

// Custom Error Classes
export class ApiRequestError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: Record<string, unknown>;
  public readonly validationErrors?: Record<string, string[]>;
  public readonly timestamp: string;

  constructor(apiError: ApiError) {
    super(apiError.error.message);
    this.name = 'ApiRequestError';
    this.statusCode = apiError.statusCode;
    this.code = apiError.error.code;
    this.details = apiError.error.details;
    this.validationErrors = apiError.error.validationErrors;
    this.timestamp = apiError.timestamp;
  }
}

export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class TimeoutError extends Error {
  constructor(timeout: number) {
    super(`Request timeout after ${timeout}ms`);
    this.name = 'TimeoutError';
  }
}

export class AbortError extends Error {
  constructor() {
    super('Request was aborted');
    this.name = 'AbortError';
  }
}
