/**
 * PATCH /api/tenant
 * Ajustes del comercio (solo dueño). Todo es opcional.
 */
import { z } from "zod";
import { db } from "@/lib/supabase";
import { requireOwner } from "@/lib/auth";
import { requireTenant } from "@/lib/tenant";
import { handle, ok, ApiError } from "@/lib/api";
import { hexColor } from "@/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre").max(80).optional(),
  category: z.string().trim().max(40).optional(),
  reward_text: z.string().trim().min(3, "Describe el premio").max(80).optional(),
  stamps_required: z.coerce.number().int().min(3, "Mínimo 3 sellos").max(20, "Máximo 20 sellos").optional(),
  address: z.string().trim().max(120).optional(),
  hours: z.string().trim().max(80).optional(),
  phone: z.string().trim().max(30).optional(),
  primary_color: hexColor.optional(),
  accent_color: hexColor.optional(),
});

export async function PATCH(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug ?? "");

    await requireOwner(slug);
    const tenant = await requireTenant(slug);

    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(parsed.error.issues[0]?.message ?? "Revisa los datos.", 400);
    }

    const patch = Object.fromEntries(
      Object.entries(parsed.data).filter(([, v]) => v !== undefined),
    );

    if (Object.keys(patch).length === 0) return ok({ updated: false });

    const { error } = await db().from("tenants").update(patch).eq("id", tenant.id);
    if (error) throw new ApiError("No pudimos guardar los cambios.", 500);

    return ok({ updated: true });
  });
}
