/**
 * API Usage Examples
 * Comprehensive examples showing all features of the HTTP client
 */

import { api, auth } from '../index';
import { 
  useApiQuery, 
  usePaginatedQuery, 
  useMutation, 
  useFileUpload, 
  useSearchQuery 
} from '../hooks';
import type { PaginationParams, RequestConfig } from '../types';

// ===== BASIC API USAGE =====

interface User {
  id: number;
  name: string;
  email: string;
  avatar?: string;
  createdAt: string;
}

interface CreateUserRequest {
  name: string;
  email: string;
}

// Basic CRUD operations
class UserService {
  // GET with query parameters and type safety
  static async getUsers(filters?: { status?: 'active' | 'inactive'; role?: string }) {
    return api.get<User[]>('/users', filters);
  }

  // GET single resource
  static async getUserById(id: number) {
    return api.get<User>(`/users/${id}`);
  }

  // POST create resource
  static async createUser(userData: CreateUserRequest) {
    return api.post<User, CreateUserRequest>('/users', userData);
  }

  // PUT full update
  static async updateUser(id: number, userData: User) {
    return api.put<User, User>(`/users/${id}`, userData);
  }

  // PATCH partial update
  static async patchUser(id: number, updates: Partial<User>) {
    return api.patch<User, Partial<User>>(`/users/${id}`, updates);
  }

  // DELETE resource
  static async deleteUser(id: number) {
    return api.delete<void>(`/users/${id}`);
  }

  // Paginated GET with filters
  static async getPaginatedUsers(
    pagination: PaginationParams = { page: 1, limit: 10 },
    filters?: Record<string, unknown>
  ) {
    return api.getPaginated<User>('/users', pagination, filters);
  }
}

// ===== ADVANCED FEATURES =====

// Request with custom configuration
class ProductService {
  static async getProducts(config?: RequestConfig) {
    return api.get<Product[]>('/products', {}, {
      retries: 3,
      retryDelay: 1000,
      timeout: 5000,
      ...config,
    });
  }

  // Request with abort signal
  static async searchProducts(query: string, signal?: AbortSignal) {
    return api.get<Product[]>('/products/search', 
      { q: query }, 
      { signal }
    );
  }
}

// Authentication flow
class AuthService {
  static async login(email: string, password: string) {
    try {
      const response = await api.post<{
        user: User;
        accessToken: string;
        refreshToken: string;
      }>('/auth/login', { email, password });

      // Store tokens automatically
      auth.setTokens({
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
      });

      return response.user;
    } catch (error) {
      console.error('Login failed:', error);
      throw error;
    }
  }

  static async logout() {
    try {
      await api.post('/auth/logout');
    } finally {
      auth.clearTokens();
      api.cancelAllRequests('User logged out');
    }
  }

  static async getCurrentUser() {
    return api.get<User>('/auth/me');
  }
}

// File upload examples
class FileService {
  static async uploadSingleFile(file: File, onProgress?: (progress: number) => void) {
    return api.upload<{ fileId: string; url: string }>(
      '/files/upload',
      file,
      {
        onProgress: (progress) => {
          onProgress?.(progress.percentage);
        },
        metadata: {
          category: 'user-uploads',
          timestamp: new Date().toISOString(),
        },
      }
    );
  }

  static async uploadMultipleFiles(
    files: File[],
    onProgress?: (progress: number) => void
  ) {
    return api.uploadMultiple<{ files: Array<{ id: string; url: string }> }>(
      '/files/upload-batch',
      files,
      { onProgress: (progress) => onProgress?.(progress.percentage) }
    );
  }

  static async uploadWithFormData(
    file: File,
    additionalData: Record<string, string>
  ) {
    const formData = new FormData();
    formData.append('file', file);
    
    Object.entries(additionalData).forEach(([key, value]) => {
      formData.append(key, value);
    });

    return api.upload('/files/upload-with-data', formData);
  }
}

// Request cancellation patterns
class CancellableService {
  private static searchController: AbortController | null = null;

  static async searchWithCancellation(query: string) {
    // Cancel previous search
    if (this.searchController) {
      this.searchController.abort();
    }

    // Create new controller for this search
    this.searchController = new AbortController();

    try {
      return await api.get<SearchResult[]>(
        '/search',
        { q: query },
        { signal: this.searchController.signal }
      );
    } finally {
      this.searchController = null;
    }
  }

  static cancelSearch() {
    if (this.searchController) {
      this.searchController.abort();
      this.searchController = null;
    }
  }

  // Component-based cancellation
  static createComponentController(componentName: string) {
    return api.createControllerForComponent(componentName);
  }

  static cancelComponentRequests(componentName: string) {
    return api.cancelComponent(componentName);
  }
}

// ===== REACT HOOK USAGE EXAMPLES =====

// Simple data fetching
export function UserProfile({ userId }: { userId: number }) {
  const { data: user, loading, error, refetch } = useApiQuery<User>(
    `/users/${userId}`,
    undefined,
    {
      enabled: !!userId,
      refetchOnMount: true,
      onError: (error) => console.error('Failed to load user:', error),
    }
  );

  if (loading) return <div>Loading user...</div>;
  if (error) return <div>Error: {error.message}</div>;
  if (!user) return <div>User not found</div>;

  return (
    <div>
      <h1>{user.name}</h1>
      <p>{user.email}</p>
      <button onClick={refetch}>Refresh</button>
    </div>
  );
}

// Paginated data
export function UserList() {
  const {
    data: users,
    loading,
    error,
    pagination,
    currentPage,
    pageSize,
    goToPage,
    goToNextPage,
    goToPrevPage,
    changePageSize,
  } = usePaginatedQuery<User>('/users', { page: 1, limit: 10 });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <div>
        {users.map(user => (
          <div key={user.id}>{user.name}</div>
        ))}
      </div>
      
      <div>
        <button onClick={goToPrevPage} disabled={!pagination?.hasPrevPage}>
          Previous
        </button>
        <span>
          Page {currentPage} of {pagination?.totalPages}
        </span>
        <button onClick={goToNextPage} disabled={!pagination?.hasNextPage}>
          Next
        </button>
      </div>
      
      <select 
        value={pageSize} 
        onChange={(e) => changePageSize(Number(e.target.value))}
      >
        <option value={10}>10 per page</option>
        <option value={25}>25 per page</option>
        <option value={50}>50 per page</option>
      </select>
    </div>
  );
}

// Mutations
export function CreateUserForm() {
  const { mutate: createUser, loading, error } = useMutation(
    (userData: CreateUserRequest) => api.post<User>('/users', userData),
    {
      onSuccess: (user) => {
        console.log('User created:', user);
        // Invalidate queries, show success message, etc.
      },
      onError: (error) => {
        console.error('Failed to create user:', error);
      },
    }
  );

  const handleSubmit = (formData: CreateUserRequest) => {
    createUser(formData);
  };

  return (
    <form onSubmit={(e) => {
      e.preventDefault();
      const formData = new FormData(e.currentTarget);
      handleSubmit({
        name: formData.get('name') as string,
        email: formData.get('email') as string,
      });
    }}>
      <input name="name" placeholder="Name" required />
      <input name="email" type="email" placeholder="Email" required />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create User'}
      </button>
      {error && <div>Error: {error.message}</div>}
    </form>
  );
}

// File upload
export function FileUploader() {
  const { upload, loading, progress, error, data } = useFileUpload<{ url: string }>(
    '/files/upload',
    {
      onSuccess: (data) => {
        console.log('File uploaded:', data.url);
      },
      onProgress: (progress) => {
        console.log(`Upload progress: ${progress.percentage}%`);
      },
    }
  );

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      upload(file, { category: 'user-avatar' });
    }
  };

  return (
    <div>
      <input
        type="file"
        onChange={handleFileSelect}
        disabled={loading}
        accept="image/*"
      />
      
      {loading && progress && (
        <div>
          <div>Uploading... {progress.percentage}%</div>
          <progress value={progress.loaded} max={progress.total} />
        </div>
      )}
      
      {error && <div>Upload failed: {error.message}</div>}
      {data && <div>Upload successful: {data.url}</div>}
    </div>
  );
}

// Search with debouncing
export function ProductSearch() {
  const { query, setQuery, data: products, loading, error } = useSearchQuery(
    (searchQuery: string) => api.get<Product[]>('/products/search', { q: searchQuery }),
    {
      debounceMs: 500,
      minLength: 3,
      onSuccess: (data) => {
        console.log(`Found ${data.length} products`);
      },
    }
  );

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products..."
      />
      
      {loading && <div>Searching...</div>}
      {error && <div>Search failed: {error.message}</div>}
      
      {products && (
        <div>
          {products.map(product => (
            <div key={product.id}>{product.name}</div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== CONFIGURATION EXAMPLES =====

// Configure retry strategy
api.configureRetry({
  attempts: 5,
  delay: 2000,    condition: (error, _attempt) => {
      // Custom retry logic
      if (error.response?.status === 429) return true; // Retry rate limits
      if (error.response?.status >= 500) return true; // Retry server errors
      return false; // Don't retry client errors
    },
});

// Check service status
export function ApiStatusComponent() {
  const status = api.getStatus();
  
  return (
    <div>
      <h3>API Status</h3>
      <p>Authenticated: {status.tokenInfo.hasAccessToken ? 'Yes' : 'No'}</p>
      <p>Has Refresh Token: {status.tokenInfo.hasRefreshToken ? 'Yes' : 'No'}</p>
      <p>Token Preview: {status.tokenInfo.tokenPreview || 'None'}</p>
      <p>Queue Size: {status.queueStatus.size}</p>
      <p>Active Requests: {status.abortStatus.activeControllers}</p>
    </div>
  );
}

// Types for examples
interface Product {
  id: number;
  name: string;
  price: number;
  description: string;
}

interface SearchResult {
  id: number;
  title: string;
  type: string;
  relevance: number;
}

export {
  UserService,
  ProductService,
  AuthService,
  FileService,
  CancellableService,
};
