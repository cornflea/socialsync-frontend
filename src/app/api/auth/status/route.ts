import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

export async function GET() {
  try {
    // Get cookies instance
    const cookieStore = await cookies();
    
    // Get authentication tokens
    const accessToken = cookieStore.get('accessToken')?.value;
    const expiresAt = cookieStore.get('expiresAt')?.value;

    if (!accessToken || !expiresAt) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    // Check if token is expired (with 30 second buffer)
    const now = Date.now();
    const bufferTime = 30 * 1000; // 30 seconds
    const tokenExpiresAt = parseInt(expiresAt, 10);
    
    if (now >= (tokenExpiresAt - bufferTime)) {
      return NextResponse.json({ authenticated: false }, { status: 200 });
    }

    return NextResponse.json({ authenticated: true }, { status: 200 });

  } catch (error) {
    console.error('Auth status check error:', error);
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }
}