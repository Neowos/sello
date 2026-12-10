/** Validación de formularios con zod (mensajes en español). */
import { z } from "zod";

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "El enlace debe tener al menos 3 letras")
  .max(40, "El enlace es demasiado largo")
  .regex(/^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/, "Usa solo letras, números y guiones");

export const hexColor = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color inválido");

export const setupSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre del negocio").max(80),
  slug: slugSchema,
  category: z.string().trim().max(40).optional().default(""),
  phone: z.string().trim().max(30).optional().default(""),
  address: z.string().trim().max(120).optional().default(""),
  hours: z.string().trim().max(80).optional().default(""),
  stamps_required: z.coerce.number().int().min(3, "Mínimo 3 sellos").max(20, "Máximo 20 sellos"),
  reward_text: z.string().trim().min(3, "Describe el premio").max(80),
  primary_color: hexColor,
  accent_color: hexColor,
  owner_pin: z.string().regex(/^\d{6}$/, "El PIN del dueño debe tener 6 números"),
  cashier_pin: z.string().regex(/^\d{4}$/, "El PIN de caja debe tener 4 números"),
});

export const loginSchema = z.object({
  slug: slugSchema,
  pin: z.string().regex(/^\d{4,6}$/, "PIN inválido"),
});

export const joinSchema = z.object({
  name: z.string().trim().min(1, "Escribe tu nombre").max(60),
  email: z.string().trim().email("Ese correo no parece válido").max(120).optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
});

export const stampSchema = z.object({
  code: z.string().trim().min(4, "Escribe el código de la tarjeta").max(24),
  action: z.enum(["add", "redeem"]).default("add"),
  pin: z.string().regex(/^\d{4}$/, "PIN inválido").optional(),
});

export const promotionSchema = z.object({
  title: z.string().trim().min(2, "Escribe el título de la oferta").max(80),
  description: z.string().trim().max(240).optional().default(""),
  badge: z.string().trim().max(12).optional().default(""),
  days: z.coerce.number().int().min(1, "Mínimo 1 día").max(90).default(7),
});

/** Devuelve el primer mensaje de error de zod, o null si todo está bien. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Revisa los datos";
}
