import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  acceptInvitationByToken,
  hasSupabaseServerAccess,
  InvitationOperationError,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface InvitationAcceptRouteContext {
  params: Promise<{
    token: string;
  }>;
}

export const POST = async (_request: Request, context: InvitationAcceptRouteContext) => {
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
    const { token } = await context.params;
    const result = await acceptInvitationByToken({
      profile: session,
      token,
    });

    return NextResponse.json({
      data: result,
      error: null,
      success: true,
    });
  } catch (error) {
    const statusCode =
      error instanceof InvitationOperationError && error.code === 'SELF_INVITATION_NOT_ALLOWED'
        ? 409
        : error instanceof InvitationOperationError && error.code === 'INVITATION_EXPIRED'
          ? 410
          : error instanceof InvitationOperationError && error.code === 'INVITATION_NOT_FOUND'
            ? 404
            : 400;

    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof InvitationOperationError ? error.code : 'INVITATION_ACCEPT_FAILED',
          message:
            error instanceof InvitationOperationError
              ? error.message
              : 'Invitation could not be accepted.',
        },
        success: false,
      },
      {
        status: statusCode,
      },
    );
  }
};
