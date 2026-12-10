/**
 * GET /api/wallet/apple/{serial}
 * Descarga el .pkpass firmado de una tarjeta.
 */
import { db } from "@/lib/supabase";
import { env } from "@/lib/env";
import { appleConfigured } from "@/lib/wallet/apple";
import { applePassForCard } from "@/lib/wallet/passes";
import { handle, fail } from "@/lib/api";
import type { LoyaltyCard } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ serial: string }> },
) {
  return handle(async () => {
    if (!appleConfigured()) {
      return fail("Apple Wallet todavía no está activado para este negocio.", 503);
    }

    const { serial } = await params;

    const { data } = await db()
      .from("loyalty_cards")
      .select("*")
      .eq("serial", serial.toUpperCase())
      .maybeSingle();

    if (!data) return fail("No encontramos esa tarjeta.", 404);

    const card = data as LoyaltyCard;
    const buffer = await applePassForCard(card, env.appUrl);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "content-type": "application/vnd.apple.pkpass",
        "content-disposition": `attachment; filename="${card.short_code}.pkpass"`,
        "cache-control": "no-store",
      },
    });
  });
}
