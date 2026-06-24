import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { createInvitationByLineUserId, hasSupabaseServerAccess, upsertUserProfile } from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface CreateInvitationRequestBody {
  inviteeName?: string;
  relationship?: string;
}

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
    const body = (await request.json()) as CreateInvitationRequestBody;
    await upsertUserProfile(session);

    const invitation = await createInvitationByLineUserId({
      inviteeName: body.inviteeName,
      lineUserId: session.lineUserId,
      origin: new URL(request.url).origin,
      relationship: body.relationship,
    });

    return NextResponse.json(
      {
        data: {
          invitation,
        },
        error: null,
        success: true,
      },
      {
        status: 201,
      },
    );
  } catch (error) {
    console.error('[Invitations] Failed to create invitation', error);

    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'INVITATION_CREATE_FAILED',
          message: 'Invitation could not be created.',
        },
        success: false,
      },
      {
        status: 400,
      },
    );
  }
};
