/** Lectura de tenants + reglas de licencia. */
import { db } from "./supabase";
import type { Tenant } from "./types";
import { ApiError } from "./api";

export async function getTenantBySlug(slug: string): Promise<Tenant | null> {
  const { data, error } = await db()
    .from("tenants")
    .select("*")
    .eq("slug", slug.toLowerCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Tenant | null) ?? null;
}

export async function getTenantById(id: string): Promise<Tenant | null> {
  const { data } = await db().from("tenants").select("*").eq("id", id).maybeSingle();
  return (data as Tenant | null) ?? null;
}

/** La licencia está vigente si no ha vencido. */
export function planActive(tenant: Tenant): boolean {
  return new Date(tenant.plan_expires_at).getTime() > Date.now();
}

/** Días restantes (negativo si ya venció). */
export function daysLeft(tenant: Tenant): number {
  const ms = new Date(tenant.plan_expires_at).getTime() - Date.now();
  return Math.ceil(ms / 86_400_000);
}

/** Igual que getTenantBySlug pero lanza 404 si no existe. */
export async function requireTenant(slug: string): Promise<Tenant> {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) throw new ApiError("Este negocio no existe o cambió de enlace.", 404);
  return tenant;
}

/** Para operaciones de caja: exige licencia vigente. */
export async function requireActiveTenant(slug: string): Promise<Tenant> {
  const tenant = await requireTenant(slug);
  if (!planActive(tenant)) {
    throw new ApiError(
      "El programa de este negocio está pausado. El dueño debe renovar su plan.",
      402,
    );
  }
  return tenant;
}
