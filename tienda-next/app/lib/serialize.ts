/**
 * Convierte Timestamps/Dates de firebase-admin a millis
 * para que los datos sean serializables hacia Client Components.
 */
export function sanitize(value: any): any {
  if (value === null || value === undefined) return value;
  if (typeof value === "number" || typeof value === "string" || typeof value === "boolean") return value;
  if (value instanceof Date) return value.getTime();
  // Firestore Timestamp (admin y cliente) expone toMillis()
  if (typeof value.toMillis === "function" && typeof value.seconds === "number") {
    return value.toMillis();
  }
  if (Array.isArray(value)) return value.map(sanitize);
  if (typeof value === "object") {
    const out: any = {};
    for (const key of Object.keys(value)) {
      out[key] = sanitize(value[key]);
    }
    return out;
  }
  return value;
}
