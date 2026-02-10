import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/lib/i18n/request.ts');

/** @type {import('next').NextConfig} */
const apiServerUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

const nextConfig = {
  allowedDevOrigins:
    process.env.ALLOWED_DEV_ORIGINS?.split(',')
      .map((o) => o.trim())
      .filter(Boolean) ?? [],
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiServerUrl.replace(/\/$/, '')}/:path*`,
      },
    ];
  },
};

export default withNextIntl(nextConfig);
