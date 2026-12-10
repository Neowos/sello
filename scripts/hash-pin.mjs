#!/usr/bin/env node
/**
 * Genera el hash de un PIN para ponerlo directo en Supabase.
 * Uso: node scripts/hash-pin.mjs 123456
 */
import { randomBytes, scryptSync } from "node:crypto";

const pin = process.argv[2];

if (!pin || !/^\d{4,8}$/.test(pin)) {
  console.error("Uso: node scripts/hash-pin.mjs <PIN de 4 a 8 números>");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const hash = scryptSync(pin, salt, 32).toString("hex");
console.log(`scrypt$${salt}$${hash}`);
