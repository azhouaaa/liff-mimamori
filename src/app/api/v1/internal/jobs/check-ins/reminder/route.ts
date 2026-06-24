import { NextResponse } from 'next/server';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { runWorkersReminderJob, WorkersInternalJobError } from '@/lib/server/workers-internal-jobs';

export const runtime = 'nodejs';

export const POST = async () => {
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
    const result = await runWorkersReminderJob();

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
          code: error instanceof WorkersInternalJobError ? error.code : 'WORKERS_REMINDER_JOB_PROXY_FAILED',
          message:
            error instanceof WorkersInternalJobError
              ? error.message
              : 'Workers reminder job could not be executed.',
        },
        success: false,
      },
      {
        status: error instanceof WorkersInternalJobError ? error.statusCode : 500,
      },
    );
  }
};
