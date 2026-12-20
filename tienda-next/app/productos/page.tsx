import type { Metadata } from "next";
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

export default async function ProductsPage() {
  // Fetch todos los productos en el servidor (firebase-admin) para SSR
  const productos = await getProductosServer();

  return <ProductsPageClient initialProductos={productos} />;
}
