import Link from 'next/link';
import { StatusChip } from '@/components/home/status-chip';
import { Avatar } from '@/components/ui/avatar';
import { formatDateTime, formatTimeOnly } from '@/lib/utils';
import type { FamilyMember } from '@/types/domain';

export const FamilyStatusCard = ({ member }: { member: FamilyMember }) => (
  <Link
    href={`/family/${member.id}`}
    className="block rounded-[28px] bg-white p-4 shadow-card transition hover:-translate-y-0.5"
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <Avatar name={member.name} size="sm" />
        <div className="min-w-0">
          <p className="text-lg font-semibold text-slate-900">{member.name}</p>
          <p className="mt-1 text-sm text-slate-500">{member.relationship}</p>
          <p className="mt-1 truncate text-sm text-slate-400">
            {member.prefecture}
            {' ・ '}
            {member.city}
          </p>
        </div>
      </div>
      <StatusChip status={member.status} />
    </div>

    <div className="mt-4 grid gap-2 rounded-3xl bg-slate-50 p-4 text-sm text-slate-600">
      <div className="flex items-center justify-between">
        <span>最終確認</span>
        <span className="font-medium text-slate-900">{formatDateTime(member.lastConfirmedAt)}</span>
      </div>
      <div className="flex items-center justify-between">
        <span>次回送信</span>
        <span className="font-medium text-slate-900">{formatTimeOnly(member.nextCheckAt)}</span>
      </div>
      <div className="flex items-center justify-between">
        <span>未返信リマインド</span>
        <span className="font-medium text-slate-900">{member.reminderDelayMinutes} 分後</span>
      </div>
    </div>
    <p className="mt-3 text-sm leading-6 text-slate-500">{member.note}</p>
  </Link>
);
