import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { config } from '@/lib/config';

interface LoginCredentials {
  email: string;
  password: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export async function POST(request: NextRequest) {
  try {
    const credentials: LoginCredentials = await request.json();

    // Validate input
    if (!credentials.email || !credentials.password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Forward authentication request to backend
    const response = await fetch(`${config.api.baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      return NextResponse.json(
        { error: errorData?.message || `Authentication failed: ${response.status}` },
        { status: response.status }
      );
    }

    const data: LoginResponse = await response.json();

    // Calculate expiration timestamp
    const expiresAt = Date.now() + (data.expiresIn * 1000);

    // Get cookies instance
    const cookieStore = await cookies();

    // Set secure HTTP-only cookies
    cookieStore.set('accessToken', data.accessToken, {
      httpOnly: config.cookies.httpOnly,
      secure: config.cookies.secure,
      sameSite: config.cookies.sameSite,
      maxAge: data.expiresIn,
      path: config.cookies.path,
    });

    cookieStore.set('refreshToken', data.refreshToken, {
      httpOnly: config.cookies.httpOnly,
      secure: config.cookies.secure,
      sameSite: config.cookies.sameSite,
      maxAge: config.cookies.maxAge.refreshToken,
      path: config.cookies.path,
    });

    cookieStore.set('expiresAt', expiresAt.toString(), {
      httpOnly: config.cookies.httpOnly,
      secure: config.cookies.secure,
      sameSite: config.cookies.sameSite,
      maxAge: data.expiresIn,
      path: config.cookies.path,
    });

    // Return success response (without tokens for security)
    return NextResponse.json({
      success: true,
      message: 'Login successful',
      expiresIn: data.expiresIn,
    });

  } catch (error) {
    console.error('Login API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}