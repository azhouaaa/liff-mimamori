export type DeliveryType = 'daily_check_in' | 'overdue_alert' | 'reminder';

export type ProviderMode = 'line' | 'mock' | 'simulate_failure';

export interface DeliveryUriAction {
  label: string;
  type: 'uri';
  uri: string;
}

export interface DeliveryPostbackAction {
  data: string;
  displayText?: string;
  label: string;
  type: 'postback';
}

export type DeliveryAction = DeliveryPostbackAction | DeliveryUriAction;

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
