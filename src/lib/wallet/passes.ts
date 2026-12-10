/** Contexto completo de un pase (tenant + cliente + promo) para Apple y Google. */
import { db } from "../supabase";
import { getTenantById } from "../tenant";
import { activePromotion } from "../promotions";
import { buildApplePass } from "./apple";
import type { LoyaltyCard, Tenant } from "../types";

export interface PassContext {
  tenant: Tenant;
  card: LoyaltyCard;
  customerName: string;
  promo: Awaited<ReturnType<typeof activePromotion>>;
}

export async function loadPassContext(card: LoyaltyCard): Promise<PassContext> {
  const tenant = await getTenantById(card.tenant_id);
  if (!tenant) throw new Error("Comercio no encontrado");

  const [{ data: customer }, promo] = await Promise.all([
    db().from("customers").select("name").eq("id", card.customer_id).maybeSingle(),
    activePromotion(tenant.id),
  ]);

  return {
    tenant,
    card,
    customerName: (customer?.name as string) || "Cliente",
    promo,
  };
}

export async function applePassForCard(card: LoyaltyCard, baseUrl: string): Promise<Buffer> {
  const ctx = await loadPassContext(card);
  return buildApplePass({
    tenant: ctx.tenant,
    card: ctx.card,
    promotion: ctx.promo,
    baseUrl,
    customerName: ctx.customerName,
  });
}
