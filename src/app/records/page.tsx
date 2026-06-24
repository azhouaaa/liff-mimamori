import { AppShell } from '@/components/layout/app-shell';
import { RecordList } from '@/components/records/record-list';
import { safetyRecords } from '@/lib/mock/data';
import { readSessionFromCookieStore } from '@/lib/server/session';
import { listSafetyRecordsByLineUserId } from '@/lib/server/supabase';
import type { SafetyRecord } from '@/types/domain';

const loadSafetyRecords = async (): Promise<SafetyRecord[]> => {
  const session = await readSessionFromCookieStore();
  if (!session) {
    return safetyRecords;
  }

  const records = await listSafetyRecordsByLineUserId(session.lineUserId);

  if (!records || records.length === 0) {
    return safetyRecords;
  }

  return records;
};

const RecordsPage = async () => {
  const records = await loadSafetyRecords();
  const repliedCount = records.filter((record) => record.repliedAt).length;
  const pendingCount = records.length - repliedCount;

  return (
    <AppShell
      title="記録"
      subtitle="送信時刻、返信状況、未返信のリマインド状態を一覧で確認できます。"
    >
      <div className="space-y-4">
        <section className="rounded-[32px] bg-white p-5 shadow-card">
          <h2 className="text-lg font-semibold text-slate-900">確認履歴のサマリー</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-3xl bg-brand-50 p-4">
              <p className="text-sm font-medium text-brand-700">返信あり</p>
              <p className="mt-2 text-2xl font-semibold text-brand-800">{repliedCount} 件</p>
            </div>
            <div className="rounded-3xl bg-amber-50 p-4">
              <p className="text-sm font-medium text-amber-700">未返信</p>
              <p className="mt-2 text-2xl font-semibold text-amber-800">{pendingCount} 件</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-500">
            定期送信を中心に、誰がいつ返信したかを日付ごとに簡潔に確認できます。
          </p>
        </section>
        <RecordList records={records} />
      </div>
    </AppShell>
  );
};

export default RecordsPage;
