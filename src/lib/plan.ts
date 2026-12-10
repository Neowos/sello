/**
 * Etiquetas de plan.
 *
 * La base de datos en producción puede contener valores heredados
 * (`trial`, `active`) además de los valores del esquema nuevo
 * (`6meses`, `1anio`, `3anos`, `vitalicio`, `expired`). Estas funciones
 * toleran ambos para que la interfaz nunca muestre "undefined".
 */
export function planLabel(status: string | null | undefined): string {
  switch (status) {
    case "6meses":
      return "Plan 6 meses";
    case "1anio":
      return "Plan 1 año";
    case "3anos":
      return "Plan 3 años";
    case "vitalicio":
      return "Plan vitalicio";
    case "active":
      return "Plan activo";
    case "trial":
      return "Sin plan de pago";
    case "expired":
      return "Plan vencido";
    default:
      return "Plan";
  }
}

/** Nombre corto para insignias. */
export function planBadgeLabel(status: string | null | undefined, active: boolean): string {
  if (!active) return "Vencido";
  switch (status) {
    case "6meses":
      return "6 meses";
    case "1anio":
      return "1 año";
    case "3anos":
      return "3 años";
    case "vitalicio":
      return "Vitalicio";
    case "active":
      return "Activo";
    default:
      return "Activo";
  }
}

/** Subtítulo con duración restante. */
export function planSubtitle(
  status: string | null | undefined,
  daysLeft: number,
  active: boolean,
): string {
  if (!active || status === "expired") {
    return "Programa en pausa · activa tu plan por WhatsApp";
  }
  if (status === "vitalicio") return "Plan vitalicio activo · de por vida";
  if (daysLeft <= 1) return `${planLabel(status)} activo · vence hoy`;
  if (daysLeft < 31) return `${planLabel(status)} activo · ${daysLeft} días restantes`;
  const months = Math.max(1, Math.round(daysLeft / 30));
  return `${planLabel(status)} activo · ${months} ${months === 1 ? "mes" : "meses"} restantes`;
}
