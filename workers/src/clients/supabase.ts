import type { Env } from '../types/env';

export const createSupabaseAdminHeaders = (env: Env): HeadersInit => ({
  apikey: env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY ?? ''}`,
  'Content-Type': 'application/json',
});

export const getSupabaseRestBaseUrl = (env: Env): string | null => {
  if (!env.SUPABASE_URL) {
    return null;
  }

  return `${env.SUPABASE_URL}/rest/v1`;
};

export const fetchFromSupabase = async <T>(
  env: Env,
  path: string,
  init?: RequestInit,
): Promise<T> => {
  const baseUrl = getSupabaseRestBaseUrl(env);

  if (!baseUrl || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Supabase env is not configured.');
  }

  const response = await fetch(`${baseUrl}/${path}`, {
    ...init,
    headers: {
      ...createSupabaseAdminHeaders(env),
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase request failed: ${response.status} ${errorText}`);
  }

  return (await response.json()) as T;
};
