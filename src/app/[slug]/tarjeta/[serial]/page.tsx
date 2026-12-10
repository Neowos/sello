import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/supabase";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { activePromotion } from "@/lib/promotions";
import { Logo } from "@/components/ui";
import { colsVar, themeVars } from "@/lib/theme";
import { WalletButtons } from "./wallet-buttons";
import type { LoyaltyCard } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  return { title: tenant ? `Mi tarjeta · ${tenant.name}` : "Tarjeta no encontrada" };
}

export default async function CardPage({
  params,
}: {
  params: Promise<{ slug: string; serial: string }>;
}) {
  const { slug, serial } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const { data } = await db()
    .from("loyalty_cards")
    .select("*, customers(name)")
    .eq("tenant_id", tenant.id)
    .eq("serial", serial.toUpperCase())
    .maybeSingle();

  if (!data) notFound();

  const card = data as LoyaltyCard & { customers: { name: string } | null };
  const promo = await activePromotion(tenant.id);
  const active = planActive(tenant);
  const cols = tenant.stamps_required > 10 ? 5 : 4;
  const missing = Math.max(0, tenant.stamps_required - card.stamps);

  // QR para que el cajero pueda escanear la tarjeta aunque no use Wallet.
  const qr = await QRCode.toDataURL(card.serial, {
    width: 360,
    margin: 1,
    color: { dark: "#14181f", light: "#ffffff" },
  });

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  return (
    <main className="wrap" style={theme}>
      <header className="row between" style={{ paddingTop: 6 }}>
        <Link href={`/${tenant.slug}`} className="strong">← {tenant.name}</Link>
        <Logo tenant={tenant} size={34} />
      </header>

      <div className="stack" style={{ marginTop: 16 }}>
        {!active ? (
          <div className="card" style={{ borderColor: "#fde68a", background: "#fffbeb" }}>
            <b>Programa en pausa</b>
            <p className="small" style={{ marginTop: 6 }}>
              Tus sellos están guardados. El negocio está renovando su plan.
            </p>
          </div>
        ) : null}

        <section className="pass">
          <div className="row between" style={{ alignItems: "flex-start" }}>
            <div>
              <div className="eyebrow" style={{ color: "rgba(255,255,255,.55)" }}>TARJETA DE SELLOS</div>
              <h2 style={{ color: "#fff", marginTop: 4 }}>{card.customers?.name ?? "Cliente"}</h2>
            </div>
            <span
              className="badge"
              style={{ background: "rgba(255,255,255,.16)", color: "#fff" }}
            >
              {card.stamps}/{tenant.stamps_required}
            </span>
          </div>

          <div className="stamp-grid" style={colsVar(cols, { marginTop: 18 })}>
            {Array.from({ length: tenant.stamps_required }).map((_, i) => (
              <div key={i} className={`stamp ${i < card.stamps ? "on" : ""}`}>
                {i < card.stamps ? "✓" : i + 1}
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, padding: "12px 14px", borderRadius: 14, background: "rgba(255,255,255,.1)" }}>
            {card.rewards > 0 ? (
              <p className="small" style={{ fontWeight: 700 }}>
                🎁 Tienes {card.rewards} premio(s) para canjear: {tenant.reward_text}
              </p>
            ) : (
              <p className="small">
                Te faltan <b>{missing}</b> sello{missing === 1 ? "" : "s"} para: {tenant.reward_text}
              </p>
            )}
          </div>

          {promo ? (
            <div style={{ marginTop: 10, padding: "10px 14px", borderRadius: 14, background: "rgba(255,255,255,.08)" }}>
              <div className="eyebrow" style={{ color: "rgba(255,255,255,.55)" }}>PROMO ACTIVA</div>
              <p className="small strong" style={{ marginTop: 2 }}>
                {promo.badge ? `${promo.badge} · ` : ""}{promo.title}
              </p>
            </div>
          ) : null}
        </section>

        <section className="card center">
          <div className="eyebrow">MUÉSTRALA EN CAJA</div>
          <div className="qr-box" style={{ margin: "12px auto 6px", maxWidth: 220 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt="Código QR de tu tarjeta" />
          </div>
          <div
            style={{
              fontSize: "1.9rem",
              fontWeight: 850,
              letterSpacing: "0.2em",
              margin: "6px 0 4px",
              color: "var(--brand)",
            }}
          >
            {card.short_code}
          </div>
          <p className="tiny muted">
            El cajero escanea este código o teclea las 6 letras para sumar tu sello.
          </p>
        </section>

        <WalletButtons
          slug={tenant.slug}
          serial={card.serial}
          appleReady={Boolean(process.env.APPLE_SIGNER_CERT_B64)}
          googleReady={Boolean(process.env.GOOGLE_WALLET_ISSUER_ID)}
        />

        <div className="card card-flat">
          <b className="small">Guarda tu tarjeta en el teléfono</b>
          <p className="small muted" style={{ marginTop: 6 }}>
            Así no la pierdes, el contador se actualiza solo y te llegan las ofertas del negocio.
          </p>
        </div>

        <Link href={`/${tenant.slug}`} className="btn btn-ghost">
          Ver el negocio y sus ofertas
        </Link>
      </div>
    </main>
  );
}
