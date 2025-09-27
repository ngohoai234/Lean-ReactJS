/**
 * Token Management Service
 * Handles JWT tokens with automatic refresh and secure storage
 */

import type { AuthTokens, RefreshTokenResponse } from '../types';

interface TokenStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

class TokenManager {
  private static instance: TokenManager;
  private tokens: AuthTokens | null = null;
  private refreshPromise: Promise<string> | null = null;
  private storage: TokenStorage;

  private readonly ACCESS_TOKEN_KEY = 'app_access_token';
  private readonly REFRESH_TOKEN_KEY = 'app_refresh_token';
  private readonly TOKEN_EXPIRES_KEY = 'app_token_expires';

  private constructor(storage: TokenStorage = localStorage) {
    this.storage = storage;
    this.loadTokensFromStorage();
  }

  public static getInstance(storage?: TokenStorage): TokenManager {
    if (!TokenManager.instance) {
      TokenManager.instance = new TokenManager(storage);
    }
    return TokenManager.instance;
  }

  /**
   * Load tokens from storage
   */
  private loadTokensFromStorage(): void {
    try {
      const accessToken = this.storage.getItem(this.ACCESS_TOKEN_KEY);
      const refreshToken = this.storage.getItem(this.REFRESH_TOKEN_KEY);
      const expiresIn = this.storage.getItem(this.TOKEN_EXPIRES_KEY);

      if (accessToken && refreshToken) {
        this.tokens = {
          accessToken,
          refreshToken,
          expiresIn: expiresIn ? parseInt(expiresIn, 10) : undefined,
        };
      }
    } catch (error) {
      console.warn('Failed to load tokens from storage:', error);
      this.clearTokens();
    }
  }

  /**
   * Save tokens to storage
   */
  private saveTokensToStorage(tokens: AuthTokens): void {
    try {
      this.storage.setItem(this.ACCESS_TOKEN_KEY, tokens.accessToken);
      this.storage.setItem(this.REFRESH_TOKEN_KEY, tokens.refreshToken);
      
      if (tokens.expiresIn) {
        this.storage.setItem(this.TOKEN_EXPIRES_KEY, tokens.expiresIn.toString());
      }
    } catch (error) {
      console.error('Failed to save tokens to storage:', error);
    }
  }

  /**
   * Clear tokens from storage
   */
  private clearTokensFromStorage(): void {
    try {
      this.storage.removeItem(this.ACCESS_TOKEN_KEY);
      this.storage.removeItem(this.REFRESH_TOKEN_KEY);
      this.storage.removeItem(this.TOKEN_EXPIRES_KEY);
    } catch (error) {
      console.warn('Failed to clear tokens from storage:', error);
    }
  }

  /**
   * Set authentication tokens
   */
  public setTokens(tokens: AuthTokens): void {
    this.tokens = { ...tokens };
    this.saveTokensToStorage(tokens);
  }

  /**
   * Get current access token
   */
  public getAccessToken(): string | null {
    return this.tokens?.accessToken || null;
  }

  /**
   * Get current refresh token
   */
  public getRefreshToken(): string | null {
    return this.tokens?.refreshToken || null;
  }

  /**
   * Check if we should attempt token refresh
   * Only check if we have a refresh token, don't check expiration client-side
   */
  public shouldRefresh(): boolean {
    return !!this.getRefreshToken();
  }

  /**
   * Check if token exists (don't validate expiration client-side)
   */
  public hasValidToken(): boolean {
    return !!this.getAccessToken();
  }

  /**
   * Refresh access token
   * Ensures only one refresh request at a time
   */
  public async refreshToken(): Promise<string> {
    // If refresh is already in progress, wait for it
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      throw new Error('No refresh token available');
    }

    // Start refresh process
    this.refreshPromise = this.performTokenRefresh(refreshToken);

    try {
      const newAccessToken = await this.refreshPromise;
      return newAccessToken;
    } catch (error) {
      // Clear tokens on refresh failure
      this.clearTokens();
      throw error;
    } finally {
      this.refreshPromise = null;
    }
  }

  /**
   * Perform the actual token refresh API call
   */
  private async performTokenRefresh(refreshToken: string): Promise<string> {
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      throw new Error(`Token refresh failed: ${response.status}`);
    }

    const data: RefreshTokenResponse = await response.json();
    
    // Update stored tokens
    const newTokens: AuthTokens = {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken || refreshToken,
      expiresIn: data.expiresIn,
    };

    this.setTokens(newTokens);
    return data.accessToken;
  }

  /**
   * Check if token refresh is in progress
   */
  public isRefreshing(): boolean {
    return !!this.refreshPromise;
  }

  /**
   * Clear all tokens and notify logout
   */
  public clearTokens(): void {
    this.tokens = null;
    this.clearTokensFromStorage();
    this.refreshPromise = null;
  }

  /**
   * Get token info for debugging
   */
  public getTokenInfo(): {
    hasAccessToken: boolean;
    hasRefreshToken: boolean;
    tokenPreview: string | null;
  } {
    const accessToken = this.getAccessToken();
    
    // Only show first 10 chars of token for debugging (security)
    const tokenPreview = accessToken ? `${accessToken.substring(0, 10)}...` : null;

    return {
      hasAccessToken: !!accessToken,
      hasRefreshToken: !!this.getRefreshToken(),
      tokenPreview,
    };
  }
}

export default TokenManager;
