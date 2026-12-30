/**
 * Rate Limiting para APIs públicas (productos, etc.)
 * Protege contra ataques de scripts que consumen lecturas de Firebase
 *
 * Doble límite:
 *  - maxRequests: requests por minuto por IP
 *  - maxCost: documentos estimados leídos por minuto por IP
 */

// In-memory rate limiting (fallback si Redis no está disponible)
const ipRequests = new Map<string, { count: number; cost: number; resetTime: number }>();

interface ApiRateLimitResult {
  allowed: boolean;
  remaining: number;
  remainingCost?: number;
  retryAfter?: number;
  backend?: "redis" | "memory";
}

interface RateLimitOptions {
  maxRequests?: number;   // requests por ventana (default: 60)
  maxCost?: number;       // docs estimados por ventana (default: 3000)
  windowMs?: number;      // ventana en ms (default: 60000)
  userAgent?: string;
  cost?: number;          // costo de ESTA request (docs que va a leer)
}

const BOT_PATTERNS = [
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

function isSearchBot(userAgent?: string): boolean {
  if (!userAgent) return false;
  return BOT_PATTERNS.some((pattern) => pattern.test(userAgent));
}

/**
 * Rate limiting basado en IP con límite de costo (docs leídos)
 */
export async function checkApiRateLimit(
  ip: string,
  options: RateLimitOptions = {}
): Promise<ApiRateLimitResult> {
  const {
    maxRequests = 60,
    maxCost = 3000,
    windowMs = 60000,
    userAgent,
    cost = 1,
  } = options;

  const now = Date.now();
  const normalizedIp = ip.split(":")[0].trim() || "unknown";

  // Excluir bots de búsqueda (Googlebot, Bingbot, etc.)
  if (isSearchBot(userAgent)) {
    return {
      allowed: true,
      remaining: maxRequests,
      remainingCost: maxCost,
    };
  }

  const windowSec = Math.ceil(windowMs / 1000);

  // Intentar usar Redis si está disponible
  try {
    const { Redis } = await import("@upstash/redis");
    const url = process.env.UPSTASH_REDIS_REST_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN;

    if (url && token) {
      const redis = new Redis({ url, token });
      const reqKey = `api:rl:req:${normalizedIp}`;
      const costKey = `api:rl:cost:${normalizedIp}`;

      // INCR + INCRBY atómicos
      const [reqCount, costCount] = await Promise.all([
        redis.incr(reqKey),
        redis.incrby(costKey, cost),
      ]);

      if (reqCount === 1) {
        await Promise.all([
          redis.expire(reqKey, windowSec),
          redis.expire(costKey, windowSec),
        ]);
      }

      if (reqCount > maxRequests || costCount > maxCost) {
        const ttl = await redis.ttl(reqKey);
        return {
          allowed: false,
          remaining: 0,
          remainingCost: 0,
          retryAfter: ttl > 0 ? ttl : windowSec,
          backend: "redis",
        };
      }

      return {
        allowed: true,
        remaining: maxRequests - reqCount,
        remainingCost: maxCost - costCount,
        backend: "redis",
      };
    }
    console.warn("[api-rate-limit] UPSTASH env vars no definidas, usando memoria");
  } catch (err: any) {
    console.warn("[api-rate-limit] Redis falló, usando memoria local:", err?.message);
  }

  // Fallback: Rate limiting en memoria
  const existing = ipRequests.get(normalizedIp);

  if (!existing || now > existing.resetTime) {
    ipRequests.set(normalizedIp, {
      count: 1,
      cost,
      resetTime: now + windowMs,
    });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      remainingCost: maxCost - cost,
      backend: "memory",
    };
  }

  existing.count++;
  existing.cost += cost;

  if (existing.count > maxRequests || existing.cost > maxCost) {
    const retryAfter = Math.ceil((existing.resetTime - now) / 1000);
    return {
      allowed: false,
      remaining: 0,
      remainingCost: 0,
      retryAfter,
      backend: "memory",
    };
  }

  return {
    allowed: true,
    remaining: maxRequests - existing.count,
    remainingCost: maxCost - existing.cost,
    backend: "memory",
  };
}

/**
 * Obtener IP del cliente desde la request
 */
export function getClientIp(request: Request): string {
  const headers = request.headers;
  const ip =
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip") ||
    headers.get("cf-connecting-ip") ||
    "unknown";

  return ip;
}
