import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap center" style={{ paddingTop: 60 }}>
      <div style={{ fontSize: "3rem" }}>🔍</div>
      <h1 style={{ marginTop: 10 }}>No encontramos esta página</h1>
      <p className="muted" style={{ marginTop: 8 }}>
        Puede que el enlace haya cambiado o que el negocio ya no esté disponible.
      </p>
      <div style={{ marginTop: 22 }}>
        <Link href="/" className="btn btn-primary">
          Ir al inicio
        </Link>
      </div>
    </main>
  );
}
