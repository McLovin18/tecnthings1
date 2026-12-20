import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import {
  getProductoPorSlugServer,
  getProductosPorCategoriaServer,
  getProductosPorSubcategoriaServer,
  getProductosPorSubsubcategoriaServer,
} from "../lib/productos-server";
import { getCategoriasServer, findCategoryBySlugServer } from "../lib/categorias-server";
import ProductDetailClient from "../home/product-detail/ProductDetailClient";
import CategoryPageClient from "./CategoryPageClient";
import { parseCategorySlugWithData, generateCategorySlug, createCategorySlug } from "../lib/slug";
import { ProductSchema } from "../components/ProductSchema";
import { BreadcrumbSchema } from "../components/BreadcrumbSchema";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://www.tecnothings.com";

// ISR para productos individuales: revalidar cada 30 minutos (menos crítico)
export const revalidate = 1800;

// Deduplica fetches entre generateMetadata y Page dentro del mismo request
const getProductoCached = cache(getProductoPorSlugServer);
const getCategoriasCached = cache(getCategoriasServer);

interface Props {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ minPrice?: string; maxPrice?: string }>;
}

function stripHtml(input: string) {
  return input.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  let decodedSlug = slug;
  try {
    decodedSlug = slug ? decodeURIComponent(slug) : slug;
  } catch (e) {
    decodedSlug = slug;
  }
  
  // Try to find product by slug first
  const product = await getProductoCached(decodedSlug);
  
  if (product) {
    const title = `${product.nombre} | TecnoThings`;
    const description = stripHtml(product.descripcion || `Compra ${product.nombre} en TecnoThings.`).slice(0, 160);
    const image = String(product.imagenes?.[0] || `${SITE_URL}/default-product-image.jpg`);
    const url = `${SITE_URL}/${slug}`;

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

  // It's a category - get category name for SEO
  const categorias = await getCategoriasCached();
  const { category, subcategory, subsubcategory } = parseCategorySlugWithData(slug, categorias);
  
  if (category) {
    let categoriaNombre = "";
    let subcategoriaNombre = "";
    let subsubcategoriaNombre = "";
    
    const categoryData = await findCategoryBySlugServer(category);
    if (categoryData) {
      categoriaNombre = categoryData.nombre;
      
      if (subcategory && categoryData.subcategorias) {
        const subData = categoryData.subcategorias.find((sub: any) => {
          const subSlug = generateCategorySlug(sub.nombre);
          return subSlug === subcategory;
        });
        if (subData) {
          subcategoriaNombre = subData.nombre;
          
          if (subsubcategory && subData.subcategorias) {
            const subsubData = subData.subcategorias.find((subsub: any) => {
              const subsubSlug = generateCategorySlug(subsub.nombre);
              return subsubSlug === subsubcategory;
            });
            if (subsubData) {
              subsubcategoriaNombre = subsubData.nombre;
            }
          }
        }
      }
    }
    
    // Fallback: use slug parts if names not found
    const finalCategoriaNombre = categoriaNombre || category;
    const finalSubcategoriaNombre = subcategoriaNombre || subcategory;
    const finalSubsubcategoriaNombre = subsubcategoriaNombre || subsubcategory;
    
    const categoryName = finalSubsubcategoriaNombre || finalSubcategoriaNombre || finalCategoriaNombre;
    
    // Build title with proper formatting
    const title = categoryName ? `${categoryName} | TecnoThings` : "TecnoThings";
    const description = categoryName 
      ? `Explora nuestra selección de ${categoryName} en TecnoThings.`
      : "Explora nuestros productos en TecnoThings.";
    
    return {
      title,
      description,
      alternates: { canonical: `${SITE_URL}/${slug}` },
      openGraph: {
        type: "website",
        url: `${SITE_URL}/${slug}`,
        title,
        description,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
      robots: { index: true, follow: true },
    };
  }

  // Default metadata
  return {
    title: "TecnoThings",
    description: "Explora nuestros productos.",
  };
}

export default async function Page({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  let decodedSlug = slug;
  try {
    decodedSlug = slug ? decodeURIComponent(slug) : slug;
  } catch (e) {
    decodedSlug = slug;
  }

  // Si el slug está vacío o es undefined, retornar 404 (la ruta raíz es manejada por /page.tsx)
  if (!decodedSlug || decodedSlug === "" || decodedSlug === undefined) {
    notFound();
  }

  // Try to find product by slug first
  const product = await getProductoCached(decodedSlug);
  
  if (product) {
    // It's a product - show product detail
    let related = [] as any[];

    if (product.subsubcategoria && product.subcategoria && product.categoria) {
      related = await getProductosPorSubsubcategoriaServer(product.subsubcategoria, product.subcategoria, product.categoria, null, false);
    }

    if ((!related || related.length === 0) && product.subcategoria && product.categoria) {
      related = await getProductosPorSubcategoriaServer(product.subcategoria, product.categoria, null, false);
    }

    if ((!related || related.length === 0) && product.categoria) {
      related = await getProductosPorCategoriaServer(product.categoria, null, false);
    }

    related = (related || []).filter((item) => item.id !== product.id);

    const plainProduct = product;
    const plainRelated = related;

    // Generate product slug for URL
    const productSlug = product.nombre
      ?.toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "") || slug;

    // Breadcrumb items — URLs limpias por slug de categoría
    const breadcrumbItems = [
      { name: "Inicio", url: SITE_URL },
      { name: "Productos", url: `${SITE_URL}/productos` },
    ];

    // Resolver IDs de categoría -> nombres -> slugs canónicos
    const categorias = await getCategoriasCached();
    let catData: any = null;
    let subData: any = null;
    if (product.categoria) {
      catData = categorias.find((c: any) => c.id === product.categoria);
      if (catData && product.subcategoria) {
        subData = (catData.subcategorias || []).find((s: any) => s.id === product.subcategoria);
      }
    }

    if (catData?.nombre) {
      const catSlug = generateCategorySlug(catData.nombre);
      breadcrumbItems.push({
        name: catData.nombre,
        url: `${SITE_URL}/${catSlug}`,
      });

      if (subData?.nombre) {
        breadcrumbItems.push({
          name: subData.nombre,
          url: `${SITE_URL}/${createCategorySlug(catData.nombre, subData.nombre)}`,
        });
      }
    }

    breadcrumbItems.push({
      name: product.nombre || "Producto",
      url: `${SITE_URL}/${productSlug}`,
    });

    return (
      <>
        <ProductSchema product={plainProduct} />
        <BreadcrumbSchema items={breadcrumbItems} />
        <ProductDetailClient product={plainProduct} relatedProducts={plainRelated} />
      </>
    );
  }
  
  // It's a category slug - resolve IDs and render category page
  const categorias = await getCategoriasCached();
  const { category, subcategory, subsubcategory } = parseCategorySlugWithData(decodedSlug, categorias);
  
  if (category) {
    let categoriaId = "";
    let subcategoriaId = "";
    let subsubcategoriaId = "";
    let categoriaNombre = "";
    let subcategoriaNombre = "";
    let subsubcategoriaNombre = "";
    
    const categoryData = await findCategoryBySlugServer(category);
    if (categoryData) {
      categoriaId = categoryData.id;
      categoriaNombre = categoryData.nombre;
      
      if (subcategory && categoryData.subcategorias) {
        const subData = categoryData.subcategorias.find((sub: any) => {
          const subSlug = generateCategorySlug(sub.nombre);
          return subSlug === subcategory;
        });
        if (subData) {
          subcategoriaId = subData.id;
          subcategoriaNombre = subData.nombre;
          
          if (subsubcategory && subData.subcategorias) {
            const subsubData = subData.subcategorias.find((subsub: any) => {
              const subsubSlug = generateCategorySlug(subsub.nombre);
              return subsubSlug === subsubcategory;
            });
            if (subsubData) {
              subsubcategoriaId = subsubData.id;
              subsubcategoriaNombre = subsubData.nombre;
            }
          }
        }
      }
    }
    
    // Fetch products for this category
    let productos: any[] = [];
    if (subsubcategoriaId && subcategoriaId && categoriaId) {
      productos = await getProductosPorSubsubcategoriaServer(subsubcategoriaId, subcategoriaId, categoriaId);
    } else if (subcategoriaId && categoriaId) {
      productos = await getProductosPorSubcategoriaServer(subcategoriaId, categoriaId);
    } else if (categoriaId) {
      productos = await getProductosPorCategoriaServer(categoriaId);
    }
    
    const plainProductos = productos;

    // Generate breadcrumb items for category
    const breadcrumbItems = [
      { name: "Inicio", url: SITE_URL },
      { name: "Productos", url: `${SITE_URL}/productos` },
    ];

    if (categoriaNombre) {
      breadcrumbItems.push({
        name: categoriaNombre,
        url: `${SITE_URL}/${slug.split('/')[0]}`,
      });
    }

    if (subcategoriaNombre) {
      breadcrumbItems.push({
        name: subcategoriaNombre,
        url: `${SITE_URL}/${slug.split('/').slice(0, 2).join('/')}`,
      });
    }

    if (subsubcategoriaNombre) {
      breadcrumbItems.push({
        name: subsubcategoriaNombre,
        url: `${SITE_URL}/${slug}`,
      });
    }

    return (
      <>
        <BreadcrumbSchema items={breadcrumbItems} />
        <CategoryPageClient
          productos={plainProductos}
          categoriaId={categoriaId}
          subcategoriaId={subcategoriaId}
          subsubcategoriaId={subsubcategoriaId}
          slug={slug}
          categoriaNombre={categoriaNombre}
          subcategoriaNombre={subcategoriaNombre}
          subsubcategoriaNombre={subsubcategoriaNombre}
          initialMinPrice={sp.minPrice}
          initialMaxPrice={sp.maxPrice}
        />
      </>
    );
  }
  
  // If neither product nor category, 404
  notFound();
}
