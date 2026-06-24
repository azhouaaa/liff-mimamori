import type { Env } from '../types/env';
import { getMissingEnvKeys } from '../utils/env';
import { jsonError, jsonSuccess } from '../utils/response';

const createSkeletonMessage = (route: string) =>
  `${route} is prepared in the Workers skeleton and will be implemented after Supabase and session migration.`;

export const handleAuthMe = (requestId: string): Response =>
  jsonError(
    {
      code: 'UNAUTHORIZED',
      message: 'Authentication is required.',
    },
    {
      requestId,
      status: 401,
    },
  );

export const handleLiffLogin = async (request: Request, env: Env, requestId: string): Promise<Response> => {
  const body = await request.json().catch(() => null);
  const missingKeys = getMissingEnvKeys(env, ['APP_SESSION_SECRET', 'LINE_LOGIN_CHANNEL_ID']);

  if (missingKeys.length > 0) {
    return jsonError(
      {
        code: 'WORKERS_ENV_MISSING',
        message: `Missing required env keys: ${missingKeys.join(', ')}`,
      },
      {
        requestId,
        status: 500,
      },
    );
  }

  return jsonSuccess(
    {
      received: body,
      routeStatus: 'skeleton_ready',
      summary: createSkeletonMessage('/api/v1/auth/liff/login'),
    },
    {
      requestId,
      status: 202,
    },
  );
};

export const handleLogout = (requestId: string): Response =>
  jsonSuccess(
    {
      loggedOut: true,
      routeStatus: 'skeleton_ready',
      summary: createSkeletonMessage('/api/v1/auth/logout'),
    },
    {
      requestId,
    },
  );
