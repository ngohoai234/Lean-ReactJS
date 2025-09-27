# Advanced Axios HTTP Client

A comprehensive, production-ready HTTP client built with TypeScript, featuring automatic token refresh, request cancellation, file uploads, pagination, and retry mechanisms.

## Features

- 🔐 **Automatic Token Management**: JWT token refresh with queue management
- 🚫 **Request Cancellation**: AbortController support for canceling requests
- 📤 **File Uploads**: Single/multiple file uploads with progress tracking
- 📄 **Pagination**: Built-in pagination support
- 🔄 **Retry Logic**: Configurable retry mechanism with exponential backoff
- 🎯 **TypeScript**: Full type safety with generic types
- ⚛️ **React Hooks**: Ready-to-use hooks for React applications
- 🏗️ **Singleton Pattern**: Efficient memory usage and state management

## Architecture

The solution is divided into separate, focused modules:

```
src/
├── types/
│   └── api.ts                 # API types and interfaces
├── services/
│   ├── token.service.ts       # JWT token management
│   ├── request-queue.service.ts # Request queue for token refresh
│   ├── abort-controller.service.ts # Request cancellation management
│   └── http.service.ts        # Main HTTP service
├── hooks/
│   └── useApi.ts             # React hooks for API calls
├── utils/
│   └── axios.ts              # Main API client export
└── examples/
    └── api-usage.examples.ts  # Usage examples
```

## Quick Start

### Basic Setup

```typescript
import { api, auth } from "./utils/axios";

// Set tokens after login
auth.setTokens({
  accessToken: "your-access-token",
  refreshToken: "your-refresh-token",
});

// Make API calls
const users = await api.get<User[]>("/users");
const newUser = await api.post<User>("/users", {
  name: "John",
  email: "john@example.com",
});
```

### Environment Configuration

Create a `.env` file:

```env
VITE_API_BASE_URL=https://your-api-domain.com/api
```

## API Methods

### Basic HTTP Methods

```typescript
// GET request
const response = await api.get<User[]>("/users", { page: 1, limit: 10 });

// POST request
const newUser = await api.post<User, CreateUserData>("/users", {
  name: "John Doe",
  email: "john@example.com",
});

// PUT request
const updatedUser = await api.put<User>(`/users/${id}`, userData);

// PATCH request
const patchedUser = await api.patch<User>(`/users/${id}`, { name: "New Name" });

// DELETE request
await api.delete(`/users/${id}`);
```

### Pagination

```typescript
const paginatedUsers = await api.getPaginated<User>(
  "/users",
  { page: 1, limit: 10, sort: "created_at", order: "desc" },
  { status: "active" } // additional filters
);

console.log(paginatedUsers.data); // User[]
console.log(paginatedUsers.pagination); // Pagination info
```

### File Uploads

```typescript
// Single file upload with progress
const uploadResponse = await api.upload<{ fileId: string }>(
  "/files/upload",
  file,
  {
    onProgress: (progress) => {
      console.log(`Upload progress: ${progress.percentage}%`);
    },
  }
);

// Multiple file upload
const files = [file1, file2, file3];
const multipleUploadResponse = await api.uploadMultiple<{ files: FileInfo[] }>(
  "/files/upload-multiple",
  files,
  {
    onProgress: (progress) => {
      console.log(`Total upload progress: ${progress.percentage}%`);
    },
  }
);
```

### Request Cancellation

```typescript
import { requestControl } from "./utils/axios";

// Create a cancellable request
const requestId = requestControl.generateRequestId();
const controller = requestControl.createController(requestId);

try {
  const response = await api.get<User[]>(
    "/users",
    {},
    {
      signal: controller.signal,
    }
  );
} catch (error) {
  if (error.name === "AbortError") {
    console.log("Request was cancelled");
  }
}

// Cancel the request
requestControl.cancelRequest(requestId);

// Cancel all requests
requestControl.cancelAllRequests();
```

### Retry Configuration

```typescript
// Request with retry logic
const response = await api.get<Product[]>(
  "/products",
  {},
  {
    retries: 3, // Retry 3 times
    retryDelay: 1000, // 1 second delay between retries
  }
);
```

## React Hooks

### useApi Hook

```typescript
import { useApi } from "./hooks/useApi";

function UserList() {
  const { data: users, loading, error, refetch } = useApi<User[]>("/users");

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      {users?.map((user) => (
        <div key={user.id}>{user.name}</div>
      ))}
      <button onClick={refetch}>Refresh</button>
    </div>
  );
}
```

### usePaginatedApi Hook

```typescript
import { usePaginatedApi } from "./hooks/useApi";

function PaginatedUserList() {
  const {
    data: users,
    loading,
    pagination,
    currentPage,
    goToPage,
    changePageSize,
  } = usePaginatedApi<User>("/users", { page: 1, limit: 10 });

  return (
    <div>
      {users.map((user) => (
        <div key={user.id}>{user.name}</div>
      ))}

      <div>
        Page {currentPage} of {pagination?.totalPages}
        <button
          onClick={() => goToPage(currentPage - 1)}
          disabled={!pagination?.hasPrev}
        >
          Previous
        </button>
        <button
          onClick={() => goToPage(currentPage + 1)}
          disabled={!pagination?.hasNext}
        >
          Next
        </button>
      </div>
    </div>
  );
}
```

### useMutation Hook

```typescript
import { useMutation } from "./hooks/useApi";

function CreateUserForm() {
  const {
    mutate: createUser,
    loading,
    error,
  } = useMutation(
    (userData: CreateUserData) => api.post<User>("/users", userData),
    {
      onSuccess: (user) => {
        console.log("User created:", user);
      },
      onError: (error) => {
        console.error("Failed to create user:", error);
      },
    }
  );

  const handleSubmit = (formData: CreateUserData) => {
    createUser(formData);
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* form fields */}
      <button type="submit" disabled={loading}>
        {loading ? "Creating..." : "Create User"}
      </button>
      {error && <div>Error: {error.message}</div>}
    </form>
  );
}
```

### useFileUpload Hook

```typescript
import { useFileUpload } from "./hooks/useApi";

function FileUploader() {
  const { upload, loading, progress, error } = useFileUpload(
    (file: File) => api.upload("/files/upload", file),
    {
      onSuccess: (result) => {
        console.log("File uploaded:", result);
      },
    }
  );

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      upload(file);
    }
  };

  return (
    <div>
      <input type="file" onChange={handleFileSelect} disabled={loading} />
      {loading && progress && (
        <div>Upload progress: {progress.percentage}%</div>
      )}
      {error && <div>Error: {error.message}</div>}
    </div>
  );
}
```

### useSearch Hook

```typescript
import { useSearch } from "./hooks/useApi";

function UserSearch() {
  const {
    query,
    setQuery,
    data: users,
    loading,
  } = useSearch(
    (searchQuery: string) =>
      api.get<User[]>("/users/search", { q: searchQuery }),
    {
      debounceMs: 500,
      minLength: 3,
    }
  );

  return (
    <div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search users..."
      />

      {loading && <div>Searching...</div>}

      {users.map((user) => (
        <div key={user.id}>{user.name}</div>
      ))}
    </div>
  );
}
```

## Authentication

### Token Management

```typescript
import { auth } from "./utils/axios";

// Set tokens after login
auth.setTokens({
  accessToken: "jwt-access-token",
  refreshToken: "jwt-refresh-token",
});

// Check if token is expired
const isExpired = auth.isTokenExpired(auth.getAccessToken()!);

// Manually refresh token
try {
  const newToken = await auth.refreshAccessToken();
  console.log("Token refreshed:", newToken);
} catch (error) {
  console.error("Token refresh failed:", error);
  // User will be redirected to login
}

// Clear tokens (logout)
auth.clearTokens();
```

### Login/Logout Example

```typescript
class AuthService {
  static async login(email: string, password: string) {
    const response = await api.post<{
      user: User;
      accessToken: string;
      refreshToken: string;
    }>("/auth/login", { email, password });

    // Automatically store tokens
    auth.setTokens({
      accessToken: response.data.accessToken,
      refreshToken: response.data.refreshToken,
    });

    return response.data.user;
  }

  static async logout() {
    try {
      await api.post("/auth/logout");
    } finally {
      auth.clearTokens();
      requestControl.cancelAllRequests();
      window.location.href = "/login";
    }
  }
}
```

## Error Handling

The client provides comprehensive error handling:

```typescript
import { ApiError } from "./types/api";

try {
  const users = await api.get<User[]>("/users");
} catch (error) {
  if (error instanceof ApiError) {
    console.log("Status:", error.statusCode);
    console.log("Message:", error.message);
    console.log("Validation errors:", error.errors);
  }
}
```

## Advanced Usage

### Direct Axios Instance Access

```typescript
import { httpService } from "./utils/axios";

// Get the underlying axios instance for advanced usage
const axiosInstance = httpService.getAxiosInstance();

// Use axios directly if needed
const response = await axiosInstance.get("/custom-endpoint");
```

### Custom Request Configuration

```typescript
// Custom request with all options
const response = await api.get<User[]>(
  "/users",
  { page: 1 }, // query params
  {
    signal: customAbortSignal,
    retries: 5,
    retryDelay: 2000,
  }
);
```

## Type Safety

All API methods are fully typed:

```typescript
interface User {
  id: number;
  name: string;
  email: string;
}

interface CreateUserRequest {
  name: string;
  email: string;
}

// TypeScript will ensure type safety
const response = await api.post<User, CreateUserRequest>("/users", {
  name: "John",
  email: "john@example.com",
});

// response.data is typed as User
console.log(response.data.name); // TypeScript knows this exists
```

## Best Practices

1. **Always use types**: Define interfaces for your API responses and request payloads
2. **Handle errors gracefully**: Use try-catch blocks and show user-friendly error messages
3. **Cancel requests when needed**: Use abort controllers for search/filter requests
4. **Use appropriate hooks**: Choose the right hook for your use case (useApi, useMutation, etc.)
5. **Configure retries wisely**: Don't retry on 4xx errors, only on network failures
6. **Monitor upload progress**: Always provide feedback for file uploads
7. **Secure token storage**: Consider using secure storage for tokens in production

## Environment Variables

```env
# Required
VITE_API_BASE_URL=https://api.example.com

# Optional
VITE_API_TIMEOUT=30000
VITE_MAX_RETRIES=3
VITE_RETRY_DELAY=1000
```

This HTTP client provides everything you need for a modern, production-ready API integration with excellent TypeScript support and React integration.
