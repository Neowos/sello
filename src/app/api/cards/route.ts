/**
 * POST /api/cards  -> alta de tarjeta para el cliente final
 * GET  /api/cards?serial=...&slug=... -> estado de una tarjeta
 */
import { db } from "@/lib/supabase";
import { requireActiveTenant, requireTenant } from "@/lib/tenant";
import { joinSchema, firstError } from "@/lib/validation";
import { newSerial, newShortCode } from "@/lib/codes";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { handle, ok, ApiError } from "@/lib/api";
import type { LoyaltyCard } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const allowed = await rateLimit(`join:${clientIp(req)}`, 20, 60);
    if (!allowed) throw new ApiError("Demasiados intentos. Espera un momento.", 429);

    const body = await req.json().catch(() => ({}));
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(firstError(parsed.error), 400);
    const { name, email, phone } = parsed.data;

    const slug = String(body.slug ?? "");
    const tenant = await requireActiveTenant(slug);

    const cleanEmail = email?.trim().toLowerCase() || null;
    const cleanPhone = phone?.trim() || null;

    // Si ya existe un cliente con ese correo o teléfono, reutilizamos su tarjeta.
    let customerId: string | null = null;
    if (cleanEmail || cleanPhone) {
      // Consultas separadas para no inyectar valores en el filtro de PostgREST.
      let existingCustomer: { id: string } | null = null;
      if (cleanEmail) {
        const { data } = await db()
          .from("customers")
          .select("id")
          .eq("tenant_id", tenant.id)
          .eq("email", cleanEmail)
          .limit(1)
          .maybeSingle();
        existingCustomer = (data as { id: string } | null) ?? null;
      }
      if (!existingCustomer && cleanPhone) {
        const { data } = await db()
          .from("customers")
          .select("id")
          .eq("tenant_id", tenant.id)
          .eq("phone", cleanPhone)
          .limit(1)
          .maybeSingle();
        existingCustomer = (data as { id: string } | null) ?? null;
      }

      if (existingCustomer) {
        customerId = existingCustomer.id as string;
        const { data: existingCard } = await db()
          .from("loyalty_cards")
          .select("*")
          .eq("tenant_id", tenant.id)
          .eq("customer_id", customerId)
          .maybeSingle();

        if (existingCard) {
          const card = existingCard as LoyaltyCard;
          return ok({
            serial: card.serial,
            short_code: card.short_code,
            stamps: card.stamps,
            required: tenant.stamps_required,
            rewards: card.rewards,
            returning: true,
          });
        }
      }
    }

    if (!customerId) {
      const { data: customer, error: customerError } = await db()
        .from("customers")
        .insert({ tenant_id: tenant.id, name, email: cleanEmail, phone: cleanPhone })
        .select("id")
        .single();
      if (customerError || !customer) throw new ApiError("No pudimos crear tu tarjeta.", 500);
      customerId = customer.id as string;
    }

    // Reintenta si (rara vez) choca un código.
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data: card, error } = await db()
        .from("loyalty_cards")
        .insert({
          tenant_id: tenant.id,
          customer_id: customerId,
          serial: newSerial(),
          short_code: newShortCode(),
        })
        .select("*")
        .single();

      if (!error && card) {
        const created = card as LoyaltyCard;
        return ok({
          serial: created.serial,
          short_code: created.short_code,
          stamps: 0,
          required: tenant.stamps_required,
          rewards: 0,
          returning: false,
        });
      }

      if (error && error.code !== "23505") {
        console.error("[cards] insert", error);
        throw new ApiError("No pudimos crear tu tarjeta. Intenta de nuevo.", 500);
      }
    }

    throw new ApiError("No pudimos generar un código único. Intenta de nuevo.", 500);
  });
}

export async function GET(req: Request) {
  return handle(async () => {
    const url = new URL(req.url);
    const slug = url.searchParams.get("slug") ?? "";
    const serial = (url.searchParams.get("serial") ?? "").toUpperCase();

    if (!slug || serial.length < 8) throw new ApiError("Tarjeta no encontrada.", 404);

    const tenant = await requireTenant(slug);

    const { data } = await db()
      .from("loyalty_cards")
      .select("serial, short_code, stamps, rewards, total_stamps, last_stamp_at, customers(name)")
      .eq("tenant_id", tenant.id)
      .eq("serial", serial)
      .maybeSingle();

    if (!data) throw new ApiError("No encontramos esa tarjeta.", 404);

    const card = data as unknown as {
      serial: string;
      short_code: string;
      stamps: number;
      rewards: number;
      total_stamps: number;
      last_stamp_at: string | null;
      customers: { name: string } | null;
    };

    return ok({
      serial: card.serial,
      short_code: card.short_code,
      customer: card.customers?.name ?? "Cliente",
      stamps: card.stamps,
      rewards: card.rewards,
      total_stamps: card.total_stamps,
      required: tenant.stamps_required,
      last_stamp_at: card.last_stamp_at,
    });
  });
}
