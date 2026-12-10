/**
 * Web service de Apple Wallet (el que Apple llama solo).
 *
 * Rutas:
 *   POST   /v1/devices/:device/registrations/:passType/:serial   -> registrar push
 *   DELETE /v1/devices/:device/registrations/:passType/:serial   -> desregistrar
 *   GET    /v1/devices/:device/registrations/:passType           -> seriales a actualizar
 *   GET    /v1/passes/:passType/:serial                          -> .pkpass actualizado
 *   POST   /v1/log                                               -> logs de Apple
 *
 * Apple manda `Authorization: ApplePass <authenticationToken>`, el mismo
 * token que va dentro del pase.
 */
import { db } from "@/lib/supabase";
import { env } from "@/lib/env";
import { appleConfigured } from "@/lib/wallet/apple";
import { applePassForCard } from "@/lib/wallet/passes";
import type { LoyaltyCard } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Ctx {
  params: Promise<{ path: string[] }>;
}

function unauthorized() {
  return new Response("Unauthorized", { status: 401 });
}

async function authorizedCard(req: Request, serial: string): Promise<LoyaltyCard | null> {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.replace(/^ApplePass\s+/i, "").trim();
  if (!token) return null;

  const { data } = await db()
    .from("loyalty_cards")
    .select("*")
    .eq("serial", serial)
    .maybeSingle();

  if (!data) return null;
  const card = data as LoyaltyCard;
  return card.apple_auth_token === token ? card : null;
}

export async function POST(req: Request, { params }: Ctx) {
  const { path } = await params;

  if (path[0] === "log") {
    const text = await req.text().catch(() => "");
    console.warn("[apple-log]", text.slice(0, 500));
    return new Response(null, { status: 200 });
  }

  if (path[0] === "devices" && path[2] === "registrations" && path.length === 5) {
    const [, deviceId, , passType, serial] = path;
    if (!appleConfigured() || passType !== env.apple.passTypeId) return unauthorized();

    const card = await authorizedCard(req, serial);
    if (!card) return unauthorized();

    const body = (await req.json().catch(() => ({}))) as { pushToken?: string };
    if (!body.pushToken) return new Response("Bad Request", { status: 400 });

    const { error } = await db().from("wallet_registrations").upsert(
      {
        device_library_id: deviceId,
        pass_type_id: passType,
        serial,
        push_token: body.pushToken,
        card_id: card.id,
      },
      { onConflict: "device_library_id,pass_type_id,serial" },
    );

    if (error) return new Response("Error", { status: 500 });
    return new Response(null, { status: 201 });
  }

  return new Response("Not Found", { status: 404 });
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { path } = await params;

  if (path[0] === "devices" && path[2] === "registrations" && path.length === 5) {
    const [, deviceId, , passType, serial] = path;
    if (!appleConfigured() || passType !== env.apple.passTypeId) return unauthorized();

    const card = await authorizedCard(req, serial);
    if (!card) return unauthorized();

    await db()
      .from("wallet_registrations")
      .delete()
      .eq("device_library_id", deviceId)
      .eq("pass_type_id", passType)
      .eq("serial", serial);

    return new Response(null, { status: 200 });
  }

  return new Response("Not Found", { status: 404 });
}

export async function GET(req: Request, { params }: Ctx) {
  const { path } = await params;

  // Lista de seriales que cambiaron desde `passesUpdatedSince`.
  if (path[0] === "devices" && path[2] === "registrations" && path.length === 4) {
    const [, deviceId, , passType] = path;
    if (!appleConfigured() || passType !== env.apple.passTypeId) return unauthorized();

    const since = new URL(req.url).searchParams.get("passesUpdatedSince");

    const { data } = await db()
      .from("wallet_registrations")
      .select("serial")
      .eq("device_library_id", deviceId)
      .eq("pass_type_id", passType);

    if (!data || data.length === 0) return new Response(null, { status: 204 });

    const serials = data.map((r) => r.serial as string);

    if (!since) {
      return Response.json({
        serialNumbers: serials,
        lastUpdated: new Date().toISOString(),
      });
    }

    const sinceTime = new Date(since).getTime();
    const { data: cards } = await db()
      .from("loyalty_cards")
      .select("serial, updated_at")
      .in("serial", serials);

    const changed = (cards ?? []).filter(
      (c) => new Date(c.updated_at as string).getTime() > sinceTime,
    );

    if (changed.length === 0) return new Response(null, { status: 204 });

    const latest = changed
      .map((c) => new Date(c.updated_at as string).getTime())
      .reduce((a, b) => Math.max(a, b), 0);

    return Response.json({
      serialNumbers: changed.map((c) => c.serial),
      lastUpdated: new Date(latest).toISOString(),
    });
  }

  // Pase actualizado.
  if (path[0] === "passes" && path.length === 3) {
    const [, passType, serial] = path;
    if (!appleConfigured() || passType !== env.apple.passTypeId) return unauthorized();

    const card = await authorizedCard(req, serial);
    if (!card) return unauthorized();

    const buffer = await applePassForCard(card, env.appUrl);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "content-type": "application/vnd.apple.pkpass",
        "last-modified": new Date(card.updated_at).toUTCString(),
        "cache-control": "no-store",
      },
    });
  }

  return new Response("Not Found", { status: 404 });
}
