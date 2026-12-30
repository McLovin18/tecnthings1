/**
 * Simulador de ataque de carga (load test) para verificar rate limiting
 *
 * USO:
 *   node scripts/simular-ataque.cjs https://www.tecnothings.com
 *
 * QUÉ HACE:
 *   - Envía múltiples requests rápidos al endpoint /api/products
 *   - Registra cuántas se permiten vs bloqueadas (429)
 *   - Detecta si el rate limiting funciona correctamente
 *   - NO modifica datos, solo hace GET requests
 */

const BASE_URL = process.argv[2];

if (!BASE_URL) {
  console.log("Uso: node scripts/simular-ataque.cjs <url>");
  console.log("Ejemplo: node scripts/simular-ataque.cjs https://www.tecnothings.com");
  process.exit(1);
}

// Configuración del "ataque"
const TOTAL_REQUESTS = 300;      // Total de requests a enviar
const CONCURRENCY = 20;          // Requests simultáneos (simula bots en paralelo)
const DELAY_MS = 0;              // Sin delay = máximo agresividad
const ENDPOINT = "/api/products?limit=50";

console.log("╔══════════════════════════════════════════════════════════════╗");
console.log("║          SIMULADOR DE ATAQUE DE CARGA (LOAD TEST)            ║");
console.log("╠══════════════════════════════════════════════════════════════╣");
console.log(`║  Target:      ${BASE_URL.padEnd(46)}║`);
console.log(`║  Endpoint:    ${ENDPOINT.padEnd(46)}║`);
console.log(`║  Requests:    ${String(TOTAL_REQUESTS).padEnd(46)}║`);
console.log(`║  Concurrencia:${String(CONCURRENCY).padEnd(46)}║`);
console.log("╚══════════════════════════════════════════════════════════════╝");

const stats = {
  success: 0,      // 200 OK
  blocked: 0,      // 429 Too Many Requests
  errors: 0,       // Otros errores
  totalProducts: 0,
};

let firstBlockedAt = null;
let blockedSample = null;

async function sendRequest(id) {
  const start = Date.now();
  try {
    const response = await fetch(`${BASE_URL}${ENDPOINT}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LoadTestBot/1.0)",
      },
    });

    const latency = Date.now() - start;

    if (response.status === 429) {
      stats.blocked++;
      if (!firstBlockedAt) {
        firstBlockedAt = id;
        blockedSample = {
          retryAfter: response.headers.get("Retry-After"),
          remaining: response.headers.get("X-RateLimit-Remaining"),
        };
      }
      return { id, status: 429, latency };
    }

    if (response.ok) {
      const data = await response.json();
      stats.success++;
      stats.totalProducts += Array.isArray(data) ? data.length : 0;
      return { id, status: 200, latency, products: data.length };
    }

    stats.errors++;
    return { id, status: response.status, latency };
  } catch (error) {
    stats.errors++;
    return { id, status: "ERROR", latency: Date.now() - start, error: error.message };
  }
}

async function runBatch(startId, count) {
  const promises = [];
  for (let i = 0; i < count; i++) {
    promises.push(sendRequest(startId + i));
    if (DELAY_MS > 0) {
      await new Promise(r => setTimeout(r, DELAY_MS));
    }
  }
  return Promise.all(promises);
}

async function main() {
  const startTime = Date.now();
  let currentId = 1;

  console.log(`\n⚡ Iniciando ataque: ${TOTAL_REQUESTS} requests, ${CONCURRENCY} concurrentes\n`);

  while (currentId <= TOTAL_REQUESTS) {
    const batchSize = Math.min(CONCURRENCY, TOTAL_REQUESTS - currentId + 1);
    const results = await runBatch(currentId, batchSize);

    const batchBlocked = results.filter(r => r.status === 429).length;
    const batchSuccess = results.filter(r => r.status === 200).length;
    const batchErrors = results.filter(r => r.status !== 200 && r.status !== 429).length;

    console.log(
      `[${String(currentId).padStart(3)}-${String(currentId + batchSize - 1).padStart(3)}] ` +
      `✅ ${batchSuccess} | 🚫 ${batchBlocked} | ❌ ${batchErrors} | ` +
      `Total: ✅${stats.success} 🚫${stats.blocked} ❌${stats.errors}`
    );

    currentId += batchSize;
  }

  const duration = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log("\n╔══════════════════════════════════════════════════════════════╗");
  console.log("║                    RESULTADOS DEL ATAQUE                     ║");
  console.log("╠══════════════════════════════════════════════════════════════╣");
  console.log(`║  Duración:           ${duration.padStart(10)}s${" ".repeat(36)}║`);
  console.log(`║  Requests totales:   ${String(TOTAL_REQUESTS).padStart(10)}${" ".repeat(36)}║`);
  console.log(`║  Exitosas (200):     ${String(stats.success).padStart(10)}${" ".repeat(36)}║`);
  console.log(`║  Bloqueadas (429):   ${String(stats.blocked).padStart(10)}${" ".repeat(36)}║`);
  console.log(`║  Errores:            ${String(stats.errors).padStart(10)}${" ".repeat(36)}║`);
  console.log(`║  Productos servidos: ${String(stats.totalProducts).padStart(10)}${" ".repeat(36)}║`);
  console.log("╠══════════════════════════════════════════════════════════════╣");

  if (stats.blocked > 0) {
    console.log(`║  🛡️  RATE LIMIT DETECTADO en request #${String(firstBlockedAt).padEnd(15)}║`);
    if (blockedSample?.retryAfter) {
      console.log(`║  Retry-After:        ${blockedSample.retryAfter.padEnd(15)}s${" ".repeat(24)}║`);
    }
  } else {
    console.log("║  ⚠️  SIN RATE LIMITING - TODOS PASARON                    ║");
  }

  console.log("╚══════════════════════════════════════════════════════════════╝");

  // Análisis
  console.log("\n📊 ANÁLISIS:");
  const blockRate = ((stats.blocked / TOTAL_REQUESTS) * 100).toFixed(1);
  console.log(`   - Tasa de bloqueo: ${blockRate}%`);
  console.log(`   - Requests/seg: ${(TOTAL_REQUESTS / parseFloat(duration)).toFixed(1)}`);

  if (stats.blocked > 0) {
    console.log("\n✅ PROTECCIÓN ACTIVA: El servidor bloqueó requests excesivos");
    console.log("   Firebase solo procesó las requests permitidas");
  } else {
    console.log("\n⚠️  ADVERTENCIA: No se detectó rate limiting");
    console.log("   Verifica que /api/products tenga checkApiRateLimit activo");
  }

  // Advertencia sobre uso responsable
  console.log("\n⚠️  NOTA: Este test hace requests GET reales a tu API.");
  console.log("   En producción con tráfico real, los usuarios legítimos");
  console.log("   también comparten el límite por IP - ajusta si es necesario.");
}

main().catch((err) => {
  console.error("Error fatal:", err);
  process.exit(1);
});
