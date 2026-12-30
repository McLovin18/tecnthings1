// backfill-slugs.mjs
// Agrega/actualiza el campo `slug` en cada documento de `productos`
// para que getProductoPorSlugServer pueda usar una query indexada (1 lectura)
// en vez de escanear la colección completa.
//
// Uso:
//   node --env-file=.env.local scripts/backfill-slugs.mjs
//
// Requiere env vars: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY

import admin from "firebase-admin";

const privateKey = (process.env.FIREBASE_PRIVATE_KEY || "").replace(/\\n/g, "\n");

if (!process.env.FIREBASE_PROJECT_ID || !process.env.FIREBASE_CLIENT_EMAIL || !privateKey) {
  console.error("Faltan FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY");
  process.exit(1);
}

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey,
  }),
});

const db = admin.firestore();

// Réplica exacta de generateProductSlug() en app/lib/slug.ts
function generateProductSlug(nombre) {
  return nombre
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-áéíóúñ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function main() {
  const snap = await db.collection("productos").get();
  console.log(`Productos encontrados: ${snap.size}`);

  let updated = 0;
  let skipped = 0;
  const batchSize = 400;
  let batch = db.batch();
  let pending = 0;

  const seenSlugs = new Map();

  for (const doc of snap.docs) {
    const nombre = doc.data()?.nombre;
    if (!nombre) {
      skipped++;
      continue;
    }
    const slug = generateProductSlug(nombre);
    if (!slug) {
      skipped++;
      continue;
    }

    if (seenSlugs.has(slug)) {
      console.warn(`⚠️ Slug duplicado: "${slug}" (${seenSlugs.get(slug)} y ${doc.id})`);
    }
    seenSlugs.set(slug, doc.id);

    if (doc.data()?.slug === slug) {
      skipped++;
      continue;
    }

    batch.update(doc.ref, { slug });
    pending++;
    updated++;

    if (pending >= batchSize) {
      await batch.commit();
      console.log(`  ... ${updated} actualizados`);
      batch = db.batch();
      pending = 0;
    }
  }

  if (pending > 0) await batch.commit();

  console.log(`\n✅ Listo: ${updated} productos con slug, ${skipped} sin cambios`);
  if (seenSlugs.size !== snap.size) {
    console.log(`ℹ️  ${snap.size - seenSlugs.size} docs sin slug válido (sin nombre)`);
  }
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
