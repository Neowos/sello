"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { colsVar, themeVars } from "@/lib/theme";

const CATEGORIES = [
  "Cafetería",
  "Restaurante",
  "Barbería",
  "Belleza",
  "Panadería",
  "Tienda",
  "Heladería",
  "Otro",
];

const PRESETS = [
  { name: "Café", primary: "#3b2314", accent: "#e0a96d" },
  { name: "Barbería", primary: "#0f172a", accent: "#e2b714" },
  { name: "Spa", primary: "#14532d", accent: "#a7f3d0" },
  { name: "Postres", primary: "#831843", accent: "#fbcfe8" },
  { name: "Mar", primary: "#0c4a6e", accent: "#7dd3fc" },
];

function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function SetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [logo, setLogo] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [primary, setPrimary] = useState(PRESETS[0].primary);
  const [accent, setAccent] = useState(PRESETS[0].accent);
  const [stamps, setStamps] = useState(8);
  const [reward, setReward] = useState("Un producto gratis");
  const [ownerPin, setOwnerPin] = useState("");
  const [cashierPin, setCashierPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const finalSlug = useMemo(() => (slugEdited ? slug : slugify(name)), [slug, slugEdited, name]);

  function onName(value: string) {
    setName(value);
    if (!slugEdited) setSlug(slugify(value));
  }

  function onLogo(file: File | null) {
    setLogo(file);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(file ? URL.createObjectURL(file) : null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!formRef.current) return;
    const data = new FormData(formRef.current);
    data.set("slug", finalSlug);
    data.set("primary_color", primary);
    data.set("accent_color", accent);
    data.set("stamps_required", String(stamps));
    data.set("owner_pin", ownerPin);
    data.set("cashier_pin", cashierPin);
    if (logo) data.set("logo", logo);

    if (ownerPin.length !== 6) return setError("El PIN del dueño debe tener 6 números.");
    if (cashierPin.length !== 4) return setError("El PIN de caja debe tener 4 números.");
    if (finalSlug.length < 3) return setError("Escribe el nombre del negocio.");

    setLoading(true);
    try {
      const res = await fetch("/api/setup", { method: "POST", body: data });
      const json = (await res.json()) as { ok: boolean; slug?: string; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "No pudimos crear tu programa.");
        setLoading(false);
        return;
      }
      router.push(`/${json.slug}/admin?nuevo=1`);
    } catch {
      setError("No hay conexión. Revisa tu internet e intenta de nuevo.");
      setLoading(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="stack" style={{ gap: 16 }}>
      {/* --- Identidad --- */}
      <section className="card stack">
        <h2>Tu negocio</h2>

        <div className="row" style={{ gap: 14 }}>
          {logoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoPreview} alt="Logo" className="logo-img" style={{ height: 58 }} />
          ) : (
            <div
              className="logo-fallback"
              style={{ width: 58, height: 58, background: primary, fontSize: "1.5rem" }}
            >
              {name.charAt(0).toUpperCase() || "?"}
            </div>
          )}
          <label className="btn btn-ghost btn-sm" style={{ cursor: "pointer" }}>
            Subir logo
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => onLogo(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="field">
          <label className="label" htmlFor="name">Nombre del negocio</label>
          <input
            id="name"
            name="name"
            className="input"
            placeholder="Ej: Café Aurora"
            value={name}
            onChange={(e) => onName(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label className="label" htmlFor="slug">Tu enlace público</label>
          <div className="row" style={{ gap: 6 }}>
            <span className="muted small">/</span>
            <input
              id="slug"
              className="input"
              value={finalSlug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="cafe-aurora"
              required
            />
          </div>
          <span className="hint">Así te encuentran tus clientes. Puedes cambiarlo luego.</span>
        </div>

        <div className="field">
          <label className="label" htmlFor="category">Giro</label>
          <select id="category" name="category" className="select" defaultValue="Cafetería">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </section>

      {/* --- Programa --- */}
      <section className="card stack">
        <h2>Tu programa de sellos</h2>

        <div className="field">
          <label className="label" htmlFor="stamps">¿Cuántas visitas dan premio?</label>
          <input
            id="stamps"
            type="number"
            min={3}
            max={20}
            className="input"
            value={stamps}
            onChange={(e) => setStamps(Number(e.target.value))}
          />
          <span className="hint">Recomendado: entre 6 y 10 visitas.</span>
        </div>

        <div className="field">
          <label className="label" htmlFor="reward">¿Qué se gana?</label>
          <input
            id="reward"
            name="reward_text"
            className="input"
            value={reward}
            onChange={(e) => setReward(e.target.value)}
            placeholder="Ej: Un café gratis"
            required
          />
          <div className="pill-row" style={{ marginTop: 4 }}>
            {["Un producto gratis", "10% de descuento", "Postre de cortesía"].map((s) => (
              <button
                key={s}
                type="button"
                className="badge"
                onClick={() => setReward(s)}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* --- Colores --- */}
      <section className="card stack">
        <h2>Colores de tu tarjeta</h2>
        <div className="pill-row">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              className="badge"
              style={{ border: "1px solid var(--line)" }}
              onClick={() => {
                setPrimary(p.primary);
                setAccent(p.accent);
              }}
            >
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 4,
                  background: p.primary,
                  border: `2px solid ${p.accent}`,
                  display: "inline-block",
                }}
              />
              {p.name}
            </button>
          ))}
        </div>

        <div className="row" style={{ gap: 12 }}>
          <label className="field grow">
            <span className="label">Color principal</span>
            <input
              type="color"
              value={primary}
              onChange={(e) => setPrimary(e.target.value)}
              className="input"
              style={{ padding: 6, height: 48 }}
            />
          </label>
          <label className="field grow">
            <span className="label">Color de sellos</span>
            <input
              type="color"
              value={accent}
              onChange={(e) => setAccent(e.target.value)}
              className="input"
              style={{ padding: 6, height: 48 }}
            />
          </label>
        </div>

        <div className="pass" style={themeVars(primary, accent)}>
          <div className="row between">
            <strong>{name || "Tu negocio"}</strong>
            <span className="badge" style={{ background: "rgba(255,255,255,.15)", color: "#fff" }}>
              {stamps} sellos
            </span>
          </div>
          <div className="stamp-grid" style={colsVar(stamps > 10 ? 5 : 4, { marginTop: 14 })}>
            {Array.from({ length: stamps }).map((_, i) => (
              <div key={i} className={`stamp ${i < 3 ? "on" : ""}`}>{i < 3 ? "✓" : i + 1}</div>
            ))}
          </div>
        </div>
      </section>

      {/* --- Datos de contacto --- */}
      <section className="card stack">
        <h2>Para tu vitrina pública</h2>
        <div className="field">
          <label className="label" htmlFor="address">Dirección</label>
          <input id="address" name="address" className="input" placeholder="Calle, número, colonia" />
        </div>
        <div className="field">
          <label className="label" htmlFor="hours">Horario</label>
          <input id="hours" name="hours" className="input" placeholder="Lun a Sáb · 9:00 a 20:00" />
        </div>
        <div className="field">
          <label className="label" htmlFor="phone">WhatsApp o teléfono</label>
          <input id="phone" name="phone" className="input" inputMode="tel" placeholder="+52 555 123 4567" />
        </div>
      </section>

      {/* --- PINs --- */}
      <section className="card stack">
        <h2>Tus claves</h2>
        <div className="field">
          <label className="label" htmlFor="owner_pin">PIN del dueño (6 números)</label>
          <input
            id="owner_pin"
            className="input"
            inputMode="numeric"
            maxLength={6}
            value={ownerPin}
            onChange={(e) => setOwnerPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="••••••"
            required
          />
          <span className="hint">Con este entras a tu panel y ves tus ventas.</span>
        </div>
        <div className="field">
          <label className="label" htmlFor="cashier_pin">PIN de caja (4 números)</label>
          <input
            id="cashier_pin"
            className="input"
            inputMode="numeric"
            maxLength={4}
            value={cashierPin}
            onChange={(e) => setCashierPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="••••"
            required
          />
          <span className="hint">Este se lo das a quien atiende. Solo sirve para poner sellos.</span>
        </div>
      </section>

      {error ? <div className="error">{error}</div> : null}

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "Creando tu programa…" : "Crear mi programa"}
      </button>
      <p className="center tiny muted">
        Al continuar aceptas el uso de tus datos para operar tu programa de recompensas.
      </p>
    </form>
  );
}
