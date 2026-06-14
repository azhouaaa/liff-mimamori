'use client';

import { AppShell } from '@/components/layout/app-shell';
import { SettingRow } from '@/components/settings/setting-row';
import { Button } from '@/components/ui/button';
import { useLiffSession } from '@/lib/line/use-liff-session';

const SettingsPage = () => {
  const { logout, profile } = useLiffSession();

  return (
    <AppShell
      title="設定"
      subtitle="MVP では通知方針とアカウント情報の確認に絞り、複雑な設定は後続開発へ回します。"
    >
      <div className="space-y-4">
        <SettingRow
          title="通知設定"
          description="未返信時は 30 分後に再通知し、その後も未返信なら確認者へ通知します。"
          trailing={<span className="text-sm font-semibold text-brand-700">有効</span>}
        />
        <SettingRow
          title="LINE アカウント"
          description={profile.loggedIn ? `${profile.displayName} で連携中` : '未ログインです'}
          trailing={<span className="text-sm font-semibold text-slate-500">確認</span>}
        />
        <SettingRow
          title="アプリ運用メモ"
          description="Premium と災害連動は MVP 対象外のため、次フェーズで追加予定です。"
          trailing={<span className="text-sm font-semibold text-slate-500">予定</span>}
        />

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">サポート</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            LINE Mini App では LIFF ID、チャネル設定、メッセージ配信の実接続後に本番運用へ進みます。
          </p>
          <div className="mt-5">
            <Button fullWidth variant="secondary" onClick={() => void logout()}>
              ログアウト
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
};

export default SettingsPage;
