/**
 * Generación de códigos legibles por humanos.
 * Alfabeto sin caracteres ambiguos (sin 0/O, 1/I/L).
 */
import { randomInt } from "node:crypto";

const ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

export function randomCode(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[randomInt(0, ALPHABET.length)];
  }
  return out;
}

/** Serie del pase: 20 caracteres, única a nivel global. */
export function newSerial(): string {
  return randomCode(20);
}

/** Código corto que el cliente dicta/muestra al cajero: 6 caracteres. */
export function newShortCode(): string {
  return randomCode(6);
}

/** Minúsculas, sin acentos ni símbolos. Para slugs legibles. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
