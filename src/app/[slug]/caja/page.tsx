import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { optionalStaffSession } from "@/lib/auth";
import { Tabs } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { themeVars } from "@/lib/theme";
import { Caja } from "./caja-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  return { title: tenant ? `Caja · ${tenant.name}` : "Caja" };
}

export default async function CajaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const session = await optionalStaffSession(slug);
  const active = planActive(tenant);

  const theme = themeVars(tenant.primary_color, tenant.accent_color);

  return (
    <div
      className="min-h-screen flex flex-col bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased"
      style={theme}
    >
      {/* Barra superior de caja */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">qr_code_scanner</span>
            </div>
            <div className="flex flex-col min-w-0">
              <h1 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
                Caja · {tenant.name}
              </h1>
              <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Turno activo
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-whatsapp-green dark:text-dark-tertiary">
              <span
                className="material-symbols-outlined text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                fiber_manual_record
              </span>
              <span className="font-label text-label-md">{active ? "Escáner listo" : "En pausa"}</span>
            </span>

            <ThemeToggle className="!w-9 !h-9 !bg-light-surface-container-lowest dark:!bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant !text-light-on-surface dark:!text-dark-on-surface hover:!bg-light-surface-container-low dark:hover:!bg-dark-surface-container" />

            <Link
              href={`/${tenant.slug}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">logout</span>
              <span className="font-label text-label-md">Salir</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 py-6 lg:py-8">
        {!active ? (
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-2xl p-6 border border-light-error/30 bg-light-error/5">
            <b className="font-headline text-title-md">Programa en pausa</b>
            <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1.5">
              No se pueden sumar sellos hasta que el dueño renueve el plan.
            </p>
          </div>
        ) : (
          <Caja
            slug={tenant.slug}
            required={tenant.stamps_required}
            reward={tenant.reward_text}
            unlocked={Boolean(session)}
            role={session?.role ?? null}
          />
        )}
      </main>

      <Tabs slug={tenant.slug} active="caja" />
    </div>
  );
}
