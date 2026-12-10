/**
 * Generación del pase de Apple Wallet (.pkpass) firmado.
 *
 * Requisitos (una sola vez):
 *  1. Apple Developer Program ($99/año)
 *  2. Pass Type ID creado (ej: pass.com.midominio.sello)
 *  3. Certificado de firma + llave privada exportados como .pem
 *  4. Certificado WWDR G4 de Apple
 * Todos se cargan desde variables de entorno en base64.
 */
import { PKPass } from "passkit-generator";
import { env, b64 } from "../env";
import { buildPassAssets } from "./apple-assets";
import type { LoyaltyCard, Promotion, Tenant } from "../types";

export function appleConfigured(): boolean {
  return env.apple.configured;
}

function hexToRgb(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgb(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255})`;
}

/** Texto blanco o negro según el brillo del fondo. */
function contrastText(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 0.62 ? "rgb(17,24,39)" : "rgb(255,255,255)";
}

interface BuildArgs {
  tenant: Tenant;
  card: LoyaltyCard;
  promotion?: Promotion | null;
  baseUrl: string;
  customerName?: string;
}

export async function buildApplePass({
  tenant,
  card,
  promotion,
  baseUrl,
  customerName,
}: BuildArgs): Promise<Buffer> {
  if (!appleConfigured()) {
    throw new Error("Apple Wallet no está configurado");
  }

  const assets = await buildPassAssets({
    primary: tenant.primary_color,
    accent: tenant.accent_color,
    logoUrl: tenant.logo_url,
    stamps: card.stamps,
    required: tenant.stamps_required,
  });

  const promoValue = promotion
    ? `${promotion.badge ? promotion.badge + " · " : ""}${promotion.title} · ${new Date(
        promotion.ends_at + "T12:00:00",
      ).toLocaleDateString("es-MX", { day: "2-digit", month: "short" })}`
    : "Sin promo por ahora";

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: env.apple.passTypeId,
    serialNumber: card.serial,
    teamIdentifier: env.apple.teamId,
    organizationName: tenant.name,
    description: `${tenant.name} · Tarjeta de sellos`,
    logoText: tenant.name,
    backgroundColor: hexToRgb(tenant.primary_color),
    foregroundColor: contrastText(tenant.primary_color),
    labelColor: hexToRgb(tenant.accent_color),
    sharingProhibited: false,
    webServiceURL: `${baseUrl}/api/wallet/apple`,
    authenticationToken: card.apple_auth_token,
    barcode: {
      format: "PKBarcodeFormatQR",
      message: card.serial,
      messageEncoding: "iso-8859-1",
      altText: card.short_code,
    },
    storeCard: {
      primaryFields: [
        {
          key: "stamps",
          label: "SELLOS",
          value: `${card.stamps} de ${tenant.stamps_required}`,
          // Con 0 sellos no avisamos: acaba de completar la tarjeta y el
          // aviso del premio es el que debe verse.
          ...(card.stamps > 0
            ? { changeMessage: `¡Sumaste un sello! Llevas %@ de ${tenant.stamps_required}.` }
            : {}),
        },
      ],
      secondaryFields: [
        {
          key: "rewards",
          label: "PREMIO(S)",
          value: `${card.rewards}`,
          // Solo avisamos cuando gana un premio, no cuando lo canjea.
          ...(card.rewards > 0
            ? { changeMessage: "¡Tienes %@ premio(s) para canjear!" }
            : {}),
        },
      ],
      auxiliaryFields: [
        {
          key: "promo",
          label: "PROMO",
          value: promoValue,
          // Solo avisamos cuando hay una promo nueva; al vencer se actualiza
          // en silencio para no decir “Nueva promo: sin promo”.
          ...(promotion ? { changeMessage: "Nueva promo: %@" } : {}),
        },
      ],
      backFields: [
        {
          key: "customer",
          label: "TARJETA DE",
          value: customerName || "Cliente",
        },
        {
          key: "reward_text",
          label: "TU PREMIO",
          value: tenant.reward_text,
        },
        {
          key: "code",
          label: "CÓDIGO PARA EL CAJERO",
          value: card.short_code,
        },
        {
          key: "address",
          label: "DIRECCIÓN",
          value: tenant.address || "—",
        },
        {
          key: "hours",
          label: "HORARIO",
          value: tenant.hours || "—",
        },
        {
          key: "help",
          label: "¿DUDAS?",
          value: `Escríbenos al ${tenant.phone || "negocio"} o visita ${baseUrl}/${tenant.slug}`,
        },
      ],
    },
  };

  const pass = new PKPass(
    {
      "icon.png": assets.icon,
      "icon@2x.png": assets.icon2x,
      "logo.png": assets.logo,
      "logo@2x.png": assets.logo2x,
      "strip.png": assets.strip,
      "strip@2x.png": assets.strip2x,
      "pass.json": Buffer.from(JSON.stringify(passJson)),
    },
    {
      wwdr: b64(env.apple.wwdr),
      signerCert: b64(env.apple.signerCert),
      signerKey: b64(env.apple.signerKey),
      signerKeyPassphrase: env.apple.signerKeyPassphrase || undefined,
    },
  );

  return pass.getAsBuffer();
}
