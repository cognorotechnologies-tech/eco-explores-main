import { validateEnv } from './lib/env-check.mjs';

// Run environment variable validation at build time
validateEnv();

// Determine which analytics services are configured
const gtmId = process.env.NEXT_PUBLIC_GTM_ID || '';
const gaId = process.env.NEXT_PUBLIC_GA_ID || '';
const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || '';
const hasGtm = gtmId.trim().length > 0;
const hasGa = gaId.trim().length > 0;
const hasGoogleAnalytics = hasGtm || hasGa;
const hasPlausible = plausibleDomain.trim().length > 0;

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'images.pexels.com' },
      { protocol: 'https', hostname: '**.supabase.co' },
      { protocol: 'https', hostname: 'vdkxqvpwtclkgzpnmigb.supabase.co' },
    ],
  },

  async headers() {
    // Build CSP directives conditionally based on configured services
    const scriptSrc = [
      "'self'",
      "'unsafe-inline'",
      "'unsafe-eval'",
      'https://app.cal.com',
      ...(hasGoogleAnalytics ? ['https://www.googletagmanager.com'] : []),
      ...(hasPlausible ? ['https://plausible.io'] : []),
    ].join(' ');

    const connectSrc = [
      "'self'",
      'https://*.supabase.co',
      'wss://*.supabase.co',
      'https://app.cal.com',
      ...(hasGoogleAnalytics ? ['https://www.google-analytics.com', 'https://www.googletagmanager.com', 'https://analytics.google.com'] : []),
      ...(hasPlausible ? ['https://plausible.io'] : []),
    ].join(' ');

    const imgSrc = [
      "'self'",
      'data:',
      'https://*.supabase.co',
      'https://images.unsplash.com',
      'https://images.pexels.com',
      ...(hasGoogleAnalytics ? ['https://www.google-analytics.com', 'https://www.googletagmanager.com'] : []),
    ].join(' ');

    const frameSrc = [
      "'self'",
      'https://app.cal.com',
      'https://www.google.com',
    ].join(' ');

    const cspValue = [
      "default-src 'self'",
      `script-src ${scriptSrc}`,
      "style-src 'self' 'unsafe-inline'",
      `img-src ${imgSrc}`,
      "font-src 'self'",
      `connect-src ${connectSrc}`,
      `frame-src ${frameSrc}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; ');

    // Security headers applied to all routes
    const securityHeaders = [
      {
        key: 'Content-Security-Policy',
        value: cspValue,
      },
      {
        key: 'X-Frame-Options',
        value: 'DENY',
      },
      {
        key: 'Strict-Transport-Security',
        value: 'max-age=63072000; includeSubDomains; preload',
      },
      {
        key: 'X-Content-Type-Options',
        value: 'nosniff',
      },
      {
        key: 'Referrer-Policy',
        value: 'strict-origin-when-cross-origin',
      },
      {
        key: 'Permissions-Policy',
        value: 'camera=(), microphone=(), geolocation=()',
      },
    ];

    return [
      // Security headers on all routes
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      // Cache headers for static assets (immutable, long-lived)
      {
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Cache headers for ISR public pages (exclude /admin and /api)
      {
        source: '/((?!admin|api|_next).*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=60, stale-while-revalidate=120',
          },
          {
            key: 'CDN-Cache-Control',
            value: 'max-age=60',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
