import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "imagedelivery.net",
      },
      {
        protocol: "https",
        hostname: "*.firebase.google.com",
      },
      {
        protocol: "https",
        hostname: "firebasestorage.googleapis.com",
      },
      {
        protocol: "https",
        hostname: "guayaquil.gob.ec",
      },
      {
        protocol: "https",
        hostname: "*.gob.ec",
      },
      {
        protocol: "https",
        hostname: "*.expreso.ec",
      },

      {
        protocol: "https",
        hostname: "*.partner-it.ec",
      },
      {
        protocol: "https",
        hostname: "partner-it.ec",
      },
     ],
    formats: ["image/webp", "image/avif"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 365, // 1 año para assets versionados
  },
  
  // Headers SEO y seguridad
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-XSS-Protection",
            value: "1; mode=block",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "geolocation=(), microphone=(), camera=()",
          },
          // Cache headers para páginas HTML (ISR)
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      // Cache más agresivo para assets estáticos
      {
        source: "/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Cache para imágenes
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, must-revalidate",
          },
        ],
      },
      // Cache para assets de Next.js (JS, CSS)
      {
        source: "/_next/static/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // Cache para fuentes
      {
        source: "/fonts/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // No cache para APIs
      {
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, must-revalidate",
          },
        ],
      },
      // Cache moderado para páginas públicas
      {
        source: "/productos",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=1200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/products-by-category/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=1200, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/blogs/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },

  // Redireccionamientos SEO
  async redirects() {
    return [
      // Redirigir URLs antiguas de productos a nuevas URLs SEO-friendly
      {
        source: "/product-detail/:slug",
        destination: "/:slug",
        permanent: true,
      },
      {
        source: "/home/product-detail/:slug",
        destination: "/:slug",
        permanent: true,
      },
      // Redirigir URLs antiguas de categorías a nuevas URLs SEO-friendly
      {
        source: "/products-by-category/:slug",
        destination: "/:slug",
        permanent: true,
      },
      {
        source: "/home/products-by-category/:slug",
        destination: "/:slug",
        permanent: true,
      },
      // Redirigir tienda a productos
      {
        source: "/tienda",
        destination: "/productos",
        permanent: true,
      },
      // Redirigir rutas duplicadas de /home a públicas (para SEO)
      // Nota: Estas rutas /home/* siguen funcionando para usuarios autenticados
      // pero redirigimos las versiones públicas para evitar duplicación
      {
        source: "/home/productos",
        destination: "/productos",
        permanent: true,
      },
      {
        source: "/home/blogs",
        destination: "/blogs",
        permanent: true,
      },
    ];
  },

  // Rewrites para mejorar URLs
  async rewrites() {
    // No forced rewrite for /sitemap.xml — use app/sitemap.ts or public/sitemap.xml
    return { beforeFiles: [] };
  },

};


export default nextConfig;