import { AuthTokens, LoginResponse } from '@/types/auth';
import Cookies from 'js-cookie';

const TOKEN_KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  EXPIRES_AT: 'expiresAt',
} as const;

// Cookie options for security
const COOKIE_OPTIONS = {
  secure: process.env.NODE_ENV === 'production', // Only send over HTTPS in production
  sameSite: 'strict' as const, // CSRF protection
  path: '/', // Available across the entire site
};

export class TokenStorage {
  /**
   * Store authentication tokens in cookies
   */
  static storeTokens(loginResponse: LoginResponse): void {
    const expiresAt = Date.now() + (loginResponse.expiresIn * 1000);
    const expiresDate = new Date(expiresAt);
    
    // Store tokens in cookies with expiration
    Cookies.set(TOKEN_KEYS.ACCESS_TOKEN, loginResponse.accessToken, {
      ...COOKIE_OPTIONS,
      expires: expiresDate,
    });
    
    // Refresh token typically has a longer expiration (e.g., 7 days)
    // We'll use a longer expiration for the refresh token
    const refreshTokenExpires = new Date(Date.now() + (7 * 24 * 60 * 60 * 1000)); // 7 days
    Cookies.set(TOKEN_KEYS.REFRESH_TOKEN, loginResponse.refreshToken, {
      ...COOKIE_OPTIONS,
      expires: refreshTokenExpires,
    });
    
    Cookies.set(TOKEN_KEYS.EXPIRES_AT, expiresAt.toString(), {
      ...COOKIE_OPTIONS,
      expires: expiresDate,
    });
  }

  /**
   * Get stored authentication tokens
   */
  static getTokens(): AuthTokens | null {
    const accessToken = Cookies.get(TOKEN_KEYS.ACCESS_TOKEN);
    const refreshToken = Cookies.get(TOKEN_KEYS.REFRESH_TOKEN);
    const expiresAt = Cookies.get(TOKEN_KEYS.EXPIRES_AT);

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
   * Get access token if it exists and is not expired
   */
  static getValidAccessToken(): string | null {
    const tokens = this.getTokens();
    
    if (!tokens) {
      return null;
    }

    // Check if token is expired (with 30 second buffer)
    const now = Date.now();
    const bufferTime = 30 * 1000; // 30 seconds
    
    if (now >= (tokens.expiresAt - bufferTime)) {
      // Token is expired or about to expire
      this.clearTokens();
      return null;
    }

    return tokens.accessToken;
  }

  /**
   * Get refresh token
   */
  static getRefreshToken(): string | null {
    const tokens = this.getTokens();
    return tokens?.refreshToken || null;
  }

  /**
   * Clear all stored tokens
   */
  static clearTokens(): void {
    Cookies.remove(TOKEN_KEYS.ACCESS_TOKEN, { path: '/' });
    Cookies.remove(TOKEN_KEYS.REFRESH_TOKEN, { path: '/' });
    Cookies.remove(TOKEN_KEYS.EXPIRES_AT, { path: '/' });
  }

  /**
   * Check if user is authenticated (has valid tokens)
   */
  static isAuthenticated(): boolean {
    return this.getValidAccessToken() !== null;
  }
}