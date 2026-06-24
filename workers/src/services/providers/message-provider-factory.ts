import type { Env } from '../../types/env';
import { LineMessageProvider } from './line-message-provider';
import { MockMessageProvider, SimulatedFailureMessageProvider } from './mock-message-provider';
import type { MessageProvider, ProviderMode } from './message-provider';

export const resolveProviderMode = (env: Env): ProviderMode => {
  if (env.LINE_MESSAGE_PROVIDER_MODE === 'line') {
    return 'line';
  }

  if (env.LINE_MESSAGE_PROVIDER_MODE === 'simulate_failure') {
    return 'simulate_failure';
  }

  return 'mock';
};

export const createMessageProvider = (env: Env): MessageProvider => {
  const mode = resolveProviderMode(env);

  if (mode === 'line') {
    return new LineMessageProvider(env);
  }

  if (mode === 'simulate_failure') {
    return new SimulatedFailureMessageProvider();
  }

  return new MockMessageProvider();
};
