import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  CheckInOperationError,
  hasSupabaseServerAccess,
  submitCheckInResponse,
} from '@/lib/server/supabase';
import type { SafetyStatus } from '@/types/domain';

export const runtime = 'nodejs';

interface CheckInResponseRouteContext {
  params: Promise<{
    id: string;
  }>;
}

interface SubmitCheckInResponseRequestBody {
  responseStatus?: SafetyStatus;
}

export const POST = async (request: Request, context: CheckInResponseRouteContext) => {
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
    const body = (await request.json()) as SubmitCheckInResponseRequestBody;
    const { id } = await context.params;

    if (body.responseStatus !== 'safe' && body.responseStatus !== 'help') {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'INVALID_RESPONSE_STATUS',
            message: 'responseStatus must be safe or help.',
          },
          success: false,
        },
        {
          status: 400,
        },
      );
    }

    const result = await submitCheckInResponse({
      checkInJobId: id,
      lineUserId: session.lineUserId,
      responseStatus: body.responseStatus,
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
          code: error instanceof CheckInOperationError ? error.code : 'CHECK_IN_RESPONSE_FAILED',
          message:
            error instanceof CheckInOperationError ? error.message : 'Check-in response could not be saved.',
        },
        success: false,
      },
      {
        status: statusCode,
      },
    );
  }
};
