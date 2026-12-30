import type { Metadata } from "next";
import { headers } from "next/headers";
import { getProductosServer } from "../lib/productos-server";
import ProductsPageClient from "../components/ProductsPageClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

// ISR: Revalidar cada 20 minutos para productos (cambios de stock/precio)
export const revalidate = 1200;

export const metadata: Metadata = {
  title: "Todos los Productos - Laptops Gamer, PC y Componentes | TecnoThings",
  description:
    "Explora todo el catálogo de TecnoThings: laptops gamer, PC gaming, computadoras, tarjetas gráficas, procesadores, SSD, RAM y periféricos. Envíos a Guayaquil, Quito y todo Ecuador.",
  alternates: { canonical: `${SITE_URL}/productos` },
  openGraph: {
    type: "website",
    url: `${SITE_URL}/productos`,
    title: "Todos los Productos - Laptops Gamer, PC y Componentes | TecnoThings",
    description:
      "Explora todo el catálogo de TecnoThings: laptops gamer, PC gaming, computadoras y componentes.",
  },
  robots: { index: true, follow: true },
};

// Detectar si es un bot de búsqueda (Googlebot, Bingbot, etc.)
function isSearchBot(userAgent: string): boolean {
  const botPatterns = [
    /googlebot/i,
    /bingbot/i,
    /slurp/i,
    /duckduckbot/i,
    /baiduspider/i,
    /yandexbot/i,
  ];
  return botPatterns.some((pattern) => pattern.test(userAgent));
}

export default async function ProductsPage() {
  const headersList = await headers();
  const userAgent = headersList.get("user-agent") || "";

  // Si es un bot de búsqueda, cargar todos los productos para SEO
  // Si es usuario normal, limitar a 100 para reducir consumo
  const isBot = isSearchBot(userAgent);
  const limit = isBot ? 1000 : 100; // Bots: 1000, Usuarios: 100

  const productos = await getProductosServer(false, limit);

  return <ProductsPageClient initialProductos={productos} />;
}
