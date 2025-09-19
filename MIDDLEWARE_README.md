# Authentication Middleware Documentation

This document explains the authentication middleware implementation for protecting routes in the Next.js application.

## Overview

The middleware automatically protects routes based on user authentication status, allowing access to specific public routes while redirecting unauthenticated users from protected areas.

## Files Created/Modified

### 1. `middleware.ts` (Root level)
Main middleware file that runs on every request to check authentication and handle redirects.

### 2. Updated Login Page (`/src/app/auth/login/page.tsx`)
Enhanced to handle redirect parameters for seamless user experience after login.

### 3. Example Pages
- `/src/app/dashboard/page.tsx` - Protected page example
- `/src/app/generic/page.tsx` - Public page example
- `/src/app/page.tsx` - Updated home page with auth status

### 4. Navigation Component (`/src/components/Navigation.tsx`)
Smart navigation that shows different options based on authentication status.

## Route Configuration

### Public Routes (No Authentication Required)
- `/auth/*` - All authentication pages (login, register, etc.)
- `/generic/*` - Generic public content
- `/_next/*` - Next.js internal routes
- `/api/health` - Health check endpoint
- Static files (favicon.ico, robots.txt, etc.)

### Protected Routes (Authentication Required)
- All other routes including:
  - `/dashboard`
  - `/profile`
  - `/settings`
  - Custom app routes

### Auth Routes (Redirect if Already Logged In)
- `/auth/login`
- `/auth/register`
- `/auth/forgot-password`
- `/auth/reset-password`

## Middleware Logic Flow

```
1. Request comes in
2. Check if route is static/internal → Allow
3. Check if route is public → Allow
4. Check authentication status
5. If authenticated:
   - Trying to access auth routes → Redirect to home
   - Accessing protected routes → Allow
6. If not authenticated:
   - Trying to access protected routes → Redirect to login with redirect parameter
   - Accessing public routes → Allow
```

## Key Features

### 1. **Smart Redirects**
- Unauthenticated users accessing protected routes are redirected to login
- After login, users are redirected back to their intended destination
- Already authenticated users are redirected away from auth pages

### 2. **Error Handling**
- Graceful handling of authentication check failures
- Fallback to treating users as unauthenticated on errors

### 3. **Performance Optimized**
- Efficient route matching with `startsWith()` checks
- Minimal server-side token validation
- Proper Next.js matcher configuration

### 4. **Security**
- Server-side authentication verification
- Secure cookie-based token storage
- Protection against unauthorized access

## Usage Examples

### Adding a New Protected Route

To protect a new route, simply create it outside the public route patterns:

```typescript
// This route will be automatically protected
// /src/app/admin/page.tsx
export default function AdminPage() {
  return <div>Admin only content</div>;
}
```

### Adding a New Public Route

To make a route public, add it to the `publicRoutes` array in middleware:

```typescript
const publicRoutes = [
  '/auth',
  '/generic',
  '/about',        // Add new public route
  '/contact',      // Add another public route
  // ... other routes
];
```

### Server-Side Authentication Check

In server components, you can check authentication:

```typescript
import { ServerTokenStorage } from '@/lib/server-token-storage';
import { redirect } from 'next/navigation';

export default async function ProtectedServerComponent() {
  const isAuthenticated = await ServerTokenStorage.isAuthenticated();
  
  if (!isAuthenticated) {
    redirect('/auth/login');
  }

  return <div>Protected server content</div>;
}
```

## Testing the Middleware

### Test Scenarios

1. **Unauthenticated User**:
   - ✅ Can access `/auth/login`, `/generic`
   - ❌ Redirected from `/dashboard`, `/profile`

2. **Authenticated User**:
   - ✅ Can access `/dashboard`, `/profile`
   - ❌ Redirected from `/auth/login` to home

3. **Redirect Flow**:
   - Visit `/dashboard` without auth → Redirected to `/auth/login?redirect=/dashboard`
   - Login successfully → Redirected back to `/dashboard`

### Manual Testing

1. **Without Authentication**:
   ```
   http://localhost:3000/dashboard → Redirects to login
   http://localhost:3000/generic → Shows page
   http://localhost:3000/auth/login → Shows login form
   ```

2. **With Authentication**:
   ```
   http://localhost:3000/dashboard → Shows dashboard
   http://localhost:3000/auth/login → Redirects to home
   ```

## Configuration

### Matcher Configuration

The middleware runs on routes defined by the matcher:

```typescript
export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
};
```

This excludes:
- API routes (`/api/*`)
- Next.js static files (`/_next/static/*`)
- Next.js images (`/_next/image/*`)
- Common static files

### Environment Considerations

- Development: Middleware runs on `http://localhost:3000`
- Production: Ensure HTTPS for secure cookie transmission
- Cookie settings automatically adjust based on `NODE_ENV`

## Troubleshooting

### Common Issues

1. **Infinite Redirects**:
   - Check that login page is in `publicRoutes`
   - Verify `authRoutes` don't overlap with `publicRoutes`

2. **Middleware Not Running**:
   - Ensure `middleware.ts` is in the root directory
   - Check matcher configuration includes your routes

3. **Authentication Check Failing**:
   - Verify `ServerTokenStorage` is working correctly
   - Check cookie settings and expiration

### Debug Tips

Add logging to middleware for debugging:

```typescript
console.log('Middleware running for:', pathname);
console.log('Is authenticated:', isAuthenticated);
console.log('Is public route:', isPublicRoute);
```

## Security Considerations

- Middleware runs on the server, preventing client-side bypassing
- Cookies are secure and HTTP-only in production
- Token expiration is checked server-side
- CSRF protection via SameSite cookie settings
- Automatic cleanup of expired tokens