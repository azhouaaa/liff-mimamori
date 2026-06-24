import type { Env } from '../types/env';
import { buildHealthPayload } from '../services/health-service';
import { jsonSuccess } from '../utils/response';

export const handleHealth = (env: Env, requestId: string): Response =>
  jsonSuccess(buildHealthPayload(env), { requestId });
