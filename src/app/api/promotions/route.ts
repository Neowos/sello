/**
 * GET  /api/promotions?slug=...  -> ofertas activas (público)
 * POST /api/promotions           -> crear + publicar + notificar (dueño)
 */
import { db } from "@/lib/supabase";
import { requireTenant } from "@/lib/tenant";
import { requireOwner } from "@/lib/auth";
import { publishPromotion } from "@/lib/notify";
import { promotionSchema, firstError } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { handle, ok, ApiError } from "@/lib/api";
import type { Promotion } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// En Vercel Pro permite hasta 60 s para el fan-out de notificaciones.
export const maxDuration = 60;

export async function GET(req: Request) {
  return handle(async () => {
    const slug = new URL(req.url).searchParams.get("slug") ?? "";
    const tenant = await requireTenant(slug);

    const today = new Date().toISOString().slice(0, 10);
    const { data } = await db()
      .from("promotions")
      .select("id, title, description, badge, starts_at, ends_at")
      .eq("tenant_id", tenant.id)
      .eq("active", true)
      .gte("ends_at", today)
      .order("created_at", { ascending: false })
      .limit(10);

    return ok({ promotions: data ?? [] });
  });
}

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug ?? "");

    await requireOwner(slug);
    const tenant = await requireTenant(slug);

    const allowed = await rateLimit(`promo:${tenant.id}:${clientIp(req)}`, 10, 60);
    if (!allowed) throw new ApiError("Demasiadas publicaciones seguidas. Espera un momento.", 429);

    const parsed = promotionSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(firstError(parsed.error), 400);
    const { title, description, badge, days } = parsed.data;

    const start = new Date();
    const end = new Date(Date.now() + days * 86_400_000);

    const { data: created, error } = await db()
      .from("promotions")
      .insert({
        tenant_id: tenant.id,
        title,
        description: description || null,
        badge: badge || null,
        starts_at: start.toISOString().slice(0, 10),
        ends_at: end.toISOString().slice(0, 10),
        active: true,
      })
      .select("*")
      .single();

    if (error || !created) throw new ApiError("No pudimos publicar la oferta.", 500);

    const promotion = created as Promotion;
    const notify = await publishPromotion(tenant, promotion);

    return ok({
      promotion: {
        id: promotion.id,
        title: promotion.title,
        badge: promotion.badge,
        ends_at: promotion.ends_at,
      },
      notify,
    });
  });
}
