import type { ReactNode } from 'react';

interface SettingRowProps {
  title: string;
  description: string;
  trailing?: ReactNode;
}

export const SettingRow = ({ description, title, trailing }: SettingRowProps) => (
  <div className="flex items-center justify-between gap-4 rounded-[24px] bg-white px-4 py-4 shadow-card">
    <div className="min-w-0">
      <p className="text-base font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
    </div>
    <div className="shrink-0">{trailing}</div>
  </div>
);
