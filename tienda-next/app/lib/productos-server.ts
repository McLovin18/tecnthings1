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

/**
 * Versión server-side (firebase-admin) de obtenerProductoPorSlug().
 * Firestore no puede consultar el nombre normalizado, así que se
 * escanea la colección y se compara en memoria (igual que la versión cliente).
 */
export async function getProductoPorSlugServer(slug: string): Promise<any | null> {
  const snapshot = await db.collection(COLLECTION).get();
  const producto = snapshot.docs
    .map(normalizeProducto)
    .find((p) => p.nombre && generateProductSlug(p.nombre) === slug);
  return producto ? sanitize(producto) : null;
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
