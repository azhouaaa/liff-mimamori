'use client';

import Image from 'next/image';
import Link from 'next/link';
import { LoginCard } from '@/components/auth/login-card';
import { FamilyStatusCard } from '@/components/home/family-status-card';
import { AppShell } from '@/components/layout/app-shell';
import { familyMembers, safetyRecords } from '@/lib/mock/data';
import { useLiffSession } from '@/lib/line/use-liff-session';

const HomePage = () => {
  const { errorMessage, isLoading, login, logout, profile } = useLiffSession();

  const safeCount = familyMembers.filter((member) => member.status === 'safe').length;
  const pendingCount = familyMembers.filter((member) => member.status === 'pending').length;
  const isDevelopmentLogin = profile.lineUserId.startsWith('Udemo');

  return (
    <AppShell
      title="ホーム"
      subtitle="毎日の安否確認を LINE メッセージ中心でシンプルに管理します。"
      headerAction={
        profile.loggedIn ? (
          <button
            className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-soft"
            onClick={() => void logout()}
          >
            ログアウト
          </button>
        ) : null
      }
    >
      {profile.loggedIn ? (
        <div className="space-y-4">
          <section className="rounded-[32px] bg-white p-5 shadow-card">
            <div className="flex items-center gap-4">
              <Image
                src={profile.avatarUrl}
                alt={profile.displayName}
                width={56}
                height={56}
                className="h-14 w-14 rounded-full object-cover"
              />
              <div>
                <p className="text-lg font-semibold text-slate-900">{profile.displayName}</p>
                <p className="mt-1 text-sm text-slate-500">
                  {profile.inClient
                    ? 'LINE アプリ内でログインしています'
                    : '外部ブラウザーでログインしています'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {isDevelopmentLogin
                    ? '現在は開発用セッションで表示しています'
                    : `LINE User ID: ${profile.lineUserId}`}
                </p>
              </div>
            </div>

            {isDevelopmentLogin ? (
              <div className="mt-4 rounded-3xl bg-amber-50 p-4 text-sm leading-6 text-amber-800">
                `NEXT_PUBLIC_LIFF_ID` と `LINE_LOGIN_CHANNEL_ID` を設定すると、実際の LINE ログイン検証へ切り替わります。
              </div>
            ) : null}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-3xl bg-brand-50 p-4">
                <p className="text-sm text-brand-700">確認済み</p>
                <p className="mt-2 text-2xl font-semibold text-brand-800">{safeCount} 名</p>
              </div>
              <div className="rounded-3xl bg-amber-50 p-4">
                <p className="text-sm text-amber-700">未確認</p>
                <p className="mt-2 text-2xl font-semibold text-amber-800">{pendingCount} 名</p>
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
                className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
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
            <h2 className="text-lg font-semibold text-slate-900">今日の動き</h2>
            <div className="mt-4 space-y-3">
              {safetyRecords.slice(0, 3).map((record) => (
                <div key={record.id} className="rounded-3xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-900">{record.memberName}</p>
                    <span className="text-xs text-slate-500">
                      {record.repliedAt ? '返信あり' : '返信待ち'}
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
