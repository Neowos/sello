import Link from "next/link";
import { SetupForm } from "./setup-form";

export const metadata = { title: "Crear mi programa · Sello" };

export default function SetupPage() {
  return (
    <main className="wrap">
      <header className="row between" style={{ paddingTop: 6 }}>
        <Link href="/" className="strong">
          ← Volver
        </Link>
        <span className="badge badge-brand">Paso 1 de 1</span>
      </header>

      <div className="stack" style={{ marginTop: 18 }}>
        <div>
          <h1>Tu programa, listo en 3 minutos</h1>
          <p className="muted" style={{ marginTop: 8 }}>
            Llena esto una vez. Al final descargas tu cartel QR y ya puedes empezar a dar sellos.
          </p>
        </div>

        <SetupForm />
      </div>
    </main>
  );
}
