/**
 * POST /api/billing/checkout
 * Crea una sesión de pago de Stripe (anualidad de $200).
 * El precio se configura en Stripe (STRIPE_PRICE_ID) para poder cambiarlo
 * sin tocar código ni hacer deploy.
 */
import { env } from "@/lib/env";
import { requireTenant } from "@/lib/tenant";
import { requireOwner } from "@/lib/auth";
import { handle, ok, ApiError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug ?? "");

    await requireOwner(slug);
    const tenant = await requireTenant(slug);

    if (!env.stripe.configured) {
      throw new ApiError(
        "El pago en línea todavía no está activado. Escríbenos para renovar tu plan.",
        503,
      );
    }

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("line_items[0][price]", env.stripe.priceId);
    params.set("line_items[0][quantity]", "1");
    params.set("client_reference_id", tenant.id);
    params.set("metadata[tenant_id]", tenant.id);
    params.set("success_url", `${env.appUrl}/api/billing/confirm?session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${env.appUrl}/${tenant.slug}/admin`);

    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        authorization: `Bearer ${env.stripe.secretKey}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      cache: "no-store",
    });

    if (!res.ok) {
      const text = await res.text();
      console.error("[stripe] checkout", res.status, text);
      throw new ApiError("No pudimos abrir el pago. Intenta de nuevo en un momento.", 502);
    }

    const session = (await res.json()) as { url?: string };
    if (!session.url) throw new ApiError("El pago no devolvió un enlace válido.", 502);

    return ok({ url: session.url });
  });
}
