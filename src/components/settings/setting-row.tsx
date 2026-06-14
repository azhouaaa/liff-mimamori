import type { ReactNode } from 'react';

interface SettingRowProps {
  title: string;
  description: string;
  trailing?: ReactNode;
}

export const SettingRow = ({ description, title, trailing }: SettingRowProps) => (
  <div className="flex items-center justify-between gap-4 rounded-3xl bg-white p-5 shadow-card">
    <div>
      <p className="text-base font-semibold text-slate-900">{title}</p>
      <p className="mt-1 text-sm leading-6 text-slate-500">{description}</p>
    </div>
    {trailing}
  </div>
);
