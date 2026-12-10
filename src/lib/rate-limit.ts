/**
 * Rate limiting simple y persistente (tabla rate_limits).
 * Si la función SQL no existe todavía, cae a memoria del proceso:
 * suficiente para desarrollo y para no tumbar la caja si hay un fallo.
 */
import { db } from "./supabase";

const memory = new Map<string, { start: number; count: number }>();

function memoryHit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || now - entry.start > windowMs) {
    memory.set(key, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

/**
 * Devuelve true si la acción está permitida.
 * @param key    identificador, ej: `login:slug:1.2.3.4`
 * @param max    intentos permitidos en la ventana
 * @param minutes duración de la ventana
 */
export async function rateLimit(key: string, max: number, minutes: number): Promise<boolean> {
  try {
    const { data, error } = await db().rpc("hit_rate_limit", {
      p_key: key,
      p_max: max,
      p_window: `${minutes} minutes`,
    });
    if (error) throw error;
    return data === true;
  } catch {
    return memoryHit(key, max, minutes * 60_000);
  }
}

/** IP del visitante a partir de las cabeceras de Vercel. */
export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "0.0.0.0";
}
