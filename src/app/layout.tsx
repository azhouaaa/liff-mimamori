import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '安心守り',
  description: 'LINE Mini App で家族の安否確認を簡単に行うための見守りサービス。',
};

const RootLayout = ({ children }: Readonly<{ children: React.ReactNode }>) => (
  <html lang="ja">
    <body>{children}</body>
  </html>
);

export default RootLayout;
