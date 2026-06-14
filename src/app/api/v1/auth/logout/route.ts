import { NextResponse } from 'next/server';
import { getSessionCookieOptions, SESSION_COOKIE_KEY } from '@/lib/server/session';

export const runtime = 'nodejs';

export const POST = async () => {
  const response = NextResponse.json({
    data: {
      loggedOut: true,
    },
    error: null,
    success: true,
  });

  response.cookies.set(SESSION_COOKIE_KEY, '', {
    ...getSessionCookieOptions(),
    maxAge: 0,
  });

  return response;
};
