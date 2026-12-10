import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { db } from "@/lib/supabase";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { activePromotion } from "@/lib/promotions";
import { ThemeToggle } from "@/components/theme-toggle";
import { themeVars } from "@/lib/theme";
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
  const progress = Math.min(100, Math.round((card.stamps / tenant.stamps_required) * 100));

  const qr = await QRCode.toDataURL(card.serial, {
    width: 360,
    margin: 1,
    color: { dark: "#251819", light: "#ffffff" },
  });

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  return (
    <div
      className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased"
      style={theme}
    >
      {/* Cabecera superior contextual */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
        <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <Link
            href={`/${tenant.slug}`}
            className="inline-flex items-center gap-2 text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_back</span>
            <span className="font-label text-label-lg">Vitrina del comercio</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-whatsapp-green dark:text-dark-tertiary">
              <span className="material-symbols-outlined text-[14px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                fiber_manual_record
              </span>
              <span className="font-label text-label-md">{active ? "Activo hoy" : "En pausa"}</span>
            </span>
            <ThemeToggle className="border border-light-outline-variant dark:border-dark-outline-variant !bg-light-surface-container-lowest dark:!bg-dark-surface-container !text-light-on-surface dark:!text-dark-on-surface" />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-5 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: tarjeta de sellos y Wallet */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <article className="bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary rounded-2xl p-6 shadow-xl flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">storefront</span>
                </div>
                <div className="flex flex-col">
                  <h1 className="font-headline text-title-lg text-light-on-primary">{tenant.name}</h1>
                  <span className="font-label text-label-md text-light-on-primary/80">
                    {card.customers?.name ?? "Cliente"} · Tarjeta de visitas
                  </span>
                </div>
              </div>

              <span className="font-mono text-mono-md px-3 py-1 rounded-full bg-light-surface-container-lowest/15 text-light-on-primary tabular-nums shrink-0">
                {card.short_code}
              </span>
            </div>

            {/* Progreso de sellos */}
            <div className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-headline text-headline-md text-light-on-primary tabular-nums">
                  {card.stamps} de {tenant.stamps_required} sellos
                </span>
                <span className="font-label text-label-md text-light-on-primary/85">
                  {card.rewards > 0
                    ? `${card.rewards} premio(s) disponible(s)`
                    : `Faltan ${missing} para tu premio`}
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-light-surface-container-lowest/20 overflow-hidden">
                <div className="h-full rounded-full bg-light-surface-container-lowest" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {/* Cuadrícula de sellos */}
            <div className="grid grid-cols-4 gap-2.5">
              {Array.from({ length: tenant.stamps_required }).map((_, i) =>
                i < card.stamps ? (
                  <div key={i} className="h-14 rounded-lg bg-light-surface-container-lowest text-light-primary flex items-center justify-center shadow-sm">
                    <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">
                      check_circle
                    </span>
                  </div>
                ) : (
                  <div
                    key={i}
                    className={`h-14 rounded-lg flex items-center justify-center ${
                      i === tenant.stamps_required - 1
                        ? "border border-dashed border-light-on-primary/45 bg-light-surface-container-lowest/10 text-light-on-primary flex-col"
                        : "border border-dashed border-light-on-primary/45 text-light-on-primary/70"
                    }`}
                  >
                    {i === tenant.stamps_required - 1 ? (
                      <>
                        <span className="material-symbols-outlined text-[20px]" aria-hidden="true">redeem</span>
                        <span className="font-label text-label-md">Premio</span>
                      </>
                    ) : (
                      <span className="font-mono text-mono-md tabular-nums">{i + 1}</span>
                    )}
                  </div>
                )
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-light-on-primary/20">
              <span className="font-body text-body-md text-light-on-primary/90">
                Recompensa: {tenant.reward_text}
              </span>
              <span className="material-symbols-outlined text-[18px] text-light-on-primary/80 shrink-0" aria-hidden="true">
                local_cafe
              </span>
            </div>
          </article>

          {/* Guardar en Wallet */}
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-5 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-3">
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
              Lleva tu tarjeta siempre contigo
            </span>
            <WalletButtons
              slug={tenant.slug}
              serial={card.serial}
              appleReady={Boolean(process.env.APPLE_SIGNER_CERT_B64)}
              googleReady={Boolean(process.env.GOOGLE_WALLET_ISSUER_ID)}
            />
          </div>
        </section>

        {/* Columna derecha: QR para caja y actividad */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col items-center gap-4 text-center">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                Presenta en caja
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Escanea este código QR al pagar para sumar un sello a tu tarjeta.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white border border-light-outline-variant dark:border-dark-outline-variant shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qr} alt={`Código QR de tarjeta ${card.short_code}`} width={168} height={168} />
            </div>

            <div className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              <div className="flex flex-col items-start">
                <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Código corto
                </span>
                <span className="font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">
                  {card.short_code}
                </span>
              </div>
              <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary" aria-hidden="true">
                qr_code_2
              </span>
            </div>

            <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Protección activa: 5 minutos entre sellos.
            </span>
          </section>

          {promo ? (
            <section className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-5 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Promoción vigente
                </h2>
                <span className="font-label text-label-md px-2.5 py-0.5 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary">
                  Activa
                </span>
              </div>

              <div className="rounded-xl p-4 bg-light-surface-container-low dark:bg-dark-surface-container flex items-start gap-3">
                <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                  local_offer
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    {promo.badge ? `${promo.badge} · ` : ""}
                    {promo.title}
                  </span>
                  {promo.description ? (
                    <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {promo.description}
                    </span>
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}

          <Link
            href={`/${tenant.slug}`}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">storefront</span>
            <span className="font-label text-label-lg">Ver el negocio y sus ofertas</span>
          </Link>
        </aside>
      </main>
    </div>
  );
}
