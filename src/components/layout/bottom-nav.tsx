'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/', label: 'ホーム', icon: '⌂' },
  { href: '/records', label: '記録', icon: '▤' },
  { href: '/settings', label: '設定', icon: '◌' },
];

export const BottomNav = () => {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-20 mx-auto flex w-full max-w-md gap-2 border-t border-slate-200 bg-white/95 px-4 pb-5 pt-3 backdrop-blur">
      {items.map((item) => {
        const isActive =
          item.href === '/' ? pathname === item.href : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              'flex flex-1 flex-col items-center justify-center rounded-[22px] px-3 py-2.5 text-center transition',
              isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50',
            )}
          >
            <span className="text-base leading-none">{item.icon}</span>
            <span className="mt-1 text-xs font-semibold">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
};
