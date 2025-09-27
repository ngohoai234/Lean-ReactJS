/**
 * Extended Axios types with custom properties
 */

import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

// Extended Axios request config with custom properties
export interface ExtendedAxiosRequestConfig extends AxiosRequestConfig {
  skipAuth?: boolean;
  skipRetry?: boolean;
  metadata?: Record<string, any>;
}

// Extended internal Axios request config
export interface ExtendedInternalAxiosRequestConfig extends InternalAxiosRequestConfig {
  skipAuth?: boolean;
  skipRetry?: boolean;
  metadata?: Record<string, any>;
  _retry?: boolean;
  _retryCount?: number;
}
