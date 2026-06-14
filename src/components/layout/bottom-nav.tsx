'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

const items = [
  { href: '/', label: 'ホーム' },
  { href: '/records', label: '記録' },
  { href: '/settings', label: '設定' },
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
              'flex-1 rounded-2xl px-3 py-3 text-center text-sm font-medium transition',
              isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-500 hover:bg-slate-50',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
};
