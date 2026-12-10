/**
 * Cliente de Supabase SOLO para servidor.
 * Usa la service_role key: ignora RLS y por eso nunca debe importarse
 * desde un componente de cliente ("use client").
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (!client) {
    client = createClient(env.supabaseUrl, env.supabaseServiceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { headers: { "x-application-name": "sello" } },
    });
  }
  return client;
}

/** Sube un logo al bucket público y devuelve su URL. */
export async function uploadLogo(
  tenantSlug: string,
  file: File,
): Promise<string> {
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${tenantSlug}/${Date.now()}.${ext}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  const { error } = await db()
    .storage.from("logos")
    .upload(path, bytes, { contentType: file.type, upsert: true });

  if (error) throw new Error(`No se pudo subir el logo: ${error.message}`);

  const { data } = db().storage.from("logos").getPublicUrl(path);
  return data.publicUrl;
}
