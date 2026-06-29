'use client';

import { useEffect, useState, useTransition } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { SettingRow } from '@/components/settings/setting-row';
import { Button } from '@/components/ui/button';
import { useLiffSession } from '@/lib/line/use-liff-session';

interface WorkerJobResponse {
  data?: {
    createdCount?: number;
    eligibleCount?: number;
    escalatedCount?: number;
    forceApplied?: boolean;
    remindedCount?: number;
    routeStatus?: string;
    scannedCount?: number;
    skippedCount?: number;
    summary?: string;
  } | null;
  error?: {
    message?: string;
  } | null;
}

interface NotificationPreferencesResponse {
  data?: {
    notifyOnSafeResponse: boolean;
  } | null;
  error?: {
    message?: string;
  } | null;
}

const SettingsPage = () => {
  const { logout, profile } = useLiffSession();
  const accountStatus = profile.loggedIn ? '連携中' : '未連携';
  const [deliverySummary, setDeliverySummary] = useState<{
    failedCount: number;
    overdueAlertCount: number;
    reminderCount: number;
    totalCount: number;
  } | null>(null);
  const [dailyJobMessage, setDailyJobMessage] = useState<string | null>(null);
  const [dailyJobError, setDailyJobError] = useState<string | null>(null);
  const [notificationPreferences, setNotificationPreferences] = useState<{
    notifyOnSafeResponse: boolean;
  } | null>(null);
  const [notificationPreferencesError, setNotificationPreferencesError] = useState<string | null>(null);
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let isMounted = true;

    const loadDeliverySummary = async () => {
      if (!profile.loggedIn) {
        if (isMounted) {
          setDeliverySummary(null);
          setNotificationPreferences(null);
        }
        return;
      }

      try {
        const response = await fetch('/api/v1/check-ins/deliveries/summary', {
          credentials: 'include',
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as {
          data?: {
            failedCount: number;
            overdueAlertCount: number;
            reminderCount: number;
            totalCount: number;
          } | null;
        };

        if (isMounted && payload.data) {
          setDeliverySummary(payload.data);
        }
      } catch {
        if (isMounted) {
          setDeliverySummary(null);
        }
      }
    };

    const loadNotificationPreferences = async () => {
      if (!profile.loggedIn) {
        return;
      }

      try {
        const response = await fetch('/api/v1/settings/notification-preferences', {
          credentials: 'include',
        });

        if (!response.ok) {
          return;
        }

        const payload = (await response.json()) as NotificationPreferencesResponse;
        if (isMounted && payload.data) {
          setNotificationPreferences(payload.data);
        }
      } catch {
        if (isMounted) {
          setNotificationPreferences(null);
        }
      }
    };

    void loadDeliverySummary();
    void loadNotificationPreferences();

    return () => {
      isMounted = false;
    };
  }, [profile.loggedIn]);

  const toggleSafeNotification = () => {
    if (!notificationPreferences) {
      return;
    }

    setNotificationPreferencesError(null);

    startTransition(() => {
      void (async () => {
        try {
          const response = await fetch('/api/v1/settings/notification-preferences', {
            body: JSON.stringify({
              notifyOnSafeResponse: !notificationPreferences.notifyOnSafeResponse,
            }),
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
            },
            method: 'POST',
          });

          const payload = (await response.json()) as NotificationPreferencesResponse;
          if (!response.ok || !payload.data) {
            throw new Error(payload.error?.message ?? '設定を更新できませんでした。');
          }

          setNotificationPreferences(payload.data);
        } catch (error) {
          setNotificationPreferencesError(error instanceof Error ? error.message : '設定を更新できませんでした。');
        }
      })();
    });
  };

  const runCheckInScan = () => {
    setScanMessage(null);
    setScanError(null);

    startTransition(() => {
      void (async () => {
        try {
          const response = await fetch('/api/v1/internal/jobs/check-ins/reminder', {
            credentials: 'include',
            method: 'POST',
          });

          const payload = (await response.json()) as WorkerJobResponse;

          if (!response.ok || !payload.data) {
            throw new Error(payload.error?.message ?? '未返信スキャンを実行できませんでした。');
          }

          const scanData = {
            escalatedCount: payload.data.escalatedCount ?? 0,
            remindedCount: payload.data.remindedCount ?? 0,
            scannedCount: payload.data.scannedCount ?? 0,
          };
          setScanMessage(
            `スキャン完了: 対象 ${scanData.scannedCount} 件 / 再通知 ${scanData.remindedCount} 件 / 超過 ${scanData.escalatedCount} 件`,
          );
          setDeliverySummary((current) =>
            current
              ? {
                  ...current,
                  overdueAlertCount: current.overdueAlertCount + scanData.escalatedCount,
                  reminderCount: current.reminderCount + scanData.remindedCount,
                  totalCount: current.totalCount + scanData.escalatedCount + scanData.remindedCount,
                  failedCount: current.failedCount,
                }
              : current,
          );
        } catch (error) {
          setScanError(error instanceof Error ? error.message : '未返信スキャンを実行できませんでした。');
        }
      })();
    });
  };

  const runDailyCreateSimulation = () => {
    setDailyJobMessage(null);
    setDailyJobError(null);

    startTransition(() => {
      void (async () => {
        try {
          const response = await fetch('/api/v1/internal/jobs/check-ins/daily', {
            body: JSON.stringify({
              force: true,
            }),
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
            },
            method: 'POST',
          });

          const payload = (await response.json()) as WorkerJobResponse;

          if (!response.ok || !payload.data) {
            throw new Error(payload.error?.message ?? '当日 check-in 作成を実行できませんでした。');
          }

          setDailyJobMessage(
            `Workers daily job 実行完了${payload.data.forceApplied ? ' (開発用強制実行)' : ''}: 対象 ${payload.data.eligibleCount ?? 0} 件 / 作成 ${payload.data.createdCount ?? 0} 件 / スキップ ${payload.data.skippedCount ?? 0} 件`,
          );
        } catch (error) {
          setDailyJobError(error instanceof Error ? error.message : '当日 check-in 作成を実行できませんでした。');
        }
      })();
    });
  };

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
              description={`未返信時は 30 分後に再通知し、その後も未返信なら確認者へ通知します。無事返信の通知は現在 ${
                notificationPreferences?.notifyOnSafeResponse ? '有効' : '無効'
              } です。`}
              trailing={
                <button
                  className={`inline-flex min-h-11 items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition ${
                    notificationPreferences?.notifyOnSafeResponse
                      ? 'bg-brand-600 text-white hover:bg-brand-700'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                  disabled={!profile.loggedIn || isPending}
                  onClick={() => toggleSafeNotification()}
                  type="button"
                >
                  {notificationPreferences?.notifyOnSafeResponse ? '無事通知 ON' : '無事通知 OFF'}
                </button>
              }
            />
            <SettingRow
              title="定期確認の既定時刻"
              description="現在のモック画面では毎日 20:00 に送信する前提で表示しています。"
              trailing={<span className="text-sm font-semibold text-slate-500">20:00</span>}
            />
          </div>
          {notificationPreferencesError ? (
            <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{notificationPreferencesError}</p>
          ) : null}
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
          <h2 className="text-lg font-semibold text-slate-900">開発用ジョブ実行</h2>
          <p className="mt-2 text-sm leading-6 text-slate-500">
            現在は設定画面から Next の安全な代理 API 経由で、Workers internal-jobs を直接実行できます。
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            当日 check-in 作成は開発用強制実行として動作し、現在時刻や同日重複を気にせず繰り返し送信テストできます。
          </p>
          <div className="mt-5">
            <Button fullWidth variant="secondary" onClick={() => runCheckInScan()} disabled={isPending || !profile.loggedIn}>
              {isPending ? '実行中...' : 'Workers で未返信スキャンを実行'}
            </Button>
          </div>
          <div className="mt-3">
            <Button fullWidth variant="secondary" onClick={() => runDailyCreateSimulation()} disabled={isPending || !profile.loggedIn}>
              {isPending ? '実行中...' : 'Workers で当日 check-in 作成を実行'}
            </Button>
          </div>
          {scanMessage ? (
            <p className="mt-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{scanMessage}</p>
          ) : null}
          {scanError ? (
            <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{scanError}</p>
          ) : null}
          {dailyJobMessage ? (
            <p className="mt-3 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-700">{dailyJobMessage}</p>
          ) : null}
          {dailyJobError ? (
            <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{dailyJobError}</p>
          ) : null}
          {deliverySummary ? (
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-3xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">総記録数</p>
                <p className="mt-2 text-xl font-semibold text-slate-900">{deliverySummary.totalCount}</p>
              </div>
              <div className="rounded-3xl bg-brand-50 p-4">
                <p className="text-xs text-brand-700">再通知</p>
                <p className="mt-2 text-xl font-semibold text-brand-800">{deliverySummary.reminderCount}</p>
              </div>
              <div className="rounded-3xl bg-amber-50 p-4">
                <p className="text-xs text-amber-700">超時通知</p>
                <p className="mt-2 text-xl font-semibold text-amber-800">{deliverySummary.overdueAlertCount}</p>
              </div>
              <div className="rounded-3xl bg-rose-50 p-4">
                <p className="text-xs text-rose-700">送信失敗</p>
                <p className="mt-2 text-xl font-semibold text-rose-800">{deliverySummary.failedCount}</p>
              </div>
            </div>
          ) : null}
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
