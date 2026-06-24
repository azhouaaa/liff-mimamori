import type { Env } from '../types/env';

export const getMissingEnvKeys = (env: Env, keys: Array<keyof Env>): string[] =>
  keys.filter((key) => !env[key]).map(String);
