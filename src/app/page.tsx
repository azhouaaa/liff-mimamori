'use client';

import Link from 'next/link';
import { LoginCard } from '@/components/auth/login-card';
import { FamilyStatusCard } from '@/components/home/family-status-card';
import { AppShell } from '@/components/layout/app-shell';
import { Avatar } from '@/components/ui/avatar';
import { familyMembers, safetyRecords } from '@/lib/mock/data';
import { useLiffSession } from '@/lib/line/use-liff-session';

const HomePage = () => {
  const { errorMessage, isLoading, login, logout, profile } = useLiffSession();

  const safeCount = familyMembers.filter((member) => member.status === 'safe').length;
  const pendingCount = familyMembers.filter((member) => member.status === 'pending').length;
  const nextCheckTime = familyMembers[0]?.nextCheckAt ?? '';
  const isDevelopmentLogin = profile.lineUserId.startsWith('Udemo');

  return (
    <AppShell
      title="ホーム"
      subtitle="毎日の安否確認を LINE メッセージ中心でシンプルに管理します。"
      headerAction={
        profile.loggedIn ? (
          <button
            className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-soft"
            onClick={() => void logout()}
          >
            ログアウト
          </button>
        ) : null
      }
    >
      {profile.loggedIn ? (
        <div className="space-y-4">
          <section className="overflow-hidden rounded-[32px] bg-white shadow-card">
            <div className="bg-brand-50 px-5 pb-4 pt-5">
              <div className="flex items-center gap-4">
                <Avatar name={profile.displayName} src={profile.avatarUrl} size="lg" />
                <div className="min-w-0">
                  <p className="truncate text-xl font-semibold text-slate-950">{profile.displayName}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    {profile.inClient
                      ? 'LINE アプリ内でログインしています'
                      : '外部ブラウザーでログインしています'}
                  </p>
                  <p className="mt-2 text-xs font-medium text-brand-700">
                    {isDevelopmentLogin
                      ? '現在は開発用セッションで表示しています'
                      : 'LINE アカウントとの接続を確認済み'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-5 pb-5 pt-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-3xl bg-brand-50 p-4">
                  <p className="text-sm font-medium text-brand-700">確認済み</p>
                  <p className="mt-2 text-3xl font-semibold text-brand-800">{safeCount}</p>
                  <p className="mt-1 text-xs text-brand-700">今日の返信あり</p>
                </div>
                <div className="rounded-3xl bg-amber-50 p-4">
                  <p className="text-sm font-medium text-amber-700">未確認</p>
                  <p className="mt-2 text-3xl font-semibold text-amber-800">{pendingCount}</p>
                  <p className="mt-1 text-xs text-amber-700">再通知の対象</p>
                </div>
              </div>

              <div className="mt-3 rounded-3xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">次の定期確認</p>
                    <p className="mt-1 text-sm text-slate-500">毎日同じ時刻に LINE メッセージを送信します。</p>
                  </div>
                  <div className="rounded-2xl bg-white px-3 py-2 text-right shadow-soft">
                    <p className="text-xs text-slate-400">送信予定</p>
                    <p className="mt-1 text-base font-semibold text-slate-900">
                      {new Intl.DateTimeFormat('ja-JP', {
                        hour: '2-digit',
                        minute: '2-digit',
                      }).format(new Date(nextCheckTime))}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[32px] bg-white p-5 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">本日の見守り対象</h2>
                <p className="mt-1 text-sm text-slate-500">
                  ご家族は LINE メッセージからワンタップで返信できます。
                </p>
              </div>
              <Link
                href="/family/add"
                className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
              >
                家族を追加
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {familyMembers.map((member) => (
                <FamilyStatusCard key={member.id} member={member} />
              ))}
            </div>
          </section>

          <section className="rounded-[32px] bg-white p-5 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">今日の動き</h2>
                <p className="mt-1 text-sm text-slate-500">返信があった家族と、これから通知する対象をまとめています。</p>
              </div>
              <Link
                href="/records"
                className="inline-flex shrink-0 items-center whitespace-nowrap text-sm font-semibold text-brand-700"
              >
                すべて見る
              </Link>
            </div>
            <div className="mt-4 space-y-3">
              {safetyRecords.slice(0, 3).map((record) => (
                <div key={record.id} className="rounded-3xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{record.memberName}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {record.repliedAt ? '返信あり' : '返信待ち'}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                      {record.repliedAt ? '更新済み' : '対応待ち'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {record.repliedAt
                      ? `${record.memberName} さんから安否確認への返信がありました。`
                      : `${record.memberName} さんへの再通知が予定されています。`}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          <LoginCard isLoading={isLoading} onLogin={() => void login()} />
          {errorMessage ? (
            <section className="rounded-[32px] border border-rose-200 bg-rose-50 p-5 text-sm leading-6 text-rose-700 shadow-card">
              LINE ログインの初期化で問題が発生しました。設定を確認したうえで再試行してください。
              <div className="mt-2 rounded-2xl bg-white/70 p-3 text-xs text-rose-600">{errorMessage}</div>
            </section>
          ) : null}
          <section className="rounded-[32px] bg-white p-5 shadow-card">
            <h2 className="text-lg font-semibold text-slate-900">MVP の提供内容</h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-600">
              <li>LINE ログインで本人確認を開始</li>
              <li>家族を追加して招待リンクを共有</li>
              <li>定期的な安否確認メッセージを想定した運用フローを可視化</li>
              <li>履歴画面で確認結果と未返信状況を確認</li>
            </ul>
            <div className="mt-5 rounded-3xl bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              LIFF ID を環境変数に設定すると、公式のログイン導線へ切り替わります。
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
};

export default HomePage;
