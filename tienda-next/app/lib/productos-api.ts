/**
 * Cliente API para productos
 * Usa API routes en lugar de Firebase directo para mejor seguridad y rate limiting
 */

export interface Producto {
  id: string;
  nombre?: string;
  descripcion?: string;
  precio?: number;
  descuento?: number;
  stock?: number;
  categoria?: string;
  subcategoria?: string;
  subsubcategoria?: string;
  marca?: string;
  bodegaId?: string;
  destacado?: boolean;
  createdAt?: number | Date;
  fechaCreacion?: any;
  imagen?: string;
  [key: string]: any;
}

const API_BASE = "/api/products";

/**
 * Obtener todos los productos
 */
export async function fetchProductos(
  opts: { incluirSinStock?: boolean } = {},
  limit = 50
): Promise<Producto[]> {
  const params = new URLSearchParams();
  if (opts.incluirSinStock) params.append("incluirSinStock", "true");
  params.append("limit", limit.toString());

  const response = await fetch(`${API_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Error fetching productos: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Obtener productos por categoría
 */
export async function fetchProductosPorCategoria(
  categoria: string,
  excludeId: string | null = null,
  opts: { incluirSinStock?: boolean } = {},
  limit = 50
): Promise<Producto[]> {
  const params = new URLSearchParams();
  params.append("categoria", categoria);
  if (opts.incluirSinStock) params.append("incluirSinStock", "true");
  params.append("limit", limit.toString());

  const response = await fetch(`${API_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Error fetching productos por categoría: ${response.statusText}`);
  }
  const productos = await response.json();
  return excludeId ? productos.filter((p: Producto) => p.id !== excludeId) : productos;
}

/**
 * Obtener productos por subcategoría
 */
export async function fetchProductosPorSubcategoria(
  subcategoria: string,
  categoria: string,
  excludeId: string | null = null,
  opts: { incluirSinStock?: boolean } = {},
  limit = 50
): Promise<Producto[]> {
  const params = new URLSearchParams();
  params.append("subcategoria", subcategoria);
  params.append("categoria", categoria);
  if (opts.incluirSinStock) params.append("incluirSinStock", "true");
  params.append("limit", limit.toString());

  const response = await fetch(`${API_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Error fetching productos por subcategoría: ${response.statusText}`);
  }
  const productos = await response.json();
  return excludeId ? productos.filter((p: Producto) => p.id !== excludeId) : productos;
}

/**
 * Obtener productos por subsubcategoría
 */
export async function fetchProductosPorSubsubcategoria(
  subsubcategoria: string,
  subcategoria: string,
  categoria: string,
  excludeId: string | null = null,
  opts: { incluirSinStock?: boolean } = {},
  limit = 50
): Promise<Producto[]> {
  const params = new URLSearchParams();
  params.append("subsubcategoria", subsubcategoria);
  params.append("subcategoria", subcategoria);
  params.append("categoria", categoria);
  if (opts.incluirSinStock) params.append("incluirSinStock", "true");
  params.append("limit", limit.toString());

  const response = await fetch(`${API_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Error fetching productos por subsubcategoría: ${response.statusText}`);
  }
  const productos = await response.json();
  return excludeId ? productos.filter((p: Producto) => p.id !== excludeId) : productos;
}

/**
 * Obtener productos destacados
 */
export async function fetchProductosDestacados(
  opts: { incluirSinStock?: boolean } = {},
  limit = 12
): Promise<Producto[]> {
  const params = new URLSearchParams();
  params.append("destacado", "true");
  if (opts.incluirSinStock) params.append("incluirSinStock", "true");
  params.append("limit", limit.toString());

  const response = await fetch(`${API_BASE}?${params}`);
  if (!response.ok) {
    throw new Error(`Error fetching productos destacados: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Listener en tiempo real para productos destacados (simulado con polling)
 * Nota: Para tiempo real real, se necesitaría implementar Server-Sent Events o WebSockets
 */
export function onProductosDestacadosChange(
  callback: (productos: Producto[]) => void,
  opts: { incluirSinStock?: boolean } = {},
  limit = 12,
  pollInterval = 30000 // 30 segundos
): () => void {
  let intervalId: NodeJS.Timeout;

  async function poll() {
    try {
      const productos = await fetchProductosDestacados(opts, limit);
      callback(productos);
    } catch (error) {
      console.error("Error polling productos destacados:", error);
    }
  }

  // Poll inicial
  poll();

  // Poll periódico
  intervalId = setInterval(poll, pollInterval);

  // Función de limpieza
  return () => {
    if (intervalId) clearInterval(intervalId);
  };
}
