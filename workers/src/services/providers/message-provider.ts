export type DeliveryType = 'daily_check_in' | 'overdue_alert' | 'reminder';

export type ProviderMode = 'line' | 'mock' | 'simulate_failure';

export interface DeliveryAction {
  label: string;
  uri: string;
}

export interface DeliveryPayload {
  actions?: DeliveryAction[];
  body: string;
  deliveryType: DeliveryType;
  recipientLineUserId: string;
  title: string;
}

export interface DeliveryProviderResult {
  errorMessage?: string;
  provider: string;
  providerMessageId?: string;
  status: 'failed' | 'sent' | 'skipped';
}

export interface MessageProvider {
  readonly mode: ProviderMode;
  readonly providerName: string;
  send(payload: DeliveryPayload): Promise<DeliveryProviderResult>;
}
