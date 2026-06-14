import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { SessionProfile } from '@/types/domain';

const SESSION_COOKIE_NAME = 'mimamori_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

interface SessionCookiePayload {
  displayName: string;
  lineUserId: string;
  avatarUrl: string;
  inClient: boolean;
  issuedAt: number;
}

const getSessionSecret = () => process.env.APP_SESSION_SECRET || 'mimamori-dev-session-secret';

const encode = (value: string) => Buffer.from(value, 'utf8').toString('base64url');

const decode = (value: string) => Buffer.from(value, 'base64url').toString('utf8');

const signPayload = (payload: string) =>
  createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');

export const createSessionCookieValue = (profile: SessionProfile): string => {
  const payload = encode(
    JSON.stringify({
      displayName: profile.displayName,
      lineUserId: profile.lineUserId,
      avatarUrl: profile.avatarUrl,
      inClient: profile.inClient,
      issuedAt: Date.now(),
    } satisfies SessionCookiePayload),
  );

  return `${payload}.${signPayload(payload)}`;
};

const parseCookiePayload = (cookieValue: string): SessionProfile | null => {
  const [payload, signature] = cookieValue.split('.');
  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    signatureBuffer.byteLength !== expectedBuffer.byteLength ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const parsed = JSON.parse(decode(payload)) as SessionCookiePayload;

    return {
      displayName: parsed.displayName,
      lineUserId: parsed.lineUserId,
      avatarUrl: parsed.avatarUrl,
      inClient: parsed.inClient,
      loggedIn: true,
    };
  } catch {
    return null;
  }
};

export const readSessionFromCookieStore = async (): Promise<SessionProfile | null> => {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!cookieValue) {
    return null;
  }

  return parseCookiePayload(cookieValue);
};

export const getSessionCookieOptions = () => ({
  httpOnly: true,
  maxAge: SESSION_TTL_SECONDS,
  path: '/',
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
});

export const SESSION_COOKIE_KEY = SESSION_COOKIE_NAME;
