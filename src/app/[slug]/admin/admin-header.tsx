"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import type { PlanStatus } from "@/lib/types";

const WHATSAPP = "https://wa.me/50373308795";

const PLAN_LABEL: Record<PlanStatus, string> = {
  "6meses": "Plan 6 meses",
  "1anio": "Plan 1 año",
  "3anos": "Plan 3 años",
  vitalicio: "Plan vitalicio",
  expired: "Plan vencido",
};

const PLAN_NAME: Record<Exclude<PlanStatus, "expired">, string> = {
  "6meses": "6 meses",
  "1anio": "1 año",
  "3anos": "3 años",
  vitalicio: "Vitalicio",
};

function planSubtitle(status: PlanStatus, daysLeft: number, active: boolean): string {
  if (!active || status === "expired") return "Programa en pausa · activa tu plan por WhatsApp";
  if (status === "vitalicio") return "Plan vitalicio activo · de por vida";
  if (daysLeft <= 1) return `${PLAN_LABEL[status]} activo · vence hoy`;
  if (daysLeft < 31) return `${PLAN_LABEL[status]} activo · ${daysLeft} días restantes`;
  const months = Math.max(1, Math.round(daysLeft / 30));
  return `${PLAN_LABEL[status]} activo · ${months} ${months === 1 ? "mes" : "meses"} restantes`;
}

export function AdminHeader({
  slug,
  name,
  planStatus,
  daysLeft,
  active,
}: {
  slug: string;
  name: string;
  planStatus: PlanStatus;
  daysLeft: number;
  active: boolean;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  async function logout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }).catch(() => null);
    router.push("/login");
    router.refresh();
  }

  const wa = (plan: keyof typeof PLAN_NAME, price: string) =>
    `${WHATSAPP}?text=${encodeURIComponent(
      `Hola, quiero activar el plan ${PLAN_NAME[plan]} (${price}) para ${name}`
    )}`;

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-md bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">storefront</span>
          </div>
          <div className="flex flex-col min-w-0">
            <h1 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface truncate">
              Panel · {name}
            </h1>
            <span
              className={`font-label text-label-md truncate ${
                active
                  ? "text-whatsapp-green dark:text-dark-tertiary"
                  : "text-light-error dark:text-dark-error"
              }`}
            >
              {planSubtitle(planStatus, daysLeft, active)}
            </span>
          </div>
        </div>

        <div className="relative flex items-center gap-2.5" ref={menuRef}>
          <Link
            href={`/${slug}/caja`}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">qr_code_scanner</span>
            <span className="font-label text-label-md">Abrir caja</span>
          </Link>
          <Link
            href={`/${slug}`}
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:opacity-95 transition-opacity duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">visibility</span>
            <span className="font-label text-label-md">Ver vitrina</span>
          </Link>

          <ThemeToggle className="!w-10 !h-10 !bg-light-surface-container-lowest dark:!bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant !text-light-on-surface dark:!text-dark-on-surface hover:!bg-light-surface-container-low dark:hover:!bg-dark-surface-container" />

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Abrir menú de opciones y planes"
            aria-expanded={open}
            aria-controls="admin-menu-dropdown"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[22px]" aria-hidden="true">menu</span>
          </button>

          <div
            id="admin-menu-dropdown"
            className={`${open ? "flex" : "hidden"} absolute right-0 top-12 w-72 rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-xl p-3 flex-col gap-2 z-50`}
          >
            <div className="px-3 py-1.5 flex flex-col gap-0.5 border-b border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              <span className="font-label text-label-md text-light-primary dark:text-dark-primary">Mi plan y suscripción</span>
              <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Renueva o cambia por WhatsApp
              </span>
            </div>

            <div className="flex flex-col gap-1">
              {(
                [
                  ["6meses", "$85 USD"],
                  ["1anio", "$150 USD"],
                  ["3anos", "$200 USD"],
                  ["vitalicio", "$700 USD"],
                ] as const
              ).map(([plan, price]) => {
                const isCurrent = planStatus === plan;
                return (
                  <a
                    key={plan}
                    href={wa(plan, price)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg transition-colors duration-state-change ${
                      isCurrent
                        ? "bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary"
                        : "hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
                    }`}
                  >
                    <span className={`text-body-md ${isCurrent ? "font-label text-label-md" : "font-body"}`}>
                      {PLAN_LABEL[plan]}
                      {isCurrent ? " (Actual)" : ""}
                    </span>
                    <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">
                      {price}
                    </span>
                  </a>
                );
              })}
            </div>

            <div className="flex flex-col gap-1 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
              <Link
                href={`/${slug}/caja`}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface sm:hidden"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">qr_code_scanner</span>
                <span className="font-body text-body-md">Abrir caja</span>
              </Link>
              <Link
                href={`/${slug}`}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface sm:hidden"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">visibility</span>
                <span className="font-body text-body-md">Ver vitrina</span>
              </Link>
              <a
                href={`${WHATSAPP}?text=${encodeURIComponent(`Hola, necesito soporte técnico para ${name}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">support_agent</span>
                <span className="font-body text-body-md">Soporte técnico</span>
              </a>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container text-light-error dark:text-dark-error text-left"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
                <span className="font-body text-body-md">Cerrar sesión</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
