const getWorkersApiBaseUrl = (): string | null => {
  const value = process.env.WORKERS_API_BASE_URL?.trim();
  return value && value.length > 0 ? value.replace(/\/$/, '') : null;
};

const getInternalApiKey = (): string | null => {
  const value = process.env.INTERNAL_API_KEY?.trim();
  return value && value.length > 0 ? value : null;
};

export interface WorkerInternalJobResult {
  accepted?: boolean;
  createdCount?: number;
  escalatedCount?: number;
  eligibleCount?: number;
  forceApplied?: boolean;
  remindedCount?: number;
  routeStatus?: string;
  scannedCount?: number;
  skippedCount?: number;
  summary?: string;
}

export class WorkersInternalJobError extends Error {
  code: string;
  statusCode: number;

  constructor(code: string, message: string, statusCode = 500) {
    super(message);
    this.code = code;
    this.name = 'WorkersInternalJobError';
    this.statusCode = statusCode;
  }
}

const callWorkersInternalJob = async (
  path: string,
  body?: Record<string, unknown>,
): Promise<WorkerInternalJobResult> => {
  const workersApiBaseUrl = getWorkersApiBaseUrl();
  const internalApiKey = getInternalApiKey();

  if (!workersApiBaseUrl) {
    throw new WorkersInternalJobError(
      'WORKERS_API_BASE_URL_MISSING',
      'WORKERS_API_BASE_URL is not configured.',
      503,
    );
  }

  if (!internalApiKey) {
    throw new WorkersInternalJobError('INTERNAL_API_KEY_MISSING', 'INTERNAL_API_KEY is not configured.', 503);
  }

  const response = await fetch(`${workersApiBaseUrl}${path}`, {
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      'Content-Type': 'application/json',
      'x-internal-api-key': internalApiKey,
    },
    method: 'POST',
  });

  const payload = (await response.json().catch(() => null)) as
    | {
        data?: WorkerInternalJobResult | null;
        error?: {
          message?: string;
        } | null;
      }
    | null;

  if (!response.ok || !payload?.data) {
    throw new WorkersInternalJobError(
      'WORKERS_INTERNAL_JOB_FAILED',
      payload?.error?.message ?? 'Workers internal job failed.',
      response.status || 502,
    );
  }

  return payload.data;
};

export const runWorkersDailyCheckInJob = async (options?: {
  force?: boolean;
}): Promise<WorkerInternalJobResult> =>
  callWorkersInternalJob('/internal/jobs/check-ins/daily', options?.force === true ? { force: true } : undefined);

export const runWorkersReminderJob = async (): Promise<WorkerInternalJobResult> =>
  callWorkersInternalJob('/internal/jobs/check-ins/reminder');
