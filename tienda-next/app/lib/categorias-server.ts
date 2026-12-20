import { db } from "./firebase-admin";
import { sanitize } from "./serialize";
import { generateCategorySlug } from "./slug";

const COLLECTION = "categorias";

// Cache en memoria (por instancia) — igual que categorias-db.ts
let categoriasCache: any[] | null = null;
let categoriasCacheTime = 0;
const CACHE_TTL = 5 * 60 * 1000;

function sortCategoriasByOrder(categorias: any[]): any[] {
  return categorias
    .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999))
    .map((cat) => ({
      ...cat,
      subcategorias: cat.subcategorias
        ? sortCategoriasByOrder(cat.subcategorias)
        : undefined,
    }));
}

export async function getCategoriasServer(): Promise<any[]> {
  const now = Date.now();
  if (categoriasCache && now - categoriasCacheTime < CACHE_TTL) {
    return categoriasCache;
  }

  const snapshot = await db.collection(COLLECTION).get();
  const categorias = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  categoriasCache = sanitize(sortCategoriasByOrder(categorias));
  categoriasCacheTime = now;
  return categoriasCache;
}

export async function findCategoryBySlugServer(slug: string): Promise<any | null> {
  const categorias = await getCategoriasServer();
  return (
    categorias.find((cat) => generateCategorySlug(cat.nombre) === slug) || null
  );
}
