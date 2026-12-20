import { db } from "./firebase-admin";
import { sanitize } from "./serialize";

const COLLECTION = "blogs";

/**
 * Versión server-side (firebase-admin) de getPublishedBlogs().
 */
export async function getPublishedBlogsServer(): Promise<any[]> {
  try {
    const snapshot = await db
      .collection(COLLECTION)
      .where("status", "==", "published")
      .get();

    const blogs = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return sanitize(blogs.sort((a: any, b: any) => (a.position ?? 999) - (b.position ?? 999)));
  } catch (error) {
    console.error("[server] Error obteniendo blogs publicados:", error);
    return [];
  }
}
