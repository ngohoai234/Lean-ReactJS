/**
 * Main Axios Export
 * Senior-level HTTP client with comprehensive features
 */

// Re-export everything from our new API library
export * from '../lib/api';

// Re-export React hooks for easy access
export * from '../lib/api/hooks';

// Default export for backward compatibility
export { default } from '../lib/api';

// For those who prefer named imports
export { api, auth, requestControl } from '../lib/api';

/**
 * USAGE EXAMPLES:
 * 
 * // Basic usage
 * import api from './utils/axios';
 * const users = await api.get<User[]>('/users');
 * 
 * // Named imports
 * import { api, auth } from './utils/axios';
 * 
 * // React hooks
 * import { useApiQuery, useMutation } from './utils/axios';
 * 
 * // Advanced features
 * import { requestControl, HttpClient } from './utils/axios';
 */
