import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { CheckInOperationError, hasSupabaseServerAccess, scanCheckInProgressByFollower } from '@/lib/server/supabase';

export const runtime = 'nodejs';

export const POST = async () => {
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

  if (!hasSupabaseServerAccess()) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'SUPABASE_NOT_CONFIGURED',
          message: 'Supabase server env is not configured.',
        },
        success: false,
      },
      {
        status: 503,
      },
    );
  }

  try {
    const result = await scanCheckInProgressByFollower(session.lineUserId);

    return NextResponse.json({
      data: result,
      error: null,
      success: true,
    });
  } catch (error) {
    const statusCode =
      error instanceof CheckInOperationError && error.code === 'FOLLOWER_NOT_FOUND' ? 404 : 400;

    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof CheckInOperationError ? error.code : 'CHECK_IN_SCAN_FAILED',
          message:
            error instanceof CheckInOperationError ? error.message : 'Check-in scan could not be completed.',
        },
        success: false,
      },
      {
        status: statusCode,
      },
    );
  }
};
