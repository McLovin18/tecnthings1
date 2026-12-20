import "./globals.css";

import Footer from "./components/Footer";
import { cookies } from "next/headers";
import Navbar from "./components/Navbar";
import { UserProvider } from "./context/UserContext";
import { OnboardingProvider } from "./context/OnboardingContext";
import { ToastProvider } from "./context/ToastContext";
import LayoutContentClient from "./components/LayoutContentClient";
import { StructuredData } from "./components/StructuredData";
import type { Metadata, Viewport } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";
const SITE_NAME = "TecnoThings";

export const metadata: Metadata = {
  title: {
    default: "TecnoThings - Laptops Gamer Ecuador, PC Gaming y Tecnología",
    template: "%s | TecnoThings",
  },
  description:
    "Tienda online especializada en laptops gamer Ecuador, PC gaming, computadoras gaming y componentes de alta calidad. Envíos a Guayaquil, Quito y todo Ecuador. Tecnología para gamers con garantía oficial.",
  keywords: [
    "laptops gamer Ecuador",
    "PC gaming Ecuador",
    "computadoras gaming",
    "tecnología para gamers",
    "laptops gamer Guayaquil",
    "componentes PC",
    "tarjeta gráfica",
    "procesador",
    "SSD",
    "RAM",
    "periféricos gaming",
    "monitor gamer",
    "teclado mecánico",
    "mouse gamer",
    "auriculares gaming",
    "Tienda online Ecuador",
    "envíos Ecuador",
    "comprar PC gamer",
    "armar PC",
    "gaming Ecuador",
  ],
  creator: "TecnoThings",
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "16x16 32x32 48x48", type: "image/x-icon" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon.avif", sizes: "any", type: "image/avif" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  
  // Open Graph - Redes Sociales
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: "TecnoThings - Laptops Gamer Ecuador y PC Gaming",
    description:
      "Compra laptops gamer Ecuador, PC gaming y componentes de alta calidad. Envíos rápidos a Guayaquil, Quito y todo Ecuador. Tecnología para gamers con garantía oficial.",
    images: [
      {
        url: `${SITE_URL}/og-image.jpg`,
        width: 1200,
        height: 630,
        alt: "TecnoThings - Laptops Gamer Ecuador y PC Gaming",
        type: "image/jpeg",
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: "summary_large_image",
    site: "@tecnothings",
    creator: "@tecnothings",
    title: "TecnoThings - Laptops Gamer Ecuador y PC Gaming",
    description:
      "Compra laptops gamer Ecuador, PC gaming y componentes. Envíos a Guayaquil, Quito y todo Ecuador. Tecnología para gamers.",
    images: [`${SITE_URL}/twitter-image.jpg`],
  },

  // Canonícal URL
  alternates: {
    canonical: SITE_URL,
  },

  // Robots
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },

  // Verificación
  verification: {
    google: "tu-codigo-google-search-console", // Reemplazar con tu código
  },

  // Apple
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: SITE_NAME,
  },

  // Favicon - usar PNG pequeños para carga instantánea
  icons: [
    {
      rel: "icon",
      type: "image/png",
      sizes: "32x32",
      url: "/favicon-32x32.png",
    },
    {
      rel: "icon",
      type: "image/png",
      sizes: "16x16",
      url: "/favicon-16x16.png",
    },
  ],
};

// Viewport export - separate from metadata in Next.js 16
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <head>
        {/* Google Tag Manager - diferido */}
        <script
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              (function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
              new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
              j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
              'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','GTM-MZGK25MT');
            `,
          }}
        />
        {/* End Google Tag Manager */}

        {/* Google Analytics: GA4 se carga vía GTM. Solo definimos el shim
            de gtag para que los eventos del sitio (add_to_cart, purchase)
            lleguen al dataLayer que GTM procesa. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              window.gtag = function(){
                if (arguments[0] === 'event') {
                  var params = arguments[2] || {};
                  window.dataLayer.push(Object.assign({ event: arguments[1] }, params));
                } else {
                  window.dataLayer.push(arguments);
                }
              };
            `,
          }}
        />
        {/* Meta Pixel Code - diferido */}
        <script
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              !function(f,b,e,v,n,t,s)
              {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
              n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
              n.queue=[];t=b.createElement(e);t.async=!0;
              t.src=v;s=b.getElementsByTagName(e)[0];
              s.parentNode.insertBefore(t,s)}(window, document,'script',
              'https://connect.facebook.net/en_US/fbevents.js');
              fbq('init', '3738049819682314');
              fbq('track', 'PageView');
            `,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=3738049819682314&ev=PageView&noscript=1"
          />
        </noscript>
        {/* End Meta Pixel Code */}
        <link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />

        {/* Preconnect a dominios externos */}
        <link rel="preconnect" href="https://www.googletagmanager.com" />
        <link rel="preconnect" href="https://www.google-analytics.com" />
        <link rel="preconnect" href="https://connect.facebook.net" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />

        <StructuredData />
      </head>
      <body className="relative">
        {/* Google Tag Manager (noscript) */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-MZGK25MT"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        {/* End Google Tag Manager (noscript) */}
        <ToastProvider>
          <OnboardingProvider>
            <LayoutContentClient>{children}</LayoutContentClient>
          </OnboardingProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
