/**
 * Helpers de API: respuestas JSON consistentes y manejo de errores
 * con mensajes en español cotidiano (sin tecnicismos).
 */
import { NextResponse } from "next/server";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function ok<T extends object = Record<string, unknown>>(data: T = {} as T) {
  return NextResponse.json({ ok: true, ...data });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

/** Envuelve un handler para que los ApiError salgan como JSON limpio. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof ApiError) return fail(err.message, err.status);
    console.error("[api]", err);
    return fail("Algo salió mal. Intenta de nuevo en unos segundos.", 500);
  }
}

/** Traduce los errores de las funciones SQL a lenguaje humano. */
export function pgMessage(err: { message?: string; details?: string | null }): {
  message: string;
  status: number;
} {
  const code = (err.message ?? "").trim();
  switch (code) {
    case "cooldown": {
      const secs = Number(err.details ?? 300);
      const mins = Math.max(1, Math.ceil(secs / 60));
      return {
        message: `Este cliente ya recibió un sello hace un momento. Podrás sumarle otro en ${mins} min.`,
        status: 429,
      };
    }
    case "plan_expired":
      return {
        message: "El programa de este negocio está pausado. El dueño debe renovar su plan.",
        status: 402,
      };
    case "card_not_found":
      return { message: "No encontramos esa tarjeta. Revisa el código e intenta de nuevo.", status: 404 };
    case "no_rewards":
      return { message: "Este cliente todavía no tiene un premio disponible.", status: 409 };
    default:
      return { message: "No pudimos completar la operación. Intenta de nuevo.", status: 500 };
  }
}
