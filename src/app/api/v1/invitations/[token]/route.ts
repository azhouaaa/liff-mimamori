import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import {
  getInvitationDetailsByToken,
  hasSupabaseServerAccess,
  InvitationOperationError,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface InvitationRouteContext {
  params: Promise<{
    token: string;
  }>;
}

export const GET = async (_request: Request, context: InvitationRouteContext) => {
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
    const session = await readSessionFromCookieStore();
    const { token } = await context.params;
    const invitation = await getInvitationDetailsByToken({
      lineUserId: session?.lineUserId,
      token,
    });

    return NextResponse.json({
      data: {
        invitation,
      },
      error: null,
      success: true,
    });
  } catch (error) {
    const message =
      error instanceof InvitationOperationError ? error.message : 'Invitation could not be loaded.';

    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof InvitationOperationError ? error.code : 'INVITATION_LOAD_FAILED',
          message,
        },
        success: false,
      },
      {
        status: 400,
      },
    );
  }
};
