import { NextRequest, NextResponse } from 'next/server';

// Define public routes that don't require authentication
const publicRoutes = [
  '/', // Home page is public, but will redirect authenticated users to /app
  '/auth',
  '/generic',
  '/_next',
  '/api/auth', // Allow access to auth API routes (login, logout, refresh, status)
  '/api/health',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
];

// Define auth routes (login, register, etc.)
const authRoutes = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
];

// Define protected routes that require authentication
const protectedRoutes = [
  '/app', // Everything under /app requires authentication
];

// Helper function to check authentication in middleware context
function isAuthenticated(request: NextRequest): boolean {
  const accessToken = request.cookies.get('accessToken')?.value;
  const expiresAt = request.cookies.get('expiresAt')?.value;
  
  if (!accessToken || !expiresAt) {
    return false;
  }

  // Check if token is expired (with 30 second buffer)
  const now = Date.now();
  const bufferTime = 30 * 1000; // 30 seconds
  const tokenExpiresAt = parseInt(expiresAt, 10);
  
  if (now >= (tokenExpiresAt - bufferTime)) {
    return false;
  }

  return true;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  
  // Debug logging
  console.log('🔍 Middleware running for path:', pathname);

  // Allow static files and Next.js internal routes
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/api/') ||
    pathname.includes('.')
  ) {
    console.log('✅ Allowing static/internal route:', pathname);
    return NextResponse.next();
  }

  // Check if the route is public (no authentication required)
  const isPublicRoute = publicRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Check if the route is an auth route
  const isAuthRoute = authRoutes.some(route => 
    pathname.startsWith(route)
  );

  // Check if the route is protected (requires authentication)
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  );

  console.log('📝 Route analysis:', {
    pathname,
    isPublicRoute,
    isAuthRoute,
    isProtectedRoute
  });

  try {
    // Check if user is authenticated
    const userIsAuthenticated = isAuthenticated(request);
    
    console.log('🔐 Authentication status:', {
      userIsAuthenticated,
      cookies: {
        accessToken: !!request.cookies.get('accessToken')?.value,
        expiresAt: request.cookies.get('expiresAt')?.value
      }
    });

    // If user is authenticated and trying to access auth routes, redirect to app
    if (userIsAuthenticated && isAuthRoute) {
      console.log('🔄 Redirecting authenticated user from auth route to /app');
      return NextResponse.redirect(new URL('/app', request.url));
    }

    // If user is not authenticated and trying to access protected routes
    if (!userIsAuthenticated && isProtectedRoute) {
      console.log('🚫 Redirecting unauthenticated user to login');
      // Redirect to login page
      const loginUrl = new URL('/auth/login', request.url);
      
      // Add the current URL as a redirect parameter so we can redirect back after login
      loginUrl.searchParams.set('redirect', pathname);
      
      return NextResponse.redirect(loginUrl);
    }

    // Allow public routes and authenticated access to protected routes
    console.log('✅ Allowing request to proceed');
    // Allow the request to proceed
    return NextResponse.next();

  } catch (error) {
    // If there's an error checking authentication, treat as unauthenticated
    console.error('Middleware authentication check failed:', error);
    
    // If trying to access protected route, redirect to login
    if (isProtectedRoute) {
      const loginUrl = new URL('/auth/login', request.url);
      loginUrl.searchParams.set('redirect', pathname);
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }
}

// Configure which routes the middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};