/** Guards de autorización para route handlers. */
import { readSession, type Session } from "./session";
import { ApiError } from "./api";

/** Exige sesión de dueño para el tenant indicado. */
export async function requireOwner(slug: string): Promise<Session> {
  const session = await readSession();
  if (!session || session.slug !== slug || session.role !== "owner") {
    throw new ApiError("Inicia sesión como dueño para continuar.", 401);
  }
  return session;
}

/**
 * Devuelve la sesión si es de caja o de dueño para este tenant.
 * Si no hay sesión, devuelve null (el route decide si pide PIN).
 */
export async function optionalStaffSession(slug: string): Promise<Session | null> {
  const session = await readSession();
  if (!session || session.slug !== slug) return null;
  if (session.role !== "owner" && session.role !== "cashier") return null;
  return session;
}
