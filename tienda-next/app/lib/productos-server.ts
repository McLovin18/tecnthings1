import { db } from "./firebase-admin";
import { sanitize } from "./serialize";
import { generateProductSlug } from "./slug";

const COLLECTION = "productos";

function normalizeProducto(doc: FirebaseFirestore.DocumentSnapshot): any {
  const data = doc.data() || {};
  const producto: any = { id: doc.id, ...data };

  if (!producto.createdAt) {
    if (data.fechaCreacion && typeof data.fechaCreacion?.toMillis === "function") {
      producto.createdAt = data.fechaCreacion.toMillis();
    } else if (typeof data.fechaCreacion === "number") {
      producto.createdAt = data.fechaCreacion;
    } else {
      producto.createdAt = 0;
    }
  }

  return producto;
}

function filtrarStock(productos: any[], incluirSinStock = false) {
  if (incluirSinStock) return productos;
  return productos.filter((p) => typeof p.stock !== "number" || p.stock > 0);
}

/**
 * Versión server-side (firebase-admin) de obtenerProductos().
 * @param maxResults - Límite máximo de productos a retornar (default: 50)
 */
export async function getProductosServer(incluirSinStock = false, maxResults = 50): Promise<any[]> {
  const snapshot = await db.collection(COLLECTION).limit(maxResults).get();
  const productos = filtrarStock(snapshot.docs.map(normalizeProducto), incluirSinStock);
  return sanitize(productos);
}

/**
 * Versión server-side (firebase-admin) de obtenerProductoPorId().
 */
export async function getProductoPorIdServer(id: string): Promise<any | null> {
  const doc = await db.collection(COLLECTION).doc(id).get();
  if (!doc.exists) return null;
  return sanitize(normalizeProducto(doc));
}

// Cache en memoria del mapa slug -> id para evitar escanear toda la colección
// en cada lookup de producto por slug. Se refresca cada 5 minutos por instancia.
const SLUG_CACHE_TTL_MS = 5 * 60 * 1000;
let slugIdCache: { map: Map<string, string>; expiresAt: number } | null = null;

async function getSlugIdMap(): Promise<Map<string, string>> {
  const now = Date.now();
  if (slugIdCache && slugIdCache.expiresAt > now) return slugIdCache.map;

  const snapshot = await db.collection(COLLECTION).select("nombre").get();
  const map = new Map<string, string>();
  for (const doc of snapshot.docs) {
    const nombre = doc.data()?.nombre;
    if (!nombre) continue;
    const slug = generateProductSlug(nombre);
    if (slug && !map.has(slug)) map.set(slug, doc.id);
  }
  slugIdCache = { map, expiresAt: now + SLUG_CACHE_TTL_MS };
  return map;
}

/**
 * Versión server-side (firebase-admin) de obtenerProductoPorSlug().
 * 1) Intenta el campo `slug` indexado (1 lectura, disponible tras backfill).
 * 2) Fallback: mapa slug->id cacheado + fetch por id (~666 lecturas cada 5 min
 *    por instancia en vez de por request).
 */
export async function getProductoPorSlugServer(slug: string): Promise<any | null> {
  const bySlug = await db
    .collection(COLLECTION)
    .where("slug", "==", slug)
    .limit(1)
    .get();
  if (!bySlug.empty) {
    return sanitize(normalizeProducto(bySlug.docs[0]));
  }

  const map = await getSlugIdMap();
  const id = map.get(slug);
  if (!id) return null;

  const doc = await db.collection(COLLECTION).doc(id).get();
  if (!doc.exists) return null;
  return sanitize(normalizeProducto(doc));
}

/**
 * Productos destacados con query indexada (where + limit).
 * Antes la API traía N docs cualesquiera y filtraba en memoria,
 * lo que podía devolver resultados vacíos/incompletos.
 */
export async function getProductosDestacadosServer(
  incluirSinStock = false,
  maxResults = 12
): Promise<any[]> {
  const snapshot = await db
    .collection(COLLECTION)
    .where("destacado", "==", true)
    .limit(maxResults)
    .get();
  const productos = filtrarStock(snapshot.docs.map(normalizeProducto), incluirSinStock);
  return sanitize(productos);
}

export async function getProductosPorCategoriaServer(
  categoria: string,
  excludeId: string | null = null,
  incluirSinStock = false,
  maxResults = 50
): Promise<any[]> {
  const snapshot = await db
    .collection(COLLECTION)
    .where("categoria", "==", categoria)
    .limit(maxResults)
    .get();
  let productos = filtrarStock(snapshot.docs.map(normalizeProducto), incluirSinStock);
  if (excludeId) productos = productos.filter((p) => p.id !== excludeId);
  return sanitize(productos);
}

export async function getProductosPorSubcategoriaServer(
  subcategoria: string,
  categoria: string,
  excludeId: string | null = null,
  incluirSinStock = false,
  maxResults = 50
): Promise<any[]> {
  const snapshot = await db
    .collection(COLLECTION)
    .where("subcategoria", "==", subcategoria)
    .where("categoria", "==", categoria)
    .limit(maxResults)
    .get();
  let productos = filtrarStock(snapshot.docs.map(normalizeProducto), incluirSinStock);
  if (excludeId) productos = productos.filter((p) => p.id !== excludeId);
  return sanitize(productos);
}

export async function getProductosPorSubsubcategoriaServer(
  subsubcategoria: string,
  subcategoria: string,
  categoria: string,
  excludeId: string | null = null,
  incluirSinStock = false,
  maxResults = 50
): Promise<any[]> {
  const snapshot = await db
    .collection(COLLECTION)
    .where("subsubcategoria", "==", subsubcategoria)
    .where("subcategoria", "==", subcategoria)
    .where("categoria", "==", categoria)
    .limit(maxResults)
    .get();
  let productos = filtrarStock(snapshot.docs.map(normalizeProducto), incluirSinStock);
  if (excludeId) productos = productos.filter((p) => p.id !== excludeId);
  return sanitize(productos);
}
