/**
 * Orquestador de Wallet: mantiene los pases sincronizados y decide
 * cuándo se puede enviar una notificación masiva.
 *
 * Regla anti-spam: máximo 1 notificación masiva cada 24 h por comercio.
 * Esto respeta el límite de Google Wallet (3 notificaciones / 24 h por pase)
 * y evita que los clientes se molesten.
 */
import { db } from "./supabase";
import type { LoyaltyCard, Promotion, Tenant } from "./types";
import { sendPassPushes } from "./wallet/apns";
import { googleConfigured, patchGoogleObject } from "./wallet/google";

export const PUSH_WINDOW_MS = 24 * 60 * 60 * 1000;

export function canSendMassPush(tenant: Tenant): { allowed: boolean; hoursLeft: number } {
  if (!tenant.last_push_at) return { allowed: true, hoursLeft: 0 };
  const elapsed = Date.now() - new Date(tenant.last_push_at).getTime();
  if (elapsed >= PUSH_WINDOW_MS) return { allowed: true, hoursLeft: 0 };
  return { allowed: false, hoursLeft: Math.ceil((PUSH_WINDOW_MS - elapsed) / 3_600_000) };
}

async function customerName(card: LoyaltyCard): Promise<string> {
  const { data } = await db()
    .from("customers")
    .select("name")
    .eq("id", card.customer_id)
    .maybeSingle();
  return (data?.name as string) || "Cliente";
}

async function appleTokensFor(cardIds: string[]): Promise<string[]> {
  if (cardIds.length === 0) return [];
  const tokens: string[] = [];
  // En lotes para no exceder el largo de la URL de PostgREST.
  for (let i = 0; i < cardIds.length; i += 300) {
    const { data } = await db()
      .from("wallet_registrations")
      .select("push_token")
      .in("card_id", cardIds.slice(i, i + 300));
    for (const row of data ?? []) {
      if (row.push_token) tokens.push(row.push_token as string);
    }
  }
  return tokens;
}

/** Se llama después de sumar/canjear un sello. Nunca debe romper la caja. */
export async function syncCardWallets(
  tenant: Tenant,
  card: LoyaltyCard,
  promotion?: Promotion | null,
): Promise<void> {
  const name = await customerName(card);

  const tasks: Promise<unknown>[] = [];

  if (googleConfigured() && card.google_object_id) {
    tasks.push(
      patchGoogleObject({ tenant, card, customerName: name, promotion }).catch((err) =>
        console.warn("[google] sync card", err),
      ),
    );
  }

  tasks.push(
    (async () => {
      const tokens = await appleTokensFor([card.id]);
      if (tokens.length > 0) await sendPassPushes(tokens);
    })().catch((err) => console.warn("[apple] sync card", err)),
  );

  await Promise.allSettled(tasks);
}

export interface PublishResult {
  notified: boolean;
  apple: number;
  google: number;
  reason?: string;
}

/**
 * Publica una promo en los pases y envía la notificación masiva.
 * Devuelve cuántos dispositivos se avisaron por cada canal.
 */
export async function publishPromotion(
  tenant: Tenant,
  promotion: Promotion,
): Promise<PublishResult> {
  const gate = canSendMassPush(tenant);
  if (!gate.allowed) {
    return {
      notified: false,
      apple: 0,
      google: 0,
      reason: `La oferta ya está publicada, pero no enviamos aviso para no saturar: puedes volver a notificar en ${gate.hoursLeft} h.`,
    };
  }

  const { data: cardsRaw } = await db()
    .from("loyalty_cards")
    .select("*")
    .eq("tenant_id", tenant.id);

  const cards = (cardsRaw ?? []) as LoyaltyCard[];
  if (cards.length === 0) {
    return { notified: false, apple: 0, google: 0, reason: "Aún no hay clientes con tarjeta." };
  }

  let apple = 0;
  let google = 0;
  const errors: string[] = [];

  // --- Apple -------------------------------------------------------------
  try {
    const tokens = await appleTokensFor(cards.map((c) => c.id));
    if (tokens.length > 0) {
      const result = await sendPassPushes(tokens);
      apple = result.sent;
    }
  } catch (err) {
    errors.push(`Apple: ${(err as Error).message}`);
  }

  // --- Google ------------------------------------------------------------
  if (googleConfigured()) {
    const withObject = cards.filter((c) => c.google_object_id);
    for (let i = 0; i < withObject.length; i += 20) {
      const batch = withObject.slice(i, i + 20);
      const results = await Promise.allSettled(
        batch.map(async (card) =>
          patchGoogleObject({
            tenant,
            card,
            customerName: await customerName(card),
            promotion,
          }),
        ),
      );
      for (const r of results) {
        if (r.status === "fulfilled" && r.value) google += 1;
      }
    }
  }

  const notified = apple + google > 0;

  await db().from("notification_logs").insert({
    tenant_id: tenant.id,
    promotion_id: promotion.id,
    channel: apple > 0 && google > 0 ? "both" : apple > 0 ? "apple" : "google",
    recipients: apple + google,
    ok: notified,
    detail: errors.length > 0 ? errors.join(" | ") : null,
  });

  if (notified) {
    await db()
      .from("tenants")
      .update({ last_push_at: new Date().toISOString() })
      .eq("id", tenant.id);

    await db()
      .from("promotions")
      .update({ notified_at: new Date().toISOString() })
      .eq("id", promotion.id);
  }

  return {
    notified,
    apple,
    google,
    reason:
      notified
        ? undefined
        : errors.length > 0
          ? "La oferta quedó publicada, pero los avisos no pudieron enviarse. Revisa la configuración de Wallet."
          : "La oferta quedó publicada. Todavía no hay clientes con tarjeta en Wallet, así que no hubo avisos.",
  };
}
