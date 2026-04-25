import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@financeos/core', '@financeos/db', '@financeos/ai', '@financeos/ui'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'logo.clearbit.com' },
    ],
  },
};

export default nextConfig;
