"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const WHATSAPP = "https://wa.me/50373308795";

export default function HomePage() {
  const [dark, setDark] = useState(false);
  const [stamps, setStamps] = useState<boolean[]>(() => [
    true, true, true, true, true, true, false, false,
  ]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("stitch-theme") === "dark";
      setDark(saved);
      document.documentElement.classList.toggle("dark", saved);
    } catch {
      /* noop */
    }
  }, []);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("stitch-theme", next ? "dark" : "light");
    } catch {
      /* noop */
    }
  }

  const stampedCount = stamps.filter(Boolean).length;

  const faqs = [
    {
      q: "¿Necesito tener página web para usar el sistema?",
      a: "No. Cada comercio cuenta con su propia vitrina digital lista para compartir en redes sociales o mediante un código QR en el mostrador.",
    },
    {
      q: "¿Cómo funciona para clientes con Android y iPhone?",
      a: "En Android pueden guardar su tarjeta directamente en Google Wallet. En iOS obtienen acceso visual inmediato a su tarjeta desde el navegador o pantalla de inicio.",
    },
    {
      q: "¿Cómo se realiza el pago y la activación?",
      a: "Al elegir un plan se abre un mensaje prellenado hacia nuestro WhatsApp oficial para coordinar el pago local en dólares USD y activar tu comercio de inmediato.",
    },
  ];

  return (
    <div className="bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface font-body antialiased transition-colors duration-state-change">
      {/* Barra de navegación superior */}
      <header className="sticky top-0 z-40 bg-light-surface-container-lowest/95 dark:bg-dark-surface-container-lowest/95 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <a href="#inicio" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">loyalty</span>
            </div>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface shrink-0">Tarjetas de Sellos</span>
          </a>

          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-6">
            <a href="#beneficios" className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change">Beneficios</a>
            <a href="#como-funciona" className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change">Cómo funciona</a>
            <a href="#planes" className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change">Planes</a>
            <a href="#preguntas" className="text-label-lg font-label text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change">Preguntas</a>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              aria-pressed={dark}
              className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">{dark ? "light_mode" : "dark_mode"}</span>
            </button>

            <a
              href={`${WHATSAPP}?text=Hola%2C%20quiero%20informaci%C3%B3n%20sobre%20las%20tarjetas%20de%20sellos`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">support_agent</span>
              <span className="font-label text-label-md">Soporte</span>
            </a>
            <Link href="/login" className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-gradient-to-r from-brand-crimson to-brand-plum text-light-on-primary shadow-sm hover:opacity-95 transition-opacity duration-state-change shrink-0">
              <span className="font-label text-label-lg shrink-0">Iniciar sesión</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="inicio">
        {/* Hero principal con gradiente de marca */}
        <section className="bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary">
          <div className="max-w-6xl mx-auto px-6 py-12 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-light-surface-container-lowest/15 border border-light-on-primary/20">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">storefront</span>
                <span className="font-label text-label-md">Para comercios en El Salvador y Latinoamérica</span>
              </div>

              <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-light-on-primary text-balance">
                Tus clientes regresan más cuando cada visita cuenta.
              </h1>

              <p className="font-body text-body-lg text-light-on-primary/85 text-pretty max-w-prose">
                Sistema digital de tarjetas de sellos y recompensas por visitas. Sin página web, sin webhooks y sin que tus clientes descarguen aplicaciones. Opera todo desde tu celular con código QR.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a href="#planes" className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-light-surface-container-lowest text-light-primary shadow-lg hover:bg-light-surface-container-low active:scale-[0.98] transition-transform duration-state-change">
                  <span className="font-label text-label-lg">Ver planes desde $85 USD</span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_downward</span>
                </a>

                <a
                  href={`${WHATSAPP}?text=Hola%2C%20quiero%20activar%20el%20sistema%20de%20tarjetas%20de%20sellos%20para%20mi%20negocio`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-light-on-primary/35 text-light-on-primary hover:bg-light-surface-container-lowest/10 transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                  <span className="font-label text-label-lg">Hablar por WhatsApp</span>
                </a>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-light-on-primary/20">
                <Stat value="0 apps" label="Para tus clientes" />
                <Stat value="5 min" label="Filtro anti-doble sello" />
                <Stat value="Wallet" label="Google Wallet e iOS" />
                <Stat value="100%" label="Autogestionable" />
              </div>
            </div>

            {/* Tarjeta interactiva del hero */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="animate-float w-full max-w-md bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface rounded-2xl p-6 shadow-2xl border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[22px]" aria-hidden="true">coffee</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">Café El Mirador</span>
                      <span className="font-label text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Toca un sello para probar</span>
                    </div>
                  </div>
                  <span className="font-label text-label-md px-3 py-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container text-light-primary dark:text-dark-primary tabular-nums">
                    {stampedCount} / 8 sellos
                  </span>
                </div>

                <div className="grid grid-cols-4 gap-2.5">
                  {stamps.map((on, i) =>
                    on ? (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleStamp(i)}
                        className="h-12 rounded-md bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary flex items-center justify-center transition-transform duration-state-change active:scale-95"
                      >
                        <span className="material-symbols-outlined text-[22px]" style={{ fontVariationSettings: "'FILL' 1" }} aria-hidden="true">check_circle</span>
                      </button>
                    ) : (
                      <button
                        key={i}
                        type="button"
                        onClick={() => toggleStamp(i)}
                        className="h-12 rounded-md border border-dashed border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center hover:border-light-primary dark:hover:border-dark-primary transition-transform duration-state-change active:scale-95"
                      >
                        {i === 7 ? (
                          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">redeem</span>
                        ) : (
                          <span className="font-mono text-mono-md tabular-nums">{i + 1}</span>
                        )}
                      </button>
                    )
                  )}
                </div>

                <div className="rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="material-symbols-outlined text-[24px] text-light-primary dark:text-dark-primary" aria-hidden="true">qr_code_2</span>
                    <div className="flex flex-col">
                      <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">Café gratis al 8° sello</span>
                      <span className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">Google Wallet · iOS</span>
                    </div>
                  </div>
                  <span className="font-mono text-mono-md text-light-primary dark:text-dark-primary tabular-nums">#M48-92</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Cinta animada de rubros */}
        <div className="overflow-hidden bg-light-inverse-surface dark:bg-dark-surface-container-lowest text-light-inverse-on-surface dark:text-dark-on-surface py-3.5 border-y border-light-outline-variant/20 dark:border-dark-outline-variant/40">
          <div className="animate-marquee items-center gap-8">
            {[...Array(2)].map((_, dup) => (
              <div key={dup} className="flex items-center gap-8">
                {["CAFETERÍAS", "BARBERÍAS", "CLÍNICAS Y CONSULTORIOS", "TIENDAS LOCALES", "GOOGLE WALLET E IOS", "SIN PÁGINA WEB"].map((t) => (
                  <div key={t} className="flex items-center gap-8">
                    <span className="font-label text-label-lg tracking-wide whitespace-nowrap">{t}</span>
                    <span className="material-symbols-outlined text-[14px] text-light-inverse-primary dark:text-dark-primary" aria-hidden="true">fiber_manual_record</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Beneficios */}
        <section id="beneficios" className="max-w-6xl mx-auto px-6 py-16 lg:py-20 flex flex-col gap-10">
          <div className="max-w-2xl flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Diseñado para vender más sin sumar trabajo operativo
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Todo lo que tu negocio necesita para reemplazar las tarjetas de cartón por una experiencia digital rápida y segura.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            <Benefit icon="public_off" title="Sin página web ni webhooks">
              Cada comercio recibe su propia vitrina pública con horarios, ubicación y enlace directo para entregar tarjetas en segundos.
            </Benefit>
            <Benefit icon="wallet" title="Google Wallet e iOS">
              Tus clientes guardan su tarjeta en Google Wallet con un toque o acceden directo desde iOS sin llenar la memoria de su teléfono.
            </Benefit>
            <Benefit icon="qr_code_scanner" title="Operación desde el celular">
              Tu equipo en caja escanea el QR del cliente con la cámara del teléfono o ingresa el código corto para sumar sellos y canjear premios.
            </Benefit>
            <Benefit icon="verified_user" title="Seguridad anti-doble sello">
              Bloqueo automático de 5 minutos entre sellos para evitar errores o duplicados en caja, además de control anti-spam en ofertas.
            </Benefit>
            <Benefit icon="tune" title="Panel autogestionable">
              Personaliza el logo y colores de tu comercio, consulta métricas de visitas y lanza promociones cuando lo necesites.
            </Benefit>
            <Benefit icon="chat" title="Activación local por WhatsApp" accent>
              Sin tarjetas internacionales ni cobros automáticos sorpresa. Coordinas tu plan en dólares USD directo por WhatsApp.
            </Benefit>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="bg-light-surface-container-low dark:bg-dark-surface-container-lowest border-y border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div className="max-w-6xl mx-auto px-6 py-16 lg:py-20 flex flex-col gap-10">
            <div className="max-w-2xl flex flex-col gap-2">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
                Empieza a entregar tarjetas hoy mismo
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Un flujo simple para ti, tus cajeros y cada persona que visita tu negocio.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
              <Step icon="looks_one" title="Elige tu plan">Selecciona el plazo que mejor se adapte a tu comercio y coordina el pago por WhatsApp.</Step>
              <Step icon="looks_two" title="Personaliza tu vitrina">Sube tu logo, define cuántos sellos dan premio y comparte tu enlace o QR en el local.</Step>
              <Step icon="looks_3" title="Escanea en caja">En cada compra, el cajero escanea el QR del cliente desde su celular y suma un sello.</Step>
              <Step icon="looks_4" title="Canjea y fideliza">Al completar los sellos, el cliente canjea su recompensa y vuelve por la siguiente tarjeta.</Step>
            </div>
          </div>
        </section>

        {/* Planes */}
        <section id="planes" className="max-w-6xl mx-auto px-6 py-16 lg:py-20 flex flex-col gap-10">
          <div className="max-w-2xl flex flex-col gap-2">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Planes claros y confiables
            </h2>
            <p className="font-body text-body-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
              Tu plan inicia al activarse. Sin cobros automáticos ni contratos ocultos; activación directa por WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {/* 6 meses */}
            <article className="reveal-item bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl p-6 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm flex flex-col justify-between gap-6 h-full">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-light-primary dark:text-dark-primary">6 meses + 1 mes gratis</span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-mono text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">$85</span>
                    <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">USD</span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant/75 dark:text-dark-on-surface-variant/75 line-through tabular-nums">$125</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    7 meses totales para operar tu programa de sellos.
                  </p>
                </div>
                <PlanFeatures
                  items={[
                    "Acceso completo al sistema de sellos y QR",
                    "Soporte básico diurno para el negocio (solo temas del sistema)",
                  ]}
                />
              </div>
              <a
                href={`${WHATSAPP}?text=Hola%2C%20quiero%20activar%20el%20plan%20de%206%20meses%20(%2485%20USD)%20para%20mi%20comercio`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">chat</span>
                <span className="font-label text-label-lg">Elegir 6 meses</span>
              </a>
            </article>

            {/* 1 año destacado */}
            <article className="reveal-item bg-gradient-to-br from-brand-crimson to-brand-plum text-light-on-primary rounded-xl p-6 shadow-xl flex flex-col justify-between gap-6 h-full">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-light-on-primary/90">1 año + 2 meses gratis</span>
                    <span className="font-label text-label-md px-2.5 py-0.5 rounded-full bg-light-surface-container-lowest/20 text-light-on-primary">Recomendado</span>
                  </div>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-mono text-headline-lg-mobile lg:text-headline-lg text-light-on-primary tabular-nums">$150</span>
                    <span className="font-label text-label-lg text-light-on-primary/80">USD</span>
                    <span className="font-mono text-mono-md text-light-on-primary/70 line-through tabular-nums">$200</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-primary/85">
                    14 meses totales con personalización visual sin preocupaciones.
                  </p>
                </div>
                <PlanFeatures
                  light
                  items={[
                    "Todo lo incluido en el plan de 6 meses",
                    "Soporte de diseño para personalizar tu tarjeta y vitrina",
                  ]}
                />
              </div>
              <a
                href={`${WHATSAPP}?text=Hola%2C%20quiero%20activar%20el%20plan%20de%201%20a%C3%B1o%20(%24150%20USD)%20para%20mi%20comercio`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full bg-light-surface-container-lowest text-light-primary shadow-md hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green" aria-hidden="true">chat</span>
                <span className="font-label text-label-lg">Elegir 1 año</span>
              </a>
            </article>

            {/* 3 años */}
            <article className="reveal-item bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl p-6 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm flex flex-col justify-between gap-6 h-full">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-light-primary dark:text-dark-primary">3 años · 36 meses</span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-mono text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">$200</span>
                    <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">USD</span>
                    <span className="font-mono text-mono-md text-light-on-surface-variant/75 dark:text-dark-on-surface-variant/75 line-through tabular-nums">$250</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tres años continuos con respaldo completo para negocio y clientes.
                  </p>
                </div>
                <PlanFeatures
                  items={[
                    "Sistema completo + soporte de diseño incluido",
                    "Servicio al cliente para el negocio y tus clientes",
                    "Soporte especial de atención al cliente 24/7",
                  ]}
                  thirdAccent
                />
              </div>
              <a
                href={`${WHATSAPP}?text=Hola%2C%20quiero%20activar%20el%20plan%20de%203%20a%C3%B1os%20(%24200%20USD)%20para%20mi%20comercio`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">chat</span>
                <span className="font-label text-label-lg">Elegir 3 años</span>
              </a>
            </article>

            {/* Vitalicio */}
            <article className="reveal-item bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl p-6 border border-light-outline-variant/60 dark:border-dark-outline-variant/60 shadow-sm flex flex-col justify-between gap-6 h-full">
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <span className="font-label text-label-md text-light-primary dark:text-dark-primary">Licencia vitalicia</span>
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="font-mono text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface tabular-nums">$700</span>
                    <span className="font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant">USD</span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Un solo pago único para siempre, con todos los beneficios incluidos.
                  </p>
                </div>
                <PlanFeatures
                  items={[
                    "Todos los beneficios del sistema de por vida",
                    "Soporte de diseño y servicio a negocio y clientes",
                    "Soporte especial de atención al cliente 24/7",
                  ]}
                  thirdAccent
                />
              </div>
              <a
                href={`${WHATSAPP}?text=Hola%2C%20quiero%20activar%20el%20plan%20Vitalicio%20(%24700%20USD)%20para%20mi%20comercio`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px] text-whatsapp-green dark:text-dark-tertiary" aria-hidden="true">chat</span>
                <span className="font-label text-label-lg">Elegir vitalicio</span>
              </a>
            </article>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section id="preguntas" className="bg-light-surface-container-low dark:bg-dark-surface-container-lowest border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
          <div className="max-w-4xl mx-auto px-6 py-16 lg:py-20 flex flex-col gap-8">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface dark:text-dark-on-surface text-balance">
              Preguntas frecuentes
            </h2>

            <div className="flex flex-col gap-3">
              {faqs.map((faq, i) => {
                const open = openFaq === i;
                return (
                  <div key={faq.q} className="bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl border border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? -1 : i)}
                      className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                      aria-expanded={open}
                    >
                      <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">{faq.q}</span>
                      <span
                        className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary transition-transform duration-state-change"
                        style={{ transform: open ? "rotate(180deg)" : "rotate(0deg)" }}
                        aria-hidden="true"
                      >
                        expand_more
                      </span>
                    </button>
                    {open && (
                      <div className="px-6 pb-5">
                        <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{faq.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Pie de página */}
      <footer className="bg-light-inverse-surface dark:bg-dark-surface-container-low text-light-inverse-on-surface dark:text-dark-on-surface">
        <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-[20px] text-light-inverse-primary dark:text-dark-primary" aria-hidden="true">loyalty</span>
            <span className="font-label text-label-lg">Tarjetas de Sellos · El Salvador y Latinoamérica</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/login" className="text-label-md font-label hover:underline">Iniciar sesión</Link>
            <a href={`${WHATSAPP}?text=Hola%2C%20necesito%20soporte%20t%C3%A9cnico`} target="_blank" rel="noopener noreferrer" className="text-label-md font-label hover:underline">Soporte WhatsApp</a>
          </div>
        </div>
      </footer>
    </div>
  );

  function toggleStamp(i: number) {
    setStamps((prev) => prev.map((v, idx) => (idx === i ? !v : v)));
  }
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-headline text-headline-md tabular-nums">{value}</span>
      <span className="font-label text-label-md text-light-on-primary/75">{label}</span>
    </div>
  );
}

function Benefit({
  icon,
  title,
  accent,
  children,
}: {
  icon: string;
  title: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <article className="reveal-item bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl p-6 border border-light-outline-variant/50 dark:border-dark-outline-variant/50 shadow-sm flex flex-col gap-3 h-full">
      <div className={`w-11 h-11 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container flex items-center justify-center ${accent ? "text-whatsapp-green dark:text-dark-tertiary" : "text-light-primary dark:text-dark-primary"}`}>
        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">{icon}</span>
      </div>
      <h3 className="font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface">{title}</h3>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">{children}</p>
    </article>
  );
}

function Step({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <div className="reveal-item bg-light-surface-container-lowest dark:bg-dark-surface-container-low rounded-xl p-6 border border-light-outline-variant/40 dark:border-dark-outline-variant/40 flex flex-col gap-3 h-full">
      <span className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary" aria-hidden="true">{icon}</span>
      <h3 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">{title}</h3>
      <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">{children}</p>
    </div>
  );
}

function PlanFeatures({
  items,
  light,
  thirdAccent,
}: {
  items: string[];
  light?: boolean;
  thirdAccent?: boolean;
}) {
  return (
    <ul className={`flex flex-col gap-2.5 pt-3 border-t ${light ? "border-light-on-primary/20" : "border-light-outline-variant/40 dark:border-dark-outline-variant/40"}`}>
      {items.map((item, i) => {
        const accent = thirdAccent && i === items.length - 1;
        return (
          <li key={item} className="flex items-start gap-2">
            <span
              className={`material-symbols-outlined text-[18px] shrink-0 mt-0.5 ${
                light
                  ? "text-light-on-primary"
                  : accent
                    ? "text-whatsapp-green dark:text-dark-tertiary"
                    : "text-light-primary dark:text-dark-primary"
              }`}
              aria-hidden="true"
            >
              {accent ? "support_agent" : "check_circle"}
            </span>
            <span className={`font-body text-body-md ${light ? "text-light-on-primary" : "text-light-on-surface dark:text-dark-on-surface"}`}>
              {item}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
