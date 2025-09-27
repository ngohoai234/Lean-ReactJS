/**
 * React Hooks for API Integration
 * Production-ready hooks with proper error handling and TypeScript support
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../index';
import type { 
  PaginatedResponse, 
  PaginationParams, 
  UploadProgress,
  RequestConfig 
} from '../types';

// Hook for simple GET requests
export function useApiQuery<TData = unknown>(
  url: string,
  params?: Record<string, unknown>,
  options?: {
    enabled?: boolean;
    refetchOnMount?: boolean;
    refetchInterval?: number;
    config?: RequestConfig;
    onSuccess?: (data: TData) => void;
    onError?: (error: Error) => void;
  }
) {
  const [data, setData] = useState<TData | null>(null);
  const [loading, setLoading] = useState(options?.enabled !== false);
  const [error, setError] = useState<Error | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const intervalRef = useRef<number | null>(null);

  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await api.get<TData>(url, params, {
        ...options?.config,
        signal,
      });
      
      setData(result);
      options?.onSuccess?.(result);
    } catch (err) {
      const error = err as Error;
      if (error.name !== 'AbortError') {
        setError(error);
        options?.onError?.(error);
      }
    } finally {
      setLoading(false);
    }
  }, [url, JSON.stringify(params), options?.config]);

  const refetch = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    
    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    return fetchData(controller.signal);
  }, [fetchData]);

  // Initial fetch and refetch on mount
  useEffect(() => {
    if (options?.enabled === false) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;

    fetchData(controller.signal);

    return () => {
      controller.abort();
    };
  }, [fetchData, options?.enabled, options?.refetchOnMount]);

  // Refetch interval
  useEffect(() => {
    if (options?.refetchInterval && options.refetchInterval > 0) {
      intervalRef.current = window.setInterval(() => {
        refetch();
      }, options.refetchInterval);

      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }
  }, [options?.refetchInterval, refetch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    refetch,
  };
}

// Hook for paginated data
export function usePaginatedQuery<TData = unknown>(
  url: string,
  initialPagination?: PaginationParams,
  additionalParams?: Record<string, unknown>,
  options?: {
    enabled?: boolean;
    config?: RequestConfig;
    onSuccess?: (data: PaginatedResponse<TData>) => void;
    onError?: (error: Error) => void;
  }
) {
  const [data, setData] = useState<TData[]>([]);
  const [pagination, setPagination] = useState<PaginationParams>(
    initialPagination || { page: 1, limit: 10 }
  );
  const [meta, setMeta] = useState<PaginatedResponse<TData>['pagination'] | null>(null);
  const [loading, setLoading] = useState(options?.enabled !== false);
  const [error, setError] = useState<Error | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchData = useCallback(async (paginationParams?: PaginationParams) => {
    const currentPagination = paginationParams || pagination;
    
    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const response = await api.getPaginated<TData>(
        url,
        currentPagination,
        additionalParams,
        {
          ...options?.config,
          signal: controller.signal,
        }
      );

      setData(response.data);
      setMeta(response.pagination);
      
      if (paginationParams) {
        setPagination(currentPagination);
      }
      
      options?.onSuccess?.(response);
    } catch (err) {
      const error = err as Error;
      if (error.name !== 'AbortError') {
        setError(error);
        options?.onError?.(error);
      }
    } finally {
      setLoading(false);
    }
  }, [url, JSON.stringify(pagination), JSON.stringify(additionalParams), options?.config]);

  // Navigation functions
  const goToPage = useCallback((page: number) => {
    fetchData({ ...pagination, page });
  }, [fetchData, pagination]);

  const goToNextPage = useCallback(() => {
    if (meta?.hasNextPage) {
      goToPage(pagination.page! + 1);
    }
  }, [goToPage, meta?.hasNextPage, pagination.page]);

  const goToPrevPage = useCallback(() => {
    if (meta?.hasPrevPage) {
      goToPage(pagination.page! - 1);
    }
  }, [goToPage, meta?.hasPrevPage, pagination.page]);

  const changePageSize = useCallback((limit: number) => {
    fetchData({ ...pagination, limit, page: 1 });
  }, [fetchData, pagination]);

  const refetch = useCallback(() => {
    return fetchData();
  }, [fetchData]);

  // Initial fetch
  useEffect(() => {
    if (options?.enabled !== false) {
      fetchData();
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    pagination: meta,
    currentPage: pagination.page || 1,
    pageSize: pagination.limit || 10,
    goToPage,
    goToNextPage,
    goToPrevPage,
    changePageSize,
    refetch,
  };
}

// Hook for mutations (POST, PUT, PATCH, DELETE)
export function useMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: {
    onSuccess?: (data: TData, variables: TVariables) => void;
    onError?: (error: Error, variables: TVariables) => void;
    onSettled?: (data: TData | null, error: Error | null, variables: TVariables) => void;
  }
) {
  const [data, setData] = useState<TData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mutate = useCallback(async (variables: TVariables) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await mutationFn(variables);
      
      setData(result);
      options?.onSuccess?.(result, variables);
      
      return result;
    } catch (err) {
      const error = err as Error;
      setError(error);
      options?.onError?.(error, variables);
      throw error;
    } finally {
      setLoading(false);
      options?.onSettled?.(data, error, variables);
    }
  }, [mutationFn, options]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    data,
    loading,
    error,
    mutate,
    reset,
  };
}

// Hook for file uploads with progress
export function useFileUpload<TResponse = unknown>(
  url: string,
  options?: {
    onSuccess?: (data: TResponse) => void;
    onError?: (error: Error) => void;
    onProgress?: (progress: UploadProgress) => void;
  }
) {
  const [data, setData] = useState<TResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);

  const upload = useCallback(async (file: File | File[], metadata?: Record<string, string>) => {
    try {
      setLoading(true);
      setError(null);
      setProgress(null);
      setData(null);
      
      const controller = new AbortController();
      abortControllerRef.current = controller;

      let result: TResponse;
      
      if (Array.isArray(file)) {
        result = await api.uploadMultiple<TResponse>(url, file, {
          signal: controller.signal,
          metadata,
          onProgress: (progressEvent) => {
            setProgress(progressEvent);
            options?.onProgress?.(progressEvent);
          },
        });
      } else {
        result = await api.upload<TResponse>(url, file, {
          signal: controller.signal,
          metadata,
          onProgress: (progressEvent) => {
            setProgress(progressEvent);
            options?.onProgress?.(progressEvent);
          },
        });
      }

      setData(result);
      options?.onSuccess?.(result);
      
      return result;
    } catch (err) {
      const error = err as Error;
      if (error.name !== 'AbortError') {
        setError(error);
        options?.onError?.(error);
      }
      throw error;
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [url, options]);

  const cancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setProgress(null);
    setLoading(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    data,
    loading,
    error,
    progress,
    upload,
    cancel,
    reset,
  };
}

// Hook for search with debouncing
export function useSearchQuery<TData = unknown>(
  searchFn: (query: string) => Promise<TData>,
  options?: {
    debounceMs?: number;
    minLength?: number;
    initialQuery?: string;
    onSuccess?: (data: TData) => void;
    onError?: (error: Error) => void;
  }
) {
  const [query, setQuery] = useState(options?.initialQuery || '');
  const [data, setData] = useState<TData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const timeoutRef = useRef<number | null>(null);

  const search = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < (options?.minLength || 1)) {
      setData(null);
      setError(null);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const result = await searchFn(searchQuery);
      
      setData(result);
      options?.onSuccess?.(result);
    } catch (err) {
      const error = err as Error;
      if (error.name !== 'AbortError') {
        setError(error);
        options?.onError?.(error);
      }
    } finally {
      setLoading(false);
    }
  }, [searchFn, options]);

  const debouncedSearch = useCallback((searchQuery: string) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      search(searchQuery);
    }, options?.debounceMs || 300);
  }, [search, options?.debounceMs]);

  // Effect to trigger search when query changes
  useEffect(() => {
    if (query) {
      debouncedSearch(query);
    } else {
      setData(null);
      setError(null);
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [query, debouncedSearch]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  return {
    query,
    setQuery,
    data,
    loading,
    error,
    search: debouncedSearch,
  };
}

// Hook for optimistic updates
export function useOptimisticMutation<TData = unknown, TVariables = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: {
    updateFn: (currentData: TData | null, variables: TVariables) => TData | null;
    revertFn?: (currentData: TData | null, variables: TVariables) => TData | null;
    onSuccess?: (data: TData, variables: TVariables) => void;
    onError?: (error: Error, variables: TVariables) => void;
  }
) {
  const [data, setData] = useState<TData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mutate = useCallback(async (variables: TVariables) => {
    const previousData = data;
    
    try {
      setLoading(true);
      setError(null);
      
      // Optimistic update
      const optimisticData = options.updateFn(data, variables);
      setData(optimisticData);
      
      const result = await mutationFn(variables);
      
      setData(result);
      options?.onSuccess?.(result, variables);
      
      return result;
    } catch (err) {
      const error = err as Error;
      
      // Revert optimistic update
      if (options.revertFn) {
        const revertedData = options.revertFn(data, variables);
        setData(revertedData);
      } else {
        setData(previousData);
      }
      
      setError(error);
      options?.onError?.(error, variables);
      throw error;
    } finally {
      setLoading(false);
    }
  }, [data, mutationFn, options]);

  return {
    data,
    loading,
    error,
    mutate,
    setData,
  };
}
