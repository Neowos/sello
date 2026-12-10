/**
 * POST /api/setup
 * Alta de comercio en 3 minutos. Recibe FormData (por el logo).
 * Crea el tenant, sube el logo, deja la sesión de dueño iniciada.
 */
import { NextResponse } from "next/server";
import { db, uploadLogo } from "@/lib/supabase";
import { setupSchema, firstError } from "@/lib/validation";
import { hashPin, setSessionCookie } from "@/lib/session";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { handle, ApiError } from "@/lib/api";
import { slugify } from "@/lib/codes";
import type { Tenant } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const allowed = await rateLimit(`setup:${clientIp(req)}`, 5, 60);
    if (!allowed) {
      throw new ApiError("Demasiados intentos. Espera unos minutos e intenta de nuevo.", 429);
    }

    const form = await req.formData();
    const raw = Object.fromEntries(form.entries());

    // Si no escribieron enlace, lo derivamos del nombre.
    if (!raw.slug && typeof raw.name === "string") {
      raw.slug = slugify(raw.name);
    }

    const parsed = setupSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(firstError(parsed.error), 400);
    const data = parsed.data;

    // ¿Enlace libre?
    const { data: existing } = await db()
      .from("tenants")
      .select("id")
      .eq("slug", data.slug)
      .maybeSingle();
    if (existing) {
      throw new ApiError("Ese enlace ya está ocupado. Prueba con otro, por ejemplo agregando tu ciudad.", 409);
    }

    // Sin período de prueba: el programa queda inactivo hasta que se activa
    // el plan pagado y coordinado por WhatsApp.
    const now = new Date().toISOString();

    const { data: created, error } = await db()
      .from("tenants")
      .insert({
        slug: data.slug,
        name: data.name,
        category: data.category || null,
        phone: data.phone || null,
        address: data.address || null,
        hours: data.hours || null,
        stamps_required: data.stamps_required,
        reward_text: data.reward_text,
        primary_color: data.primary_color,
        accent_color: data.accent_color,
        owner_pin_hash: hashPin(data.owner_pin),
        cashier_pin_hash: hashPin(data.cashier_pin),
        plan_started_at: now,
        plan_expires_at: now,
        plan_status: "expired",
      })
      .select("*")
      .single();

    if (error || !created) {
      if (error?.code === "23505") {
        throw new ApiError("Ese enlace ya está ocupado. Prueba con otro.", 409);
      }
      console.error("[setup]", error);
      throw new ApiError("No pudimos crear tu programa. Intenta de nuevo.", 500);
    }

    const tenant = created as Tenant;

    // Logo (opcional): si falla, no bloqueamos el alta.
    let logoWarning: string | undefined;
    const logo = form.get("logo");
    if (logo instanceof File && logo.size > 0) {
      try {
        if (logo.size > 2 * 1024 * 1024) {
          logoWarning = "El logo pesaba más de 2 MB y no se subió.";
        } else {
          const url = await uploadLogo(tenant.slug, logo);
          await db().from("tenants").update({ logo_url: url }).eq("id", tenant.id);
        }
      } catch (err) {
        console.warn("[setup] logo", err);
        logoWarning = "No pudimos subir el logo, pero tu programa ya está listo.";
      }
    }

    await setSessionCookie({ tid: tenant.id, slug: tenant.slug, role: "owner" }, 30);

    return NextResponse.json({ ok: true, slug: tenant.slug, logoWarning });
  });
}
