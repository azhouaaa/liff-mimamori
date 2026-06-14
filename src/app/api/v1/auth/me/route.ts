import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';

export const runtime = 'nodejs';

export const GET = async () => {
  const session = await readSessionFromCookieStore();

  if (!session) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication is required.',
        },
        success: false,
      },
      {
        status: 401,
      },
    );
  }

  return NextResponse.json({
    data: {
      user: session,
    },
    error: null,
    success: true,
  });
};
