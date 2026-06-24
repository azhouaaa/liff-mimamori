import { NextResponse } from 'next/server';
import { safetyRecords } from '@/lib/mock/data';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  CheckInOperationError,
  createCheckInByRelationshipId,
  hasSupabaseServerAccess,
  listSafetyRecordsByLineUserId,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface CreateCheckInRequestBody {
  followRelationshipId?: string;
}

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

  const databaseItems = await listSafetyRecordsByLineUserId(session.lineUserId);

  return NextResponse.json({
    data: {
      items: databaseItems && databaseItems.length > 0 ? databaseItems : safetyRecords,
      source: hasSupabaseServerAccess() ? (databaseItems && databaseItems.length > 0 ? 'supabase' : 'mock_fallback') : 'mock',
    },
    error: null,
    success: true,
  });
};

export const POST = async (request: Request) => {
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
    const body = (await request.json()) as CreateCheckInRequestBody;

    if (!body.followRelationshipId) {
      return NextResponse.json(
        {
          data: null,
          error: {
            code: 'FOLLOW_RELATIONSHIP_ID_REQUIRED',
            message: 'followRelationshipId is required.',
          },
          success: false,
        },
        {
          status: 400,
        },
      );
    }

    const result = await createCheckInByRelationshipId({
      followRelationshipId: body.followRelationshipId,
      lineUserId: session.lineUserId,
    });

    return NextResponse.json(
      {
        data: result,
        error: null,
        success: true,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    const statusCode =
      error instanceof CheckInOperationError && error.code === 'FORBIDDEN'
        ? 403
        : error instanceof CheckInOperationError && error.code === 'FOLLOW_RELATIONSHIP_NOT_FOUND'
          ? 404
          : 400;

    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof CheckInOperationError ? error.code : 'CHECK_IN_CREATE_FAILED',
          message:
            error instanceof CheckInOperationError ? error.message : 'Check-in job could not be created.',
        },
        success: false,
      },
      {
        status: statusCode,
      },
    );
  }
};
