import { db } from "./firebase-admin";
import { sanitize } from "./serialize";

export { sanitize };

/**
 * Versión server-side (firebase-admin) de getLandingPage() para la homepage.
 * Solo necesita las secciones publicadas; replica la lógica de fallback
 * de landing-db.ts (subcolección sectionsPublished -> array legacy sections).
 */
export async function getLandingSectionsServer(): Promise<any[]> {
  try {
    const landingRef = db.collection("landingPage").doc("main");
    const landingSnap = await landingRef.get();
    const base = landingSnap.exists ? landingSnap.data() || {} : {};

    let sections: any[] = [];
    try {
      // Limitar a 20 secciones y seleccionar solo campos necesarios
      const sectionsSnap = await landingRef
        .collection("sectionsPublished")
        .limit(20)
        .select("id", "type", "props", "styles", "order", "hidden")
        .get();
      if (!sectionsSnap.empty) {
        sections = sectionsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      }
    } catch (err) {
      console.error("[server] Error leyendo sectionsPublished:", err);
    }

    if (!sections.length) {
      sections = base.sections || [];
    }

    return sanitize(sections);
  } catch (error) {
    console.error("[server] Error obteniendo landing sections:", error);
    return [];
  }
}

/**
 * Versión server-side (firebase-admin) de obtenerProductosDestacados()
 * para la homepage. Replica el filtro de stock.
 */
export async function getProductosDestacadosServer(): Promise<any[]> {
  try {
    // Limitar a 12 productos y seleccionar solo campos necesarios para cards
    const snapshot = await db
      .collection("productos")
      .where("destacado", "==", true)
      .limit(12)
      .select("id", "nombre", "imagenes", "precio", "precioOferta", "stock", "destacado", "categoria", "subcategoria", "subsubcategoria")
      .get();

    let productos = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    productos = productos.filter(
      (p: any) => typeof p.stock !== "number" || p.stock > 0
    );

    return sanitize(productos);
  } catch (error) {
    console.error("[server] Error obteniendo productos destacados:", error);
    return [];
  }
}
