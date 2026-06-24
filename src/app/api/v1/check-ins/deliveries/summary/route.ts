import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { getDeliverySummaryByLineUserId, hasSupabaseServerAccess } from '@/lib/server/supabase';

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

  const summary = await getDeliverySummaryByLineUserId(session.lineUserId);

  return NextResponse.json({
    data: summary,
    error: null,
    success: true,
  });
};
