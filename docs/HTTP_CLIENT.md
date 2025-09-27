# Enterprise-Grade Axios HTTP Client

A production-ready, senior-level HTTP client built with TypeScript, featuring automatic token refresh, intelligent request queuing, comprehensive error handling, and React integration.

## 🚀 Features

### Core Features

- ✅ **Full TypeScript Support** - Complete type safety with generic APIs
- ✅ **Automatic Token Refresh** - JWT token management with intelligent queuing
- ✅ **Request Cancellation** - AbortController-based cancellation system
- ✅ **File Upload Support** - Single/multiple file uploads with progress tracking
- ✅ **Pagination Support** - Built-in pagination with type safety
- ✅ **Retry Logic** - Configurable retry with exponential backoff
- ✅ **Error Handling** - Comprehensive error transformation and handling
- ✅ **React Hooks** - Ready-to-use hooks for common patterns

### Advanced Features

- 🔐 **Secure Token Storage** - Automatic token management with refresh logic
- 🚫 **Intelligent Request Queuing** - Prevents multiple token refresh calls
- 📤 **Upload Progress Tracking** - Real-time upload progress with estimates
- 🔄 **Component-based Cancellation** - Cancel requests by component lifecycle
- 🎯 **Optimistic Updates** - Built-in optimistic update patterns
- 📊 **Request Analytics** - Built-in timing and status monitoring

## 📁 Architecture

```
src/lib/api/
├── types.ts                    # Core types and interfaces
├── types/
│   └── axios-extensions.ts     # Extended Axios types
├── services/
│   ├── token-manager.ts        # JWT token management
│   ├── request-queue-manager.ts # Request queuing during token refresh
│   ├── abort-controller-manager.ts # Request cancellation
│   ├── retry-manager.ts        # Retry logic with backoff
│   └── http-client.ts          # Main HTTP service
├── hooks/
│   └── index.ts                # React hooks for API integration
├── examples/
│   └── usage-examples.tsx      # Comprehensive usage examples
└── index.ts                    # Main API exports
```

## 🛠️ Installation & Setup

### 1. Environment Configuration

Create `.env` file:

```env
VITE_API_BASE_URL=https://your-api-domain.com/api
```

### 2. Basic Setup

```typescript
import { api, auth } from "./utils/axios";

// Set authentication tokens
auth.setTokens({
  accessToken: "your-jwt-token",
  refreshToken: "your-refresh-token",
});
```

## 📘 API Reference

### Basic HTTP Methods

```typescript
// GET request with type safety
const users = await api.get<User[]>("/users", { status: "active" });

// POST request with typed data
const newUser = await api.post<User, CreateUserRequest>("/users", {
  name: "John Doe",
  email: "john@example.com",
});

// PUT request (full update)
const updatedUser = await api.put<User>(`/users/${id}`, userData);

// PATCH request (partial update)
const patchedUser = await api.patch<User>(`/users/${id}`, { name: "New Name" });

// DELETE request
await api.delete(`/users/${id}`);
```

### Pagination

```typescript
const paginatedData = await api.getPaginated<User>(
  "/users",
  { page: 1, limit: 10, sort: "createdAt", order: "desc" },
  { status: "active" } // additional filters
);

console.log(paginatedData.data); // User[]
console.log(paginatedData.pagination); // Pagination metadata
```

### File Uploads

```typescript
// Single file upload with progress
const result = await api.upload<{ fileId: string }>("/files/upload", file, {
  onProgress: (progress) => {
    console.log(`Progress: ${progress.percentage}%`);
    console.log(`Speed: ${progress.speed} bytes/sec`);
  },
  metadata: {
    category: "avatars",
    userId: "123",
  },
});

// Multiple file upload
const multiResult = await api.uploadMultiple<FileInfo[]>(
  "/files/batch-upload",
  [file1, file2, file3],
  {
    onProgress: (progress) => {
      console.log(`Total progress: ${progress.percentage}%`);
    },
  }
);
```

### Request Cancellation

```typescript
// Auto-managed cancellation
const controller = api.createControllerForComponent("UserList");
const users = await api.get<User[]>(
  "/users",
  {},
  {
    signal: controller.signal,
  }
);

// Cancel all requests for a component
api.cancelComponent("UserList");

// Cancel all requests
api.cancelAllRequests("Page navigation");
```

### Retry Configuration

```typescript
// Configure default retry behavior
api.configureRetry({
  attempts: 3,
  delay: 1000,
  condition: (error, attempt) => {
    // Custom retry logic
    return error.response?.status >= 500 || error.response?.status === 429;
  },
});

// Per-request retry configuration
const data = await api.get<User[]>(
  "/users",
  {},
  {
    retries: 5,
    retryDelay: 2000,
    retryCondition: (error) => error.response?.status === 503,
  }
);
```

## 🎣 React Hooks

### useApiQuery - Simple Data Fetching

```typescript
function UserProfile({ userId }: { userId: number }) {
  const {
    data: user,
    loading,
    error,
    refetch,
  } = useApiQuery<User>(`/users/${userId}`, undefined, {
    enabled: !!userId,
    refetchInterval: 30000, // Refetch every 30s
    onSuccess: (user) => console.log("User loaded:", user.name),
    onError: (error) => console.error("Failed to load user:", error),
  });

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return <div>Welcome, {user?.name}!</div>;
}
```

### usePaginatedQuery - Paginated Data

```typescript
function UserList() {
  const {
    data: users,
    loading,
    pagination,
    goToPage,
    goToNextPage,
    goToPrevPage,
    changePageSize,
  } = usePaginatedQuery<User>("/users", { page: 1, limit: 10 });

  return (
    <div>
      {users.map((user) => (
        <UserCard key={user.id} user={user} />
      ))}

      <Pagination
        current={pagination?.currentPage}
        total={pagination?.totalPages}
        onPageChange={goToPage}
        onNext={goToNextPage}
        onPrev={goToPrevPage}
        onPageSizeChange={changePageSize}
      />
    </div>
  );
}
```

### useMutation - Data Mutations

```typescript
function CreateUserForm() {
  const {
    mutate: createUser,
    loading,
    error,
  } = useMutation(
    (userData: CreateUserRequest) => api.post<User>("/users", userData),
    {
      onSuccess: (user) => {
        toast.success(`User ${user.name} created successfully!`);
        queryClient.invalidateQueries(["users"]);
      },
      onError: (error) => {
        toast.error(`Failed to create user: ${error.message}`);
      },
    }
  );

  return <UserForm onSubmit={createUser} loading={loading} error={error} />;
}
```

### useFileUpload - File Upload with Progress

```typescript
function AvatarUploader() {
  const { upload, loading, progress, error } = useFileUpload<{ url: string }>(
    "/users/avatar",
    {
      onSuccess: (result) => {
        setAvatarUrl(result.url);
        toast.success("Avatar updated successfully!");
      },
      onProgress: (progress) => {
        console.log(`Upload: ${progress.percentage}%`);
      },
    }
  );

  const handleFileSelect = (file: File) => {
    upload(file, { userId: currentUser.id });
  };

  return (
    <div>
      <FileDropzone onFileSelect={handleFileSelect} disabled={loading} />

      {loading && progress && (
        <ProgressBar
          value={progress.percentage}
          showSpeed={progress.speed}
          estimated={progress.estimatedTime}
        />
      )}

      {error && <ErrorMessage error={error} />}
    </div>
  );
}
```

### useSearchQuery - Search with Debouncing

```typescript
function ProductSearch() {
  const {
    query,
    setQuery,
    data: products,
    loading,
  } = useSearchQuery(
    (searchQuery: string) =>
      api.get<Product[]>("/products/search", { q: searchQuery }),
    {
      debounceMs: 500,
      minLength: 3,
      onSuccess: (products) => {
        analytics.track("search", { query, resultCount: products.length });
      },
    }
  );

  return (
    <div>
      <SearchInput
        value={query}
        onChange={setQuery}
        placeholder="Search products..."
        loading={loading}
      />

      <SearchResults products={products} loading={loading} />
    </div>
  );
}
```

## 🔐 Authentication

### Token Management

```typescript
import { auth } from "./utils/axios";

// Login flow
async function login(email: string, password: string) {
  const response = await api.post<{
    user: User;
    accessToken: string;
    refreshToken: string;
  }>("/auth/login", { email, password });

  // Tokens are automatically stored and managed
  auth.setTokens({
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
  });

  return response.user;
}

// Logout
function logout() {
  auth.clearTokens();
  api.cancelAllRequests("User logged out");
  router.push("/login");
}

// Check authentication status (token presence, not expiration)
const isAuthenticated = auth.isAuthenticated();

// Get token info (for debugging - no expiration info)
const tokenInfo = auth.getTokenInfo();
console.log("Has access token:", tokenInfo.hasAccessToken);
console.log("Token preview:", tokenInfo.tokenPreview); // First 10 chars only
```

### Automatic Token Refresh

The client automatically handles token refresh when requests return 401 (server-side expiration detection):

```typescript
// This request will automatically refresh tokens if the server returns 401
// Multiple concurrent requests will queue and use the same refresh token call
const users = await api.get<User[]>("/users");

// No client-side expiration checking - relies on server 401 responses
// This is more secure and reliable than client-side JWT expiration parsing
```

**Why Server-Side Expiration Detection?**

- ✅ **More Reliable**: No client-server time synchronization issues
- ✅ **More Secure**: Server has authoritative knowledge of token validity
- ✅ **Handles Edge Cases**: Server can revoke tokens, handle custom logic
- ✅ **Simpler**: No client-side JWT parsing or time zone issues

### Custom Auth Events

Listen for authentication events:

```typescript
// Listen for auth failures
window.addEventListener("auth:failure", (event) => {
  console.log("Auth failed:", event.detail.reason);
  // Redirect to login, show message, etc.
});
```

## 🚨 Error Handling

### Comprehensive Error Types

```typescript
import {
  ApiRequestError,
  NetworkError,
  TimeoutError,
  AbortError,
} from "./utils/axios";

try {
  const data = await api.get<User[]>("/users");
} catch (error) {
  if (error instanceof ApiRequestError) {
    console.log("API Error:", error.message);
    console.log("Status:", error.statusCode);
    console.log("Validation errors:", error.validationErrors);
  } else if (error instanceof NetworkError) {
    console.log("Network issue:", error.message);
  } else if (error instanceof TimeoutError) {
    console.log("Request timed out");
  } else if (error instanceof AbortError) {
    console.log("Request was cancelled");
  }
}
```

### Global Error Handler

```typescript
// Set up global error handling
api.getAxiosInstance().interceptors.response.use(
  (response) => response,
  (error) => {
    // Global error logging
    console.error("API Error:", error);

    // Show user-friendly messages
    if (error instanceof ApiRequestError) {
      toast.error(error.message);
    } else if (error instanceof NetworkError) {
      toast.error("Please check your internet connection");
    }

    return Promise.reject(error);
  }
);
```

## 📊 Monitoring & Analytics

### Service Status

```typescript
function ApiStatusDashboard() {
  const status = api.getStatus();

  return (
    <div>
      <h3>API Health</h3>
      <StatusIndicator
        label="Authentication"
        status={status.tokenInfo.hasAccessToken ? "connected" : "disconnected"}
      />
      <StatusIndicator
        label="Token Status"
        status={status.tokenInfo.isExpired ? "expired" : "valid"}
      />
      <Metric label="Queue Size" value={status.queueStatus.size} />
      <Metric
        label="Active Requests"
        value={status.abortStatus.activeControllers}
      />
    </div>
  );
}
```

### Request Analytics

```typescript
// Custom analytics integration
const originalGet = api.get;
api.get = async function <T>(...args: Parameters<typeof originalGet>) {
  const startTime = Date.now();

  try {
    const result = await originalGet.apply(this, args);

    // Track successful requests
    analytics.track("api_request", {
      method: "GET",
      endpoint: args[0],
      duration: Date.now() - startTime,
      success: true,
    });

    return result;
  } catch (error) {
    // Track failed requests
    analytics.track("api_request", {
      method: "GET",
      endpoint: args[0],
      duration: Date.now() - startTime,
      success: false,
      error: error.message,
    });

    throw error;
  }
};
```

## 🔧 Advanced Configuration

### Custom Storage

```typescript
// Use custom storage for tokens (e.g., secure storage)
import TokenManager from "./lib/api/services/token-manager";

const secureStorage = {
  getItem: (key: string) => SecureStorage.getItem(key),
  setItem: (key: string, value: string) => SecureStorage.setItem(key, value),
  removeItem: (key: string) => SecureStorage.removeItem(key),
};

const tokenManager = TokenManager.getInstance(secureStorage);
```

### Custom Retry Logic

```typescript
// Custom retry strategies
api.configureRetry({
  attempts: 3,
  delay: 1000,
  condition: (error, attempt) => {
    // Retry on specific conditions
    if (error.response?.status === 429) {
      // Rate limited - wait longer
      return attempt <= 2;
    }

    if (error.response?.status >= 500) {
      // Server errors - retry with exponential backoff
      return attempt <= 3;
    }

    // Don't retry client errors
    return false;
  },
});
```

### Request Interceptors

```typescript
// Add custom request interceptors
const axiosInstance = api.getAxiosInstance();

axiosInstance.interceptors.request.use((config) => {
  // Add custom headers
  config.headers["X-Client-Version"] = process.env.REACT_APP_VERSION;
  config.headers["X-Request-ID"] = generateRequestId();

  return config;
});
```

## 🧪 Testing

### Mock API Responses

```typescript
import { api } from "./utils/axios";

// Mock for testing
jest.mock("./utils/axios", () => ({
  api: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

// Test usage
it("should fetch users", async () => {
  const mockUsers = [{ id: 1, name: "John" }];
  (api.get as jest.Mock).mockResolvedValue(mockUsers);

  const result = await UserService.getUsers();

  expect(api.get).toHaveBeenCalledWith("/users", undefined);
  expect(result).toEqual(mockUsers);
});
```

### Testing Hooks

```typescript
import { renderHook, waitFor } from "@testing-library/react";
import { useApiQuery } from "./utils/axios";

it("should fetch data successfully", async () => {
  const mockData = { id: 1, name: "John" };
  (api.get as jest.Mock).mockResolvedValue(mockData);

  const { result } = renderHook(() => useApiQuery<User>("/users/1"));

  expect(result.current.loading).toBe(true);

  await waitFor(() => {
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toEqual(mockData);
    expect(result.current.error).toBe(null);
  });
});
```

## 🚀 Best Practices

### 1. Type Safety

```typescript
// Always define interfaces for your data
interface User {
  id: number;
  name: string;
  email: string;
}

// Use generic types for type safety
const users = await api.get<User[]>("/users");
const user = await api.post<User, CreateUserRequest>("/users", userData);
```

### 2. Error Handling

```typescript
// Handle errors gracefully in components
function UserList() {
  const { data, loading, error, refetch } = useApiQuery<User[]>("/users");

  if (error) {
    return (
      <ErrorBoundary
        error={error}
        onRetry={refetch}
        fallback={<UserListSkeleton />}
      />
    );
  }
}
```

### 3. Request Cancellation

```typescript
// Use component-based cancellation
useEffect(() => {
  const controller = api.createControllerForComponent("UserDashboard");

  return () => {
    api.cancelComponent("UserDashboard");
  };
}, []);
```

### 4. Optimistic Updates

```typescript
const { mutate } = useMutation((id: number) => api.delete(`/users/${id}`), {
  onMutate: (id) => {
    // Optimistically remove from UI
    queryClient.setQueryData(["users"], (old: User[]) =>
      old.filter((user) => user.id !== id)
    );
  },
  onError: (error, id) => {
    // Revert on error
    queryClient.invalidateQueries(["users"]);
    toast.error("Failed to delete user");
  },
});
```

## 📈 Performance Tips

1. **Use Pagination** - Always paginate large datasets
2. **Implement Caching** - Use React Query or SWR for caching
3. **Cancel Unused Requests** - Cancel requests when components unmount
4. **Debounce Search** - Use `useSearchQuery` for search inputs
5. **Monitor Bundle Size** - Tree-shake unused features
6. **Optimize Uploads** - Use chunked uploads for large files

## 🔒 Security Considerations

1. **Secure Token Storage** - Use secure storage for production
2. **HTTPS Only** - Always use HTTPS in production
3. **Token Expiration** - Implement proper token refresh logic
4. **Input Validation** - Validate all inputs before sending
5. **Error Information** - Don't expose sensitive info in errors

---

This HTTP client provides everything needed for a modern, production-ready API integration with excellent TypeScript support, comprehensive error handling, and seamless React integration. Perfect for senior-level development with clean architecture and maintainable code.
