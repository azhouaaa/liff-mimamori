'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import type { SafetyStatus } from '@/types/domain';

interface CheckInActionsProps {
  canUseRealActions: boolean;
  followRelationshipId: string;
  pendingCheckInId: string | null;
  pendingProgressStatus: 'overdue' | 'reminded' | 'sent' | null;
}

interface ActionResponse {
  error?: {
    message?: string;
  } | null;
}

export const CheckInActions = ({
  canUseRealActions,
  followRelationshipId,
  pendingCheckInId,
  pendingProgressStatus,
}: CheckInActionsProps) => {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runAction = (action: () => Promise<void>) => {
    setErrorMessage(null);
    setSuccessMessage(null);

    startTransition(() => {
      void (async () => {
        try {
          await action();
        } catch (error) {
          setErrorMessage(error instanceof Error ? error.message : '操作に失敗しました。');
        }
      })();
    });
  };

  const createCheckIn = () => {
    runAction(async () => {
      const response = await fetch('/api/v1/check-ins', {
        body: JSON.stringify({
          followRelationshipId,
        }),
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const payload = (await response.json()) as ActionResponse;

      if (!response.ok) {
        throw new Error(payload.error?.message ?? '安否確認を送信できませんでした。');
      }

      setSuccessMessage('安否確認を送信しました。返信待ちの状態に更新します。');
      router.refresh();
    });
  };

  const submitResponse = (responseStatus: Extract<SafetyStatus, 'help' | 'safe'>) => {
    runAction(async () => {
      if (!pendingCheckInId) {
        throw new Error('返信待ちの安否確認がありません。');
      }

      const response = await fetch(`/api/v1/check-ins/${pendingCheckInId}/response`, {
        body: JSON.stringify({
          responseStatus,
        }),
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const payload = (await response.json()) as ActionResponse;

      if (!response.ok) {
        throw new Error(payload.error?.message ?? '返信を保存できませんでした。');
      }

      setSuccessMessage(responseStatus === 'safe' ? '「無事です」を記録しました。' : '「助けが必要です」を記録しました。');
      router.refresh();
    });
  };

  const updateReminderStatus = (action: 'mark_overdue' | 'run_reminder_check') => {
    runAction(async () => {
      if (!pendingCheckInId) {
        throw new Error('返信待ちの安否確認がありません。');
      }

      const response = await fetch(`/api/v1/check-ins/${pendingCheckInId}/reminder`, {
        body: JSON.stringify({
          action,
        }),
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const payload = (await response.json()) as ActionResponse;

      if (!response.ok) {
        throw new Error(payload.error?.message ?? '進捗を更新できませんでした。');
      }

      setSuccessMessage(
        action === 'run_reminder_check'
          ? '未返信リマインド状態に更新しました。'
          : '未返信超過として確認者対応待ちに更新しました。',
      );
      router.refresh();
    });
  };

  if (!canUseRealActions) {
    return (
      <div className="mt-4 rounded-3xl bg-slate-50 p-4 text-sm leading-6 text-slate-500">
        実データ連携済みの見守り対象に切り替わると、ここから手動チェックと返信テストができます。
      </div>
    );
  }

  return (
    <div className="mt-4 grid gap-3">
      <Button fullWidth onClick={() => createCheckIn()} disabled={isPending}>
        {isPending ? '送信中...' : '今すぐ安否確認を送る'}
      </Button>
      <Button
        fullWidth
        variant="secondary"
        onClick={() => submitResponse('safe')}
        disabled={isPending || !pendingCheckInId}
      >
        {isPending ? '更新中...' : '無事です を記録'}
      </Button>
      <Button
        fullWidth
        variant="danger"
        onClick={() => submitResponse('help')}
        disabled={isPending || !pendingCheckInId}
      >
        {isPending ? '更新中...' : '助けが必要です を記録'}
      </Button>
      <Button
        fullWidth
        variant="ghost"
        onClick={() => updateReminderStatus('run_reminder_check')}
        disabled={isPending || !pendingCheckInId || pendingProgressStatus === 'overdue'}
      >
        {isPending ? '更新中...' : pendingProgressStatus === 'reminded' ? 'リマインド済みを確認' : '未返信チェック'}
      </Button>
      <Button
        fullWidth
        variant="ghost"
        onClick={() => updateReminderStatus('mark_overdue')}
        disabled={isPending || !pendingCheckInId || pendingProgressStatus !== 'reminded'}
      >
        {isPending ? '更新中...' : '超時状態へ更新'}
      </Button>
      {successMessage ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{successMessage}</p>
      ) : null}
      {errorMessage ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>
      ) : null}
    </div>
  );
};
