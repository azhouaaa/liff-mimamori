'use client';

import { useState } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { invitePlan } from '@/lib/mock/data';

const AddFamilyPage = () => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(invitePlan.inviteUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch (error) {
      console.error('[Invite] Failed to copy invite link', error);
    }
  };

  const lineShareUrl = `https://line.me/R/share?text=${encodeURIComponent(
    `${invitePlan.message}\n${invitePlan.inviteUrl}`,
  )}`;

  return (
    <AppShell
      title="家族を追加"
      subtitle="まずは招待リンクを送り、LINE メッセージから参加してもらいます。"
      withoutNav
    >
      <div className="space-y-4">
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <p className="text-sm font-medium text-brand-700">招待先</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900">{invitePlan.inviteeName}</h2>
          <p className="mt-1 text-sm text-slate-500">{invitePlan.relationship}</p>

          <div className="mt-5 rounded-3xl bg-brand-50 p-4 text-sm leading-6 text-brand-900">
            {invitePlan.message}
          </div>

          <div className="mt-5 rounded-3xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
              Invite URL
            </p>
            <p className="mt-2 break-all text-sm leading-6 text-slate-700">{invitePlan.inviteUrl}</p>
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
