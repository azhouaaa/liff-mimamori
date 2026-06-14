import { cn } from '@/lib/utils';
import type { SafetyStatus } from '@/types/domain';

const labels: Record<SafetyStatus, string> = {
  safe: '確認済み',
  pending: '未確認',
  help: '要支援',
};

const classes: Record<SafetyStatus, string> = {
  safe: 'bg-brand-50 text-brand-700',
  pending: 'bg-amber-50 text-amber-700',
  help: 'bg-orange-50 text-orange-700',
};

export const StatusChip = ({ status }: { status: SafetyStatus }) => (
  <span
    className={cn(
      'inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide',
      classes[status],
    )}
  >
    {labels[status]}
  </span>
);
