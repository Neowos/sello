/**
 * Google Wallet: LoyaltyClass + LoyaltyObject.
 *
 * - La "clase" es el programa del comercio (logo, colores). Se crea una vez.
 * - El "objeto" es la tarjeta de cada cliente (sellos, mensajes).
 * - "Añadir a Google Wallet" se hace con un JWT firmado que incluye el objeto;
 *   Google lo crea cuando el cliente toca el botón.
 * - Para actualizarlo después usamos la REST API con una service account.
 */
import { SignJWT, importPKCS8 } from "jose";
import { env } from "../env";
import type { LoyaltyCard, Promotion, Tenant } from "../types";

const WALLET_API = "https://walletobjects.googleapis.com/walletobjects/v1";
const SCOPE = "https://www.googleapis.com/auth/wallet_object.issuer";

let tokenCache: { token: string; expiresAt: number } | null = null;

export function googleConfigured(): boolean {
  return env.google.configured;
}

function classId(tenant: Tenant): string {
  return tenant.google_class_id || `${env.google.issuerId}.cls_${tenant.slug}`;
}

function objectId(card: LoyaltyCard): string {
  return card.google_object_id || `${env.google.issuerId}.card_${card.serial}`;
}

async function serviceAccountKey() {
  return importPKCS8(env.google.privateKey, "RS256");
}

async function accessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (tokenCache && tokenCache.expiresAt > now + 120) return tokenCache.token;

  const key = await serviceAccountKey();
  const assertion = await new SignJWT({ scope: SCOPE })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .setIssuer(env.google.email)
    .setAudience("https://oauth2.googleapis.com/token")
    .setIssuedAt(now)
    .setExpirationTime(now + 3600)
    .sign(key);

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google auth ${res.status}: ${text}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = { token: data.access_token, expiresAt: now + data.expires_in };
  return data.access_token;
}

async function walletFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await accessToken();
  const extraHeaders = (init.headers ?? {}) as Record<string, string>;
  return fetch(`${WALLET_API}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...extraHeaders,
    },
    cache: "no-store",
  });
}

/** Crea la clase del programa si todavía no existe. */
async function ensureClass(tenant: Tenant): Promise<string> {
  const id = classId(tenant);
  const check = await walletFetch(`/loyaltyClass/${encodeURIComponent(id)}`);
  if (check.ok) return id;

  const body: Record<string, unknown> = {
    id,
    issuerName: tenant.name,
    programName: `${tenant.name} · Club de sellos`,
    reviewStatus: "UNDER_REVIEW",
    hexBackgroundColor: tenant.primary_color,
  };

  if (tenant.logo_url?.startsWith("https://")) {
    body.programLogo = { sourceUri: { uri: tenant.logo_url } };
  }

  const created = await walletFetch("/loyaltyClass", {
    method: "POST",
    body: JSON.stringify(body),
  });

  if (!created.ok && created.status !== 409) {
    const text = await created.text();
    throw new Error(`Google class ${created.status}: ${text}`);
  }

  return id;
}

interface ObjectArgs {
  tenant: Tenant;
  card: LoyaltyCard;
  customerName: string;
  promotion?: Promotion | null;
}

function loyaltyObject({ tenant, card, customerName, promotion }: ObjectArgs) {
  const required = tenant.stamps_required;
  const object: Record<string, unknown> = {
    id: objectId(card),
    classId: classId(tenant),
    state: "ACTIVE",
    accountId: card.serial,
    accountName: customerName || "Cliente",
    loyaltyPoints: {
      label: "SELLOS",
      balance: { string: `${card.stamps}/${required}` },
    },
    textModulesData: [
      {
        id: "stamps",
        header: "TU TARJETA",
        body: `${card.stamps} de ${required} sellos · ${card.rewards} premio(s) disponible(s)`,
      },
      {
        id: "reward",
        header: "PREMIO",
        body: tenant.reward_text,
      },
    ],
    barcode: {
      type: "QR_CODE",
      value: card.serial,
      alternateText: card.short_code,
    },
    hexBackgroundColor: tenant.primary_color,
  };

  if (promotion) {
    object.messages = [
      {
        id: `promo_${promotion.id}`,
        header: promotion.badge || "Promo del día",
        body: promotion.title,
      },
    ];
  }

  return object;
}

/**
 * JWT para el botón "Añadir a Google Wallet".
 * Si el objeto aún no existe, Google lo crea al guardarlo.
 */
export async function googleSaveUrl(args: ObjectArgs, baseUrl: string): Promise<string> {
  await ensureClass(args.tenant);

  const key = await serviceAccountKey();
  const now = Math.floor(Date.now() / 1000);

  const token = await new SignJWT({
    iss: env.google.email,
    aud: "google",
    typ: "savetowallet",
    iat: now,
    exp: now + 3600,
    origins: [new URL(baseUrl).origin],
    payload: { loyaltyObjects: [loyaltyObject(args)] },
  })
    .setProtectedHeader({ alg: "RS256", typ: "JWT" })
    .sign(key);

  return `https://pay.google.com/gp/v/save/${token}`;
}

/**
 * Actualiza la tarjeta existente (sellos / promo).
 * Si el cliente todavía no la guardó en su teléfono, no hacemos nada.
 * Devuelve true si se actualizó.
 */
export async function patchGoogleObject(args: ObjectArgs): Promise<boolean> {
  if (!args.card.google_object_id && !args.promotion) {
    // Sin objeto creado y sin promo: no hay nada que actualizar.
    return false;
  }

  const id = objectId(args.card);
  const body = loyaltyObject(args);

  // Sin promo, no tocamos `messages` para conservar el último mensaje del pase.
  const mask = ["loyaltyPoints", "textModulesData"];
  if (args.promotion) mask.push("messages");

  const res = await walletFetch(
    `/loyaltyObject/${encodeURIComponent(id)}?updateMask=${mask.join(",")}`,
    { method: "PATCH", body: JSON.stringify(body) },
  );

  if (res.status === 404) return false;
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google patch ${res.status}: ${text}`);
  }
  return true;
}
