"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function JoinForm({ slug }: { slug: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Si este teléfono ya tiene tarjeta, la abrimos sin pedir datos otra vez.
  useEffect(() => {
    const existing = localStorage.getItem(`sello:${slug}`);
    if (existing) router.replace(`/${slug}/tarjeta/${existing}`);
  }, [slug, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) return setError("Escribe tu nombre.");

    setLoading(true);
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, name, email, phone }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        serial?: string;
        error?: string;
      };

      if (!res.ok || !json.ok || !json.serial) {
        setError(json.error ?? "No pudimos crear tu tarjeta.");
        setLoading(false);
        return;
      }

      localStorage.setItem(`sello:${slug}`, json.serial);
      router.push(`/${slug}/tarjeta/${json.serial}`);
    } catch {
      setError("No hay conexión. Revisa tu internet e intenta de nuevo.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card stack">
      <div className="field">
        <label className="label" htmlFor="name">¿Cómo te llamas?</label>
        <input
          id="name"
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tu nombre"
          autoComplete="given-name"
          required
        />
      </div>

      <div className="field">
        <label className="label" htmlFor="phone">Teléfono o WhatsApp <span className="muted small">(opcional)</span></label>
        <input
          id="phone"
          className="input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+52 555 123 4567"
          inputMode="tel"
          autoComplete="tel"
        />
      </div>

      <div className="field">
        <label className="label" htmlFor="email">Correo <span className="muted small">(opcional)</span></label>
        <input
          id="email"
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="tu@correo.com"
          inputMode="email"
          autoComplete="email"
        />
      </div>

      {error ? <div className="error">{error}</div> : null}

      <button className="btn btn-primary" disabled={loading}>
        {loading ? "Creando…" : "Crear mi tarjeta"}
      </button>

      <p className="center tiny muted">
        Si ya tenías tarjeta, usa el mismo teléfono o correo y te la devolvemos.
      </p>
    </form>
  );
}
