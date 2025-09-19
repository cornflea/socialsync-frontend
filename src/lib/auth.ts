import { LoginCredentials } from '@/types/auth';

export class AuthService {
  /**
   * Login using Next.js API route (server-side cookie handling)
   */
  static async login(credentials: LoginCredentials): Promise<void> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      throw new Error(errorData?.error || `Login failed: ${response.status}`);
    }

    // No need to handle tokens - they're set as HTTP-only cookies by the API route
  }

  /**
   * Make an authenticated API request (tokens handled automatically via cookies)
   */
  static async authenticatedFetch(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Make request - cookies will be sent automatically
    const response = await fetch(endpoint, {
      ...options,
      headers,
      credentials: 'include', // Ensure cookies are sent
    });

    // If unauthorized, try to refresh token
    if (response.status === 401) {
      const refreshResponse = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });

      if (refreshResponse.ok) {
        // Retry original request after successful refresh
        return fetch(endpoint, {
          ...options,
          headers,
          credentials: 'include',
        });
      } else {
        // Refresh failed, redirect to login
        window.location.href = '/auth/login';
        throw new Error('Authentication failed');
      }
    }

    return response;
  }

  /**
   * Logout user using API route
   */
  static async logout(): Promise<void> {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    // Redirect to login page
    window.location.href = '/auth/login';
  }

  /**
   * Check if user is authenticated (client-side)
   */
  static async isAuthenticated(): Promise<boolean> {
    try {
      const response = await fetch('/api/auth/status', {
        method: 'GET',
        credentials: 'include',
      });
      
      if (response.ok) {
        const data = await response.json();
        return data.authenticated === true;
      }
      
      return false;
    } catch {
      return false;
    }
  }
}