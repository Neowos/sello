import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { activePromotions } from "@/lib/public-data";
import { Tabs } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { themeVars } from "@/lib/theme";
import { MyCard } from "./my-card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  return {
    title: tenant ? `${tenant.name} · Tarjeta de sellos` : "Negocio no encontrado",
    description: tenant ? `Junta sellos en ${tenant.name} y gana: ${tenant.reward_text}` : undefined,
  };
}

export default async function PublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const promos = await activePromotions(tenant.id);
  const active = planActive(tenant);
  const theme = themeVars(tenant.primary_color, tenant.accent_color);
  const whatsapp = tenant.phone
    ? `https://wa.me/${tenant.phone.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hola, tengo una consulta sobre ${tenant.name}`
      )}`
    : null;

  return (
    <div
      className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased"
      style={theme}
    >
      {/* Cabecera de marca del comercio */}
      <header className="bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary">
        <div className="max-w-5xl mx-auto px-5 pt-6 pb-10 flex flex-col gap-6">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-lowest/20 text-light-on-primary">
              <span
                className="material-symbols-outlined text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                fiber_manual_record
              </span>
              <span className="font-label text-label-md">
                {active ? "Programa activo" : "Programa en pausa"}
              </span>
            </span>

            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest/15 hover:bg-light-surface-container-lowest/25 text-light-on-primary transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">login</span>
                <span className="font-label text-label-md">Iniciar sesión</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-light-surface-container-lowest text-light-primary flex items-center justify-center shadow-lg shrink-0">
              <span className="material-symbols-outlined text-[34px]" aria-hidden="true">storefront</span>
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-primary">
                {tenant.name}
              </h1>
              <p className="font-body text-body-md text-light-on-primary/85">
                {tenant.category || "Club de sellos"} · {tenant.address || "Comercio local"}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-5 -mt-5 pb-28 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: obtener tarjeta de sellos */}
        <section className="lg:col-span-7 flex flex-col gap-5">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-lg flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                  Programa de fidelidad
                </span>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {tenant.stamps_required} sellos = {tenant.reward_text}
                </h2>
              </div>
              <div className="w-11 h-11 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">redeem</span>
              </div>
            </div>

            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Suma un sello en cada visita presentando tu tarjeta digital en caja. Sin aplicaciones
              pesadas ni formularios largos.
            </p>

            {!active ? (
              <div className="rounded-xl p-4 bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <b className="small">Estamos en pausa</b>
                <p className="small muted" style={{ marginTop: 6 }}>
                  Este programa se está renovando. Tus sellos están guardados y no se pierden.
                </p>
              </div>
            ) : (
              <Link
                href={`/${tenant.slug}/unirse`}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-brand-crimson to-brand-plum text-light-on-primary shadow-md hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change"
              >
                <span className="font-label text-label-lg">Obtener mi tarjeta digital</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
              </Link>
            )}
          </article>

          {/* Tarjeta del cliente guardada en este teléfono */}
          <MyCard slug={tenant.slug} required={tenant.stamps_required} rewardText={tenant.reward_text} />

          {/* Promociones activas */}
          {promos.length > 0 ? (
            <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
                  Promociones vigentes
                </h2>
                <span className="font-label text-label-md text-light-primary dark:text-dark-primary">
                  {promos.length} activa{promos.length > 1 ? "s" : ""}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                {promos.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl p-4 bg-light-surface-container-low dark:bg-dark-surface-container flex items-start gap-3"
                  >
                    <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                      local_offer
                    </span>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                        {p.title}
                      </span>
                      {p.description ? (
                        <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {p.description}
                        </span>
                      ) : null}
                      <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Válida hasta{" "}
                        {new Date(p.ends_at + "T12:00:00").toLocaleDateString("es-MX", {
                          day: "numeric",
                          month: "long",
                        })}
                        {p.badge ? ` · ${p.badge}` : ""}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ) : null}
        </section>

        {/* Columna derecha: ubicación, horarios y contacto */}
        <aside className="lg:col-span-5 flex flex-col gap-5">
          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-4">
            <h2 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">
              Información del local
            </h2>

            <div className="flex flex-col gap-3.5">
              {tenant.address ? (
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                    location_on
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Ubicación
                    </span>
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {tenant.address}
                    </span>
                  </div>
                </div>
              ) : null}

              {tenant.hours ? (
                <div className="flex items-start gap-3">
                  <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                    schedule
                  </span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Horarios de atención
                    </span>
                    <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
                      {tenant.hours}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {whatsapp ? (
              <a
                href={whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">
                  chat
                </span>
                <span className="font-label text-label-lg">Escribir al comercio</span>
              </a>
            ) : null}
          </article>

          <article className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-4">
            <div className="flex items-start gap-3">
              <span className="material-symbols-outlined text-[22px] text-light-primary dark:text-dark-primary shrink-0 mt-0.5" aria-hidden="true">
                info
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Escanea · suma · gana
                </span>
                <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Muestra tu tarjeta en cada visita. El cajero la escanea y suma un sello. Al
                  completar {tenant.stamps_required}, el premio aparece solo.
                </span>
              </div>
            </div>
          </article>
        </aside>
      </main>

      <Tabs slug={tenant.slug} active="public" />
    </div>
  );
}
