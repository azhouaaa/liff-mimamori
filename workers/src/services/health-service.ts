import type { Env } from '../types/env';
import { getMissingEnvKeys } from '../utils/env';

export const buildHealthPayload = (env: Env) => {
  const missingRequiredForAuth = getMissingEnvKeys(env, [
    'APP_SESSION_SECRET',
    'LINE_LOGIN_CHANNEL_ID',
  ]);

  const missingRequiredForSupabase = getMissingEnvKeys(env, [
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_URL',
  ]);

  return {
    mode: env.APP_ENV ?? 'development',
    status: 'ok',
    timestamp: new Date().toISOString(),
    workers: {
      authReady: missingRequiredForAuth.length === 0,
      missingRequiredForAuth,
      missingRequiredForSupabase,
      supabaseReady: missingRequiredForSupabase.length === 0,
    },
  };
};
