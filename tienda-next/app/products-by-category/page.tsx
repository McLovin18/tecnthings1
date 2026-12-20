import { permanentRedirect } from "next/navigation";
import { getCategoriasServer } from "../lib/categorias-server";
import { createCategorySlug, generateCategorySlug } from "../lib/slug";

// Las categorías usan URLs limpias por slug en /{slug} (manejado por app/[slug]).
// Esta ruta solo redirige URLs legacy con query params a la URL canónica.
export const revalidate = 1200;

interface Props {
  searchParams: Promise<{
    cat?: string;
    category?: string;
    subcat?: string;
    subcategory?: string;
    sub?: string;
    subsubcat?: string;
    subsubcategory?: string;
    subsub?: string;
    minPrice?: string;
    maxPrice?: string;
  }>;
}

function findById(tree: any[], id: string): { cat?: any; sub?: any; subsub?: any } {
  for (const cat of tree) {
    if (cat.id === id) return { cat };
    for (const sub of cat.subcategorias || []) {
      if (sub.id === id) return { cat, sub };
      for (const subsub of sub.subcategorias || []) {
        if (subsub.id === id) return { cat, sub, subsub };
      }
    }
  }
  return {};
}

export default async function ProductsByCategoryPage({ searchParams }: Props) {
  const params = await searchParams;
  const categoriaId = (params.cat || params.category || "").trim();
  const subcategoriaId = (params.subcat || params.subcategory || params.sub || "").trim();
  const subsubcategoriaId = (params.subsubcat || params.subsubcategory || params.subsub || "").trim();

  // Sin filtros de categoría: la página index es duplicado de /productos
  if (!categoriaId) {
    permanentRedirect("/productos");
  }

  // Resolver IDs -> nombres -> slug canónico
  const categorias = await getCategoriasServer();

  const byCat = findById(categorias, categoriaId);
  if (!byCat.cat?.nombre) {
    permanentRedirect("/productos");
  }

  let slug = generateCategorySlug(byCat.cat.nombre);

  if (subcategoriaId) {
    const sub = (byCat.cat.subcategorias || []).find((s: any) => s.id === subcategoriaId);
    if (sub?.nombre) {
      slug = createCategorySlug(byCat.cat.nombre, sub.nombre);

      if (subsubcategoriaId) {
        const subsub = (sub.subcategorias || []).find((ss: any) => ss.id === subsubcategoriaId);
        if (subsub?.nombre) {
          slug = createCategorySlug(byCat.cat.nombre, sub.nombre, subsub.nombre);
        }
      }
    }
  }

  // Preservar filtros de precio en la URL destino
  const qs = new URLSearchParams();
  if (params.minPrice) qs.set("minPrice", params.minPrice);
  if (params.maxPrice) qs.set("maxPrice", params.maxPrice);
  const query = qs.toString();

  permanentRedirect(`/${slug}${query ? `?${query}` : ""}`);
}
