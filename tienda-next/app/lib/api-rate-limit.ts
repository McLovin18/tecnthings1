/**
 * Rate Limiting para APIs públicas (productos, etc.)
 * Protege contra ataques de scripts que consumen lecturas de Firebase
 */

// In-memory rate limiting (fallback si Redis no está disponible)
const ipRequests = new Map<string, { count: number; resetTime: number }>();

interface ApiRateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter?: number;
  backend?: "redis" | "memory";
}

/**
 * Rate limiting simple basado en IP para APIs públicas
 * @param ip - Dirección IP del cliente
 * @param maxRequests - Máximo de solicitudes permitidas (default: 100)
 * @param windowMs - Ventana de tiempo en milisegundos (default: 60000 = 1 minuto)
 * @param userAgent - User-Agent para identificar bots (Googlebot, etc.)
 */
export async function checkApiRateLimit(
  ip: string,
  maxRequests: number = 100,
  windowMs: number = 60000,
  userAgent?: string
): Promise<ApiRateLimitResult> {
  const now = Date.now();
  const normalizedIp = ip.split(":")[0].trim() || "unknown";

  // Excluir bots de búsqueda (Googlebot, Bingbot, etc.)
  if (userAgent) {
    const botPatterns = [
      /googlebot/i,
      /bingbot/i,
      /slurp/i, // Yahoo
      /duckduckbot/i,
      /baiduspider/i,
      /yandexbot/i,
      /facebookexternalhit/i, // Facebook crawler
      /twitterbot/i,
      /linkedinbot/i,
      /whatsapp/i,
    ];

    for (const pattern of botPatterns) {
      if (pattern.test(userAgent)) {
        // Permitir sin rate limiting
        return {
          allowed: true,
          remaining: maxRequests,
        };
      }
    }
  }

  // Intentar usar Redis si está disponible
  try {
    const { Redis } = await import("@upstash/redis");
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (url && token) {
      const redis = new Redis({ url, token });
      const key = `api:ratelimit:${normalizedIp}`;

      const count = await redis.incr(key);

      if (count === 1) {
        await redis.expire(key, Math.ceil(windowMs / 1000));
      }

      if (count > maxRequests) {
        const ttl = await redis.ttl(key);
        return {
          allowed: false,
          remaining: 0,
          retryAfter: ttl,
          backend: "redis",
        };
      }

      return {
        allowed: true,
        remaining: maxRequests - count,
        backend: "redis",
      };
    }
    console.warn("[api-rate-limit] UPSTASH env vars no definidas, usando memoria");
  } catch (err: any) {
    // Fallback a memoria local si Redis falla
    console.warn("[api-rate-limit] Redis falló, usando memoria local:", err?.message);
  }

  // Fallback: Rate limiting en memoria
  const existing = ipRequests.get(normalizedIp);

  if (!existing || now > existing.resetTime) {
    // Nueva ventana
    ipRequests.set(normalizedIp, {
      count: 1,
      resetTime: now + windowMs,
    });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      backend: "memory",
    };
  }

  if (existing.count >= maxRequests) {
    const retryAfter = Math.ceil((existing.resetTime - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      retryAfter,
      backend: "memory",
    };
  }

  existing.count++;
  return {
    allowed: true,
    remaining: maxRequests - existing.count,
    backend: "memory",
  };
}

/**
 * Rate limiting más estricto para endpoints sensibles
 * @param ip - Dirección IP del cliente
 * @param action - Tipo de acción (search, products, etc.)
 * @param userAgent - User-Agent para identificar bots
 */
export async function checkStrictApiRateLimit(
  ip: string,
  action: string = "default",
  userAgent?: string
): Promise<ApiRateLimitResult> {
  // Límites más agresivos para endpoints que pueden ser abusados
  const limits: Record<string, { max: number; window: number }> = {
    default: { max: 100, window: 60000 }, // 100 req/min
    search: { max: 30, window: 60000 }, // 30 req/min
    products: { max: 50, window: 60000 }, // 50 req/min
  };

  const config = limits[action] || limits.default;
  return checkApiRateLimit(ip, config.max, config.window, userAgent);
}

/**
 * Obtener IP del cliente desde la request
 */
export function getClientIp(request: Request): string {
  // Headers comunes donde puede estar la IP real
  const headers = request.headers;
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    "unknown";

  return ip;
}
