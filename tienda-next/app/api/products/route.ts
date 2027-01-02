import { NextResponse } from "next/server";
import {
  getProductosServer,
  getProductosDestacadosServer,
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

    // Parsear parámetros PRIMERO para calcular el costo en lecturas
    const { searchParams } = new URL(request.url);
    const rawLimit = parseInt(searchParams.get("limit") || "50");
    // Tope duro: nadie puede pedir más de 100 docs por request
    const limit = Math.min(Math.max(isNaN(rawLimit) ? 50 : rawLimit, 1), 100);

    const ip = getClientIp(request);

    // Doble rate limit:
    //  - max 60 requests/min por IP
    //  - max ~3000 docs leídos/min por IP (cada request cuesta `limit` docs)
    // Peor caso por IP: ~3000 lecturas/min (vs ~66K sin límite de costo)
    const rateLimit = await checkApiRateLimit(ip, {
      maxRequests: 60,
      maxCost: 3000,
      windowMs: 60000,
      userAgent,
      cost: limit,
    });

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
            "X-RateLimit-Limit": "60",
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Remaining-Cost": "0",
            "X-RateLimit-Backend": rateLimit.backend || "unknown",
          },
        }
      );
    }

    // Obtener parámetros de consulta
    const categoria = searchParams.get("categoria");
    const subcategoria = searchParams.get("subcategoria");
    const subsubcategoria = searchParams.get("subsubcategoria");
    const destacado = searchParams.get("destacado");
    const incluirSinStock = searchParams.get("incluirSinStock") === "true";

    let productos;

    if (destacado === "true") {
      // Productos destacados (query indexada, no filtro en memoria)
      productos = await getProductosDestacadosServer(incluirSinStock, limit);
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
        "X-RateLimit-Limit": "60",
        "X-RateLimit-MaxCost": "3000",
        "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        "X-RateLimit-Remaining-Cost": (rateLimit.remainingCost ?? 0).toString(),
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
