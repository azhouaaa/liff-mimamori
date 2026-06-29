import type { Env } from '../../types/env';
import type { DeliveryAction, DeliveryPayload, DeliveryProviderResult, MessageProvider } from './message-provider';

const LINE_PUSH_MESSAGE_URL = 'https://api.line.me/v2/bot/message/push';
const MAX_ACTION_COUNT = 4;
const MAX_ALT_TEXT_LENGTH = 400;
const MAX_BUTTON_TEXT_LENGTH = 160;
const MAX_BUTTON_TITLE_LENGTH = 40;
const MAX_BUTTON_LABEL_LENGTH = 20;

const buildLineTextMessage = (payload: DeliveryPayload): string => `${payload.title}\n${payload.body}`;

const truncate = (value: string, maxLength: number): string =>
  value.length > maxLength ? `${value.slice(0, maxLength - 1)}…` : value;

const buildLineMessages = (payload: DeliveryPayload) => {
  if (!payload.actions || payload.actions.length === 0) {
    return [
      {
        text: buildLineTextMessage(payload),
        type: 'text',
      },
    ];
  }

  return [
    {
      altText: truncate(buildLineTextMessage(payload), MAX_ALT_TEXT_LENGTH),
      template: {
        actions: payload.actions.slice(0, MAX_ACTION_COUNT).map((action) => buildTemplateAction(action)),
        text: truncate(payload.body, MAX_BUTTON_TEXT_LENGTH),
        title: truncate(payload.title, MAX_BUTTON_TITLE_LENGTH),
        type: 'buttons',
      },
      type: 'template',
    },
  ];
};

const buildTemplateAction = (action: DeliveryAction) => {
  if (action.type === 'postback') {
    return {
      data: action.data,
      displayText: action.displayText,
      label: truncate(action.label, MAX_BUTTON_LABEL_LENGTH),
      type: 'postback',
    };
  }

  return {
    label: truncate(action.label, MAX_BUTTON_LABEL_LENGTH),
    type: 'uri',
    uri: action.uri,
  };
};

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
        messages: buildLineMessages(payload),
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
