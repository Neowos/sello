/**
 * POST /api/auth
 * body: { action: "login" | "cashier" | "logout", slug?, pin? }
 *
 * - login:  PIN de 6 dígitos del dueño -> sesión de 30 días
 * - cashier: PIN de 4 dígitos de caja   -> sesión de 12 horas
 * - logout: borra la cookie
 */
import { z } from "zod";
import { db } from "@/lib/supabase";
import { verifyPin, setSessionCookie, clearSessionCookie } from "@/lib/session";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { handle, ok, ApiError } from "@/lib/api";
import { slugSchema } from "@/lib/validation";
import type { Tenant } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["login", "cashier", "logout"]),
  slug: slugSchema.optional(),
  pin: z.string().regex(/^\d{4,6}$/).optional(),
});

export async function POST(req: Request) {
  return handle(async () => {
    const body = bodySchema.safeParse(await req.json().catch(() => ({})));
    if (!body.success) throw new ApiError("Datos incompletos.", 400);

    const { action, slug, pin } = body.data;

    if (action === "logout") {
      await clearSessionCookie();
      return ok();
    }

    if (!slug || !pin) throw new ApiError("Escribe tu PIN.", 400);

    const ip = clientIp(req);
    const windowMinutes = 10;
    const allowed = await rateLimit(`auth:${action}:${slug}:${ip}`, 8, windowMinutes);
    if (!allowed) {
      throw new ApiError(
        "Demasiados intentos fallidos. Espera 10 minutos y vuelve a intentar.",
        429,
      );
    }

    const { data } = await db()
      .from("tenants")
      .select("id, slug, owner_pin_hash, cashier_pin_hash")
      .eq("slug", slug)
      .maybeSingle();

    const tenant = data as Pick<Tenant, "id" | "slug" | "owner_pin_hash" | "cashier_pin_hash"> | null;

    // Mismo mensaje siempre: no revelamos si el negocio existe o no.
    const wrong = new ApiError("Ese PIN no es correcto. Revísalo e intenta de nuevo.", 401);
    if (!tenant) throw wrong;

    if (action === "login") {
      if (!verifyPin(pin, tenant.owner_pin_hash)) throw wrong;
      await setSessionCookie({ tid: tenant.id, slug: tenant.slug, role: "owner" }, 30);
      return ok({ role: "owner" });
    }

    if (!verifyPin(pin, tenant.cashier_pin_hash)) throw wrong;
    // Sesión de caja: 12 horas (0.5 días) para no dejarla abierta para siempre.
    await setSessionCookie({ tid: tenant.id, slug: tenant.slug, role: "cashier" }, 0.5);
    return ok({ role: "cashier" });
  });
}
