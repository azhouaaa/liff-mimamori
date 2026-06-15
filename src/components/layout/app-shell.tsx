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
    <header className="px-5 pb-5 pt-5">
      <div className="rounded-[32px] bg-white/80 px-5 py-5 shadow-soft backdrop-blur">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold tracking-wide text-brand-700">安心守り</p>
            <h1 className="mt-2 text-[30px] font-semibold tracking-tight text-slate-950">{title}</h1>
            {subtitle ? <p className="mt-2 max-w-[240px] text-sm leading-6 text-slate-500">{subtitle}</p> : null}
          </div>
          {headerAction}
        </div>
      </div>
    </header>

    <main className={cn('flex-1 px-5 pb-7', className)}>{children}</main>
    {withoutNav ? null : <BottomNav />}
  </div>
);
