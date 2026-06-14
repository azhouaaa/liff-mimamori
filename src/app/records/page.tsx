import { RecordList } from '@/components/records/record-list';
import { AppShell } from '@/components/layout/app-shell';
import { safetyRecords } from '@/lib/mock/data';

const RecordsPage = () => (
  <AppShell
    title="記録"
    subtitle="送信時刻、返信状況、未返信のリマインド状態を一覧で確認できます。"
  >
    <div className="space-y-4">
      <section className="rounded-[32px] bg-white p-5 shadow-card">
        <h2 className="text-lg font-semibold text-slate-900">今日の確認結果</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          定期送信を中心に、誰がいつ返信したかを簡潔に追えるレイアウトにしています。
        </p>
      </section>
      <RecordList records={safetyRecords} />
    </div>
  </AppShell>
);

export default RecordsPage;
