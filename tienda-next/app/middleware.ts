import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Middleware básico para agregar headers de seguridad
 * El rate limiting agresivo se maneja a nivel de API routes
 */
export async function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const userAgent = request.headers.get("user-agent") || "";

  // Headers de seguridad básicos
  response.headers.set("X-DNS-Prefetch-Control", "on");
  response.headers.set("Strict-Transport-Security", "max-age=63072000");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "origin-when-cross-origin");

  // Permitir que bots de búsqueda rastreen sin restricciones
  const botPatterns = [
    /googlebot/i,
    /bingbot/i,
    /slurp/i,
    /duckduckbot/i,
    /baiduspider/i,
    /yandexbot/i,
    /facebookexternalhit/i,
    /twitterbot/i,
    /linkedinbot/i,
  ];

  const isBot = botPatterns.some((pattern) => pattern.test(userAgent));

  if (isBot) {
    // Bots: No aplicar rate limiting, permitir acceso completo
    response.headers.set("X-Bot-Access", "allowed");
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
