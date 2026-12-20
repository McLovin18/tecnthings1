import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import admin from "../../../lib/firebase-admin";

export async function POST(req: Request) {
  try {
    const token = req.headers.get("authorization")?.split("Bearer ")[1];

    if (!token) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const decoded = await admin.auth().verifyIdToken(token);

    // Validar admin
    if (!decoded.admin) {
      return NextResponse.json({ error: "No eres admin" }, { status: 403 });
    }

    const body = await req.json();
    const { action, sections, version } = body;

    if (!action) {
      return NextResponse.json({ error: "Acción no especificada" }, { status: 400 });
    }

    const db = admin.firestore();
    const landingRef = db.collection("landingPage").doc("main");

    switch (action) {
      case "save_sections": {
        if (!sections || !Array.isArray(sections)) {
          return NextResponse.json({ error: "Secciones no válidas" }, { status: 400 });
        }

        const ver = version || "draft";
        const colName = ver === "draft" ? "sectionsDraft" : "sectionsPublished";
        const sectionsCol = landingRef.collection(colName);

        // Borrar secciones actuales
        const existingSnap = await sectionsCol.get();
        const batch = db.batch();
        existingSnap.docs.forEach((doc: any) => {
          batch.delete(doc.ref);
        });

        // Insertar nuevas secciones
        sections.forEach((section: any) => {
          if (!section || !section.id) return;
          const docRef = sectionsCol.doc(section.id);
          batch.set(docRef, section);
        });

        batch.update(landingRef, {
          updatedAt: admin.firestore.Timestamp.now(),
        });

        await batch.commit();

        // Revalidar homepage si es published
        if (ver === "published") {
          revalidatePath("/");
          revalidateTag("landing");
        }

        return NextResponse.json({ success: true });
      }

      case "publish": {
        // Copiar draft a published
        const draftSectionsCol = landingRef.collection("sectionsDraft");
        const publishedSectionsCol = landingRef.collection("sectionsPublished");

        const draftSnap = await draftSectionsCol.get();
        const publishedSnap = await publishedSectionsCol.get();

        const batch = db.batch();

        // Borrar secciones publicadas actuales
        publishedSnap.docs.forEach((doc: any) => {
          batch.delete(doc.ref);
        });

        // Copiar secciones de draft a published
        const newSections: any[] = [];
        draftSnap.docs.forEach((doc: any) => {
          const data = { id: doc.id, ...doc.data() };
          const targetRef = publishedSectionsCol.doc(doc.id);
          batch.set(targetRef, data);
          newSections.push(data);
        });

        // Actualizar landing principal
        const landingDoc = await landingRef.get();
        const landingData = landingDoc.data() || {};

        const updatePayload: any = {
          updatedAt: admin.firestore.Timestamp.now(),
        };

        // Solo incluir campos si tienen valores válidos
        if (landingData.heroDraft !== undefined) {
          updatePayload.heroPublished = landingData.heroDraft;
          updatePayload.hero = landingData.heroDraft;
        }
        
        if (landingData.featuredProductsDraft !== undefined) {
          updatePayload.featuredProductsPublished = landingData.featuredProductsDraft || [];
          updatePayload.featuredProducts = landingData.featuredProductsDraft || [];
        }
        
        if (newSections.length > 0) {
          updatePayload.sections = newSections;
        }

        batch.update(landingRef, updatePayload);

        await batch.commit();

        // Revalidar homepage inmediatamente
        revalidatePath("/");
        revalidateTag("landing");

        return NextResponse.json({ success: true });
      }

      case "update_hero": {
        const { heroData, version: heroVersion } = body;
        if (!heroData) {
          return NextResponse.json({ error: "Datos del hero no válidos" }, { status: 400 });
        }

        const ver = heroVersion || "draft";
        const key = ver === "draft" ? "heroDraft" : "heroPublished";

        await landingRef.update({
          [key]: {
            title: heroData.title || "",
            subtitle: heroData.subtitle || "",
            buttonText: heroData.buttonText || "Explorar",
            buttonLink: heroData.buttonLink || "/",
            image: heroData.image || null,
            badge: heroData.badge || "",
          },
          updatedAt: admin.firestore.Timestamp.now(),
        });

        // Revalidar homepage si es published
        if (ver === "published") {
          revalidatePath("/");
          revalidateTag("landing");
        }

        return NextResponse.json({ success: true });
      }

      case "update_featured_products": {
        const { productIds, version: productsVersion } = body;
        if (!productIds || !Array.isArray(productIds)) {
          return NextResponse.json({ error: "IDs de productos no válidos" }, { status: 400 });
        }

        const ver = productsVersion || "draft";
        const key = ver === "draft" ? "featuredProductsDraft" : "featuredProductsPublished";

        await landingRef.update({
          [key]: productIds,
          updatedAt: admin.firestore.Timestamp.now(),
        });

        // Revalidar homepage si es published
        if (ver === "published") {
          revalidatePath("/");
          revalidateTag("landing");
        }

        return NextResponse.json({ success: true });
      }

      default:
        return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error en API de landing:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
