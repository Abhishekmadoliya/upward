import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    '@fitpro/constants',
    '@fitpro/shared-types',
    '@fitpro/validation',
    '@fitpro/api-client',
    '@fitpro/site-templates',
  ],
};

export default nextConfig;
