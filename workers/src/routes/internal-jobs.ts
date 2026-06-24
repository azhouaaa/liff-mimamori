import type { Env } from '../types/env';
import { verifyInternalApiKey } from '../middleware/internal-auth';
import { runDailyCheckInJob } from '../services/daily-check-in-job-service';
import { runReminderJobScan } from '../services/reminder-job-service';
import { jsonError, jsonSuccess } from '../utils/response';

interface DailyJobRequestBody {
  force?: boolean;
}

export const handleDailyCheckInJob = async (request: Request, env: Env, requestId: string): Promise<Response> => {
  if (!verifyInternalApiKey(request, env)) {
    return jsonError(
      {
        code: 'FORBIDDEN',
        message: 'A valid internal API key is required.',
      },
      {
        requestId,
        status: 403,
      },
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as DailyJobRequestBody;
    const result = await runDailyCheckInJob(env, {
      force: body.force === true,
    });

    return jsonSuccess(
      {
        accepted: true,
        routeStatus: 'executed',
        summary: 'Daily check-in job completed.',
        ...result,
      },
      {
        requestId,
        status: 202,
      },
    );
  } catch (error) {
    return jsonError(
      {
        code: 'DAILY_CHECK_IN_JOB_FAILED',
        message: error instanceof Error ? error.message : 'Daily check-in job failed.',
      },
      {
        requestId,
        status: 500,
      },
    );
  }
};

export const handleReminderJob = async (request: Request, env: Env, requestId: string): Promise<Response> => {
  if (!verifyInternalApiKey(request, env)) {
    return jsonError(
      {
        code: 'FORBIDDEN',
        message: 'A valid internal API key is required.',
      },
      {
        requestId,
        status: 403,
      },
    );
  }

  try {
    const result = await runReminderJobScan(env);

    return jsonSuccess(
      {
        accepted: true,
        routeStatus: 'executed',
        summary: 'Reminder job scan completed.',
        ...result,
      },
      {
        requestId,
        status: 202,
      },
    );
  } catch (error) {
    return jsonError(
      {
        code: 'REMINDER_JOB_FAILED',
        message: error instanceof Error ? error.message : 'Reminder job failed.',
      },
      {
        requestId,
        status: 500,
      },
    );
  }

};
