/**
 * Variables CSS tipadas. Permiten inyectar el color de cada comercio
 * sin pelearse con TypeScript (CSSProperties no acepta claves libres).
 */
import type { CSSProperties } from "react";

export function themeVars(primary: string, accent: string): CSSProperties {
  return { "--brand": primary, "--accent": accent } as CSSProperties;
}

export function colsVar(cols: number, extra: CSSProperties = {}): CSSProperties {
  return { "--cols": cols, ...extra } as CSSProperties;
}
