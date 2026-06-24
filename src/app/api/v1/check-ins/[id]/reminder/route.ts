import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  advanceCheckInReminderStatus,
  CheckInOperationError,
  hasSupabaseServerAccess,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface CheckInReminderRouteContext {
  params: Promise<{
    id: string;
  }>;
}

interface ReminderRequestBody {
  action?: 'mark_overdue' | 'run_reminder_check';
}

export const POST = async (request: Request, context: CheckInReminderRouteContext) => {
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
    const { id } = await context.params;
    const body = (await request.json()) as ReminderRequestBody;

    if (body.action !== 'run_reminder_check' && body.action !== 'mark_overdue') {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'INVALID_ACTION',
            message: 'action must be run_reminder_check or mark_overdue.',
          },
          success: false,
        },
        {
          status: 400,
        },
      );
    }

    const result = await advanceCheckInReminderStatus({
      action: body.action,
      checkInJobId: id,
      lineUserId: session.lineUserId,
    });

    return NextResponse.json({
      data: result,
      error: null,
      success: true,
    });
  } catch (error) {
    const statusCode =
      error instanceof CheckInOperationError && error.code === 'FORBIDDEN'
        ? 403
        : error instanceof CheckInOperationError &&
            (error.code === 'CHECK_IN_NOT_FOUND' || error.code === 'FOLLOW_RELATIONSHIP_NOT_FOUND')
          ? 404
          : 400;

    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof CheckInOperationError ? error.code : 'CHECK_IN_REMINDER_FAILED',
          message:
            error instanceof CheckInOperationError
              ? error.message
              : 'Check-in reminder status could not be updated.',
        },
        success: false,
      },
      {
        status: statusCode,
      },
    );
  }
};
