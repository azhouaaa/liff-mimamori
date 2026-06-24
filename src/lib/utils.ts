import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));

const isValidDate = (value: string): boolean => {
  if (!value) {
    return false;
  }

  return !Number.isNaN(new Date(value).getTime());
};

export const formatDateTime = (value: string): string =>
  isValidDate(value)
    ? new Intl.DateTimeFormat('ja-JP', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '-';

export const formatTimeOnly = (value: string): string =>
  isValidDate(value)
    ? new Intl.DateTimeFormat('ja-JP', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value))
    : '-';
