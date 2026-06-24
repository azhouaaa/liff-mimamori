'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { LoginCard } from '@/components/auth/login-card';
import { FamilyStatusCard } from '@/components/home/family-status-card';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { familyMembers, safetyRecords } from '@/lib/mock/data';
import { useLiffSession } from '@/lib/line/use-liff-session';
import { formatTimeOnly } from '@/lib/utils';
import type { FamilyMember, SafetyRecord } from '@/types/domain';

interface InvitationDetails {
  acceptedAt: string | null;
  canAccept: boolean;
  expiresAt: string | null;
  inviterName: string;
  status: 'accepted' | 'expired' | 'invalid' | 'pending';
  token: string;
}

interface FollowsResponse {
  data?: {
    items?: FamilyMember[];
  } | null;
}

interface CheckInsResponse {
  data?: {
    items?: SafetyRecord[];
  } | null;
}

interface InvitationResponse {
  data?: {
    invitation?: InvitationDetails;
  } | null;
  error?: {
    message?: string;
  } | null;
}

interface InvitationAcceptResponse {
  error?: {
    message?: string;
  } | null;
}

const getHomeRecordSummary = (record: SafetyRecord): string => {
  if (record.repliedAt) {
    return `${record.memberName} さんから安否確認への返信がありました。`;
  }

  if (record.progressStatus === 'overdue') {
    return `${record.memberName} さんは未返信超過です。確認者による追加対応が必要です。`;
  }

  if (record.progressStatus === 'reminded') {
    return `${record.memberName} さんへ再通知を送った状態です。引き続き返信を待っています。`;
  }

  return `${record.memberName} さんへの再通知が予定されています。`;
};

const getHomeRecordBadge = (record: SafetyRecord): string => {
  if (record.repliedAt) {
    return '更新済み';
  }

  if (record.progressStatus === 'overdue') {
    return '要確認';
  }

  if (record.progressStatus === 'reminded') {
    return '再通知済み';
  }

  return '対応待ち';
};

const HomePageContent = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get('inviteToken');
  const { errorMessage, isLoading, isReady, login, logout, profile } = useLiffSession();
  const [members, setMembers] = useState<FamilyMember[]>(familyMembers);
  const [records, setRecords] = useState<SafetyRecord[]>(safetyRecords);
  const [acceptanceMessage, setAcceptanceMessage] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [invitationError, setInvitationError] = useState<string | null>(null);
  const [isAcceptingInvitation, setIsAcceptingInvitation] = useState(false);
  const [isInvitationLoading, setIsInvitationLoading] = useState(false);
  const isDevelopmentLogin = profile.lineUserId.startsWith('Udemo');
  const safeCount = members.filter((member) => member.status === 'safe').length;
  const pendingCount = members.filter((member) => member.status === 'pending').length;
  const nextCheckTime = members[0]?.nextCheckAt ?? familyMembers[0]?.nextCheckAt ?? '';
  const homeRecords = records.slice(0, 3);

  const loadFamilyMembers = useCallback(async () => {
    if (!profile.loggedIn) {
      setMembers(familyMembers);
      return;
    }

    try {
      const response = await fetch('/api/v1/follows', {
        credentials: 'include',
      });

      if (!response.ok) {
        setMembers(familyMembers);
        return;
      }

      const payload = (await response.json()) as FollowsResponse;
      setMembers(payload.data?.items && payload.data.items.length > 0 ? payload.data.items : familyMembers);
    } catch {
      setMembers(familyMembers);
    }
  }, [profile.loggedIn]);

  const loadSafetyRecords = useCallback(async () => {
    if (!profile.loggedIn) {
      setRecords(safetyRecords);
      return;
    }

    try {
      const response = await fetch('/api/v1/check-ins', {
        credentials: 'include',
      });

      if (!response.ok) {
        setRecords(safetyRecords);
        return;
      }

      const payload = (await response.json()) as CheckInsResponse;
      setRecords(payload.data?.items && payload.data.items.length > 0 ? payload.data.items : safetyRecords);
    } catch {
      setRecords(safetyRecords);
    }
  }, [profile.loggedIn]);

  const loadHomeData = useCallback(async () => {
    await Promise.all([loadFamilyMembers(), loadSafetyRecords()]);
  }, [loadFamilyMembers, loadSafetyRecords]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    void loadHomeData();
  }, [isReady, loadHomeData]);

  useEffect(() => {
    if (!inviteToken) {
      setInvitation(null);
      setInvitationError(null);
      return;
    }

    let isMounted = true;

    const loadInvitation = async () => {
      setIsInvitationLoading(true);
      setInvitationError(null);

      try {
        const response = await fetch(`/api/v1/invitations/${encodeURIComponent(inviteToken)}`, {
          credentials: 'include',
        });
        const payload = (await response.json()) as InvitationResponse;

        if (!response.ok || !payload.data?.invitation) {
          throw new Error(payload.error?.message ?? '招待情報を読み込めませんでした。');
        }

        if (isMounted) {
          setInvitation(payload.data.invitation);
        }
      } catch (error) {
        if (isMounted) {
          setInvitation(null);
          setInvitationError(error instanceof Error ? error.message : '招待情報を読み込めませんでした。');
        }
      } finally {
        if (isMounted) {
          setIsInvitationLoading(false);
        }
      }
    };

    void loadInvitation();

    return () => {
      isMounted = false;
    };
  }, [inviteToken, profile.lineUserId]);

  const handleAcceptInvitation = useCallback(async () => {
    if (!inviteToken) {
      return;
    }

    setIsAcceptingInvitation(true);
    setInvitationError(null);

    try {
      const response = await fetch(`/api/v1/invitations/${encodeURIComponent(inviteToken)}/accept`, {
        credentials: 'include',
        method: 'POST',
      });
      const payload = (await response.json()) as InvitationAcceptResponse;

      if (!response.ok) {
        throw new Error(payload.error?.message ?? '招待を受け入れできませんでした。');
      }

      setAcceptanceMessage('招待を受け入れました。ホームの見守り一覧を更新しています。');
      await loadHomeData();
      setInvitation((current) =>
        current
          ? {
              ...current,
              canAccept: false,
              status: 'accepted',
            }
          : null,
      );
      router.replace('/', {
        scroll: false,
      });
    } catch (error) {
      setInvitationError(error instanceof Error ? error.message : '招待を受け入れできませんでした。');
    } finally {
      setIsAcceptingInvitation(false);
    }
  }, [inviteToken, loadHomeData, router]);

  const invitationCard = useMemo(() => {
    if (!inviteToken) {
      return null;
    }

    if (isInvitationLoading) {
      return (
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <p className="text-sm font-medium text-brand-700">招待を確認しています</p>
          <p className="mt-2 text-sm leading-6 text-slate-600">リンク情報を読み込み中です。</p>
        </section>
      );
    }

    if (invitationError) {
      return (
        <section className="rounded-[32px] border border-rose-200 bg-rose-50 p-5 shadow-card">
          <p className="text-sm font-medium text-rose-700">招待リンクを確認できませんでした</p>
          <p className="mt-2 text-sm leading-6 text-rose-700">{invitationError}</p>
        </section>
      );
    }

    if (!invitation) {
      return null;
    }

    if (invitation.status === 'invalid') {
      return (
        <section className="rounded-[32px] border border-rose-200 bg-rose-50 p-5 shadow-card">
          <p className="text-sm font-medium text-rose-700">無効な招待リンクです</p>
          <p className="mt-2 text-sm leading-6 text-rose-700">
            URL をもう一度確認するか、新しい招待リンクを送ってもらってください。
          </p>
        </section>
      );
    }

    if (invitation.status === 'expired') {
      return (
        <section className="rounded-[32px] border border-amber-200 bg-amber-50 p-5 shadow-card">
          <p className="text-sm font-medium text-amber-700">招待リンクの有効期限が切れています</p>
          <p className="mt-2 text-sm leading-6 text-amber-700">
            {invitation.inviterName} さんに新しい招待リンクの送信を依頼してください。
          </p>
        </section>
      );
    }

    if (invitation.status === 'accepted') {
      return (
        <section className="rounded-[32px] bg-emerald-50 p-5 shadow-card">
          <p className="text-sm font-medium text-emerald-700">この招待は受け入れ済みです</p>
          <p className="mt-2 text-sm leading-6 text-emerald-700">
            すでに {invitation.inviterName} さんの見守り対象として登録されています。
          </p>
        </section>
      );
    }

    return (
      <section className="rounded-[32px] bg-white p-5 shadow-card">
        <p className="text-sm font-medium text-brand-700">見守り招待</p>
        <h2 className="mt-2 text-2xl font-semibold text-slate-900">{invitation.inviterName} さんが招待しています</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          参加すると、今後の安否確認メッセージを LINE で受け取り、ワンタップで返信できるようになります。
        </p>
        {invitation.expiresAt ? (
          <p className="mt-3 text-xs text-slate-500">有効期限: {new Date(invitation.expiresAt).toLocaleString('ja-JP')}</p>
        ) : null}
        {!profile.loggedIn ? (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-slate-600">この招待を受け入れるには、先に LINE ログインを完了してください。</p>
            <Button fullWidth onClick={() => void login()}>
              LINE でログインして続ける
            </Button>
          </div>
        ) : invitation.canAccept ? (
          <div className="mt-4 space-y-3">
            <Button fullWidth onClick={() => void handleAcceptInvitation()} disabled={isAcceptingInvitation}>
              {isAcceptingInvitation ? '招待を受け入れ中...' : '招待を受け入れる'}
            </Button>
            <p className="text-xs text-slate-500">確認後に見守り関係を作成します。</p>
          </div>
        ) : (
          <p className="mt-4 text-sm text-slate-600">このアカウントではこの招待を受け入れできません。</p>
        )}
      </section>
    );
  }, [
    handleAcceptInvitation,
    invitation,
    invitationError,
    inviteToken,
    isAcceptingInvitation,
    isInvitationLoading,
    login,
    profile.loggedIn,
  ]);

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
          {invitationCard}
          {acceptanceMessage ? (
            <section className="rounded-[32px] bg-emerald-50 p-5 shadow-card">
              <p className="text-sm font-medium text-emerald-700">招待の受付が完了しました</p>
              <p className="mt-2 text-sm leading-6 text-emerald-700">{acceptanceMessage}</p>
            </section>
          ) : null}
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
                    <p className="mt-1 text-base font-semibold text-slate-900">{formatTimeOnly(nextCheckTime)}</p>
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
              {members.map((member) => (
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
              {homeRecords.map((record) => (
                <div key={record.id} className="rounded-3xl bg-slate-50 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{record.memberName}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {record.repliedAt
                          ? '返信あり'
                          : record.progressStatus === 'overdue'
                            ? '未返信超過'
                            : record.progressStatus === 'reminded'
                              ? '再通知済み'
                              : '返信待ち'}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600">
                      {getHomeRecordBadge(record)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {getHomeRecordSummary(record)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {invitationCard}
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

const HomePage = () => (
  <Suspense fallback={<AppShell title="ホーム" subtitle="読み込み中です..." />}>
    <HomePageContent />
  </Suspense>
);

export default HomePage;
