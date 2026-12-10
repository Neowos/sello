# Esquema de base de datos

Migración completa: [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql).
Todas las tablas tienen RLS activo y **sin políticas**: solo el servidor
(`service_role`) puede leer o escribir.

## Diagrama

```
tenants 1 ──── N customers
   │                 │
   │                 └──── 1 loyalty_cards (por cliente)
   │                              │
   ├──── N promotions             ├──── N stamp_logs
   ├──── N notification_logs      └──── N wallet_registrations (Apple)
   └──── N stamp_logs
```

## Tablas

### `tenants` — comercios

| Campo | Tipo | Notas |
|---|---|---|
| `id` | uuid PK | |
| `slug` | text único | `^[a-z0-9-]{3,40}$`; define la URL pública |
| `name`, `category` | text | |
| `logo_url` | text | bucket público `logos` |
| `primary_color`, `accent_color` | text | hex `#rrggbb` |
| `stamps_required` | int | 3–20 |
| `reward_text` | text | premio visible al cliente |
| `address`, `hours`, `phone` | text | vitrina y WhatsApp |
| `owner_pin_hash`, `cashier_pin_hash` | text | `scrypt$<salt>$<hash>` |
| `plan_started_at`, `plan_expires_at` | timestamptz | licencia |
| `plan_status` | text | `trial` / `active` / `expired` |
| `last_push_at` | timestamptz | anti-spam 24 h |
| `google_class_id` | text | LoyaltyClass cacheada |
| `stripe_session_id` | text | último pago aplicado (evita duplicar la anualidad) |

**Invariante:** la licencia activa se calcula con `plan_expires_at > now()`,
no con `plan_status` (el campo es informativo y para filtros rápidos).

### `customers` — clientes finales

`tenant_id`, `name` obligatorio, `email` y `phone` opcionales. Se usan para
recuperar la tarjeta si el cliente cambia de teléfono.

### `loyalty_cards` — tarjeta de sellos

| Campo | Notas |
|---|---|
| `serial` | 20 caracteres; va en el QR y en el pase. Único global. |
| `short_code` | 6 caracteres; único por tenant. Para dictar al cajero. |
| `stamps` | sellos del ciclo actual |
| `rewards` | premios ganados y no canjeados |
| `total_stamps` | histórico (métrica) |
| `last_stamp_at` | base del cooldown de 5 min |
| `apple_auth_token` | token del web service de Apple |
| `google_object_id` | id del LoyaltyObject |

**Invariante:** `0 <= stamps < stamps_required`. Al llegar al objetivo,
`add_stamp` reinicia `stamps` a 0 y suma 1 a `rewards`.

### `stamp_logs` — auditoría

`action` ∈ `add | redeem | reset`, `delta`, `stamps_after`, `actor`
(`cashier | self | system`). Sirve para responder reclamos y medir visitas.

### `promotions` — ofertas

`title`, `description`, `badge` (“2x1”, “-20%”), `starts_at`, `ends_at`,
`active`, `notified_at`. La vitrina muestra las vigentes.

### `notification_logs` — push

`channel` (`apple | google | both`), `recipients`, `ok`, `detail`.
Permite auditar por qué un envío falló.

### `wallet_registrations` — dispositivos Apple

PK compuesta `(device_library_id, pass_type_id, serial)`, más `push_token` y
`card_id`. La llena Apple al instalar el pase.

### `rate_limits`

`key` (ej. `auth:login:cafe:1.2.3.4`), `window_start`, `count`.

## Funciones SQL

### `add_stamp(p_card_id uuid, p_actor text) returns jsonb`

1. Bloquea la fila (`FOR UPDATE`).
2. Verifica licencia vigente → excepción `plan_expired`.
3. Verifica cooldown 5 min → excepción `cooldown` (con segundos restantes en `detail`).
4. Suma sello; si completa, reinicia y suma premio.
5. Inserta en `stamp_logs`.
6. Devuelve `{ stamps, required, rewards, earned, ... }`.

### `redeem_reward(p_card_id uuid, p_actor text) returns jsonb`

Verifica `rewards > 0` → excepción `no_rewards`; descuenta y registra.

### `hit_rate_limit(p_key text, p_max int, p_window interval) returns boolean`

Ventana fija atómica con `INSERT ... ON CONFLICT`. Devuelve `true` si la
acción está permitida.

### `extend_plan(p_tenant_id uuid, p_session_id text) returns jsonb`

Bloquea la fila del comercio y extiende `plan_expires_at` 365 días desde
`max(hoy, vencimiento actual)`. Guarda el `stripe_session_id`: si la misma
sesión de pago se confirma otra vez, devuelve `extended: false` sin sumar
otro año. Es la protección contra recargar la página de éxito.

## Códigos de error → mensajes

| Excepción SQL | HTTP | Mensaje al usuario |
|---|---|---|
| `card_not_found` | 404 | “No encontramos esa tarjeta…” |
| `cooldown` | 429 | “Ya recibió un sello… podrás sumarle otro en N min.” |
| `plan_expired` | 402 | “El programa está pausado. El dueño debe renovar.” |
| `no_rewards` | 409 | “Todavía no tiene un premio disponible.” |

## Índices

- `customers(tenant_id)`
- `loyalty_cards(tenant_id)`, `(tenant_id, customer_id)`
- `stamp_logs(tenant_id, created_at desc)`, `(card_id, created_at desc)`
- `promotions(tenant_id, active, ends_at)`
- `notification_logs(tenant_id, created_at desc)`
- `wallet_registrations(serial)`

Suficientes hasta decenas de miles de tarjetas. Si se supera, particionar
`stamp_logs` por mes.

## Storage

Bucket `logos` público, 2 MB máximo, solo `png/jpeg/webp`. Ruta
`{slug}/{timestamp}.{ext}`. La subida la hace el servidor con `service_role`.

## Mantenimiento

Limpieza opcional (se puede programar con `pg_cron` en Supabase):

```sql
-- rate limits viejos
delete from rate_limits where window_start < now() - interval '2 days';

-- registros de wallet huérfanos
delete from wallet_registrations wr
where not exists (select 1 from loyalty_cards c where c.id = wr.card_id);
```
