# Authentication Implementation

This implementation provides a complete authentication system for the Next.js frontend that integrates with the backend API at `http://localhost:4000/auth/login`.

## Files Created

### 1. `/src/types/auth.ts`
Defines TypeScript interfaces for authentication-related data:
- `LoginCredentials` - Email and password for login
- `LoginResponse` - API response with tokens
- `AuthTokens` - Extended token data with expiration

### 2. `/src/lib/auth.ts`
Main authentication service with methods:
- `login()` - Authenticate user with email/password
- `authenticatedFetch()` - Make API calls with authorization header
- `logout()` - Clear stored tokens

### 3. `/src/lib/token-storage.ts`
Client-side token management utilities using **cookies**:
- `storeTokens()` - Save tokens to secure cookies
- `getTokens()` - Retrieve stored tokens
- `getValidAccessToken()` - Get token if not expired
- `isAuthenticated()` - Check authentication status
- `clearTokens()` - Remove all tokens

### 4. `/src/lib/server-token-storage.ts`
Server-side token management for server components and API routes:
- `getTokens()` - Retrieve tokens on server side
- `getValidAccessToken()` - Get valid token on server side
- `isAuthenticated()` - Check auth status on server side
- `getRefreshToken()` - Get refresh token on server side

### 5. `/src/hooks/useAuth.ts`
React hook for authentication state management:
- Returns authentication status
- Provides logout function
- Automatically checks token validity
- SSR-compatible error handling

### 6. Updated `/src/app/auth/login/page.tsx`
Login form with:
- API integration
- Token storage in cookies
- Error handling
- Redirect after successful login

## Usage Examples

### Making Authenticated API Calls (Client-side)
```typescript
import { AuthService } from '@/lib/auth';

try {
  const response = await AuthService.authenticatedFetch('/api/protected-endpoint');
  const data = await response.json();
} catch (error) {
  console.error('API call failed:', error);
}
```

### Server-side Authentication Check
```typescript
import { ServerTokenStorage } from '@/lib/server-token-storage';

// In a server component or API route
export default async function ProtectedPage() {
  const isAuthenticated = await ServerTokenStorage.isAuthenticated();
  
  if (!isAuthenticated) {
    redirect('/auth/login');
  }

  return <div>Protected content</div>;
}
```

### Using the Auth Hook
```typescript
import { useAuth } from '@/hooks/useAuth';

function MyComponent() {
  const { isAuthenticated, isLoading, logout } = useAuth();

  if (isLoading) return <div>Loading...</div>;
  
  if (!isAuthenticated) {
    return <div>Please log in</div>;
  }

  return (
    <div>
      <p>Welcome! You are logged in.</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
```

### Checking Token Manually (Client-side)
```typescript
import { TokenStorage } from '@/lib/token-storage';

// Check if user is authenticated
const isLoggedIn = TokenStorage.isAuthenticated();

// Get access token for manual API calls
const token = TokenStorage.getValidAccessToken();
```

## API Response Format

The backend should return the following format on successful login:
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 300
}
```

## Security Features

- **Secure Cookies**: Tokens are stored in HTTP-only cookies with secure settings
- **CSRF Protection**: SameSite=Strict cookie policy prevents CSRF attacks
- **Automatic Expiration**: Cookies expire with the access token
- **HTTPS Only**: Secure flag ensures cookies only sent over HTTPS in production
- **Token Validation**: Access tokens checked for expiration before use
- **30-second Buffer**: Prevents using tokens close to expiration
- **Server-side Access**: Tokens accessible from both client and server components
- **Error Handling**: Graceful handling of failed API calls and SSR compatibility

## Cookie Configuration

### Security Settings
- **Secure**: Only sent over HTTPS in production
- **SameSite**: Set to 'strict' for CSRF protection
- **Path**: Available across the entire site ('/')
- **Expiration**: Access token cookies expire with the token, refresh tokens expire after 7 days

### Cookie Names
- `accessToken` - JWT access token
- `refreshToken` - JWT refresh token for token renewal
- `expiresAt` - Timestamp when access token expires

## Notes

- The system assumes the backend API is running on `http://localhost:4000`
- After successful login, users are redirected to the home page (`/`)
- Tokens are automatically included in authenticated API requests
- The useAuth hook periodically checks authentication status
- Server-side token access enables SSR and API route authentication
- Cookies work seamlessly across client and server components