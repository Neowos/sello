"use client";

import { useState } from "react";

export function WalletButtons({
  serial,
  appleReady,
  googleReady,
}: {
  slug: string;
  serial: string;
  appleReady: boolean;
  googleReady: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function addGoogle() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/wallet/google/${serial}`);
      const json = (await res.json()) as { ok: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        setError(json.error ?? "No pudimos abrir Google Wallet.");
        return;
      }
      window.location.href = json.url;
    } catch {
      setError("No hay conexión. Intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  }

  if (!appleReady && !googleReady) {
    return (
      <div className="card card-flat center">
        <p className="small muted">
          Pide en caja que activen tu tarjeta digital. Mientras tanto, tu código de arriba sirve
          para sumar sellos.
        </p>
      </div>
    );
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      {appleReady ? (
        <a
          href={`/api/wallet/apple/${serial}`}
          className="btn"
          style={{ background: "#000", color: "#fff" }}
        >
          Añadir a Apple Wallet
        </a>
      ) : null}

      {googleReady ? (
        <button
          type="button"
          onClick={addGoogle}
          className="btn"
          style={{ background: "#fff", border: "1px solid #dadce0", color: "#1f1f1f" }}
          disabled={loading}
        >
          {loading ? "Abriendo…" : "Añadir a Google Wallet"}
        </button>
      ) : null}

      {error ? <div className="error">{error}</div> : null}
    </div>
  );
}
