"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PlanStatus } from "@/lib/types";

// ---------------------------------------------------------------------------
// Login del dueño (PIN de 6 dígitos)
// ---------------------------------------------------------------------------
export function AdminLogin({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length !== 6) return setError("El PIN tiene 6 números.");
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "login", slug, pin }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "PIN incorrecto.");
        setPin("");
        setLoading(false);
        return;
      }
      router.refresh();
    } catch {
      setError("No hay conexión. Intenta de nuevo.");
      setLoading(false);
    }
  }

  return (
    <div className="stack" style={{ marginTop: 22 }}>
      <div>
        <h1>Entra a tu panel</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Escribe el PIN de dueño de {name}.
        </p>
      </div>

      <form onSubmit={submit} className="card stack">
        <div className="field">
          <label className="label" htmlFor="pin">PIN de 6 números</label>
          <input
            id="pin"
            className="input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            style={{ fontSize: "1.6rem", letterSpacing: "0.3em", textAlign: "center" }}
            required
          />
        </div>
        {error ? <div className="error">{error}</div> : null}
        <button className="btn btn-primary" disabled={loading}>
          {loading ? "Entrando…" : "Entrar"}
        </button>
        <p className="center tiny muted">
          ¿Olvidaste tu PIN? Contacta al administrador de tu programa.
        </p>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------
interface TenantView {
  slug: string;
  name: string;
  reward_text: string;
  stamps_required: number;
  category: string | null;
  address: string | null;
  hours: string | null;
  phone: string | null;
  primary_color: string;
  accent_color: string;
  plan_expires_at: string;
  days_left: number;
  plan_active: boolean;
  plan_status: PlanStatus;
  last_push_at: string | null;
}

interface PromotionView {
  id: string;
  title: string;
  description: string | null;
  badge: string | null;
  ends_at: string;
  active: boolean;
  notified_at: string | null;
}

interface Props {
  tenant: TenantView;
  stats: { customers: number; stampsToday: number; pendingRewards: number };
  promotions: PromotionView[];
  justBorn: boolean;
  paymentStatus: string | null;
  stripeReady: boolean;
}

function hoursUntilPush(last: string | null): number {
  if (!last) return 0;
  const elapsed = Date.now() - new Date(last).getTime();
  const windowMs = 24 * 60 * 60 * 1000;
  if (elapsed >= windowMs) return 0;
  return Math.ceil((windowMs - elapsed) / 3_600_000);
}

export function AdminDashboard({
  tenant,
  stats,
  promotions,
  justBorn,
  paymentStatus,
  stripeReady,
}: Props) {
  const router = useRouter();

  // Oferta
  const [promoTitle, setPromoTitle] = useState("");
  const [promoDesc, setPromoDesc] = useState("");
  const [promoBadge, setPromoBadge] = useState("");
  const [promoDays, setPromoDays] = useState(7);
  const [promoMsg, setPromoMsg] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Ajustes
  const [name, setName] = useState(tenant.name);
  const [reward, setReward] = useState(tenant.reward_text);
  const [stamps, setStamps] = useState(tenant.stamps_required);
  const [hours, setHours] = useState(tenant.hours ?? "");
  const [address, setAddress] = useState(tenant.address ?? "");
  const [phone, setPhone] = useState(tenant.phone ?? "");
  const [primary, setPrimary] = useState(tenant.primary_color);
  const [accent, setAccent] = useState(tenant.accent_color);
  const [saveMsg, setSaveMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  // Plan
  const [payLoading, setPayLoading] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const pushLockHours = useMemo(() => hoursUntilPush(tenant.last_push_at), [tenant.last_push_at]);

  async function publishPromo(e: React.FormEvent) {
    e.preventDefault();
    setPromoMsg(null);
    setPublishing(true);
    try {
      const res = await fetch("/api/promotions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: tenant.slug,
          title: promoTitle,
          description: promoDesc,
          badge: promoBadge,
          days: promoDays,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        error?: string;
        notify?: { notified: boolean; apple: number; google: number; reason?: string };
      };

      if (!res.ok || !json.ok) {
        setPromoMsg({ kind: "err", text: json.error ?? "No pudimos publicar la oferta." });
        return;
      }

      const n = json.notify;
      if (n?.notified) {
        setPromoMsg({
          kind: "ok",
          text: `Oferta publicada y avisada a ${n.apple + n.google} cliente(s) con tarjeta.`,
        });
      } else {
        setPromoMsg({
          kind: "warn",
          text: n?.reason ?? "La oferta quedó publicada, pero no se enviaron avisos.",
        });
      }

      setPromoTitle("");
      setPromoDesc("");
      setPromoBadge("");
      router.refresh();
    } catch {
      setPromoMsg({ kind: "err", text: "No hay conexión. Intenta de nuevo." });
    } finally {
      setPublishing(false);
    }
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaveMsg(null);
    setSaving(true);
    try {
      const res = await fetch("/api/tenant", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          slug: tenant.slug,
          name,
          reward_text: reward,
          stamps_required: stamps,
          hours,
          address,
          phone,
          primary_color: primary,
          accent_color: accent,
        }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setSaveMsg({ kind: "err", text: json.error ?? "No pudimos guardar los cambios." });
        return;
      }
      setSaveMsg({ kind: "ok", text: "Cambios guardados. Tu vitrina ya está actualizada." });
      router.refresh();
    } catch {
      setSaveMsg({ kind: "err", text: "No hay conexión. Intenta de nuevo." });
    } finally {
      setSaving(false);
    }
  }

  async function renew() {
    setPayError(null);
    setPayLoading(true);
    try {
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: tenant.slug }),
      });
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setPayError(json.error ?? "No pudimos abrir el pago.");
        return;
      }
      window.location.href = json.url;
    } catch {
      setPayError("No hay conexión. Intenta de nuevo.");
    } finally {
      setPayLoading(false);
    }
  }

  async function logout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push(`/${tenant.slug}`);
    router.refresh();
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      /* el navegador puede bloquearlo; no pasa nada */
    }
  }

  // Se calcula al hacer clic: durante el render del servidor no hay `window`.
  function copyOwnLink() {
    copy(`${window.location.origin}/${tenant.slug}`);
  }

  return (
    <div className="stack" style={{ marginTop: 16, gap: 16 }}>
      {paymentStatus === "ok" ? (
        <div className="success">¡Pago recibido! Tu plan quedó activo por un año más.</div>
      ) : null}
      {paymentStatus === "pendiente" ? (
        <div className="error">El pago quedó pendiente. Si ya pagaste, espera unos minutos.</div>
      ) : null}

      {!tenant.plan_active ? (
        <div className="card" style={{ borderColor: "#fecaca", background: "#fef2f2" }}>
          <b style={{ color: "#7f1d1d" }}>Tu programa está pausado</b>
          <p className="small" style={{ marginTop: 6 }}>
            Los clientes conservan sus sellos, pero no se pueden sumar nuevos hasta renovar.
          </p>
          {stripeReady ? (
            <button className="btn btn-primary" style={{ marginTop: 12 }} onClick={renew} disabled={payLoading}>
              {payLoading ? "Abriendo pago…" : "Renovar $200 / año"}
            </button>
          ) : (
            <p className="small" style={{ marginTop: 10 }}>
              Escríbenos para renovar tu plan y reactivarlo hoy mismo.
            </p>
          )}
          {payError ? <div className="error" style={{ marginTop: 10 }}>{payError}</div> : null}
        </div>
      ) : null}

      {justBorn ? (
        <section className="card" style={{ borderColor: "#bbf7d0", background: "#f0fdf4" }}>
          <b>¡Tu programa ya existe! 🎉</b>
          <div className="steps" style={{ marginTop: 12 }}>
            <div className="step">
              <div className="step-num">1</div>
              <div>
                <b>Imprime tu cartel QR</b>
                <p className="small muted">
                  <Link href={`/${tenant.slug}/cartel`} className="strong">Abrir cartel para imprimir →</Link>
                </p>
              </div>
            </div>
            <div className="step">
              <div className="step-num">2</div>
              <div>
                <b>Comparte tu página</b>
                <p className="small muted">
                  <button type="button" className="btn btn-sm btn-soft" onClick={copyOwnLink}>
                    Copiar enlace
                  </button>
                </p>
              </div>
            </div>
            <div className="step">
              <div className="step-num">3</div>
              <div>
                <b>Da el PIN de caja a tu equipo</b>
                <p className="small muted">
                  <Link href={`/${tenant.slug}/caja`} className="strong">Abrir caja →</Link>
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* Estadísticas */}
      <section style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        <div className="card card-tight center">
          <div style={{ fontSize: "1.5rem", fontWeight: 850 }}>{stats.customers}</div>
          <div className="tiny muted">clientes</div>
        </div>
        <div className="card card-tight center">
          <div style={{ fontSize: "1.5rem", fontWeight: 850 }}>{stats.stampsToday}</div>
          <div className="tiny muted">sellos hoy</div>
        </div>
        <div className="card card-tight center">
          <div style={{ fontSize: "1.5rem", fontWeight: 850 }}>{stats.pendingRewards}</div>
          <div className="tiny muted">premios por dar</div>
        </div>
      </section>

      {/* Accesos rápidos */}
      <section className="btn-row">
        <Link href={`/${tenant.slug}/caja`} className="btn btn-primary">
          Abrir caja
        </Link>
        <Link href={`/${tenant.slug}/cartel`} className="btn btn-ghost">
          Imprimir cartel
        </Link>
      </section>

      {/* Lanzar oferta */}
      <section className="card stack">
        <div className="row between">
          <h2>Lanzar oferta</h2>
          {pushLockHours > 0 ? (
            <span className="badge badge-warn">Avisos en {pushLockHours} h</span>
          ) : (
            <span className="badge badge-ok">Avisos disponibles</span>
          )}
        </div>
        <p className="small muted">
          Se publica en tu página y llega al teléfono de tus clientes con tarjeta.
          Para no saturar, solo se avisa una vez cada 24 horas.
        </p>

        <form onSubmit={publishPromo} className="stack">
          <div className="field">
            <label className="label" htmlFor="promoTitle">Título</label>
            <input
              id="promoTitle"
              className="input"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              placeholder="Ej: 2x1 en cafés fríos"
              required
            />
          </div>
          <div className="row" style={{ gap: 10 }}>
            <div className="field grow">
              <label className="label" htmlFor="promoBadge">Etiqueta</label>
              <input
                id="promoBadge"
                className="input"
                value={promoBadge}
                onChange={(e) => setPromoBadge(e.target.value)}
                placeholder="2x1"
                maxLength={12}
              />
            </div>
            <div className="field grow">
              <label className="label" htmlFor="promoDays">Días vigente</label>
              <input
                id="promoDays"
                type="number"
                min={1}
                max={90}
                className="input"
                value={promoDays}
                onChange={(e) => setPromoDays(Number(e.target.value))}
              />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="promoDesc">Detalle (opcional)</label>
            <textarea
              id="promoDesc"
              className="textarea"
              value={promoDesc}
              onChange={(e) => setPromoDesc(e.target.value)}
              placeholder="De 3 a 6 pm. No acumulable con otras promos."
              maxLength={240}
            />
          </div>

          {promoMsg ? (
            <div className={promoMsg.kind === "err" ? "error" : promoMsg.kind === "warn" ? "card card-flat" : "success"}>
              {promoMsg.text}
            </div>
          ) : null}

          <button className="btn btn-accent" disabled={publishing}>
            {publishing ? "Publicando…" : "Publicar y notificar a clientes"}
          </button>
        </form>

        {promotions.length > 0 ? (
          <div className="list">
            {promotions.map((p) => {
              const expired = new Date(p.ends_at + "T23:59:59").getTime() < Date.now();
              return (
                <div key={p.id} className="list-item">
                  <div>
                    <b className="small">{p.title}</b>
                    <p className="tiny muted">
                      Hasta {new Date(p.ends_at + "T12:00:00").toLocaleDateString("es-MX")}
                      {p.notified_at ? " · avisada" : ""}
                    </p>
                  </div>
                  <span className={`badge ${expired ? "" : "badge-ok"}`}>
                    {expired ? "vencida" : "activa"}
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </section>

      {/* Ajustes */}
      <section className="card stack">
        <h2>Ajustes del programa</h2>
        <form onSubmit={saveSettings} className="stack">
          <div className="field">
            <label className="label" htmlFor="bizName">Nombre</label>
            <input id="bizName" className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="row" style={{ gap: 10 }}>
            <div className="field grow">
              <label className="label" htmlFor="stampsReq">Sellos para premio</label>
              <input
                id="stampsReq"
                type="number"
                min={3}
                max={20}
                className="input"
                value={stamps}
                onChange={(e) => setStamps(Number(e.target.value))}
              />
            </div>
            <div className="field grow">
              <label className="label" htmlFor="rewardText">Premio</label>
              <input id="rewardText" className="input" value={reward} onChange={(e) => setReward(e.target.value)} />
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="bizHours">Horario</label>
            <input id="bizHours" className="input" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="bizAddress">Dirección</label>
            <input id="bizAddress" className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="bizPhone">Teléfono</label>
            <input id="bizPhone" className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="row" style={{ gap: 10 }}>
            <label className="field grow">
              <span className="label">Color principal</span>
              <input type="color" className="input" style={{ height: 48, padding: 6 }} value={primary} onChange={(e) => setPrimary(e.target.value)} />
            </label>
            <label className="field grow">
              <span className="label">Color de sellos</span>
              <input type="color" className="input" style={{ height: 48, padding: 6 }} value={accent} onChange={(e) => setAccent(e.target.value)} />
            </label>
          </div>

          {saveMsg ? (
            <div className={saveMsg.kind === "ok" ? "success" : "error"}>{saveMsg.text}</div>
          ) : null}

          <button className="btn btn-soft" disabled={saving}>
            {saving ? "Guardando…" : "Guardar cambios"}
          </button>
        </form>
      </section>

      {/* Plan */}
      <section className="card stack">
        <div className="row between">
          <h2>Tu plan</h2>
          <span className={`badge ${tenant.plan_active ? "badge-ok" : "badge-danger"}`}>
            {tenant.plan_status}
          </span>
        </div>
        <p className="small muted">
          Plan actual:{" "}
          {new Date(tenant.plan_expires_at).toLocaleDateString("es-MX", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          .
        </p>
        {tenant.plan_active && stripeReady ? (
          <button className="btn btn-ghost btn-sm" onClick={renew} disabled={payLoading}>
            {payLoading ? "Abriendo pago…" : "Renovar un año más"}
          </button>
        ) : null}
        {payError ? <div className="error">{payError}</div> : null}
      </section>

      <button className="btn btn-ghost" onClick={logout}>
        Cerrar sesión
      </button>
    </div>
  );
}
