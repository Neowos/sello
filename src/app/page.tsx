import Link from "next/link";
import { env } from "@/lib/env";

export const metadata = {
  title: "Sello · Tarjetas de sellos para negocios locales",
};

export default function HomePage() {
  return (
    <main className="wrap">
      <header className="row between" style={{ paddingTop: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <div className="logo-fallback" style={{ width: 34, height: 34, fontSize: "1rem" }}>
            S
          </div>
          <strong>{env.brandName}</strong>
        </div>
        <Link href="/setup" className="btn btn-sm btn-ghost">
          Crear cuenta
        </Link>
      </header>

      <section className="hero">
        <span className="badge badge-brand">Para cafeterías, barberías, fondas y más</span>
        <h1 style={{ marginTop: 14 }}>
          Tu cliente vuelve.
          <br />
          Tú solo atiendes.
        </h1>
        <p className="lead">
          Tarjeta de sellos digital en Apple Wallet y Google Wallet. Sin apps, sin página web,
          sin complicaciones.
        </p>

        <div className="price">
          <span className="amount">$200</span>
          <span className="muted">USD / año</span>
        </div>
        <p className="small muted">Todo incluido · Clientes ilimitados · Cancelas cuando quieras</p>

        <div className="stack" style={{ marginTop: 18 }}>
          <Link href="/setup" className="btn btn-primary">
            Crear mi programa gratis por 30 días
          </Link>
          <p className="tiny muted">Sin tarjeta. En 3 minutos tienes tu cartel QR listo.</p>
        </div>
      </section>

      <section className="card" style={{ marginTop: 26 }}>
        <h2>Cómo funciona</h2>
        <div className="steps" style={{ marginTop: 14 }}>
          <div className="step">
            <div className="step-num">1</div>
            <div>
              <b>El cliente escanea tu QR</b>
              <p className="small muted">Pone su nombre y guarda la tarjeta en su teléfono. Ya no puede perderla.</p>
            </div>
          </div>
          <div className="step">
            <div className="step-num">2</div>
            <div>
              <b>Tu cajero suma un sello</b>
              <p className="small muted">Escanea la tarjeta con la cámara o teclea el código de 6 letras.</p>
            </div>
          </div>
          <div className="step">
            <div className="step-num">3</div>
            <div>
              <b>Al completar, se gana el premio</b>
              <p className="small muted">El contador se actualiza solo en la pantalla bloqueada del cliente.</p>
            </div>
          </div>
          <div className="step">
            <div className="step-num">4</div>
            <div>
              <b>Le avisas de tu promo en 1 toque</b>
              <p className="small muted">“Publicar y notificar” llega directo al teléfono de todos tus clientes.</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 22 }}>
        <h2>Todo lo que incluye</h2>
        <div className="feature-grid" style={{ marginTop: 12 }}>
          <div className="feature">
            <b>Apple Wallet</b>Pase nativo que se actualiza solo.
          </div>
          <div className="feature">
            <b>Google Wallet</b>Se guarda en un toque, sin app.
          </div>
          <div className="feature">
            <b>Vitrina pública</b>Tu página con horario, dirección y ofertas.
          </div>
          <div className="feature">
            <b>Cartel QR</b>Listo para imprimir y pegar en el mostrador.
          </div>
          <div className="feature">
            <b>Caja desde el celular</b>Cámara del navegador. Nada que instalar.
          </div>
          <div className="feature">
            <b>Anti doble sello</b>Protección automática de 5 minutos.
          </div>
        </div>
      </section>

      <section className="card" style={{ marginTop: 22 }}>
        <h2>Preguntas de siempre</h2>
        <div className="list" style={{ marginTop: 8 }}>
          <div className="list-item">
            <div>
              <b>¿Necesito página web?</b>
              <p className="small muted">No. Nosotros te damos una lista para compartir por WhatsApp.</p>
            </div>
          </div>
          <div className="list-item">
            <div>
              <b>¿Mis clientes descargan una app?</b>
              <p className="small muted">No. La tarjeta vive dentro de su Wallet, la que ya tienen.</p>
            </div>
          </div>
          <div className="list-item">
            <div>
              <b>¿Puedo cambiar los sellos o los colores?</b>
              <p className="small muted">Sí, desde tu panel, cuando quieras.</p>
            </div>
          </div>
          <div className="list-item">
            <div>
              <b>¿Qué pasa si no renuevo?</b>
              <p className="small muted">
                El programa se pausa con un mensaje amable; tus clientes conservan sus sellos.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ marginTop: 24 }}>
        <Link href="/setup" className="btn btn-accent">
          Empezar ahora · 30 días gratis
        </Link>
        <p className="center tiny muted" style={{ marginTop: 10 }}>
          Después $200 USD al año. Sin contratos, sin soporte técnico de por medio.
        </p>
      </section>

      <footer className="footer">
        {env.brandName} · Hecho para negocios que atienden personas, no servidores.
      </footer>
    </main>
  );
}
