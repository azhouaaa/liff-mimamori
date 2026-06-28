'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { useLiffSession } from '@/lib/line/use-liff-session';

type ResponseStatus = 'help' | 'safe';

const responseCopy: Record<
  ResponseStatus,
  {
    buttonClassName: string;
    buttonLabel: string;
    description: string;
    heading: string;
    submitLabel: string;
  }
> = {
  help: {
    buttonClassName: 'bg-help text-white hover:bg-orange-600',
    buttonLabel: '助けが必要です',
    description: '確認者へ「助けが必要です」と送信します。',
    heading: '支援が必要な状態として送信しますか？',
    submitLabel: 'この内容で送信',
  },
  safe: {
    buttonClassName: 'bg-brand-600 text-white hover:bg-brand-700',
    buttonLabel: '無事です',
    description: '確認者へ「無事です」と送信します。',
    heading: '無事として送信しますか？',
    submitLabel: 'この内容で送信',
  },
};

const buildRespondUrl = (checkInId: string, responseStatus: ResponseStatus) =>
  `/respond?checkInId=${encodeURIComponent(checkInId)}&responseStatus=${responseStatus}`;

const RespondPageContent = () => {
  const searchParams = useSearchParams();
  const checkInId = searchParams.get('checkInId');
  const requestedStatus = searchParams.get('responseStatus');
  const { errorMessage: sessionErrorMessage, isLoading, login, profile } = useLiffSession();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionErrorMessage, setSubmissionErrorMessage] = useState<string | null>(null);
  const [submittedStatus, setSubmittedStatus] = useState<ResponseStatus | null>(null);

  const responseStatus = useMemo<ResponseStatus | null>(() => {
    if (requestedStatus === 'safe' || requestedStatus === 'help') {
      return requestedStatus;
    }

    return null;
  }, [requestedStatus]);

  const handleSubmit = async () => {
    if (!checkInId || !responseStatus) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionErrorMessage(null);

    try {
      const response = await fetch(`/api/v1/check-ins/${encodeURIComponent(checkInId)}/response`, {
        body: JSON.stringify({
          responseStatus,
        }),
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const result = (await response.json().catch(() => null)) as
        | {
            error?: {
              message?: string;
            };
          }
        | null;

      if (!response.ok) {
        throw new Error(result?.error?.message ?? '安否確認の送信に失敗しました。');
      }

      setSubmittedStatus(responseStatus);
    } catch (error) {
      setSubmissionErrorMessage(error instanceof Error ? error.message : '安否確認の送信に失敗しました。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppShell title="安否確認" subtitle="LINE メッセージのボタンから開いた確認ページです。" withoutNav>
      <section className="rounded-[28px] bg-white p-5 shadow-card">
        {!checkInId ? (
          <>
            <h2 className="text-lg font-semibold text-slate-950">リンクを確認してください</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              安否確認リンクに必要な情報が含まれていません。メッセージからもう一度開いてください。
            </p>
          </>
        ) : isLoading ? (
          <>
            <h2 className="text-lg font-semibold text-slate-950">読み込み中です</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">ログイン状態を確認しています。</p>
          </>
        ) : !profile.loggedIn ? (
          <>
            <h2 className="text-lg font-semibold text-slate-950">ログインが必要です</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              安否確認を送信するため、LINE ログインを完了してください。
            </p>
            <Button className="mt-4" fullWidth onClick={() => void login()}>
              LINEでログイン
            </Button>
          </>
        ) : submittedStatus ? (
          <>
            <h2 className="text-lg font-semibold text-slate-950">送信しました</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {responseCopy[submittedStatus].buttonLabel}
              として確認者へ送信しました。
            </p>
            <Link
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
              href="/"
            >
              ホームへ戻る
            </Link>
          </>
        ) : !responseStatus ? (
          <>
            <h2 className="text-lg font-semibold text-slate-950">送信する内容を選んでください</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              LINE メッセージに戻らなくても、この画面から安否確認を送信できます。
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <Link
                className={`inline-flex min-h-12 items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition ${responseCopy.safe.buttonClassName}`}
                href={buildRespondUrl(checkInId, 'safe')}
              >
                {responseCopy.safe.buttonLabel}
              </Link>
              <Link
                className={`inline-flex min-h-12 items-center justify-center rounded-full px-5 py-3 text-sm font-semibold transition ${responseCopy.help.buttonClassName}`}
                href={buildRespondUrl(checkInId, 'help')}
              >
                {responseCopy.help.buttonLabel}
              </Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="text-lg font-semibold text-slate-950">{responseCopy[responseStatus].heading}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500">{responseCopy[responseStatus].description}</p>
            <Button
              className="mt-4"
              fullWidth
              onClick={() => void handleSubmit()}
              variant={responseStatus === 'help' ? 'danger' : 'primary'}
              disabled={isSubmitting}
            >
              {isSubmitting ? '送信中です...' : responseCopy[responseStatus].submitLabel}
            </Button>
            <div className="mt-3 flex gap-3">
              <Link
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-slate-100 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200"
                href={buildRespondUrl(checkInId, responseStatus === 'safe' ? 'help' : 'safe')}
              >
                {responseStatus === 'safe' ? responseCopy.help.buttonLabel : responseCopy.safe.buttonLabel}に切替
              </Link>
              <Link
                className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full bg-white px-4 py-3 text-sm font-semibold text-slate-600 ring-1 ring-slate-200 transition hover:bg-slate-50"
                href="/"
              >
                あとで確認
              </Link>
            </div>
          </>
        )}

        {sessionErrorMessage ? (
          <p className="mt-4 rounded-2xl bg-orange-50 px-4 py-3 text-sm leading-6 text-orange-700">
            LINE セッションの確認で問題が発生しました: {sessionErrorMessage}
          </p>
        ) : null}

        {submissionErrorMessage ? (
          <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700">
            {submissionErrorMessage}
          </p>
        ) : null}
      </section>
    </AppShell>
  );
};

const RespondPage = () => (
  <Suspense fallback={<AppShell title="安否確認" subtitle="読み込み中です..." withoutNav />}>
    <RespondPageContent />
  </Suspense>
);

export default RespondPage;
