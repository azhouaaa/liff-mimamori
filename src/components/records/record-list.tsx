import { StatusChip } from '@/components/home/status-chip';
import { formatDateTime } from '@/lib/utils';
import type { SafetyRecord } from '@/types/domain';

const channelLabel: Record<SafetyRecord['channel'], string> = {
  daily: '定期確認',
  manual: '手動確認',
  disaster: '災害確認',
};

export const RecordList = ({ records }: { records: SafetyRecord[] }) => (
  <div className="space-y-3">
    {records.map((record) => (
      <div key={record.id} className="rounded-panel bg-white p-5 shadow-card">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-base font-semibold text-slate-900">{record.memberName}</p>
            <p className="mt-1 text-sm text-slate-500">{channelLabel[record.channel]}</p>
          </div>
          <StatusChip status={record.status} />
        </div>
        <div className="mt-4 grid gap-2 text-sm text-slate-600">
          <div className="flex items-center justify-between">
            <span>送信</span>
            <span className="font-medium text-slate-900">{formatDateTime(record.sentAt)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>返信</span>
            <span className="font-medium text-slate-900">
              {record.repliedAt ? formatDateTime(record.repliedAt) : '未返信'}
            </span>
          </div>
        </div>
      </div>
    ))}
  </div>
);
