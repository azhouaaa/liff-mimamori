import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CheckInActions } from '@/components/family/check-in-actions';
import { StatusChip } from '@/components/home/status-chip';
import { AppShell } from '@/components/layout/app-shell';
import { Button } from '@/components/ui/button';
import { getFamilyMemberById, getRecordsByMemberId } from '@/lib/mock/data';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { listFamilyMembersByLineUserId, listSafetyRecordsByLineUserId } from '@/lib/server/supabase';
import { formatDateTime, formatTimeOnly } from '@/lib/utils';

interface FamilyDetailPageProps {
  params: Promise<{
    id: string;
  }>;
}

const FamilyDetailPage = async ({ params }: FamilyDetailPageProps) => {
  const { id } = await params;
  const session = await readSessionFromCookieStore();
  const databaseMembers = session ? await listFamilyMembersByLineUserId(session.lineUserId) : null;
  const member = databaseMembers?.find((item) => item.id === id) ?? getFamilyMemberById(id);

  if (!member) {
    notFound();
  }

  const databaseRecords = session ? await listSafetyRecordsByLineUserId(session.lineUserId) : null;
  const records = databaseRecords?.filter((record) => record.memberId === id) ?? getRecordsByMemberId(id);
  const pendingRecord = records.find((record) => !record.repliedAt && record.status === 'pending') ?? null;
  const pendingRecordId = pendingRecord?.id ?? null;
  const pendingProgressStatus =
    pendingRecord?.progressStatus === 'reminded' ||
    pendingRecord?.progressStatus === 'overdue' ||
    pendingRecord?.progressStatus === 'sent'
      ? pendingRecord.progressStatus
      : null;
  const canUseRealActions = Boolean(databaseMembers?.some((item) => item.id === id));

  return (
    <AppShell
      title={member.name}
      subtitle="見守り対象の設定と最近の返信状況を確認できます。"
      withoutNav
    >
      <div className="space-y-4">
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">{member.relationship}</p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900">{member.name}</h2>
            </div>
            <StatusChip status={member.status} />
          </div>

          <div className="mt-5 grid gap-3 rounded-3xl bg-slate-50 p-4 text-sm text-slate-600">
            <div className="flex items-center justify-between">
              <span>設定地域</span>
              <span className="font-medium text-slate-900">
                {member.prefecture}
                {' / '}
                {member.city}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span>確認時刻</span>
              <span className="font-medium text-slate-900">{formatTimeOnly(member.nextCheckAt)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>未返信時の再通知</span>
              <span className="font-medium text-slate-900">{member.reminderDelayMinutes} 分後</span>
            </div>
            <div className="flex items-center justify-between">
              <span>メモ</span>
              <span className="max-w-44 text-right font-medium text-slate-900">{member.note}</span>
            </div>
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">最近の返信</h2>
            <Link href="/records" className="text-sm font-semibold text-brand-700">
              すべて見る
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {records.map((record) => (
              <div key={record.id} className="rounded-3xl bg-slate-50 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900">
                    送信 {formatDateTime(record.sentAt)}
                  </p>
                  <StatusChip status={record.status} />
                </div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  {record.repliedAt
                    ? `返信時刻は ${formatDateTime(record.repliedAt)} です。`
                    : record.progressStatus === 'overdue'
                      ? '現在は未返信超過です。確認者が直接フォローする段階です。'
                      : record.progressStatus === 'reminded'
                        ? '未返信のため再通知済みです。引き続き返信を待っています。'
                        : '現在は未返信です。30 分後に再通知、その後は確認者へ連絡します。'}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">MVP 操作</h2>
          <div className="mt-4 grid gap-3">
            <CheckInActions
              canUseRealActions={canUseRealActions}
              followRelationshipId={member.id}
              pendingCheckInId={pendingRecordId}
              pendingProgressStatus={pendingProgressStatus}
            />
            <Button fullWidth variant="secondary">
              招待リンクを再送する
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
};

export default FamilyDetailPage;
