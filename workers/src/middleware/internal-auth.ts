import type { Env } from '../types/env';

export const verifyInternalApiKey = (request: Request, env: Env): boolean => {
  const providedKey = request.headers.get('X-Internal-API-Key');
  return Boolean(env.INTERNAL_API_KEY && providedKey && providedKey === env.INTERNAL_API_KEY);
};
