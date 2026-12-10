# Arquitectura y costos reales

## 1. Diagrama

```
                    ┌──────────────────────────────────────────────┐
   Cliente final    │  Next.js en Vercel (edge + funciones Node)   │
   (iPhone/Android) │                                              │
        │           │  /{slug}            vitrina pública         │
        │  HTTPS    │  /{slug}/unirse     alta de tarjeta          │
        └──────────►│  /{slug}/tarjeta    pase + botones Wallet    │
                    │  /{slug}/caja       escáner / código + PIN   │
   Dueño / cajero   │  /{slug}/admin      ofertas, ajustes, plan   │
        └──────────►│  /api/*             lógica de negocio        │
                    └───────┬───────────────┬──────────────┬───────┘
                            │               │              │
                    ┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼─────────┐
                    │  Supabase    │ │ Apple APNs  │ │ Google Wallet │
                    │  Postgres    │ │ (pases)     │ │ API           │
                    │  Storage     │ └─────────────┘ └───────────────┘
                    └──────────────┘
                            │
                    ┌───────▼──────┐
                    │   Stripe     │  (solo checkout + verificación)
                    └──────────────┘
```

No hay servidores dedicados, contenedores ni cron obligatorio.

## 2. Por qué esta arquitectura

| Requisito del producto | Cómo se resuelve |
|---|---|
| Multi-tenant aislado | `tenant_id` en todas las tablas + todas las consultas filtran por tenant |
| Cero soporte técnico | Onboarding autoservicio, mensajes en español, auto-recuperación de tarjeta por teléfono/correo |
| Sin web propia | Vitrina pública generada por tenant |
| Sin webhooks del comercio | Ofertas se publican desde el panel; el fan-out lo hace el servidor |
| Costos fijos bajos | Free tiers de Vercel/Supabase al inicio; Pro recién al crecer |
| Operación desde el celular | Todo el panel es mobile-first; cámara del navegador |
| Anti-abuso | Cooldown SQL de 5 min, rate limits de PIN, RLS cerrado |

## 3. Flujos críticos

### Sumar sello
```
POST /api/stamps
  → valida sesión de caja o PIN (rate limit)
  → busca tarjeta por serial (QR) o short_code (6 letras)
  → SELECT ... FOR UPDATE  (fila bloqueada)
  → valida licencia vigente
  → valida cooldown 5 min
  → stamps+1; si llega al objetivo: stamps=0, rewards+1
  → INSERT stamp_logs
  → actualiza pases (Apple APNs + Google PATCH) sin bloquear la respuesta
```

### Publicar oferta
```
POST /api/promotions (dueño)
  → INSERT promotions
  → ¿hubo push en las últimas 24 h?  → no notifica, sí publica
  → junta push tokens Apple + objetos Google con tarjeta guardada
  → APNs por lotes de 25 + PATCH Google por lotes de 20
  → notification_logs + last_push_at
```

### Renovación anual
```
POST /api/billing/checkout (dueño)
  → Stripe Checkout (precio anual)
  → éxito: GET /api/billing/confirm?session_id=...
  → verifica payment_status con la API de Stripe
  → extend_plan(): max(hoy, vencimiento) + 365 días
  → idempotente por sesión de pago (recargar no regala otro año)
  → plan_status = 'active'
```

## 4. Costos reales (USD, año)

### Fijos

| Servicio | Plan | Costo/año | Nota |
|---|---|---|---|
| Vercel | Hobby → Pro | 0 → 240 | Hobby sirve para validar; Pro al facturar |
| Supabase | Free → Pro | 0 → 300 | Free: 500 MB y pausa por inactividad |
| Apple Developer | Programa | 99 | Obligatorio para `.pkpass` |
| Dominio | .app/.com | ~12 | — |
| Google Wallet API | — | 0 | Sin costo por objeto |
| APNs | — | 0 | Incluido |
| Stripe | 2.9% + $0.30 | variable | Sobre la anualidad |
| Sentry / uptime | Free | 0 | Opcional |

### Por nivel de clientes

| Clientes | Ingreso/año | Infra | Apple | Stripe* | **Total** | **Margen** |
|---:|---:|---:|---:|---:|---:|---:|
| 10 | $2,000 | $0 (free) | $99 + $12 | $61 | **$172** | **91%** |
| 10 | $2,000 | $540 (Pro) | $111 | $61 | **$712** | **64%** |
| 50 | $10,000 | $540 | $111 | $305 | **$956** | **90%** |
| 100 | $20,000 | $540–$660 | $111 | $610 | **$1,261–$1,381** | **93%** |

\* Stripe: 2.9% + $0.30 por cobro ($6.10 por cliente/año).

**Costo marginal por cliente: ~$1.40–$3.80 al año.** A $200 de ingreso, el
margen bruto se mantiene por encima del 90% desde 50 clientes.

### Capacidad estimada con los planes Pro

| Recurso | Incluido | Uso con 100 clientes** |
|---|---|---|
| Invocaciones Vercel | 1M/mes | ~150–300k/mes |
| Duración de función | 60 s | picos de 5–20 s en push masivo |
| Transferencia | 1 TB/mes | < 20 GB/mes |
| Supabase DB | 8 GB | < 500 MB |
| Supabase Storage | 100 GB | < 1 GB (logos) |

\*\* Supuesto: 100 comercios × ~300 clientes activos × ~4 visitas/mes.

## 5. Límites y cómo escalar

> **Runtime:** las rutas que firman pases, dibujan imágenes o hablan con APNs
> usan `runtime = "nodejs"` (necesitan `@napi-rs/canvas` y `node:http2`). El
> resto (páginas públicas, vitrina, landing) se sirve desde la CDN de Vercel.
> No se usa Edge para esas rutas a propósito: el Edge runtime no soporta
> módulos nativos ni HTTP/2 de Node.

| Situación | Límite | Mitigación incluida / recomendada |
|---|---|---|
| Push masivo a muchos clientes | 60 s por función (Pro) | Lotes de 25/20; con >1.000 tarjetas usar QStash o Background Functions |
| Google notificaciones | 3 / 24 h por pase | Regla global de 1 / 24 h por comercio |
| Cooldown | 5 min por cliente | Decidido en SQL, no en el cliente |
| Supabase conexiones | Pool del cliente HTTP | Sin conexiones persistentes; cada request usa REST |
| Picos de tráfico | Vercel escala solo | Sin configuración |

## 6. Operación y respaldo

- **Backups:** Supabase Pro hace backup diario (7 días). Export semanal de
  `tenants` + `loyalty_cards` a un bucket frío si se quiere retención mayor.
- **Observabilidad:** logs de Vercel + `notification_logs` + `stamp_logs`.
  Cualquier disputa de “no me dieron mi sello” se responde con el log.
- **Recuperación de PIN:** al no haber email obligatorio, el administrador del
  sistema puede regenerar el PIN del dueño con una consulta SQL (documentado
  en `docs/03-checklist-venta.md`).
- **Seguridad:** PINs scrypt, sesiones JWT HS256 httpOnly, RLS cerrado, rate
  limit en BD, `service_role` solo en servidor, cabeceras de seguridad.

## 7. Lo que NO se usa (a propósito)

- **Redis / colas**: no hacen falta hasta miles de comercios.
- **Webhooks de negocio**: el comercio no configura nada; Stripe confirma por
  redirect y Apple llama a nuestro web service.
- **ORM pesado**: consultas directas con el cliente de Supabase; menos capas,
  más fácil de auditar por una IA o por un junior.
- **Microservicios**: un solo deploy de Next.js hace todo.
