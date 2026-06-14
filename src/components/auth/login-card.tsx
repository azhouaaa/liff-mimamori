'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';

interface LoginCardProps {
  isLoading: boolean;
  onLogin: () => Promise<void> | void;
}

export const LoginCard = ({ isLoading, onLogin }: LoginCardProps) => (
  <section className="rounded-[32px] bg-white p-6 shadow-card">
    <div className="mx-auto flex h-40 w-40 items-center justify-center overflow-hidden rounded-full bg-brand-50">
      <Image
        src="https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=Japanese%20mobile%20app%20illustration%2C%20warm%20family%20safety%20check%2C%20mother%20and%20adult%20child%20smiling%2C%20soft%20green%20palette%2C%20clean%20vector%20style&image_size=square"
        alt="家族の見守りイメージ"
        width={160}
        height={160}
        className="h-full w-full object-cover"
      />
    </div>

    <h2 className="mt-6 text-center text-2xl font-semibold text-slate-900">
      LINE ですぐに始める見守り
    </h2>
    <p className="mt-3 text-center text-sm leading-6 text-slate-500">
      安否確認は LINE メッセージが中心です。ご家族は複雑な操作なしで「無事です」または「助けが必要です」を選ぶだけで返信できます。
    </p>
    <div className="mt-6">
      <Button fullWidth onClick={onLogin} disabled={isLoading}>
        {isLoading ? '準備中...' : 'LINE でログイン'}
      </Button>
    </div>
    <p className="mt-3 text-center text-xs leading-5 text-slate-400">
      `NEXT_PUBLIC_LIFF_ID` 未設定時はデモログインで動作を確認できます。
    </p>
  </section>
);
