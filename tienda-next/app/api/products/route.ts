import { NextResponse } from "next/server";
import {
  getProductosServer,
  getProductosPorCategoriaServer,
  getProductosPorSubcategoriaServer,
  getProductosPorSubsubcategoriaServer,
} from "../../lib/productos-server";
import { checkApiRateLimit, getClientIp } from "../../lib/api-rate-limit";

/**
 * API route pública para obtener productos con rate limiting
 * Protege contra ataques de scripts que consumen lecturas de Firebase
 */
export async function GET(request: Request) {
  try {
    const userAgent = request.headers.get("user-agent") || "";

    // Rate limiting: 100 requests por minuto por IP (excluyendo bots)
    const ip = getClientIp(request);
    const rateLimit = await checkApiRateLimit(ip, 100, 60000, userAgent);

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "Too many requests",
          message: "Demasiadas solicitudes. Por favor espera un momento.",
          retryAfter: rateLimit.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": rateLimit.retryAfter?.toString() || "60",
            "X-RateLimit-Limit": "100",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Backend": rateLimit.backend || "unknown",
          },
        }
      );
    }

    // Obtener parámetros de consulta
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const categoria = searchParams.get("categoria");
    const subcategoria = searchParams.get("subcategoria");
    const subsubcategoria = searchParams.get("subsubcategoria");
    const destacado = searchParams.get("destacado");
    const incluirSinStock = searchParams.get("incluirSinStock") === "true";

    let productos;

    if (destacado === "true") {
      // Productos destacados
      const allProducts = await getProductosServer(incluirSinStock, limit);
      productos = allProducts.filter((p: any) => p.destacado === true);
    } else if (subsubcategoria && subcategoria && categoria) {
      productos = await getProductosPorSubsubcategoriaServer(
        subsubcategoria,
        subcategoria,
        categoria,
        null,
        incluirSinStock,
        limit
      );
    } else if (subcategoria && categoria) {
      productos = await getProductosPorSubcategoriaServer(
        subcategoria,
        categoria,
        null,
        incluirSinStock,
        limit
      );
    } else if (categoria) {
      productos = await getProductosPorCategoriaServer(
        categoria,
        null,
        incluirSinStock,
        limit
      );
    } else {
      productos = await getProductosServer(incluirSinStock, limit);
    }

    return NextResponse.json(productos, {
      headers: {
        "X-RateLimit-Limit": "100",
        "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        "X-RateLimit-Backend": rateLimit.backend || "unknown",
        // no-store: evitar que la CDN cachee y bypasee el rate limit
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Error en API de productos:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
