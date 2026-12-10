/**
 * Acceso centralizado a variables de entorno.
 * Se leen de forma perezosa (getters) para que `next build` no falle
 * si alguna integración opcional todavía no está configurada.
 */

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}`);
  }
  return value;
}

function optional(name: string, fallback = ""): string {
  return process.env[name] ?? fallback;
}

export const env = {
  get appUrl(): string {
    return optional("NEXT_PUBLIC_APP_URL", "http://localhost:3000").replace(/\/$/, "");
  },
  get brandName(): string {
    return optional("NEXT_PUBLIC_BRAND_NAME", "Sello");
  },
  get sessionSecret(): string {
    return required("SESSION_SECRET");
  },
  get supabaseUrl(): string {
    return required("NEXT_PUBLIC_SUPABASE_URL");
  },
  get supabaseServiceKey(): string {
    return required("SUPABASE_SERVICE_ROLE_KEY");
  },
  apple: {
    get teamId(): string {
      return optional("APPLE_TEAM_ID");
    },
    get passTypeId(): string {
      return optional("APPLE_PASS_TYPE_ID");
    },
    get wwdr(): string {
      return optional("APPLE_WWDR_CERT_B64");
    },
    get signerCert(): string {
      return optional("APPLE_SIGNER_CERT_B64");
    },
    get signerKey(): string {
      return optional("APPLE_SIGNER_KEY_B64");
    },
    get signerKeyPassphrase(): string {
      return optional("APPLE_SIGNER_KEY_PASSPHRASE");
    },
    get configured(): boolean {
      return Boolean(
        process.env.APPLE_TEAM_ID &&
          process.env.APPLE_PASS_TYPE_ID &&
          process.env.APPLE_SIGNER_CERT_B64 &&
          process.env.APPLE_SIGNER_KEY_B64 &&
          process.env.APPLE_WWDR_CERT_B64,
      );
    },
  },
  apns: {
    get keyId(): string {
      return optional("APNS_KEY_ID");
    },
    get key(): string {
      return optional("APNS_KEY_B64");
    },
    get configured(): boolean {
      return Boolean(process.env.APNS_KEY_ID && process.env.APNS_KEY_B64);
    },
  },
  google: {
    get issuerId(): string {
      return optional("GOOGLE_WALLET_ISSUER_ID");
    },
    get email(): string {
      return optional("GOOGLE_SERVICE_ACCOUNT_EMAIL");
    },
    get privateKey(): string {
      return optional("GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY").replace(/\\n/g, "\n");
    },
    get configured(): boolean {
      return Boolean(
        process.env.GOOGLE_WALLET_ISSUER_ID &&
          process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
          process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
      );
    },
  },
  stripe: {
    get secretKey(): string {
      return optional("STRIPE_SECRET_KEY");
    },
    get priceId(): string {
      return optional("STRIPE_PRICE_ID");
    },
    get configured(): boolean {
      return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
    },
  },
};

/** Convierte un base64 en Buffer (certificados de Apple). */
export function b64(value: string): Buffer {
  return Buffer.from(value, "base64");
}
