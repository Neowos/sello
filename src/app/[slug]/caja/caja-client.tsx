"use client";

import { useEffect, useRef, useState } from "react";

interface ScanOutcome {
  ok: boolean;
  message?: string;
  error?: string;
  stamps?: number;
  required?: number;
  rewards?: number;
  earned?: boolean;
  customer?: string;
}

// ---------------------------------------------------------------------------
// Escáner QR con la cámara del navegador (ZXing, se carga solo al usarlo).
// ---------------------------------------------------------------------------
function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    let controls: { stop: () => void } | null = null;
    let cancelled = false;

    (async () => {
      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current as HTMLVideoElement,
          (result) => {
            if (result && !doneRef.current) {
              doneRef.current = true;
              controls?.stop();
              onResultRef.current(result.getText());
            }
          },
        );
        if (cancelled) controls?.stop();
      } catch {
        setCameraError(
          "No pudimos abrir la cámara. Revisa los permisos del navegador o usa el código manual.",
        );
      }
    })();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, []);

  if (cameraError) {
    return <div className="card card-flat"><p className="small">{cameraError}</p></div>;
  }

  return (
    <div className="scanner">
      <video ref={videoRef} muted playsInline autoPlay />
      <div className="scanner-frame" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pantalla de caja
// ---------------------------------------------------------------------------
export function Caja({
  slug,
  required,
  reward,
  unlocked,
  role,
}: {
  slug: string;
  required: number;
  reward: string;
  unlocked: boolean;
  role: "owner" | "cashier" | null;
}) {
  const [isUnlocked, setIsUnlocked] = useState(unlocked);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [mode, setMode] = useState<"scan" | "manual">("scan");
  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (flashTimer.current) clearTimeout(flashTimer.current);
    };
  }, []);

  function showFlash(kind: "ok" | "err", text: string) {
    setFlash({ kind, text });
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 6000);
  }

  // --- Desbloqueo con PIN de caja -----------------------------------------
  async function submitPin(value: string) {
    if (value.length !== 4 || authLoading) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "cashier", slug, pin: value }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setAuthError(json.error ?? "PIN incorrecto.");
        setPin("");
        return;
      }
      setIsUnlocked(true);
    } catch {
      setAuthError("No hay conexión. Intenta de nuevo.");
      setPin("");
    } finally {
      setAuthLoading(false);
    }
  }

  function pressDigit(d: string) {
    const next = (pin + d).slice(0, 4);
    setPin(next);
    if (next.length === 4) void submitPin(next);
  }

  // --- Operaciones ---------------------------------------------------------
  async function callStamp(value: string, action: "add" | "redeem") {
    const clean = value.trim();
    if (!clean || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/stamps", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug, code: clean, action }),
      });
      const json = (await res.json()) as ScanOutcome;

      if (!res.ok || !json.ok) {
        showFlash("err", json.message ?? json.error ?? "No se pudo completar.");
        return;
      }

      const prefix = json.earned ? "🎉 " : "✅ ";
      showFlash("ok", prefix + (json.message ?? "Listo."));
      setCode("");
    } catch {
      showFlash("err", "No hay conexión. Revisa tu internet.");
    } finally {
      setBusy(false);
    }
  }

  function onScan(text: string) {
    setScanning(false);
    void callStamp(text, "add");
  }

  // --- UI: PIN ------------------------------------------------------------
  if (!isUnlocked) {
    return (
      <div className="stack" style={{ marginTop: 22 }}>
        <div className="center">
          <h1>Entrar a caja</h1>
          <p className="muted small" style={{ marginTop: 6 }}>
            Escribe el PIN de 4 números que te dio el dueño.
          </p>
        </div>

        <div className="card">
          <div className="pin-dots">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className={`pin-dot ${pin.length > i ? "on" : ""}`} />
            ))}
          </div>

          {authError ? <div className="error" style={{ marginBottom: 12 }}>{authError}</div> : null}

          <div className="pinpad">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <button key={d} className="btn btn-ghost" onClick={() => pressDigit(d)} disabled={authLoading}>
                {d}
              </button>
            ))}
            <button className="btn btn-ghost" onClick={() => setPin("")} disabled={authLoading}>
              ✕
            </button>
            <button className="btn btn-primary" onClick={() => pressDigit("0")} disabled={authLoading}>
              0
            </button>
            <button className="btn btn-ghost" onClick={() => setPin(pin.slice(0, -1))} disabled={authLoading}>
              ⌫
            </button>
          </div>

          {authLoading ? <p className="center small muted" style={{ marginTop: 12 }}>Entrando…</p> : null}
        </div>

        {role === "owner" ? (
          <p className="center tiny muted">Estás como dueño: puedes sumar sellos sin PIN extra.</p>
        ) : null}
      </div>
    );
  }

  // --- UI: caja abierta ---------------------------------------------------
  return (
    <div className="stack" style={{ marginTop: 18 }}>
      {flash ? (
        <div className={`flash ${flash.kind === "ok" ? "flash-ok" : "flash-err"}`}>
          {flash.text}
        </div>
      ) : null}

      <div className="row" style={{ gap: 8 }}>
        <button
          className={`btn btn-sm ${mode === "scan" ? "btn-primary" : "btn-ghost"}`}
          style={{ flex: 1 }}
          onClick={() => setMode("scan")}
        >
          Escanear
        </button>
        <button
          className={`btn btn-sm ${mode === "manual" ? "btn-primary" : "btn-ghost"}`}
          style={{ flex: 1 }}
          onClick={() => setMode("manual")}
        >
          Código
        </button>
      </div>

      {mode === "scan" ? (
        <div className="stack">
          {scanning ? (
            <QrScanner onResult={onScan} />
          ) : (
            <div className="card center stack">
              <div style={{ fontSize: "2.4rem" }}>📷</div>
              <b>Apunta al código de la tarjeta</b>
              <p className="small muted">
                Pide al cliente que abra su tarjeta en Wallet o en esta página.
              </p>
              <button className="btn btn-primary" onClick={() => setScanning(true)}>
                Encender cámara
              </button>
            </div>
          )}
          {scanning ? (
            <button className="btn btn-ghost btn-sm" onClick={() => setScanning(false)}>
              Apagar cámara
            </button>
          ) : null}
        </div>
      ) : (
        <div className="card stack">
          <div className="field">
            <label className="label" htmlFor="code">Código de la tarjeta</label>
            <input
              id="code"
              className="input"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="Ej: K7M2QP"
              autoCapitalize="characters"
              autoComplete="off"
              style={{ fontSize: "1.3rem", letterSpacing: "0.16em", textAlign: "center", fontWeight: 800 }}
            />
            <span className="hint">Son 6 caracteres. Están en la tarjeta del cliente.</span>
          </div>

          <button
            className="btn btn-primary"
            disabled={busy || code.trim().length < 4}
            onClick={() => callStamp(code, "add")}
          >
            {busy ? "Guardando…" : "Sumar 1 sello"}
          </button>
          <button
            className="btn btn-ghost"
            disabled={busy || code.trim().length < 4}
            onClick={() => callStamp(code, "redeem")}
          >
            Canjear premio
          </button>
        </div>
      )}

      <div className="card card-flat">
        <b className="small">Regla del programa</b>
        <p className="small muted" style={{ marginTop: 4 }}>
          {required} sellos = {reward}. Se puede sumar 1 sello cada 5 minutos por cliente.
        </p>
      </div>

      <div className="card card-flat">
        <b className="small">Guía rápida</b>
        <p className="small muted" style={{ marginTop: 4 }}>
          1) Cliente muestra su tarjeta · 2) Escanea o teclea el código · 3) Confirma.
          Si dice “ya recibió un sello”, espera 5 minutos.
        </p>
      </div>
    </div>
  );
}
