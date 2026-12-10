/**
 * Push silencioso a los iPhone que tienen instalado el pase.
 * Apple refresca el pase (`GET /v1/passes/...`) y, si cambió un campo con
 * `changeMessage`, muestra la notificación en pantalla bloqueada.
 *
 * Usa HTTP/2 contra api.push.apple.com y un JWT ES256 (.p8 de Apple).
 * Sin dependencias externas: node:http2 + jose.
 */
import http2 from "node:http2";
import { SignJWT, importPKCS8 } from "jose";
import { env, b64 } from "../env";

let cached: { token: string; expiresAt: number } | null = null;

async function apnsToken(): Promise<string> {
  if (!env.apns.configured) throw new Error("APNs no está configurado");

  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.expiresAt > now + 300) return cached.token;

  const keyPem = b64(env.apns.key).toString("utf8");
  const key = await importPKCS8(keyPem, "ES256");
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "ES256", kid: env.apns.keyId })
    .setIssuer(env.apple.teamId)
    .setIssuedAt(now)
    .sign(key);

  cached = { token, expiresAt: now + 3000 };
  return token;
}

export interface PushResult {
  sent: number;
  failed: number;
}

/**
 * Envía una notificación de actualización de pase a cada token.
 * El cuerpo va vacío: es un "push de pase", no una notificación visible.
 */
export async function sendPassPushes(pushTokens: string[]): Promise<PushResult> {
  const tokens = [...new Set(pushTokens.filter(Boolean))];
  if (!env.apns.configured) return { sent: 0, failed: 0 };
  if (tokens.length === 0) return { sent: 0, failed: 0 };

  let jwt: string;
  try {
    jwt = await apnsToken();
  } catch (err) {
    console.error("[apns] token", err);
    return { sent: 0, failed: tokens.length };
  }

  const client = http2.connect("https://api.push.apple.com");
  let sent = 0;
  let failed = 0;

  const sendOne = (token: string) =>
    new Promise<void>((resolve) => {
      const req = client.request({
        ":method": "POST",
        ":path": `/3/device/${token}`,
        authorization: `bearer ${jwt}`,
        "apns-topic": env.apple.passTypeId,
        "apns-push-type": "background",
        "content-type": "application/json",
      });

      req.setEncoding("utf8");
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("response", (headers) => {
        const status = Number(headers[":status"] ?? 0);
        if (status === 200) sent += 1;
        else {
          failed += 1;
          if (body) console.error("[apns]", status, body);
        }
        resolve();
      });
      req.on("error", () => {
        failed += 1;
        resolve();
      });
      req.end("{}");
    });

  try {
    // Lotes de 25 para no abrir cientos de streams a la vez.
    for (let i = 0; i < tokens.length; i += 25) {
      await Promise.all(tokens.slice(i, i + 25).map(sendOne));
    }
  } finally {
    client.close();
  }

  return { sent, failed };
}
