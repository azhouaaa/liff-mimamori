import type { DeliveryPayload, DeliveryProviderResult, MessageProvider } from './message-provider';

export class MockMessageProvider implements MessageProvider {
  readonly mode = 'mock' as const;
  readonly providerName = 'mock';

  async send(payload: DeliveryPayload): Promise<DeliveryProviderResult> {
    return {
      provider: this.providerName,
      providerMessageId: `mock-${payload.deliveryType}-${Date.now()}`,
      status: 'sent',
    };
  }
}

export class SimulatedFailureMessageProvider implements MessageProvider {
  readonly mode = 'simulate_failure' as const;
  readonly providerName = 'mock';

  async send(): Promise<DeliveryProviderResult> {
    return {
      errorMessage: 'Simulated delivery failure.',
      provider: this.providerName,
      status: 'failed',
    };
  }
}
