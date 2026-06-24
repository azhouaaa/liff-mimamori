import { NextResponse } from 'next/server';
import { mockSessionProfile } from '@/lib/mock/data';
import { verifyLineIdToken } from '@/lib/server/line-login';
import {
  createSessionCookieValue,
  getSessionCookieOptions,
  SESSION_COOKIE_KEY,
} from '@/lib/server/session';
import { hasSupabaseServerAccess, upsertUserProfile } from '@/lib/server/supabase';
import type { SessionProfile } from '@/types/domain';

export const runtime = 'nodejs';

interface LoginRequestBody {
  idToken?: string;
  inClient?: boolean;
  profile?: {
    displayName?: string;
    pictureUrl?: string;
    userId?: string;
  };
}

const buildSessionProfile = async (body: LoginRequestBody): Promise<SessionProfile> => {
  const loginChannelId = process.env.LINE_LOGIN_CHANNEL_ID;
  const canVerifyWithLine = Boolean(loginChannelId && body.idToken);

  if (canVerifyWithLine) {
    const verified = await verifyLineIdToken(body.idToken!, loginChannelId!);

    return {
      avatarUrl: verified.picture ?? body.profile?.pictureUrl ?? mockSessionProfile.avatarUrl,
      displayName: verified.name ?? body.profile?.displayName ?? 'LINE User',
      inClient: Boolean(body.inClient),
      lineUserId: verified.sub,
      loggedIn: true,
    };
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('LINE_LOGIN_CHANNEL_ID and idToken are required in production.');
  }

  return {
    avatarUrl: body.profile?.pictureUrl ?? mockSessionProfile.avatarUrl,
    displayName: body.profile?.displayName ?? mockSessionProfile.displayName,
    inClient: Boolean(body.inClient),
    lineUserId: body.profile?.userId ?? mockSessionProfile.lineUserId,
    loggedIn: true,
  };
};

export const POST = async (request: Request) => {
  try {
    const body = (await request.json()) as LoginRequestBody;
    const profile = await buildSessionProfile(body);
    const persistedUser = await upsertUserProfile(profile);

    const response = NextResponse.json({
      data: {
        loginMode:
          process.env.LINE_LOGIN_CHANNEL_ID && body.idToken ? 'verified_with_line' : 'development_fallback',
        persistenceMode: hasSupabaseServerAccess() ? 'supabase' : 'session_only',
        persistedUserId: persistedUser?.id ?? null,
        user: profile,
      },
      error: null,
      success: true,
    });

    response.cookies.set(
      SESSION_COOKIE_KEY,
      createSessionCookieValue(profile),
      getSessionCookieOptions(),
    );

    return response;
  } catch (error) {
    console.error('[Auth] Failed to create session from LIFF login', error);

    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'AUTH_LOGIN_FAILED',
          message: 'LINE login could not be completed.',
        },
        success: false,
      },
      {
        status: 400,
      },
    );
  }
};
