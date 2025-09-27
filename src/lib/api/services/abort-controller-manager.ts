/**
 * Abort Controller Manager
 * Centralized management of request cancellation
 */

class AbortControllerManager {
  private static instance: AbortControllerManager;
  private controllers = new Map<string, AbortController>();
  private groups = new Map<string, Set<string>>();

  private constructor() {}

  public static getInstance(): AbortControllerManager {
    if (!AbortControllerManager.instance) {
      AbortControllerManager.instance = new AbortControllerManager();
    }
    return AbortControllerManager.instance;
  }

  /**
   * Create a new abort controller with optional group
   */
  public create(id?: string, group?: string): { id: string; controller: AbortController } {
    const controllerId = id || this.generateId();
    
    // Cancel existing controller with same ID
    this.cancel(controllerId);

    const controller = new AbortController();
    this.controllers.set(controllerId, controller);

    // Add to group if specified
    if (group) {
      this.addToGroup(controllerId, group);
    }

    // No need for event listener - cleanup happens immediately in cancel()
    return { id: controllerId, controller };
  }

  /**
   * Get existing controller by ID
   */
  public get(id: string): AbortController | undefined {
    return this.controllers.get(id);
  }

  /**
   * Cancel a specific request
   */
  public cancel(id: string, reason?: string): boolean {
    const controller = this.controllers.get(id);
    
    if (controller && !controller.signal.aborted) {
      controller.abort(reason);
      // Cleanup immediately after abort - no need to wait for event
      this.cleanupController(id);
      return true;
    }
    
    return false;
  }

  /**
   * Cancel all requests in a group
   */
  public cancelGroup(group: string, reason?: string): number {
    const requestIds = this.groups.get(group);
    
    if (!requestIds) return 0;

    let cancelledCount = 0;
    requestIds.forEach(id => {
      if (this.cancel(id, reason)) {
        cancelledCount++;
      }
    });

    return cancelledCount;
  }

  /**
   * Cancel all active requests
   */
  public cancelAll(reason?: string): number {
    let cancelledCount = 0;
    
    // Create array of controller entries to avoid modification during iteration
    const entries = Array.from(this.controllers.entries());
    
    entries.forEach(([id, controller]) => {
      if (!controller.signal.aborted) {
        controller.abort(reason);
        this.cleanupController(id);
        cancelledCount++;
      }
    });

    return cancelledCount;
  }

  /**
   * Add controller to a group
   */
  private addToGroup(controllerId: string, group: string): void {
    if (!this.groups.has(group)) {
      this.groups.set(group, new Set());
    }
    this.groups.get(group)!.add(controllerId);
  }

  /**
   * Remove controller from all groups and cleanup
   */
  private cleanupController(controllerId: string): void {
    // Remove from controllers
    this.controllers.delete(controllerId);

    // Remove from groups
    this.groups.forEach((ids, group) => {
      ids.delete(controllerId);
      if (ids.size === 0) {
        this.groups.delete(group);
      }
    });
  }

  /**
   * Get status information
   */
  public getStatus(): {
    activeControllers: number;
    groups: Record<string, number>;
    totalRequests: number;
  } {
    const groupCounts: Record<string, number> = {};
    
    this.groups.forEach((ids, group) => {
      groupCounts[group] = ids.size;
    });

    return {
      activeControllers: this.controllers.size,
      groups: groupCounts,
      totalRequests: this.controllers.size,
    };
  }

  /**
   * Cleanup expired or aborted controllers
   */
  public cleanupAborted(): number {
    let cleanedUp = 0;
    
    this.controllers.forEach((controller, id) => {
      if (controller.signal.aborted) {
        this.cleanupController(id);
        cleanedUp++;
      }
    });

    return cleanedUp;
  }

  /**
   * Generate unique controller ID
   */
  private generateId(): string {
    return `ctrl_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Create a timeout controller that auto-cancels after specified time
   */
  public createWithTimeout(
    timeout: number,
    id?: string,
    group?: string
  ): { id: string; controller: AbortController } {
    const { id: controllerId, controller } = this.create(id, group);

    // Set timeout
    const timeoutId = setTimeout(() => {
      if (!controller.signal.aborted) {
        controller.abort(`Request timeout after ${timeout}ms`);
      }
    }, timeout);

    // Clear timeout if request completes normally
    controller.signal.addEventListener('abort', () => {
      clearTimeout(timeoutId);
    });

    return { id: controllerId, controller };
  }

  /**
   * Create controller for a specific component/feature
   */
  public createForComponent(
    componentName: string,
    requestType?: string
  ): { id: string; controller: AbortController } {
    const group = `component:${componentName}`;
    const id = requestType 
      ? `${componentName}:${requestType}:${Date.now()}`
      : undefined;

    return this.create(id, group);
  }

  /**
   * Cancel all requests for a specific component
   */
  public cancelComponent(componentName: string, reason?: string): number {
    return this.cancelGroup(`component:${componentName}`, reason);
  }
}

export default AbortControllerManager;
