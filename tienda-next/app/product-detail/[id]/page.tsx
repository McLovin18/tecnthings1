import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  obtenerProductoPorId,
} from "../../lib/productos-db";
import {
  fetchProductosPorCategoria,
  fetchProductosPorSubcategoria,
  fetchProductosPorSubsubcategoria,
} from "../../lib/productos-api";
import ProductDetailClient from "../../home/product-detail/ProductDetailClient";
import { parseProductSlug } from "../../lib/slug";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

interface Props {
  params: Promise<{ id: string }>;
}

function stripHtml(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id: slugOrId } = await params;
  const { id } = parseProductSlug(slugOrId);
  const productId = id || slugOrId; // Fallback to old ID-only format
  
  const product = await obtenerProductoPorId(productId);

  if (!product) {
    return {
      title: "Producto no encontrado | TecnoThings",
      description: "El producto que buscas no existe o fue retirado.",
    };
  }

  const title = `${product.nombre} | TecnoThings`;
  const description = stripHtml(product.descripcion || `Compra ${product.nombre} en TecnoThings.`).slice(0, 160);
  const image = String(product.imagenes?.[0] || `${SITE_URL}/default-product-image.jpg`);
  const url = `${SITE_URL}/product-detail/${slugOrId}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: product.nombre }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
  };
}

export default async function PublicProductDetailPage({ params }: Props) {
  const { id: slugOrId } = await params;
  const { id } = parseProductSlug(slugOrId);
  const productId = id || slugOrId; // Fallback to old ID-only format
  
  const product = await obtenerProductoPorId(productId);

  if (!product) notFound();

  let related = [] as any[];

  if (product.subsubcategoria && product.subcategoria && product.categoria) {
    related = await fetchProductosPorSubsubcategoria(product.subsubcategoria, product.subcategoria, product.categoria, null, { incluirSinStock: false }, 12);
  }

  if ((!related || related.length === 0) && product.subcategoria && product.categoria) {
    related = await fetchProductosPorSubcategoria(product.subcategoria, product.categoria, null, { incluirSinStock: false }, 12);
  }

  if ((!related || related.length === 0) && product.categoria) {
    related = await fetchProductosPorCategoria(product.categoria, null, { incluirSinStock: false }, 12);
  }

  related = (related || []).filter((item) => item.id !== product.id);

  return <ProductDetailClient product={product} relatedProducts={related} />;
}