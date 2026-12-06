import type { MetadataRoute } from 'next';

const base = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://level-up-networking.vercel.app'
).replace(/\/$/, '');

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard',
          '/dashboard/',
          '/account',
          '/api/',
          '/auth/',
          '/reset-password',
          '/forgot-password',
          '/recherche',
          '/verifier/',
          '/certificats/',
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
