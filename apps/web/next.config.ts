import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@financeos/core', '@financeos/db', '@financeos/ai', '@financeos/ui'],
};

export default nextConfig;
