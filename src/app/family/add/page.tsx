'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { invitePlan } from '@/lib/mock/data';
import type { InvitePlan } from '@/types/domain';

const AddFamilyPage = () => {
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [plan, setPlan] = useState<InvitePlan>(invitePlan);

  const lineShareUrl = useMemo(
    () =>
      `https://line.me/R/share?text=${encodeURIComponent(
        `${plan.message}\n${plan.inviteUrl}`,
      )}`,
    [plan.inviteUrl, plan.message],
  );

  const handleGenerateInvite = async () => {
    setIsGenerating(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/v1/invitations', {
        body: JSON.stringify({
          inviteeName: plan.inviteeName,
          relationship: plan.relationship,
        }),
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
      });

      const payload = (await response.json()) as {
        data?: {
          invitation?: InvitePlan | null;
        };
        error?: {
          message?: string;
        } | null;
      };

      if (!response.ok || !payload.data?.invitation) {
        throw new Error(payload.error?.message ?? '招待リンクを生成できませんでした。');
      }

      setPlan(payload.data.invitation);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '招待リンクを生成できませんでした。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plan.inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      console.error('[Invite] Failed to copy invite link', error);
    }
  };

  return (
    <AppShell
      title="家族を追加"
      subtitle="まずは招待リンクを送り、LINE メッセージから参加してもらいます。"
      withoutNav
    >
      <div className="space-y-4">
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <p className="text-sm font-medium text-brand-700">招待先</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">{plan.inviteeName}</h2>
          <p className="mt-1 text-sm text-slate-500">{plan.relationship}</p>

          <div className="mt-5 rounded-3xl bg-brand-50 p-4 text-sm leading-6 text-brand-900">
            {plan.message}
          </div>

          <div className="mt-5 rounded-3xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Invite URL
            </p>
            <p className="mt-2 break-all text-sm leading-6 text-slate-700">{plan.inviteUrl}</p>
          </div>

          <div className="mt-4">
            <Button fullWidth variant="secondary" onClick={() => void handleGenerateInvite()} disabled={isGenerating}>
              {isGenerating ? '招待リンクを作成中...' : '新しい招待リンクを生成'}
            </Button>
            {errorMessage ? (
              <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{errorMessage}</p>
            ) : null}
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">共有方法</h2>
          <div className="mt-4 space-y-3">
            <a
              href={lineShareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-soft transition active:scale-[0.98]"
            >
              LINE で招待を送る
            </a>
            <Button fullWidth variant="secondary" onClick={() => void handleCopy()}>
              {copied ? 'コピーしました' : '招待リンクをコピー'}
            </Button>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-500">
            被招待者は Mini App を開かなくても、LINE メッセージの返信ボタンから安否報告できます。
          </p>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">導入手順</h2>
          <ol className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
            <li>1. 招待リンクを LINE で共有します。</li>
            <li>2. 相手が参加すると、毎日の安否確認メッセージ送信対象になります。</li>
            <li>3. 未返信時は 30 分後に再通知し、引き続き未返信なら確認者へ通知します。</li>
          </ol>
        </section>
      </div>
    </AppShell>
  );
};

export default AddFamilyPage;
