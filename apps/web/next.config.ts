import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: [
    '@nectar/ai-engine',
    '@nectar/design-tokens',
    '@nectar/kernel',
    '@nectar/sandbox',
    '@nectar/schema',
    '@nectar/visuals',
  ],
};

export default nextConfig;
