import { handleAuthMe, handleLiffLogin, handleLogout } from './routes/auth';
import { handleListCheckIns } from './routes/check-ins';
import { handleListFollows } from './routes/follows';
import { handleHealth } from './routes/health';
import { handleDailyCheckInJob, handleReminderJob } from './routes/internal-jobs';
import type { Env } from './types/env';
import { createRequestId } from './utils/request-id';
import { handleOptions, jsonError } from './utils/response';

const notFound = (requestId: string) =>
  jsonError(
    {
      code: 'NOT_FOUND',
      message: 'The requested Workers route was not found.',
    },
    {
      requestId,
      status: 404,
    },
  );

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const requestId = createRequestId();
    const { method } = request;
    const url = new URL(request.url);
    const { pathname } = url;

    if (method === 'OPTIONS') {
      return handleOptions();
    }

    if (method === 'GET' && pathname === '/health') {
      return handleHealth(env, requestId);
    }

    if (method === 'POST' && pathname === '/api/v1/auth/liff/login') {
      return handleLiffLogin(request, env, requestId);
    }

    if (method === 'GET' && pathname === '/api/v1/auth/me') {
      return handleAuthMe(requestId);
    }

    if (method === 'POST' && pathname === '/api/v1/auth/logout') {
      return handleLogout(requestId);
    }

    if (method === 'GET' && pathname === '/api/v1/follows') {
      return handleListFollows(requestId);
    }

    if (method === 'GET' && pathname === '/api/v1/check-ins') {
      return handleListCheckIns(requestId);
    }

    if (method === 'POST' && pathname === '/internal/jobs/check-ins/daily') {
      return handleDailyCheckInJob(request, env, requestId);
    }

    if (method === 'POST' && pathname === '/internal/jobs/check-ins/reminder') {
      return handleReminderJob(request, env, requestId);
    }

    return notFound(requestId);
  },
};
