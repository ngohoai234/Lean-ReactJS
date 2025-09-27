/**
 * HTTP Client
 * Main HTTP service with token management, retry logic, and request cancellation
 */

import axios from 'axios';
import type { 
  AxiosInstance, 
  AxiosResponse, 
  AxiosError,
} from 'axios';

import type {
  ExtendedAxiosRequestConfig,
  ExtendedInternalAxiosRequestConfig,
} from '../types/axios-extensions';

import type {
  ApiResponse,
  PaginatedResponse,
  PaginationParams,
  RequestConfig,
  HttpMethod,
  UploadOptions,
  UploadProgress,
  FileUploadResponse,
} from '../types';

import {
  ApiRequestError,
  NetworkError,
  TimeoutError,
  AbortError,
} from '../types';

import TokenManager from './token-manager';
import RequestQueueManager from './request-queue-manager';
import AbortControllerManager from './abort-controller-manager';
import RetryManager from './retry-manager';

class HttpClient {
  private static instance: HttpClient;
  private axios: AxiosInstance;
  private tokenManager: TokenManager;
  private queueManager: RequestQueueManager;
  private abortManager: AbortControllerManager;
  private retryManager: RetryManager;
  private isRefreshingToken = false;

  private constructor() {
    this.tokenManager = TokenManager.getInstance();
    this.queueManager = RequestQueueManager.getInstance();
    this.abortManager = AbortControllerManager.getInstance();
    this.retryManager = RetryManager.getInstance();

    this.axios = this.createAxiosInstance();
    this.setupInterceptors();
  }

  public static getInstance(): HttpClient {
    if (!HttpClient.instance) {
      HttpClient.instance = new HttpClient();
    }
    return HttpClient.instance;
  }

  /**
   * Create configured axios instance
   */
  private createAxiosInstance(): AxiosInstance {
    const instance = axios.create({
      baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    return instance;
  }

  /**
   * Setup request and response interceptors
   */
  private setupInterceptors(): void {
    // Request interceptor - add auth token
    this.axios.interceptors.request.use(
      this.requestInterceptor.bind(this),
      this.requestErrorInterceptor.bind(this)
    );

    // Response interceptor - handle token refresh
    this.axios.interceptors.response.use(
      this.responseInterceptor.bind(this),
      this.responseErrorInterceptor.bind(this)
    );
  }

  /**
   * Request interceptor - add authentication and setup
   */
  private requestInterceptor(config: ExtendedInternalAxiosRequestConfig): ExtendedInternalAxiosRequestConfig {
    // Add auth token if available and not skipped
    if (!config.skipAuth) {
      const token = this.tokenManager.getAccessToken();
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }

    // Add request timestamp for debugging
    config.metadata = {
      ...config.metadata,
      startTime: Date.now(),
    };

    return config;
  }

  /**
   * Request error interceptor
   */
  private requestErrorInterceptor(error: any): Promise<never> {
    return Promise.reject(this.transformError(error));
  }

  /**
   * Response interceptor - handle success responses
   */
  private responseInterceptor(response: AxiosResponse): AxiosResponse {
    // Add response timing for debugging
    const config = response.config as ExtendedInternalAxiosRequestConfig;
    const startTime = config.metadata?.startTime;
    if (startTime && import.meta.env.DEV) {
      const duration = Date.now() - startTime;
      console.debug(`Request completed in ${duration}ms:`, {
        method: response.config.method?.toUpperCase(),
        url: response.config.url,
        status: response.status,
      });
    }

    return response;
  }

  /**
   * Response error interceptor - handle errors and token refresh
   * Uses server-side 401 responses instead of client-side expiration checking
   * This is more reliable and secure than parsing JWT expiration on client
   */
  private async responseErrorInterceptor(error: AxiosError): Promise<AxiosResponse> {
    const originalRequest = error.config as ExtendedInternalAxiosRequestConfig;

    // Handle 401 Unauthorized - server says token is invalid/expired
    if (error.response?.status === 401 && !originalRequest._retry) {
      return this.handleUnauthorizedError(originalRequest);
    }

    // Transform and reject error
    throw this.transformError(error);
  }

  /**
   * Handle 401 unauthorized error with token refresh
   * Uses RequestQueue to handle concurrent requests during token refresh
   */
  private async handleUnauthorizedError(
    originalRequest: ExtendedInternalAxiosRequestConfig
  ): Promise<AxiosResponse> {
    originalRequest._retry = true;

    // If token refresh is already in progress, queue this request
    if (this.isRefreshingToken) {
      return this.queueManager.enqueue(
        originalRequest.method as HttpMethod,
        originalRequest.url!,
        originalRequest.data,
        {
          headers: originalRequest.headers,
          timeout: originalRequest.timeout,
        }
      );
    }

    // Check if we can refresh the token
    if (!this.tokenManager.shouldRefresh()) {
      throw this.transformError(new Error('No valid refresh token available'));
    }

    try {
      this.isRefreshingToken = true;
      const newToken = await this.tokenManager.refreshToken();

      // Update the original request with new token
      originalRequest.headers.Authorization = `Bearer ${newToken}`;

      // Process any queued requests with the executor function
      await this.queueManager.processQueue(
        (method, url, data, config) => this.executeRequest(method, url, data, config)
      );

      // Retry the original request
      return this.axios.request(originalRequest);
    } catch (refreshError) {
      // Token refresh failed, clear tokens
      this.tokenManager.clearTokens();
      this.queueManager.clearQueue(new Error('Authentication failed'));
      
      // Emit auth failure event for the app to handle
      this.emitAuthFailure();
      
      throw this.transformError(refreshError);
    } finally {
      this.isRefreshingToken = false;
    }
  }

  /**
   * Transform axios errors to our custom error types
   */
  private transformError(error: any): Error {
    // Network errors
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return new TimeoutError(parseInt(error.config?.timeout) || 30000);
      }
      if (error.name === 'AbortError' || error.code === 'ERR_CANCELED') {
        return new AbortError();
      }
      return new NetworkError(error.message || 'Network error occurred');
    }

    // API errors
    const response = error.response;
    if (response.data && typeof response.data === 'object') {
      return new ApiRequestError({
        success: false,
        error: {
          code: response.data.code || `HTTP_${response.status}`,
          message: response.data.message || error.message,
          details: response.data.details,
          validationErrors: response.data.validationErrors,
        },
        statusCode: response.status,
        timestamp: new Date().toISOString(),
      });
    }

    // Fallback error
    return new Error(error.message || 'Unknown error occurred');
  }

  /**
   * Emit authentication failure event
   */
  private emitAuthFailure(): void {
    // Dispatch custom event for auth failure
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('auth:failure', {
        detail: { reason: 'token_refresh_failed' }
      }));
    }
  }

  /**
   * Execute HTTP request with retry logic
   */
  private async executeRequest<T = unknown>(
    method: HttpMethod,
    url: string,
    data?: unknown,
    config?: RequestConfig
  ): Promise<T> {
    return this.retryManager.executeWithRetry(async () => {
      const axiosConfig: ExtendedAxiosRequestConfig = {
        method: method.toLowerCase(),
        url,
        data,
        timeout: config?.timeout,
        signal: config?.signal,
        headers: config?.headers,
        params: config?.params,
        skipAuth: config?.skipAuth,
      };

      const response = await this.axios.request<ApiResponse<T>>(axiosConfig);
      return response.data.data;
    }, config);
  }

  // Public HTTP methods

  /**
   * GET request
   */
  public async get<T = unknown>(
    url: string,
    params?: Record<string, unknown>,
    config?: RequestConfig
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    
    return await this.executeRequest<T>('GET', url, undefined, {
      ...config,
      params: { ...params, ...config?.params },
      signal: config?.signal || controller.signal,
    });
  }

  /**
   * POST request
   */
  public async post<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: RequestConfig
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    
    return await this.executeRequest<T>('POST', url, data, {
      ...config,
      signal: config?.signal || controller.signal,
    });
  }

  /**
   * PUT request
   */
  public async put<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: RequestConfig
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    
    return await this.executeRequest<T>('PUT', url, data, {
      ...config,
      signal: config?.signal || controller.signal,
    });
  }

  /**
   * PATCH request
   */
  public async patch<T = unknown, D = unknown>(
    url: string,
    data?: D,
    config?: RequestConfig
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    
    return await this.executeRequest<T>('PATCH', url, data, {
      ...config,
      signal: config?.signal || controller.signal,
    });
  }

  /**
   * DELETE request
   */
  public async delete<T = unknown>(
    url: string,
    config?: RequestConfig
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    
    return await this.executeRequest<T>('DELETE', url, undefined, {
      ...config,
      signal: config?.signal || controller.signal,
    });
  }

  /**
   * Paginated GET request
   */
  public async getPaginated<T = unknown>(
    url: string,
    pagination?: PaginationParams,
    additionalParams?: Record<string, unknown>,
    config?: RequestConfig
  ): Promise<PaginatedResponse<T>> {
    const { controller } = this.abortManager.create();
    
    const params = {
      ...pagination,
      ...additionalParams,
      ...config?.params,
    };

    const response = await this.retryManager.executeWithRetry(async () => {
      const axiosConfig: ExtendedAxiosRequestConfig = {
        method: 'get',
        url,
        params,
        timeout: config?.timeout,
        signal: config?.signal || controller.signal,
        headers: config?.headers,
        skipAuth: config?.skipAuth,
      };

      const result = await this.axios.request<PaginatedResponse<T>>(axiosConfig);
      return result.data;
    }, config);

    return response;
  }

  /**
   * File upload with progress tracking
   */
  public async upload<T = FileUploadResponse>(
    url: string,
    file: File | FormData,
    options?: UploadOptions
  ): Promise<T> {
    const { controller } = this.abortManager.create();
    const formData = file instanceof FormData ? file : new FormData();
    
    if (file instanceof File) {
      formData.append('file', file);
    }

    // Add metadata if provided
    if (options?.metadata) {
      Object.entries(options.metadata).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    try {
      const response = await this.retryManager.executeWithRetry(async () => {
        const axiosConfig: ExtendedAxiosRequestConfig = {
          method: 'post',
          url,
          data: formData,
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          signal: options?.signal || controller.signal,
          skipRetry: true, // Don't retry uploads by default
          onUploadProgress: (progressEvent: any) => {
            if (options?.onProgress && progressEvent.total) {
              const progress: UploadProgress = {
                loaded: progressEvent.loaded,
                total: progressEvent.total,
                percentage: Math.round((progressEvent.loaded * 100) / progressEvent.total),
                speed: progressEvent.rate,
                estimatedTime: progressEvent.estimated,
              };
              options.onProgress(progress);
            }
          },
        };

        const result = await this.axios.request<ApiResponse<T>>(axiosConfig);
        return result.data.data;
      });

      options?.onComplete?.(response);
      return response;
    } catch (error) {
      options?.onError?.(error as any);
      throw error;
    }
  }

  /**
   * Multiple file upload
   */
  public async uploadMultiple<T = FileUploadResponse[]>(
    url: string,
    files: File[],
    options?: UploadOptions
  ): Promise<T> {
    const formData = new FormData();
    
    files.forEach((file, index) => {
      formData.append(`files[${index}]`, file);
    });

    // Add metadata if provided
    if (options?.metadata) {
      Object.entries(options.metadata).forEach(([key, value]) => {
        formData.append(key, value);
      });
    }

    return this.upload<T>(url, formData, options);
  }

  // Utility methods

  /**
   * Cancel specific request
   */
  public cancelRequest(requestId: string, reason?: string): boolean {
    return this.abortManager.cancel(requestId, reason);
  }

  /**
   * Cancel all requests for a component
   */
  public cancelComponent(componentName: string, reason?: string): number {
    return this.abortManager.cancelComponent(componentName, reason);
  }

  /**
   * Cancel all active requests
   */
  public cancelAllRequests(reason?: string): number {
    return this.abortManager.cancelAll(reason);
  }

  /**
   * Create controller for component
   */
  public createControllerForComponent(componentName: string, requestType?: string) {
    return this.abortManager.createForComponent(componentName, requestType);
  }

  /**
   * Get service status
   */
  public getStatus() {
    return {
      tokenInfo: this.tokenManager.getTokenInfo(),
      queueStatus: this.queueManager.getStatus(),
      abortStatus: this.abortManager.getStatus(),
      retryConfig: this.retryManager.getDefaultStrategy(),
    };
  }

  /**
   * Get axios instance for advanced usage
   */
  public getAxiosInstance(): AxiosInstance {
    return this.axios;
  }

  /**
   * Configure default retry strategy
   */
  public configureRetry(config: Partial<import('./retry-manager').RetryStrategy>): void {
    this.retryManager.setDefaultStrategy(config);
  }

  /**
   * Set authentication tokens
   */
  public setAuthTokens(tokens: import('../types').AuthTokens): void {
    this.tokenManager.setTokens(tokens);
  }

  /**
   * Clear authentication tokens
   */
  public clearAuthTokens(): void {
    this.tokenManager.clearTokens();
    this.queueManager.clearQueue(new Error('Authentication cleared'));
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return this.tokenManager.hasValidToken();
  }
}

export default HttpClient;
