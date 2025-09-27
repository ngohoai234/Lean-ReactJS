/**
 * Request Queue Manager
 * Handles queuing of requests during token refresh to prevent race conditions
 */

import type { QueuedRequest, HttpMethod, RequestConfig } from '../types';

class RequestQueueManager {
  private static instance: RequestQueueManager;
  private queue: Map<string, QueuedRequest> = new Map();
  private isProcessing = false;

  private constructor() {}

  public static getInstance(): RequestQueueManager {
    if (!RequestQueueManager.instance) {
      RequestQueueManager.instance = new RequestQueueManager();
    }
    return RequestQueueManager.instance;
  }

  /**
   * Add request to queue
   */
  public enqueue<T = unknown>(
    method: HttpMethod,
    url: string,
    data?: unknown,
    config?: RequestConfig
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const requestId = this.generateRequestId();
      const queuedRequest: QueuedRequest = {
        id: requestId,
        method,
        url,
        data,
        config,
        resolve,
        reject,
        timestamp: Date.now(),
      };

      this.queue.set(requestId, queuedRequest);
    });
  }

  /**
   * Process all queued requests
   */
  public async processQueue(
    requestExecutor: (
      method: HttpMethod,
      url: string,
      data?: unknown,
      config?: RequestConfig
    ) => Promise<unknown>
  ): Promise<void> {
    if (this.isProcessing || this.queue.size === 0) {
      return;
    }

    this.isProcessing = true;
    const requests = Array.from(this.queue.values());
    this.queue.clear();

    // Process all requests in parallel
    const results = await Promise.allSettled(
      requests.map(async (request) => {
        try {
          const result = await requestExecutor(
            request.method,
            request.url,
            request.data,
            request.config
          );
          request.resolve(result);
        } catch (error) {
          request.reject(error);
        }
      })
    );

    this.isProcessing = false;

    // Log processing results for debugging
    const successful = results.filter(result => result.status === 'fulfilled').length;
    const failed = results.filter(result => result.status === 'rejected').length;
    
    console.debug(`Processed queue: ${successful} successful, ${failed} failed requests`);
  }

  /**
   * Clear all queued requests with error
   */
  public clearQueue(error?: Error): void {
    const defaultError = error || new Error('Request queue cleared');
    
    this.queue.forEach(request => {
      request.reject(defaultError);
    });
    
    this.queue.clear();
    this.isProcessing = false;
  }

  /**
   * Get queue status
   */
  public getStatus(): {
    size: number;
    isProcessing: boolean;
    oldestRequest: Date | null;
  } {
    let oldestTimestamp: number | null = null;
    
    this.queue.forEach(request => {
      if (oldestTimestamp === null || request.timestamp < oldestTimestamp) {
        oldestTimestamp = request.timestamp;
      }
    });

    return {
      size: this.queue.size,
      isProcessing: this.isProcessing,
      oldestRequest: oldestTimestamp ? new Date(oldestTimestamp) : null,
    };
  }

  /**
   * Remove expired requests from queue
   */
  public cleanupExpiredRequests(maxAge: number = 30000): number {
    const now = Date.now();
    const expiredRequests: string[] = [];

    this.queue.forEach((request, id) => {
      if (now - request.timestamp > maxAge) {
        expiredRequests.push(id);
        request.reject(new Error('Request timeout in queue'));
      }
    });

    expiredRequests.forEach(id => this.queue.delete(id));
    return expiredRequests.length;
  }

  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
  }
}

export default RequestQueueManager;
