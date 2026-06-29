import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  getNotificationPreferencesByLineUserId,
  hasSupabaseServerAccess,
  updateNotificationPreferencesByLineUserId,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface NotificationPreferencesRequestBody {
  notifyOnSafeResponse?: boolean;
}

export const GET = async () => {
  const session = await readSessionFromCookieStore();
  if (!session?.loggedIn) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'LINE login is required.',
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

  const preferences = await getNotificationPreferencesByLineUserId(session.lineUserId);

  return NextResponse.json({
    data: preferences ?? {
      notifyOnSafeResponse: false,
    },
    error: null,
    success: true,
  });
};

export const POST = async (request: Request) => {
  const session = await readSessionFromCookieStore();
  if (!session?.loggedIn) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'UNAUTHORIZED',
          message: 'LINE login is required.',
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
    const body = (await request.json()) as NotificationPreferencesRequestBody;
    const preferences = await updateNotificationPreferencesByLineUserId({
      lineUserId: session.lineUserId,
      notifyOnSafeResponse: body.notifyOnSafeResponse === true,
    });

    return NextResponse.json({
      data: preferences,
      error: null,
      success: true,
    });
  } catch (error) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'UPDATE_FAILED',
          message: error instanceof Error ? error.message : 'Notification preferences could not be updated.',
        },
        success: false,
      },
      {
        status: 400,
      },
    );
  }
};
