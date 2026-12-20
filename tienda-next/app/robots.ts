import { MetadataRoute } from 'next';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.tecnothings.com';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/*',
          '/home',
          '/home/*',
          '/api',
          '/api/*',
          '/login',
          '/recuperar-password',
          '/auth',
          '/auth/*',
          '/cart',
          '/cart/*',
          '/order-confirmation',
          '/order-confirmation/*',
          '/settings',
          '/settings/*',
          '/product-detail',
          '/product-detail/*',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/*',
          '/home',
          '/home/*',
          '/api',
          '/api/*',
          '/login',
          '/recuperar-password',
          '/auth',
          '/auth/*',
          '/cart',
          '/cart/*',
          '/order-confirmation',
          '/order-confirmation/*',
          '/settings',
          '/settings/*',
          '/product-detail',
          '/product-detail/*',
        ],
        crawlDelay: 1, // Respetar el servidor, 1 segundo entre requests
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: [
          '/admin',
          '/admin/*',
          '/home',
          '/home/*',
          '/api',
          '/api/*',
          '/login',
          '/recuperar-password',
          '/auth',
          '/auth/*',
          '/cart',
          '/cart/*',
          '/order-confirmation',
          '/order-confirmation/*',
          '/settings',
          '/settings/*',
          '/product-detail',
          '/product-detail/*',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
