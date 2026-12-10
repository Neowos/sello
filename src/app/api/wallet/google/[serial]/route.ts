/**
 * GET /api/wallet/google/{serial}
 * Devuelve { url } con el enlace "Añadir a Google Wallet".
 */
import { db } from "@/lib/supabase";
import { env } from "@/lib/env";
import { googleConfigured, googleSaveUrl } from "@/lib/wallet/google";
import { loadPassContext } from "@/lib/wallet/passes";
import { handle, ok, fail } from "@/lib/api";
import type { LoyaltyCard } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ serial: string }> },
) {
  return handle(async () => {
    if (!googleConfigured()) {
      return fail("Google Wallet todavía no está activado para este negocio.", 503);
    }

    const { serial } = await params;

    const { data } = await db()
      .from("loyalty_cards")
      .select("*")
      .eq("serial", serial.toUpperCase())
      .maybeSingle();

    if (!data) return fail("No encontramos esa tarjeta.", 404);

    const card = data as LoyaltyCard;
    const ctx = await loadPassContext(card);

    const url = await googleSaveUrl(
      {
        tenant: ctx.tenant,
        card: ctx.card,
        customerName: ctx.customerName,
        promotion: ctx.promo,
      },
      env.appUrl,
    );

    // Guardamos el id del objeto para poder actualizarlo luego.
    if (!card.google_object_id) {
      const objectId = `${env.google.issuerId}.card_${card.serial}`;
      await db()
        .from("loyalty_cards")
        .update({ google_object_id: objectId })
        .eq("id", card.id);
    }

    return ok({ url });
  });
}
