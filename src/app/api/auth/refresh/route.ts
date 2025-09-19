import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { config } from '@/lib/config';

interface RefreshResponse {
  accessToken: string;
  refreshToken?: string;
  expiresIn: number;
}

export async function POST() {
  try {
    // Get cookies instance
    const cookieStore = await cookies();
    
    // Get refresh token from cookie
    const refreshToken = cookieStore.get('refreshToken')?.value;

    if (!refreshToken) {
      return NextResponse.json(
        { error: 'No refresh token found' },
        { status: 401 }
      );
    }

    // Request new tokens from backend
    const response = await fetch(`${config.api.baseUrl}/auth/refresh`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${refreshToken}`,
      },
    });

    if (!response.ok) {
      // Clear cookies if refresh fails
      cookieStore.delete('accessToken');
      cookieStore.delete('refreshToken');
      cookieStore.delete('expiresAt');

      const errorData = await response.json().catch(() => null);
      return NextResponse.json(
        { error: errorData?.message || 'Token refresh failed' },
        { status: response.status }
      );
    }

    const data: RefreshResponse = await response.json();

    // Calculate new expiration timestamp
    const expiresAt = Date.now() + (data.expiresIn * 1000);

    // Update access token cookie
    cookieStore.set('accessToken', data.accessToken, {
      httpOnly: config.cookies.httpOnly,
      secure: config.cookies.secure,
      sameSite: config.cookies.sameSite,
      maxAge: data.expiresIn,
      path: config.cookies.path,
    });

    // Update refresh token if provided
    if (data.refreshToken) {
      cookieStore.set('refreshToken', data.refreshToken, {
        httpOnly: config.cookies.httpOnly,
        secure: config.cookies.secure,
        sameSite: config.cookies.sameSite,
        maxAge: config.cookies.maxAge.refreshToken,
        path: config.cookies.path,
      });
    }

    // Update expiration timestamp
    cookieStore.set('expiresAt', expiresAt.toString(), {
      httpOnly: config.cookies.httpOnly,
      secure: config.cookies.secure,
      sameSite: config.cookies.sameSite,
      maxAge: data.expiresIn,
      path: config.cookies.path,
    });

    return NextResponse.json({
      success: true,
      message: 'Token refreshed successfully',
      expiresIn: data.expiresIn,
    });

  } catch (error) {
    console.error('Refresh API error:', error);
    
    // Clear cookies on error
    const cookieStore = await cookies();
    cookieStore.delete('accessToken');
    cookieStore.delete('refreshToken');
    cookieStore.delete('expiresAt');

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}