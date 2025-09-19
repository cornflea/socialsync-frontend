/**
 * Application configuration
 * Centralizes environment variables and configuration settings
 */

export const config = {
  // API Configuration
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000',
  },
  
  // Environment
  isDevelopment: process.env.NODE_ENV === 'development',
  isProduction: process.env.NODE_ENV === 'production',
  
  // Cookie Configuration
  cookies: {
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    httpOnly: true,
    path: '/',
    maxAge: {
      accessToken: 15 * 60, // 15 minutes
      refreshToken: 7 * 24 * 60 * 60, // 7 days
    },
  },
} as const;

export default config;