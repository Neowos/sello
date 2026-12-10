# Guía para desarrollar con DeepSeek 4.1 (deepseek-flash)

El código está escrito a propósito con **pocas abstracciones, nombres largos y
comentarios en español**, para que un modelo rápido (o un junior) pueda
extenderlo sin romper nada. Esta guía es el “system prompt” del proyecto.

---

## 1. Reglas de oro

1. **Nunca** importes `src/lib/supabase.ts` en un archivo `"use client"`.
2. **Toda** consulta a una tabla con `tenant_id` debe filtrar por `tenant_id`.
   Si no, estás filtrando datos entre comercios.
3. **Toda** ruta de panel empieza con `await requireOwner(slug)`.
4. La lógica atómica (sellos, premios, cooldown) va en **SQL**, no en JS.
5. Los mensajes al usuario van en **español cotidiano**. Nunca “error 500”,
   “null”, “constraint”, “timeout”.
6. Valida con **zod** antes de tocar la base de datos.
7. Devuelve siempre `{ ok: true, ... }` o `{ ok: false, error: "..." }`.
8. Los secretos solo existen en el servidor y en `.env.local`.
9. Si una operación de Wallet falla, la caja **no** debe fallar: usa
   `Promise.allSettled` y logs.
10. No agregues dependencias si `node:crypto` o `fetch` ya lo resuelven.

---

## 2. Mapa mental

| Quiero tocar… | Archivo |
|---|---|
| Alta de comercio | `src/app/api/setup/route.ts` + `src/app/setup/setup-form.tsx` |
| Login / PINs | `src/app/api/auth/route.ts`, `src/lib/session.ts` |
| Sumar/canjear sellos | `src/lib/stamps.ts` + `supabase/migrations/0001_init.sql` |
| Caja / escáner | `src/app/[slug]/caja/caja-client.tsx` |
| Ofertas y push | `src/app/api/promotions/route.ts`, `src/lib/notify.ts` |
| Pase Apple | `src/lib/wallet/apple.ts`, `apple-assets.ts` |
| Pase Google | `src/lib/wallet/google.ts` |
| Vitrina pública | `src/app/[slug]/page.tsx` |
| Panel del dueño | `src/app/[slug]/admin/admin-client.tsx` |
| Licencia / Stripe | `src/app/api/billing/*`, `src/lib/tenant.ts` |

---

## 3. Recetas

### Agregar un campo al comercio (ej. “Instagram”)

1. **Migración** (`supabase/migrations/0002_instagram.sql`):
   ```sql
   alter table tenants add column if not exists instagram text;
   ```
2. **Tipo** en `src/lib/types.ts` (`Tenant`).
3. **Validación** en `src/app/api/tenant/route.ts` (zod, opcional).
4. **Formulario** en `admin-client.tsx`: estado + input + enviar en el PATCH.
5. **Mostrarlo** en `src/app/[slug]/page.tsx`.

### Agregar un endpoint

Copia el patrón de `src/app/api/stamps/route.ts`:

```ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  return handle(async () => {
    const body = await req.json().catch(() => ({}));
    const slug = String(body.slug ?? "");
    await requireOwner(slug);              // o requireActiveTenant
    const parsed = schema.safeParse(body);
    if (!parsed.success) throw new ApiError(firstError(parsed.error), 400);
    // ... lógica
    return ok({ ... });
  });
}
```

### Agregar una tabla nueva

- Incluye `tenant_id uuid not null references tenants(id) on delete cascade`.
- Activa RLS y **no** crees políticas.
- `revoke all ... from anon, authenticated`.
- Agrega índice por `tenant_id`.
- Documenta en `docs/02-esquema-bd.md`.

### Cambiar el diseño del pase de Apple

Todo está en `src/lib/wallet/apple.ts` (`passJson.storeCard`) y las imágenes en
`apple-assets.ts`. Después de cambiar, **prueba en un iPhone real**: Apple es
estricto con tipos de campo y colores.

---

## 4. Prompts que funcionan bien

> “En este proyecto Next.js 15 + Supabase, agrega un campo `instagram` a
> `tenants` siguiendo las convenciones de `docs/04-guia-deepseek.md`. Incluye
> migración, tipo, validación zod, input en el panel del dueño y render en la
> vitrina. No cambies nada más.”

> “Explica por qué `add_stamp` usa `FOR UPDATE` y qué pasaría si el cooldown se
> validara en TypeScript. Cita las líneas del archivo.”

> “Escribe un test manual paso a paso para verificar que dos cajeros no pueden
> sumar dos sellos al mismo cliente en menos de 5 minutos.”

Consejos:

- Pega **solo** los archivos relevantes (el proyecto es grande).
- Pide **diffs mínimos**, no reescrituras.
- Exige que respete los mensajes en español.
- Después de cada cambio, corre `npm run typecheck` y `npm run build`.

---

## 5. Checklist antes de cada deploy

- [ ] `npm run typecheck` sin errores.
- [ ] `npm run build` sin errores.
- [ ] Probé el flujo de caja con un cliente nuevo.
- [ ] Probé el cooldown (segundo sello inmediato debe fallar).
- [ ] Probé el alta de tarjeta y la recuperación por teléfono.
- [ ] Probé publicar una oferta y vi el aviso en el pase.
- [ ] Revisé que ninguna consulta nueva olvide `tenant_id`.

---

## 6. Errores típicos de modelos rápidos (evítalos)

| Error | Por qué duele | Qué hacer |
|---|---|---|
| Poner `useState` en un server component | Rompe el build | `"use client"` solo en el archivo que lo necesita |
| Consultar sin `tenant_id` | Fuga entre comercios | Filtra siempre |
| Devolver `error.message` de Postgres | Confunde al dueño | Usa `pgMessage` / mensajes propios |
| Enviar push dentro del `await` de la caja | Caja lenta o caída | `Promise.allSettled` y no bloquear |
| Guardar el PIN en claro | Riesgo legal | `hashPin` / `verifyPin` |
| Usar `localStorage` en el servidor | Crash | Solo en `useEffect` o handlers |
| Olvidar `dynamic = "force-dynamic"` | Datos viejos | En páginas que leen BD |
| Duplicar el cooldown en JS | Dos fuentes de verdad | Solo SQL |
