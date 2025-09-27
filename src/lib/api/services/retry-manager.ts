/**
 * Retry Strategy Manager
 * Handles request retry logic with exponential backoff and custom conditions
 */

import type { RequestConfig } from '../types';

export interface RetryStrategy {
  attempts: number;
  delay: number;
  backoffFactor: number;
  maxDelay: number;
  condition: (error: any, attempt: number) => boolean;
}

export interface RetryContext {
  attempt: number;
  totalAttempts: number;
  lastError: any;
  nextDelay: number;
  startTime: number;
}

class RetryManager {
  private static instance: RetryManager;
  private defaultStrategy: RetryStrategy = {
    attempts: 3,
    delay: 1000,
    backoffFactor: 2,
    maxDelay: 10000,
    condition: this.defaultRetryCondition,
  };

  private constructor() {}

  public static getInstance(): RetryManager {
    if (!RetryManager.instance) {
      RetryManager.instance = new RetryManager();
    }
    return RetryManager.instance;
  }

  /**
   * Execute request with retry logic using a simple for loop
   */
  public async executeWithRetry<T>(
    requestFn: () => Promise<T>,
    config?: RequestConfig
  ): Promise<T> {
    const strategy = this.buildStrategy(config);
    const context: RetryContext = {
      attempt: 0,
      totalAttempts: strategy.attempts,
      lastError: null,
      nextDelay: strategy.delay,
      startTime: Date.now(),
    };

    let currentDelay = strategy.delay;

    // Simple for loop instead of recursion - much cleaner!
    for (let attempt = 1; attempt <= strategy.attempts; attempt++) {
      context.attempt = attempt;

      try {
        const result = await requestFn();
        this.logRetrySuccess(context);
        return result;
      } catch (error) {
        context.lastError = error;

        // If this was the last attempt or shouldn't retry, throw the error
        if (attempt >= strategy.attempts || !strategy.condition(error, attempt)) {
          this.logRetryFailure(context);
          throw error;
        }

        // Wait before next retry
        await this.delay(currentDelay);

        // Log retry attempt
        context.nextDelay = currentDelay;
        this.logRetryAttempt(context);

        // Calculate next delay with exponential backoff
        currentDelay = Math.min(
          currentDelay * strategy.backoffFactor,
          strategy.maxDelay
        );
      }
    }

    // This should never be reached, but TypeScript needs it
    throw context.lastError;
  }

  /**
   * Build retry strategy from config
   */
  private buildStrategy(config?: RequestConfig): RetryStrategy {
    if (!config) return { ...this.defaultStrategy };

    return {
      attempts: config.retries ?? this.defaultStrategy.attempts,
      delay: config.retryDelay ?? this.defaultStrategy.delay,
      backoffFactor: 2, // Fixed exponential backoff
      maxDelay: 10000, // Fixed max delay
      condition: config.retryCondition ?? this.defaultStrategy.condition,
    };
  }

  /**
   * Default retry condition - only retry on network errors or 5xx status codes
   */
  private defaultRetryCondition(error: any, _attempt: number): boolean {
    // Don't retry if request was aborted
    if (error?.name === 'AbortError') return false;

    // Don't retry on client errors (4xx) except 408, 429
    if (error?.response?.status >= 400 && error?.response?.status < 500) {
      const retryableClientErrors = [408, 429]; // Request Timeout, Too Many Requests
      return retryableClientErrors.includes(error.response.status);
    }

    // Retry on network errors or server errors (5xx)
    return !error?.response || error.response.status >= 500;
  }

  /**
   * Create delay promise
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Set default retry strategy
   */
  public setDefaultStrategy(strategy: Partial<RetryStrategy>): void {
    this.defaultStrategy = {
      ...this.defaultStrategy,
      ...strategy,
    };
  }

  /**
   * Get default retry strategy
   */
  public getDefaultStrategy(): RetryStrategy {
    return { ...this.defaultStrategy };
  }

  /**
   * Create custom retry condition for specific status codes
   */
  public createStatusCodeCondition(retryCodes: number[]): (error: any) => boolean {
    return (error: any) => {
      if (error?.name === 'AbortError') return false;
      if (!error?.response?.status) return true; // Network errors
      return retryCodes.includes(error.response.status);
    };
  }

  /**
   * Create custom retry condition for specific error types
   */
  public createErrorTypeCondition(retryTypes: string[]): (error: any) => boolean {
    return (error: any) => {
      if (error?.name === 'AbortError') return false;
      return retryTypes.includes(error?.name || error?.constructor?.name || 'Unknown');
    };
  }

  // Logging methods for debugging
  private logRetryAttempt(context: RetryContext): void {
    if (import.meta.env.DEV) {
      console.debug(
        `Retrying request (attempt ${context.attempt}/${context.totalAttempts}) after ${context.nextDelay / 1000}s`,
        { error: context.lastError?.message }
      );
    }
  }

  private logRetrySuccess(context: RetryContext): void {
    if (import.meta.env.DEV && context.attempt > 1) {
      console.debug(
        `Request succeeded on attempt ${context.attempt}/${context.totalAttempts}`,
        { duration: Date.now() - context.startTime }
      );
    }
  }

  private logRetryFailure(context: RetryContext): void {
    if (import.meta.env.DEV) {
      console.warn(
        `Request failed after ${context.attempt} attempts`,
        {
          duration: Date.now() - context.startTime,
          lastError: context.lastError?.message,
        }
      );
    }
  }
}

export default RetryManager;
