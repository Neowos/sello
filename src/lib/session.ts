/**
 * Sesiones (cookie JWT firmada) y PINs (scrypt).
 * Sin dependencias de servicios externos: todo con node:crypto y jose.
 */
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { env } from "./env";
import type { SessionRole } from "./types";

export const SESSION_COOKIE = "sello_s";

export interface Session {
  tid: string;   // tenant id
  slug: string;
  role: SessionRole;
}

const secret = () => new TextEncoder().encode(env.sessionSecret);

// ---------------------------------------------------------------------------
// PINs
// ---------------------------------------------------------------------------

/** Hash de PIN: scrypt$<salt>$<hash>. Nunca se guarda el PIN en claro. */
export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPin(pin: string, stored: string): boolean {
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(pin, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// ---------------------------------------------------------------------------
// JWT
// ---------------------------------------------------------------------------

export async function signSession(session: Session, days: number): Promise<string> {
  return new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secret());
}

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.tid !== "string" || typeof payload.slug !== "string") return null;
    const role = payload.role;
    if (role !== "owner" && role !== "cashier") return null;
    return { tid: payload.tid, slug: payload.slug, role };
  } catch {
    return null;
  }
}

export async function setSessionCookie(session: Session, days: number): Promise<void> {
  const token = await signSession(session, days);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: days * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}
