import { NextResponse } from 'next/server';
import { safetyRecords } from '@/lib/mock/data';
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
      items: safetyRecords,
    },
    error: null,
    success: true,
  });
};
