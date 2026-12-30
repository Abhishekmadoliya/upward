import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@fitpro/constants',
    '@fitpro/shared-types',
    '@fitpro/site-templates',
  ],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
