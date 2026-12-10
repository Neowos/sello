/** Utilidades de promociones compartidas entre páginas y pases. */
import { db } from "./supabase";
import type { Promotion } from "./types";

/** Promoción vigente más reciente del comercio. */
export async function activePromotion(tenantId: string): Promise<Promotion | null> {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await db()
    .from("promotions")
    .select("*")
    .eq("tenant_id", tenantId)
    .eq("active", true)
    .gte("ends_at", today)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Promotion | null) ?? null;
}
