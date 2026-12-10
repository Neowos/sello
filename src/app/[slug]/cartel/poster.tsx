"use client";

export function Poster({
  slug,
  name,
  reward,
  required,
  logoUrl,
  url,
  qr,
}: {
  slug: string;
  name: string;
  reward: string;
  required: number;
  logoUrl: string | null;
  url: string;
  qr: string;
}) {
  return (
    <div className="stack" style={{ gap: 14 }}>
      <div
        className="card poster"
        style={{ padding: 26, textAlign: "center", background: "#fff" }}
      >
        <div className="row" style={{ justifyContent: "center", gap: 10, marginBottom: 14 }}>
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={name} style={{ height: 52, width: "auto", objectFit: "contain" }} />
          ) : (
            <div className="logo-fallback" style={{ width: 52, height: 52 }}>
              {name.charAt(0).toUpperCase()}
            </div>
          )}
          <strong style={{ fontSize: "1.15rem" }}>{name}</strong>
        </div>

        <h1 style={{ fontSize: "1.9rem", marginTop: 8 }}>Junta sellos, gana premios</h1>
        <p className="muted" style={{ marginTop: 8, fontSize: "0.98rem" }}>
          Escanea este código y guarda tu tarjeta en el teléfono.
        </p>

        <div className="qr-box" style={{ margin: "18px auto", maxWidth: 340 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="Código QR para unirse" />
        </div>

        <div
          style={{
            display: "inline-block",
            padding: "10px 16px",
            borderRadius: 999,
            background: "var(--accent)",
            color: "#1a1a1a",
            fontWeight: 800,
          }}
        >
          {required} sellos = {reward}
        </div>

        <div style={{ marginTop: 20, textAlign: "left", maxWidth: 340, marginInline: "auto" }}>
          <div className="step">
            <div className="step-num">1</div>
            <div><b className="small">Escanea con la cámara</b></div>
          </div>
          <div className="step" style={{ marginTop: 8 }}>
            <div className="step-num">2</div>
            <div><b className="small">Escribe tu nombre</b></div>
          </div>
          <div className="step" style={{ marginTop: 8 }}>
            <div className="step-num">3</div>
            <div><b className="small">Muéstrala en cada visita y suma sellos</b></div>
          </div>
        </div>

        <p className="tiny muted" style={{ marginTop: 18 }}>
          {url.replace(/^https?:\/\//, "")}
        </p>
      </div>

      <div className="no-print stack" style={{ gap: 10 }}>
        <button className="btn btn-primary" onClick={() => window.print()}>
          Imprimir cartel
        </button>
        <a className="btn btn-ghost" href={qr} download={`cartel-${slug}.png`}>
          Descargar imagen
        </a>
        <p className="tiny muted center">
          Imprímelo en tamaño carta o A4 y pégalo en el mostrador. Que se vea a la altura de los ojos.
        </p>
      </div>
    </div>
  );
}
