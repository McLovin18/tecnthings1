import { permanentRedirect } from "next/navigation";

// Ruta legacy: las categorías usan URLs limpias por slug en /{slug}
// (manejado por app/[slug]). Esta ruta solo redirige a la URL canónica.
interface Props {
  params: Promise<{ slug: string[] }>;
  searchParams: Promise<{ minPrice?: string; maxPrice?: string }>;
}

export default async function ProductsByCategorySlugRedirect({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const canonical = slug.join("-");

  const qs = new URLSearchParams();
  if (sp.minPrice) qs.set("minPrice", sp.minPrice);
  if (sp.maxPrice) qs.set("maxPrice", sp.maxPrice);
  const query = qs.toString();

  permanentRedirect(`/${canonical}${query ? `?${query}` : ""}`);
}
