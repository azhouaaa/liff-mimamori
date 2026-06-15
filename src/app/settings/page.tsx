'use client';

import { AppShell } from '@/components/layout/app-shell';
import { SettingRow } from '@/components/settings/setting-row';
import { Button } from '@/components/ui/button';
import { useLiffSession } from '@/lib/line/use-liff-session';

const SettingsPage = () => {
  const { logout, profile } = useLiffSession();
  const accountStatus = profile.loggedIn ? '連携中' : '未連携';

  return (
    <AppShell
      title="設定"
      subtitle="通知方針、アカウント状態、今後追加予定の機能範囲をここで確認できます。"
    >
      <div className="space-y-4">
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">通知と運用</h2>
          <div className="mt-4 space-y-3">
            <SettingRow
              title="通知設定"
              description="未返信時は 30 分後に再通知し、その後も未返信なら確認者へ通知します。"
              trailing={<span className="text-sm font-semibold text-brand-700">有効</span>}
            />
            <SettingRow
              title="定期確認の既定時刻"
              description="現在のモック画面では毎日 20:00 に送信する前提で表示しています。"
              trailing={<span className="text-sm font-semibold text-slate-500">20:00</span>}
            />
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">アカウント</h2>
          <div className="mt-4 space-y-3">
            <SettingRow
              title="LINE アカウント"
              description={profile.loggedIn ? `${profile.displayName} で連携中です。` : '未ログインです'}
              trailing={<span className="text-sm font-semibold text-brand-700">{accountStatus}</span>}
            />
            <SettingRow
              title="連携状態"
              description={profile.inClient ? 'LINE アプリ内で認証されています。' : '外部ブラウザー経由で認証されています。'}
              trailing={<span className="text-sm font-semibold text-slate-500">確認済み</span>}
            />
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">今後の追加予定</h2>
          <div className="mt-4 space-y-3">
            <SettingRow
              title="Premium"
              description="複数世帯の管理や詳細通知設定は、次フェーズで整理して追加します。"
              trailing={<span className="text-sm font-semibold text-slate-500">準備中</span>}
            />
            <SettingRow
              title="災害連動"
              description="日本気象関連データとの連携は後続フェーズで実装予定です。"
              trailing={<span className="text-sm font-semibold text-slate-500">未実装</span>}
            />
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">サポート</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            現在は LIFF ログインまで接続済みです。今後は家族追加、実データ保存、メッセージ配信を順に接続します。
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
