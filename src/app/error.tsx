"use client";

/**
 * Pantalla amable si algo falla en el servidor (por ejemplo, Supabase no
 * responde). Nunca mostramos el error técnico al comerciante.
 */
import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Solo en consola: sirve para diagnóstico, no para el usuario final.
    console.error("[app]", error);
  }, [error]);

  return (
    <main className="wrap center" style={{ paddingTop: 56 }}>
      <div style={{ fontSize: "2.6rem" }}>☕</div>
      <h1 style={{ marginTop: 12 }}>Estamos teniendo un problema</h1>
      <p className="muted" style={{ marginTop: 8, maxWidth: 340 }}>
        No pudimos cargar esta página. Espera unos segundos y vuelve a intentarlo.
        Tus sellos están a salvo.
      </p>
      <div className="row" style={{ justifyContent: "center", gap: 10, marginTop: 22 }}>
        <button className="btn btn-primary" onClick={reset}>
          Reintentar
        </button>
        <Link href="/" className="btn btn-ghost">
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
