import { NextResponse } from 'next/server';
import {
  sendLinePushText,
  sendLineReplyText,
  verifyLineWebhookSignature,
} from '@/lib/server/line-messaging';
import {
  CheckInOperationError,
  getCheckInNotificationContext,
  recordMessageDeliveryResult,
  submitCheckInResponse,
} from '@/lib/server/supabase';

export const runtime = 'nodejs';

interface LineWebhookEvent {
  postback?: {
    data?: string;
  };
  replyToken?: string;
  source?: {
    type?: string;
    userId?: string;
  };
  type?: string;
}

interface LineWebhookBody {
  events?: LineWebhookEvent[];
}

const parsePostbackData = (value: string | undefined): URLSearchParams | null => {
  if (!value) {
    return null;
  }

  return new URLSearchParams(value);
};

const buildTargetReplyText = (responseStatus: 'help' | 'safe') =>
  responseStatus === 'help'
    ? '支援要請を受け付けました。確認者へすぐに通知します。'
    : '無事の連絡を受け取りました。ご返信ありがとうございます。';

const buildAlreadyHandledReplyText = () =>
  'この安否確認への返信はすでに受け付け済みです。必要があれば確認者へ直接連絡してください。';

const buildFollowerNotificationText = ({
  notifyType,
  targetName,
}: {
  notifyType: 'help' | 'safe';
  targetName: string;
}) =>
  notifyType === 'help'
    ? `${targetName}さんから「助けが必要です」の返信が届きました。至急確認してください。`
    : `${targetName}さんから「無事です」の返信が届きました。記録ページにも反映されています。`;

const recordDelivery = async ({
  checkInJobId,
  deliveryType,
  errorMessage,
  providerMessageId,
  recipientLineUserId,
  status,
}: {
  checkInJobId: string;
  deliveryType: string;
  errorMessage?: string;
  providerMessageId?: string;
  recipientLineUserId: string | null;
  status: 'failed' | 'sent';
}) => {
  await recordMessageDeliveryResult({
    checkInJobId,
    deliveryStatus: status,
    deliveryType,
    errorMessage,
    provider: 'line',
    providerMessageId,
    recipientLineUserId,
  });
};

const handleCheckInResponsePostback = async (event: LineWebhookEvent) => {
  const replyToken = event.replyToken;
  const lineUserId = event.source?.userId;
  const postbackData = parsePostbackData(event.postback?.data);
  const checkInId = postbackData?.get('checkInId');
  const responseStatus = postbackData?.get('responseStatus');

  if (!replyToken || !lineUserId || !checkInId || (responseStatus !== 'safe' && responseStatus !== 'help')) {
    return;
  }

  try {
    const submissionResult = await submitCheckInResponse({
      checkInJobId: checkInId,
      lineUserId,
      responseChannel: 'line_postback',
      responseStatus,
    });

    const context = await getCheckInNotificationContext(checkInId);
    const replyResult = await sendLineReplyText({
      replyToken,
      text: submissionResult.alreadyResponded
        ? buildAlreadyHandledReplyText()
        : buildTargetReplyText(responseStatus),
    });

    await recordDelivery({
      checkInJobId: checkInId,
      deliveryType: 'response_confirmation',
      errorMessage: replyResult.errorMessage,
      providerMessageId: replyResult.providerMessageId,
      recipientLineUserId: lineUserId,
      status: replyResult.status,
    });

    if (!context?.followerLineUserId) {
      return;
    }

    if (!submissionResult.alreadyResponded && (responseStatus === 'help' || context.notifyOnSafeResponse)) {
      const notifyResult = await sendLinePushText({
        text: buildFollowerNotificationText({
          notifyType: responseStatus,
          targetName: context.targetName,
        }),
        to: context.followerLineUserId,
      });

      await recordDelivery({
        checkInJobId: checkInId,
        deliveryType: responseStatus === 'help' ? 'help_alert' : 'safe_notice',
        errorMessage: notifyResult.errorMessage,
        providerMessageId: notifyResult.providerMessageId,
        recipientLineUserId: context.followerLineUserId,
        status: notifyResult.status,
      });
    }
  } catch (error) {
    const message =
      error instanceof CheckInOperationError
        ? 'この安否確認には返信できませんでした。必要に応じて最新のメッセージから再度お試しください。'
        : '返信の処理中に問題が発生しました。時間をおいて再度お試しください。';

    const replyResult = await sendLineReplyText({
      replyToken,
      text: message,
    });

    await recordDelivery({
      checkInJobId: checkInId,
      deliveryType: 'response_confirmation',
      errorMessage:
        replyResult.status === 'failed'
          ? replyResult.errorMessage
          : error instanceof Error
            ? error.message
            : 'Webhook response handling failed.',
      providerMessageId: replyResult.providerMessageId,
      recipientLineUserId: lineUserId,
      status: replyResult.status,
    });
  }
};

export const POST = async (request: Request) => {
  const rawBody = await request.text();
  const signature = request.headers.get('x-line-signature');

  if (!verifyLineWebhookSignature({ rawBody, signature })) {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'INVALID_SIGNATURE',
          message: 'LINE webhook signature is invalid.',
        },
        success: false,
      },
      { status: 401 },
    );
  }

  let body: LineWebhookBody;

  try {
    body = JSON.parse(rawBody) as LineWebhookBody;
  } catch {
    return NextResponse.json(
      {
        data: null,
        error: {
          code: 'INVALID_JSON',
          message: 'LINE webhook body is invalid JSON.',
        },
        success: false,
      },
      { status: 400 },
    );
  }

  const events = body.events ?? [];

  for (const event of events) {
    if (event.type !== 'postback') {
      continue;
    }

    const params = parsePostbackData(event.postback?.data);
    if (params?.get('action') !== 'checkin_response') {
      continue;
    }

    await handleCheckInResponsePostback(event);
  }

  return NextResponse.json({
    data: {
      accepted: true,
      eventCount: events.length,
    },
    error: null,
    success: true,
  });
};
