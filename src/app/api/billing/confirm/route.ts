/**
 * GET /api/billing/confirm?session_id=...
 * Stripe regresa aquí después del pago. Verificamos contra su API
 * (no confiamos en la URL) y extendemos la licencia 365 días.
 *
 * Sin webhooks: el propio redirect del pago confirma la operación.
 * La extensión es idempotente: recargar esta página no regala otro año.
 */
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { db } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session_id");

  if (!sessionId || !env.stripe.configured) {
    return NextResponse.redirect(new URL("/?pago=error", env.appUrl));
  }

  try {
    const res = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        headers: { authorization: `Bearer ${env.stripe.secretKey}` },
        cache: "no-store",
      },
    );

    if (!res.ok) throw new Error(`Stripe ${res.status}`);

    const session = (await res.json()) as {
      payment_status: string;
      client_reference_id?: string;
      metadata?: { tenant_id?: string };
    };

    const tenantId = session.metadata?.tenant_id || session.client_reference_id;
    if (!tenantId) throw new Error("Sesión sin tenant");

    if (session.payment_status !== "paid") {
      const { data } = await db()
        .from("tenants")
        .select("slug")
        .eq("id", tenantId)
        .maybeSingle();
      const slug = (data?.slug as string) || "";
      return NextResponse.redirect(
        new URL(slug ? `/${slug}/admin?pago=pendiente` : "/?pago=pendiente", env.appUrl),
      );
    }

    // La función SQL bloquea la fila y no extiende dos veces el mismo pago.
    const { data, error } = await db().rpc("extend_plan", {
      p_tenant_id: tenantId,
      p_session_id: sessionId,
    });

    if (error) throw new Error(error.message);

    const result = data as { slug?: string } | null;
    const slug = result?.slug || "";
    return NextResponse.redirect(
      new URL(slug ? `/${slug}/admin?pago=ok` : "/?pago=ok", env.appUrl),
    );
  } catch (err) {
    console.error("[billing] confirm", err);
    return NextResponse.redirect(new URL("/?pago=error", env.appUrl));
  }
}
