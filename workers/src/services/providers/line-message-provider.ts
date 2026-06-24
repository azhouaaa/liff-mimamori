import type { Env } from '../../types/env';
import type { DeliveryPayload, DeliveryProviderResult, MessageProvider } from './message-provider';

const LINE_PUSH_MESSAGE_URL = 'https://api.line.me/v2/bot/message/push';

const buildLineTextMessage = (payload: DeliveryPayload): string => `${payload.title}\n${payload.body}`;

export class LineMessageProvider implements MessageProvider {
  readonly mode = 'line' as const;
  readonly providerName = 'line';

  constructor(private readonly env: Env) {}

  async send(payload: DeliveryPayload): Promise<DeliveryProviderResult> {
    if (!this.env.LINE_MESSAGING_ACCESS_TOKEN) {
      return {
        errorMessage: 'LINE_MESSAGING_ACCESS_TOKEN is not configured.',
        provider: this.providerName,
        status: 'failed',
      };
    }

    const response = await fetch(LINE_PUSH_MESSAGE_URL, {
      body: JSON.stringify({
        messages: [
          {
            text: buildLineTextMessage(payload),
            type: 'text',
          },
        ],
        to: payload.recipientLineUserId,
      }),
      headers: {
        Authorization: `Bearer ${this.env.LINE_MESSAGING_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    });

    if (!response.ok) {
      const errorText = await response.text();

      return {
        errorMessage: `LINE push request failed: ${response.status} ${errorText || response.statusText}`,
        provider: this.providerName,
        status: 'failed',
      };
    }

    return {
      provider: this.providerName,
      providerMessageId: response.headers.get('x-line-request-id') ?? undefined,
      status: 'sent',
    };
  }
}
