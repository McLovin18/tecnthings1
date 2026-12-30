import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import admin from "../../../lib/firebase-admin";
import { createProductSlugWithoutId } from "../../../lib/slug";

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
    const { action, id, data } = body;

    if (!action) {
      return NextResponse.json({ error: "Acción no especificada" }, { status: 400 });
    }

    const db = admin.firestore();
    const collection = db.collection("productos");

    switch (action) {
      case "create": {
        const productData = {
          ...data,
          ...(data?.nombre ? { slug: createProductSlugWithoutId(String(data.nombre)) } : {}),
          createdAt: admin.firestore.Timestamp.now(),
          fechaCreacion: admin.firestore.Timestamp.now(),
        };
        const docRef = await collection.add(productData);
        
        // Revalidar rutas relevantes
        revalidatePath("/productos");
        revalidatePath("/products-by-category");
        revalidatePath("/");
        revalidateTag("productos");

        return NextResponse.json({ success: true, id: docRef.id });
      }

      case "update": {
        if (!id) {
          return NextResponse.json({ error: "ID no especificado" }, { status: 400 });
        }
        await collection.doc(id).update({
          ...data,
          ...(data?.nombre ? { slug: createProductSlugWithoutId(String(data.nombre)) } : {}),
          updatedAt: admin.firestore.Timestamp.now(),
        });

        // Revalidar rutas relevantes
        revalidatePath("/productos");
        revalidatePath("/products-by-category");
        revalidatePath("/");
        revalidateTag("productos");

        // Si el producto tiene nombre, revalidar su página individual
        if (data.nombre) {
          const slug = createProductSlugWithoutId(data.nombre);
          revalidatePath(`/${slug}`);
        }

        return NextResponse.json({ success: true });
      }

      case "delete": {
        if (!id) {
          return NextResponse.json({ error: "ID no especificado" }, { status: 400 });
        }
        await collection.doc(id).delete();

        // Revalidar rutas relevantes
        revalidatePath("/productos");
        revalidatePath("/products-by-category");
        revalidatePath("/");
        revalidateTag("productos");

        return NextResponse.json({ success: true });
      }

      case "toggle_destacado": {
        if (!id) {
          return NextResponse.json({ error: "ID no especificado" }, { status: 400 });
        }
        const productDoc = await collection.doc(id).get();
        if (!productDoc.exists) {
          return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
        }
        const currentDestacado = productDoc.data()?.destacado || false;
        await collection.doc(id).update({
          destacado: !currentDestacado,
          updatedAt: admin.firestore.Timestamp.now(),
        });

        // Revalidar homepage porque los destacados cambian
        revalidatePath("/");
        revalidatePath("/productos");
        revalidatePath("/products-by-category");
        revalidateTag("productos");

        return NextResponse.json({ success: true, destacado: !currentDestacado });
      }

      default:
        return NextResponse.json({ error: "Acción no válida" }, { status: 400 });
    }
  } catch (error) {
    console.error("Error en API de productos:", error);
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
