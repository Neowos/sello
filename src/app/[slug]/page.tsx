import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenantBySlug, planActive } from "@/lib/tenant";
import { activePromotions } from "@/lib/public-data";
import { Logo, Tabs } from "@/components/ui";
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

  return (
    <main className="wrap" style={theme}>
      <header className="row between" style={{ paddingTop: 8 }}>
        <Logo tenant={tenant} />
        <span className="badge badge-brand">{tenant.category || "Club de sellos"}</span>
      </header>

      <section style={{ marginTop: 18 }} className="stack">
        <div>
          <h1>{tenant.name}</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            {active
              ? `Junta ${tenant.stamps_required} sellos y llévate: ${tenant.reward_text}`
              : "El programa está en pausa por el momento."}
          </p>
        </div>

        {!active ? (
          <div className="card" style={{ borderColor: "#fde68a", background: "#fffbeb" }}>
            <b>Estamos en pausa</b>
            <p className="small" style={{ marginTop: 6 }}>
              Este programa se está renovando. Tus sellos están guardados y no se pierden.
            </p>
          </div>
        ) : null}

        {/* Tarjeta del cliente si ya la tiene en este teléfono */}
        <MyCard slug={tenant.slug} required={tenant.stamps_required} rewardText={tenant.reward_text} />

        {active ? (
          <Link href={`/${tenant.slug}/unirse`} className="btn btn-primary">
            Quiero mi tarjeta de sellos
          </Link>
        ) : null}

        <div className="card pass" style={{ padding: 18 }}>
          <div className="row between">
            <div>
              <div className="eyebrow" style={{ color: "rgba(255,255,255,.6)" }}>CÓMO FUNCIONA</div>
              <strong style={{ fontSize: "1.05rem" }}>Escanea · suma · gana</strong>
            </div>
            <div style={{ fontSize: "2rem" }}>🎟️</div>
          </div>
          <p className="small" style={{ marginTop: 10, opacity: 0.85 }}>
            Muestra tu tarjeta en cada visita. El cajero la escanea y suma un sello. Al completar
            {" "}{tenant.stamps_required}, el premio aparece solo.
          </p>
        </div>

        {promos.length > 0 ? (
          <section className="stack">
            <div className="row between">
              <h2>Ofertas de hoy</h2>
              <span className="badge badge-ok">{promos.length} activa{promos.length > 1 ? "s" : ""}</span>
            </div>
            {promos.map((p) => (
              <div key={p.id} className="card card-tight">
                <div className="row between" style={{ alignItems: "flex-start" }}>
                  <div>
                    <b>{p.title}</b>
                    {p.description ? <p className="small muted" style={{ marginTop: 4 }}>{p.description}</p> : null}
                    <p className="tiny muted" style={{ marginTop: 8 }}>
                      Válida hasta {new Date(p.ends_at + "T12:00:00").toLocaleDateString("es-MX", {
                        day: "numeric",
                        month: "long",
                      })}
                    </p>
                  </div>
                  {p.badge ? <span className="badge badge-brand">{p.badge}</span> : null}
                </div>
              </div>
            ))}
          </section>
        ) : null}

        <section className="card">
          <h2>Visítanos</h2>
          <div className="list" style={{ marginTop: 10 }}>
            {tenant.address ? (
              <div className="list-item">
                <span className="small muted">Dirección</span>
                <span className="small strong" style={{ textAlign: "right" }}>{tenant.address}</span>
              </div>
            ) : null}
            {tenant.hours ? (
              <div className="list-item">
                <span className="small muted">Horario</span>
                <span className="small strong" style={{ textAlign: "right" }}>{tenant.hours}</span>
              </div>
            ) : null}
            {tenant.phone ? (
              <div className="list-item">
                <span className="small muted">Contacto</span>
                <a
                  className="small strong"
                  href={`https://wa.me/${tenant.phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Escribir por WhatsApp
                </a>
              </div>
            ) : null}
          </div>
        </section>
      </section>

      <Tabs slug={tenant.slug} active="public" />
      <footer className="footer">
        Hecho con {tenant.name} · Tarjeta digital de sellos
      </footer>
    </main>
  );
}
