/**
 * Tipos compartidos entre servidor y cliente.
 * Reflejan 1:1 las tablas de supabase/migrations/0001_init.sql
 */

/**
 * Estados de plan.
 * `trial` y `active` son valores heredados que aún pueden existir en bases
 * de datos antiguas; se toleran para no romper la interfaz ni los tipos.
 */
export type PlanStatus =
  | "6meses"
  | "1anio"
  | "3anos"
  | "vitalicio"
  | "expired"
  | "trial"
  | "active";
export type UserRole = "cliente" | "negocio" | "admin";
export type Actor = "cashier" | "self" | "system";
export type SessionRole = "owner" | "cashier";

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  category: string | null;
  logo_url: string | null;
  primary_color: string;
  accent_color: string;
  stamps_required: number;
  reward_text: string;
  address: string | null;
  hours: string | null;
  phone: string | null;
  owner_pin_hash: string;
  cashier_pin_hash: string;
  plan_started_at: string;
  plan_expires_at: string;
  plan_status: PlanStatus;
  plan_price_cents: number;  // precio en centavos según plan (8500=85$, 15000=150$, 20000=200$, 70000=700$)
  last_push_at: string | null;
  google_class_id: string | null;
  stripe_session_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Customer {
  id: string;
  tenant_id: string;
  name: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

export interface LoyaltyCard {
  id: string;
  tenant_id: string;
  customer_id: string;
  serial: string;
  short_code: string;
  stamps: number;
  rewards: number;
  total_stamps: number;
  last_stamp_at: string | null;
  apple_auth_token: string;
  google_object_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Promotion {
  id: string;
  tenant_id: string;
  title: string;
  description: string | null;
  badge: string | null;
  starts_at: string;
  ends_at: string;
  active: boolean;
  notified_at: string | null;
  created_at: string;
}

/** Respuesta estándar de la API. */
export type ApiOk<T = Record<string, unknown>> = { ok: true } & T;
export type ApiErr = { ok: false; error: string };
export type ApiResponse<T = Record<string, unknown>> = ApiOk<T> | ApiErr;

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  nombre_negocio: string | null;
  codigo_unico: string | null;
  plan_status: PlanStatus;
  created_at: string;
  updated_at: string;
}
