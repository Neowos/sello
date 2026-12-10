/** Consultas públicas compartidas (ofertas, etc.). */
import { db } from "./supabase";
import type { Promotion } from "./types";

export async function activePromotions(tenantId: string): Promise<Promotion[]> {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await db()
    .from("promotions")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("active", true)
    .gte("ends_at", today)
    .order("created_at", { ascending: false })
    .limit(10);
  return (data ?? []) as Promotion[];
}
