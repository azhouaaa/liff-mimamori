import { fetchFromSupabase } from '../clients/supabase';
import type { Env } from '../types/env';
import { createMessageProvider } from './providers/message-provider-factory';
import type { DeliveryPayload, DeliveryProviderResult, DeliveryType } from './providers/message-provider';

interface MessageDeliveryRow {
  check_in_job_id: string | null;
  delivery_status: string;
  delivery_type: string;
  error_message?: string | null;
  provider?: string | null;
  provider_message_id?: string | null;
  recipient_line_user_id?: string | null;
}

const getMiniAppBaseUrl = (env: Env): string | null => {
  const value = env.MINI_APP_BASE_URL?.trim();
  return value && value.length > 0 ? value.replace(/\/$/, '') : null;
};

const buildMiniAppUrl = ({
  checkInJobId,
  env,
  responseStatus,
  routePath = '/respond',
}: {
  checkInJobId: string;
  env: Env;
  responseStatus?: 'help' | 'safe';
  routePath?: string;
}): string | null => {
  const baseUrl = getMiniAppBaseUrl(env);
  if (!baseUrl) {
    return null;
  }

  const url = new URL(`${baseUrl}${routePath}`);
  url.searchParams.set('checkInId', checkInJobId);

  if (responseStatus) {
    url.searchParams.set('responseStatus', responseStatus);
  }

  return url.toString();
};

const buildCheckInResponsePostback = ({
  checkInJobId,
  responseStatus,
}: {
  checkInJobId: string;
  responseStatus: 'help' | 'safe';
}) => {
  const params = new URLSearchParams();
  params.set('action', 'checkin_response');
  params.set('checkInId', checkInJobId);
  params.set('responseStatus', responseStatus);
  return params.toString();
};

export const buildDeliveryPayload = ({
  checkInJobId,
  deliveryType,
  env,
  recipientLineUserId,
  subjectName,
}: {
  checkInJobId: string;
  deliveryType: DeliveryType;
  env: Env;
  recipientLineUserId: string;
  subjectName: string;
}): DeliveryPayload => {
  if (deliveryType === 'daily_check_in') {
    return {
      actions: [
        {
          data: buildCheckInResponsePostback({
            checkInJobId,
            responseStatus: 'safe',
          }),
          displayText: '無事です',
          label: '無事です',
          type: 'postback',
        },
        {
          data: buildCheckInResponsePostback({
            checkInJobId,
            responseStatus: 'help',
          }),
          displayText: '助けが必要です',
          label: '助けが必要です',
          type: 'postback',
        },
      ],
      body: `${subjectName}さん、今日の安否確認です。LINE のボタンから「無事です」または「助けが必要です」を選択してください。`,
      deliveryType,
      recipientLineUserId,
      title: '今日の安否確認',
    };
  }

  if (deliveryType === 'reminder') {
    const openUrl = buildMiniAppUrl({
      checkInJobId,
      env,
    });

    return {
      actions: openUrl
        ? [
            {
              label: '安否確認を開く',
              type: 'uri',
              uri: openUrl,
            },
          ]
        : undefined,
      body: `${subjectName}さん、まだ返信が確認できていません。お手すきの際に安否確認へ返信してください。`,
      deliveryType,
      recipientLineUserId,
      title: '未返信リマインド',
    };
  }

  const recordsUrl = buildMiniAppUrl({
    checkInJobId,
    env,
    routePath: '/records',
  });

  return {
    actions: recordsUrl
      ? [
          {
            label: '見守り状況を確認',
            type: 'uri',
            uri: recordsUrl,
          },
        ]
      : undefined,
    body: `${subjectName}さんへの返信が一定時間確認できません。確認者による追加フォローが必要です。`,
    deliveryType,
    recipientLineUserId,
    title: '未返信超過通知',
  };
};

export const sendAndRecordDelivery = async ({
  checkInJobId,
  env,
  payload,
}: {
  checkInJobId: string;
  env: Env;
  payload: DeliveryPayload;
}): Promise<DeliveryProviderResult> => {
  const provider = createMessageProvider(env);
  let result: DeliveryProviderResult;

  try {
    result = await provider.send(payload);
  } catch (error) {
    result = {
      errorMessage: error instanceof Error ? error.message : 'Unknown provider error.',
      provider: provider.providerName,
      status: 'failed',
    };
  }

  await fetchFromSupabase<MessageDeliveryRow[]>(
    env,
    'message_deliveries?select=check_in_job_id,delivery_type,delivery_status,provider,provider_message_id,error_message,recipient_line_user_id',
    {
      body: JSON.stringify({
        check_in_job_id: checkInJobId,
        delivered_at: result.status === 'sent' ? new Date().toISOString() : null,
        delivery_status: result.status,
        delivery_type: payload.deliveryType,
        error_message: result.errorMessage ?? null,
        provider: result.provider,
        provider_message_id: result.providerMessageId ?? null,
        recipient_line_user_id: payload.recipientLineUserId,
      }),
      headers: {
        Prefer: 'return=representation',
      },
      method: 'POST',
    },
  );

  return result;
};
