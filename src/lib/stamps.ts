/**
 * Lógica de sellos: buscar tarjeta, sumar y canjear.
 * Toda la parte crítica (cooldown, premios, licencia) vive en SQL
 * para que sea atómica; aquí solo traducimos a lenguaje humano.
 */
import { db } from "./supabase";
import { ApiError, pgMessage } from "./api";
import type { Actor, LoyaltyCard, Tenant } from "./types";
import { syncCardWallets } from "./notify";

type CardWithCustomer = LoyaltyCard & { customers: { name: string } | null };

/** Limpia el código: mayúsculas y solo letras/números. */
function normalize(code: string): string {
  return code.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export async function findCard(tenantId: string, code: string): Promise<CardWithCustomer> {
  const clean = normalize(code);
  if (clean.length < 4) {
    throw new ApiError("Escribe el código de la tarjeta (6 letras o el número del pase).", 400);
  }

  const { data, error } = await db()
    .from("loyalty_cards")
    .select("*, customers(name)")
    .eq("tenant_id", tenantId)
    .or(`serial.eq.${clean},short_code.eq.${clean}`)
    .maybeSingle();

  if (error) throw new ApiError("No pudimos buscar la tarjeta. Intenta de nuevo.", 500);
  if (!data) {
    throw new ApiError("No encontramos esa tarjeta. Revisa el código e intenta de nuevo.", 404);
  }
  return data as CardWithCustomer;
}

export interface StampOutcome {
  serial: string;
  short_code: string;
  customer: string;
  stamps: number;
  required: number;
  rewards: number;
  earned: boolean;
  message: string;
}

export async function addStamp(
  tenant: Tenant,
  code: string,
  actor: Actor,
): Promise<StampOutcome> {
  const card = await findCard(tenant.id, code);

  const { data, error } = await db().rpc("add_stamp", {
    p_card_id: card.id,
    p_actor: actor,
  });

  if (error) {
    const mapped = pgMessage({ message: error.message, details: error.details });
    throw new ApiError(mapped.message, mapped.status);
  }

  const result = data as {
    stamps: number;
    required: number;
    rewards: number;
    earned: number;
  };

  const { data: fresh } = await db()
    .from("loyalty_cards")
    .select("*")
    .eq("id", card.id)
    .maybeSingle();

  if (fresh) {
    // Sincroniza pases en segundo plano lógico: si falla, la caja sigue.
    await syncCardWallets(tenant, fresh as LoyaltyCard);
  }

  const earned = result.earned === 1;
  const customer = card.customers?.name || "Cliente";

  return {
    serial: card.serial,
    short_code: card.short_code,
    customer,
    stamps: result.stamps,
    required: result.required,
    rewards: result.rewards,
    earned,
    message: earned
      ? `¡${customer} completó la tarjeta! Tiene ${result.rewards} premio(s) para canjear.`
      : `Sello ${result.stamps} de ${result.required} para ${customer}.`,
  };
}

export async function redeemReward(
  tenant: Tenant,
  code: string,
  actor: Actor,
): Promise<StampOutcome> {
  const card = await findCard(tenant.id, code);

  const { data, error } = await db().rpc("redeem_reward", {
    p_card_id: card.id,
    p_actor: actor,
  });

  if (error) {
    const mapped = pgMessage({ message: error.message, details: error.details });
    throw new ApiError(mapped.message, mapped.status);
  }

  const result = data as { stamps: number; required: number; rewards: number };

  const { data: fresh } = await db()
    .from("loyalty_cards")
    .select("*")
    .eq("id", card.id)
    .maybeSingle();

  if (fresh) await syncCardWallets(tenant, fresh as LoyaltyCard);

  const customer = card.customers?.name || "Cliente";

  return {
    serial: card.serial,
    short_code: card.short_code,
    customer,
    stamps: result.stamps,
    required: result.required,
    rewards: result.rewards,
    earned: false,
    message: `Premio canjeado. A ${customer} le quedan ${result.rewards} premio(s).`,
  };
}
