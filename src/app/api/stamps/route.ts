/**
 * POST /api/stamps
 * body: { slug, code, action: "add" | "redeem", pin? }
 *
 * Funciona de dos maneras:
 *  A) El cajero tiene sesión abierta en su teléfono -> no hace falta PIN.
 *  B) El cliente muestra su código y el cajero teclea su PIN de 4 dígitos.
 */
import { db } from "@/lib/supabase";
import { requireActiveTenant } from "@/lib/tenant";
import { verifyPin } from "@/lib/session";
import { optionalStaffSession } from "@/lib/auth";
import { addStamp, redeemReward } from "@/lib/stamps";
import { stampSchema, firstError } from "@/lib/validation";
import { rateLimit, clientIp } from "@/lib/rate-limit";
import { handle, ok, ApiError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const ip = clientIp(req);
    const allowed = await rateLimit(`stamp:${ip}`, 40, 1);
    if (!allowed) throw new ApiError("Vas muy rápido. Espera unos segundos.", 429);

    const body = await req.json().catch(() => ({}));
    const parsed = stampSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(firstError(parsed.error), 400);

    const slug = String(body.slug ?? "");
    const { code, action, pin } = parsed.data;

    const tenant = await requireActiveTenant(slug);
    const session = await optionalStaffSession(slug);

    // Sin sesión de personal: se exige el PIN de caja.
    if (!session) {
      if (!pin) throw new ApiError("Escribe el PIN de 4 dígitos para confirmar.", 401);
      const allowedPin = await rateLimit(`stamp-pin:${slug}:${ip}`, 25, 10);
      if (!allowedPin) throw new ApiError("Demasiados intentos. Espera 10 minutos.", 429);

      const { data } = await db()
        .from("tenants")
        .select("cashier_pin_hash")
        .eq("id", tenant.id)
        .single();

      if (!data || !verifyPin(pin, data.cashier_pin_hash as string)) {
        throw new ApiError("Ese PIN no es correcto. Revísalo e intenta de nuevo.", 401);
      }
    }

    const result =
      action === "redeem"
        ? await redeemReward(tenant, code, "cashier")
        : await addStamp(tenant, code, "cashier");

    return ok(result);
  });
}
