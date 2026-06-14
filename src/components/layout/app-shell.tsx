import type { PropsWithChildren, ReactNode } from 'react';
import { BottomNav } from '@/components/layout/bottom-nav';
import { cn } from '@/lib/utils';

interface AppShellProps extends PropsWithChildren {
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  withoutNav?: boolean;
  className?: string;
}

export const AppShell = ({
  children,
  className,
  headerAction,
  subtitle,
  title,
  withoutNav = false,
}: AppShellProps) => (
  <div className="mx-auto flex min-h-screen w-full max-w-md flex-col bg-soft">
    <header className="px-5 pb-4 pt-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-brand-700">安心守り</p>
          <h1 className="mt-2 text-[28px] font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          {subtitle ? <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p> : null}
        </div>
        {headerAction}
      </div>
    </header>

    <main className={cn('flex-1 px-5 pb-6', className)}>{children}</main>
    {withoutNav ? null : <BottomNav />}
  </div>
);
