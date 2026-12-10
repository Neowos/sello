/**
 * Dibuja las imágenes que lleva el pase de Apple (.pkpass).
 * Se generan en el servidor con @napi-rs/canvas: no hay binarios en el repo
 * y cada comercio obtiene su pase con sus colores.
 *
 * Importante: NO usamos texto en las imágenes (las fuentes del servidor
 * serverless no son confiables). El nombre del negocio lo pinta Apple
 * con `logoText`, y el contador va en los campos del pase.
 */
import { createCanvas, loadImage } from "@napi-rs/canvas";

export interface PassAssets {
  icon: Buffer;
  icon2x: Buffer;
  logo: Buffer;
  logo2x: Buffer;
  strip: Buffer;
  strip2x: Buffer;
}

interface AssetInput {
  primary: string;
  accent: string;
  logoUrl?: string | null;
  stamps: number;
  required: number;
}

function roundRect(
  ctx: ReturnType<ReturnType<typeof createCanvas>["getContext"]>,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

/** Icono: cuadrado redondeado con un "sello" abstracto (sin texto). */
function renderIcon(size: number, primary: string, accent: string): Buffer {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");
  const s = size / 29;

  ctx.fillStyle = primary;
  roundRect(ctx, 0, 0, size, size, 6 * s);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 8 * s, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 3.5 * s, 0, Math.PI * 2);
  ctx.fill();

  return canvas.toBuffer("image/png");
}

/** Logo horizontal (160x50 @1x). Usa el logo del negocio si existe. */
async function renderLogo(
  width: number,
  height: number,
  primary: string,
  accent: string,
  logoUrl?: string | null,
): Promise<Buffer> {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const scale = height / 50;

  if (logoUrl) {
    try {
      // @napi-rs/canvas no descarga URLs: traemos los bytes y luego decodificamos.
      const res = await fetch(logoUrl);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        const img = await loadImage(buf);
        const maxW = width;
        const maxH = height;
        const ratio = Math.min(maxW / img.width, maxH / img.height);
        const w = img.width * ratio;
        const h = img.height * ratio;
        ctx.drawImage(img, (width - w) / 2, (height - h) / 2, w, h);
        return canvas.toBuffer("image/png");
      }
    } catch {
      // Si el logo remoto falla, seguimos con el emblema genérico.
    }
  }

  // Emblema genérico: círculo + arco.
  const cx = 25 * scale;
  const cy = height / 2;
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(cx, cy, 15 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = primary;
  ctx.lineWidth = 3 * scale;
  ctx.beginPath();
  ctx.arc(cx, cy, 7 * scale, 0, Math.PI * 2);
  ctx.stroke();

  return canvas.toBuffer("image/png");
}

/** Tira visual con los sellos: llenos = accent, vacíos = blanco translúcido. */
function renderStrip(
  width: number,
  height: number,
  primary: string,
  accent: string,
  stamps: number,
  required: number,
): Buffer {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const scale = width / 375;

  // Fondo con degradado sutil.
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, primary);
  grad.addColorStop(1, shade(primary, -18));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const total = Math.min(required, 20);
  const cols = Math.min(total, 10);
  const rows = Math.ceil(total / cols);
  const cell = Math.min(60 * scale, (width - 40 * scale) / cols);
  const radius = cell * 0.32;
  const startX = (width - cols * cell) / 2 + cell / 2;
  const startY = height / 2 - ((rows - 1) * cell) / 2;

  for (let i = 0; i < total; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = startX + col * cell;
    const y = startY + row * cell;

    if (i < stamps) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      // Punto interior para dar sensación de "sello".
      ctx.fillStyle = shade(accent, -18);
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 3 * scale;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  return canvas.toBuffer("image/png");
}

/** Aclara (#) u oscurece (-) un color hex. */
function shade(hex: string, percent: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + percent));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + percent));
  const b = Math.max(0, Math.min(255, (n & 0xff) + percent));
  return `rgb(${r},${g},${b})`;
}

export async function buildPassAssets(input: AssetInput): Promise<PassAssets> {
  const { primary, accent, logoUrl, stamps, required } = input;

  const [logo, logo2x] = await Promise.all([
    renderLogo(160, 50, primary, accent, logoUrl),
    renderLogo(320, 100, primary, accent, logoUrl),
  ]);

  return {
    icon: renderIcon(29, primary, accent),
    icon2x: renderIcon(58, primary, accent),
    logo,
    logo2x,
    strip: renderStrip(375, 123, primary, accent, stamps, required),
    strip2x: renderStrip(750, 246, primary, accent, stamps, required),
  };
}
