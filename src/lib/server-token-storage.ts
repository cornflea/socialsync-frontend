import { cookies } from 'next/headers';
import { AuthTokens } from '@/types/auth';

const TOKEN_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  EXPIRES_AT: 'expiresAt',
} as const;

/**
 * Server-side token storage utilities for use in server components and API routes
 * Uses Next.js cookies() function for server-side cookie access
 */
export class ServerTokenStorage {
  /**
   * Get stored authentication tokens on the server side
   */
  static async getTokens(): Promise<AuthTokens | null> {
    const cookieStore = await cookies();
    
    const accessToken = cookieStore.get(TOKEN_KEYS.ACCESS_TOKEN)?.value;
    const refreshToken = cookieStore.get(TOKEN_KEYS.REFRESH_TOKEN)?.value;
    const expiresAt = cookieStore.get(TOKEN_KEYS.EXPIRES_AT)?.value;

    if (!accessToken || !refreshToken || !expiresAt) {
      return null;
    }

    return {
      accessToken,
      refreshToken,
      expiresIn: 0, // Not used when retrieving
      expiresAt: parseInt(expiresAt, 10),
    };
  }

  /**
   * Get access token if it exists and is not expired (server-side)
   */
  static async getValidAccessToken(): Promise<string | null> {
    const tokens = await this.getTokens();
    
    if (!tokens) {
      return null;
    }

    // Check if token is expired (with 30 second buffer)
    const now = Date.now();
    const bufferTime = 30 * 1000; // 30 seconds
    
    if (now >= (tokens.expiresAt - bufferTime)) {
      // Token is expired or about to expire
      return null;
    }

    return tokens.accessToken;
  }

  /**
   * Check if user is authenticated (server-side)
   */
  static async isAuthenticated(): Promise<boolean> {
    const token = await this.getValidAccessToken();
    return token !== null;
  }

  /**
   * Get refresh token (server-side)
   */
  static async getRefreshToken(): Promise<string | null> {
    const tokens = await this.getTokens();
    return tokens?.refreshToken || null;
  }
}