/**
 * Helper para llamar a las APIs admin que manejan revalidación.
 * Uso: await callAdminAPI('/api/admin/products', { action: 'create', data: {...} })
 */
export async function callAdminAPI(endpoint: string, body: any) {
  try {
    // Obtener token de Firebase Auth
    const { getAuth } = await import("firebase/auth");
    const { app } = await import("./firebase");
    const auth = getAuth(app);
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Usuario no autenticado");
    }

    const token = await user.getIdToken();

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || "Error en la API");
    }

    return await response.json();
  } catch (error) {
    console.error(`Error llamando a ${endpoint}:`, error);
    throw error;
  }
}
