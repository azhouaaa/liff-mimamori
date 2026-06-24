import { StatusChip } from '@/components/home/status-chip';
import { formatDateTime } from '@/lib/utils';
import type { SafetyRecord } from '@/types/domain';

const channelLabel: Record<SafetyRecord['channel'], string> = {
  daily: '定期確認',
  manual: '手動確認',
  disaster: '災害確認',
};

const getDateKey = (value: string) => value.slice(0, 10);

const formatSectionLabel = (dateKey: string, orderedDateKeys: string[]) => {
  if (dateKey === orderedDateKeys[0]) {
    return '今日';
  }

  if (dateKey === orderedDateKeys[1]) {
    return '昨日';
  }

  const date = new Date(`${dateKey}T00:00:00+09:00`);
  return new Intl.DateTimeFormat('ja-JP', {
    month: 'numeric',
    day: 'numeric',
  }).format(date);
};

const getPendingLabel = (record: SafetyRecord): string => {
  if (record.progressStatus === 'overdue') {
    return '未返信超過';
  }

  if (record.progressStatus === 'reminded') {
    return '再通知済み';
  }

  return '返信待ち';
};

export const RecordList = ({ records }: { records: SafetyRecord[] }) => {
  const orderedDateKeys = Array.from(new Set(records.map((record) => getDateKey(record.sentAt))));

  return (
    <div className="space-y-4">
      {orderedDateKeys.map((dateKey) => (
        <section key={dateKey}>
          <div className="mb-3 flex items-center gap-2 px-1">
            <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
              {formatSectionLabel(dateKey, orderedDateKeys)}
            </span>
          </div>

          <div className="space-y-3">
            {records
              .filter((record) => getDateKey(record.sentAt) === dateKey)
              .map((record) => (
                <div key={record.id} className="rounded-[28px] bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-base font-semibold text-slate-900">{record.memberName}</p>
                      <p className="mt-1 text-sm text-slate-500">{channelLabel[record.channel]}</p>
                    </div>
                    <StatusChip status={record.status} />
                  </div>

                  <div className="mt-4 grid gap-3 rounded-3xl bg-slate-50 p-4 text-sm text-slate-600">
                    <div className="flex items-center justify-between">
                      <span>送信時刻</span>
                      <span className="font-medium text-slate-900">{formatDateTime(record.sentAt)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>返信時刻</span>
                      <span className="font-medium text-slate-900">
                        {record.repliedAt ? formatDateTime(record.repliedAt) : getPendingLabel(record)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
};
