import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { runWorkersDailyCheckInJob, WorkersInternalJobError } from '@/lib/server/workers-internal-jobs';

export const runtime = 'nodejs';

interface DailyJobRequestBody {
  force?: boolean;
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

  try {
    const body = (await request.json().catch(() => ({}))) as DailyJobRequestBody;
    const result = await runWorkersDailyCheckInJob({
      force: body.force === true,
    });

    return NextResponse.json({
      data: result,
      error: null,
      success: true,
    });
  } catch (error) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: error instanceof WorkersInternalJobError ? error.code : 'WORKERS_DAILY_JOB_PROXY_FAILED',
          message:
            error instanceof WorkersInternalJobError
              ? error.message
              : 'Workers daily check-in job could not be executed.',
        },
        success: false,
      },
      {
        status: error instanceof WorkersInternalJobError ? error.statusCode : 500,
      },
    );
  }
};
