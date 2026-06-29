import { createHmac } from 'node:crypto';

const LINE_REPLY_MESSAGE_URL = 'https://api.line.me/v2/bot/message/reply';
const LINE_PUSH_MESSAGE_URL = 'https://api.line.me/v2/bot/message/push';

interface LineTextMessage {
  text: string;
  type: 'text';
}

export interface LineMessageResult {
  errorMessage?: string;
  provider: 'line';
  providerMessageId?: string;
  status: 'failed' | 'sent';
}

const getLineMessagingAccessToken = (): string | null => process.env.LINE_MESSAGING_ACCESS_TOKEN?.trim() ?? null;

const getLineChannelSecret = (): string | null => process.env.LINE_CHANNEL_SECRET?.trim() ?? null;

const buildTextMessage = (text: string): LineTextMessage => ({
  text,
  type: 'text',
});

const sendLineMessageRequest = async (
  url: string,
  body: Record<string, unknown>,
): Promise<LineMessageResult> => {
  const accessToken = getLineMessagingAccessToken();
  if (!accessToken) {
    return {
      errorMessage: 'LINE_MESSAGING_ACCESS_TOKEN is not configured.',
      provider: 'line',
      status: 'failed',
    };
  }

  const response = await fetch(url, {
    body: JSON.stringify(body),
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    method: 'POST',
  });

  if (!response.ok) {
    const errorText = await response.text();

    return {
      errorMessage: `LINE request failed: ${response.status} ${errorText || response.statusText}`,
      provider: 'line',
      status: 'failed',
    };
  }

  return {
    provider: 'line',
    providerMessageId: response.headers.get('x-line-request-id') ?? undefined,
    status: 'sent',
  };
};

export const sendLineReplyText = async ({
  replyToken,
  text,
}: {
  replyToken: string;
  text: string;
}): Promise<LineMessageResult> =>
  sendLineMessageRequest(LINE_REPLY_MESSAGE_URL, {
    messages: [buildTextMessage(text)],
    replyToken,
  });

export const sendLinePushText = async ({
  text,
  to,
}: {
  text: string;
  to: string;
}): Promise<LineMessageResult> =>
  sendLineMessageRequest(LINE_PUSH_MESSAGE_URL, {
    messages: [buildTextMessage(text)],
    to,
  });

export const verifyLineWebhookSignature = ({
  rawBody,
  signature,
}: {
  rawBody: string;
  signature: string | null;
}): boolean => {
  const channelSecret = getLineChannelSecret();
  if (!channelSecret || !signature) {
    return false;
  }

  const digest = createHmac('sha256', channelSecret).update(rawBody).digest('base64');
  return digest === signature;
};
