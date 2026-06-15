import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
      {
        protocol: 'https',
        hostname: 'coresg-normal.trae.ai',
      },
      {
        protocol: 'https',
        hostname: '**.line-scdn.net',
      },
    ],
  },
};

export default nextConfig;
