'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClassMap: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'h-11 w-11 text-sm',
  md: 'h-14 w-14 text-base',
  lg: 'h-16 w-16 text-lg',
};

const imageSizeMap: Record<NonNullable<AvatarProps['size']>, number> = {
  sm: 44,
  md: 56,
  lg: 64,
};

export const Avatar = ({ className, name, size = 'md', src }: AvatarProps) => {
  const [hasError, setHasError] = useState(false);

  const initial = useMemo(() => {
    const trimmed = name.trim();
    return trimmed.slice(0, 1) || '家';
  }, [name]);

  if (!src || hasError) {
    return (
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700',
          sizeClassMap[size],
          className,
        )}
      >
        {initial}
      </div>
    );
  }

  return (
    <div className={cn('relative shrink-0 overflow-hidden rounded-full', sizeClassMap[size], className)}>
      <Image
        src={src}
        alt={name}
        width={imageSizeMap[size]}
        height={imageSizeMap[size]}
        className="h-full w-full object-cover"
        onError={() => setHasError(true)}
      />
    </div>
  );
};
