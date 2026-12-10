# SELLO — Recompensas por visitas, listo para vender

Sistema **multi-tenant** de tarjetas de sellos digitales para negocios locales.
Se vende como **licencia por comercio**, con planes de 6 meses ($85 USD),
1 año ($150 USD), 3 años ($200 USD) y vitalicio ($700 USD). La activación y
renovación se coordinan por **WhatsApp**; no hay trial ni cobro con Stripe.
El dueño lo opera desde su celular, sin web propia, sin equipo técnico y
**sin webhooks**.

- Tarjeta en **Apple Wallet** y **Google Wallet** (contador de sellos en vivo).
- **Vitrina pública** automática en `/{slug}`.
- **Caja desde el navegador**: escáner QR con la cámara o código de 6 letras.
- **Ofertas con push masivo** en un toque, con límite anti-spam de 1 cada 24 h.
- **Onboarding de 3 minutos** y cartel QR listo para imprimir.

---

## Stack

| Capa | Tecnología | Por qué |
|---|---|---|
| Web + API | Next.js 15 (App Router) en Vercel | Serverless, cero servidores, deploy con git push |
| Base de datos | Supabase (Postgres + Storage) | Gestionada, backups, RLS, tier gratis para empezar |
| Pases Apple | `passkit-generator` + APNs (HTTP/2) | Firma estándar `.pkpass`, push nativo |
| Pases Google | Google Wallet API (Service Account) | LoyaltyClass/Object + JWT “save” |
| Cobro | WhatsApp (manual) | Altas y renovaciones sin pasarela ni webhooks |
| Estilos | Tailwind CSS v3 + tokens Stitch | Diseño fiel al sistema de diseño, sin CSS a mano |

> Todo el acceso a datos ocurre en el servidor con la `service_role`. El
> navegador nunca habla directo con Supabase.

---

## Arranque local

```bash
npm install
cp .env.example .env.local      # completa las variables
```

1. Crea un proyecto en [Supabase](https://supabase.com).
2. En **SQL Editor**, ejecuta `supabase/migrations/0001_init.sql` y luego
   `supabase/migrations/0002_plan_status_legacy.sql`.
   (Opcional: `supabase/seed.sql` para datos de ejemplo.)
3. Pon la URL y la `service_role key` en `.env.local`.
4. Genera un secreto de sesión: `openssl rand -hex 32` → `SESSION_SECRET`.
5. `npm run dev` → abre `http://localhost:3000/setup`.

Para Wallet necesitas credenciales propias: ver
[`docs/05-configurar-wallet.md`](docs/05-configurar-wallet.md).

---

## Deploy (15 minutos)

1. Sube el repo a GitHub.
2. Impórtalo en Vercel y pega las variables de `.env.example`.
3. Cambia `NEXT_PUBLIC_APP_URL` por tu dominio real.
4. Configura el dominio en Vercel (DNS).
5. Ejecuta la migración en el Supabase de producción.
6. Prueba el flujo completo con un negocio de prueba.

Costos y capacidad: [`docs/01-arquitectura-y-costos.md`](docs/01-arquitectura-y-costos.md).

---

## Cómo se usa (flujos)

### Alta del comercio
`/setup` → nombre, enlace, colores, sellos, premio, PIN dueño (6) y PIN caja (4)
→ se crea el tenant, se sube el logo y queda la sesión iniciada.
Al final: `/slug/admin` con checklist y `/slug/cartel` para imprimir.

### Cliente final
Escanea el QR del mostrador → `/{slug}/unirse` → escribe su nombre →
`/{slug}/tarjeta/{serial}` → “Añadir a Apple/Google Wallet”.
Puede recuperar su tarjeta usando el mismo correo o teléfono.

### Caja (Opción A: escanear)
`/{slug}/caja` → PIN de caja → cámara → escanea el QR de la tarjeta → sello.

### Caja (Opción B: código + PIN)
El cliente muestra su código de 6 caracteres → el cajero lo teclea y confirma
con su PIN (si no tiene sesión abierta). Es el mismo endpoint.

### Ofertas sin webhooks
`/{slug}/admin` → “Lanzar oferta” → **Publicar y notificar**:
1. Se publica en la vitrina.
2. Se actualiza el pase de Apple (push vía APNs) y el objeto de Google.
3. Límite: 1 notificación masiva cada 24 h por comercio.

### Licencia
30 días de prueba al crear la cuenta. Al vencer, el programa se **pausa**:
la vitrina avisa con amabilidad, la caja no suma sellos y el panel ofrece
renovar con Stripe. Los sellos de los clientes no se borran.

---

## Estructura del proyecto

```
src/
├─ app/
│  ├─ page.tsx                     Landing de venta
│  ├─ setup/                       Onboarding de 3 minutos
│  ├─ [slug]/page.tsx              Vitrina pública
│  ├─ [slug]/unirse/               Alta de tarjeta del cliente
│  ├─ [slug]/tarjeta/[serial]/     Tarjeta + botones de Wallet
│  ├─ [slug]/admin/                Panel del dueño
│  ├─ [slug]/caja/                 Caja (escáner / código)
│  ├─ [slug]/cartel/               Cartel QR imprimible
│  └─ api/
│     ├─ setup/                    Alta de comercio
│     ├─ auth/                     Login dueño / caja / logout
│     ├─ cards/                    Alta y consulta de tarjetas
│     ├─ stamps/                   Sumar y canjear sellos
│     ├─ promotions/               Publicar oferta + notificar
│     ├─ tenant/                   Ajustes del comercio
│     ├─ wallet/apple/[serial]/    Descarga .pkpass
│     ├─ wallet/apple/v1/...       Web service de Apple (APNs)
│     ├─ wallet/google/[serial]/   Enlace “Añadir a Google Wallet”
│     └─ billing/                  Checkout y confirmación Stripe
├─ components/ui.tsx               Logo, sellos, tabs, badges
└─ lib/
   ├─ session.ts                   JWT de sesión + PINs scrypt
   ├─ tenant.ts                    Licencia y lectura de comercios
   ├─ stamps.ts                    Reglas de sellos/canje
   ├─ notify.ts                    Fan-out de notificaciones
   ├─ wallet/                      Apple, APNs, Google, imágenes
   └─ supabase.ts                  Cliente server-only
supabase/migrations/0001_init.sql  Esquema + funciones SQL
docs/                              Arquitectura, BD, venta, Wallet, IA
```

---

## Decisiones de diseño (para que no te sorprendan)

- **La lógica crítica vive en SQL.** El cooldown de 5 minutos y el premio al
  completar la tarjeta son atómicos (`add_stamp`), así dos cajeros no pueden
  sumar el mismo sello a la vez.
- **PINs con scrypt.** Nunca se guarda el PIN en claro. Los intentos tienen
  rate limit en base de datos (no en memoria del proceso).
- **RLS activo y sin políticas públicas.** Aunque alguien obtenga la `anon key`,
  no puede leer nada. Solo el servidor (service_role) accede.
- **Un solo Pass Type ID de Apple y un solo Issuer de Google** para todos los
  comercios: el “tenant” se diferencia por clase/objeto y por slug.
- **Sin webhooks operativos para el comercio.** La activación y renovación se
  confirman por WhatsApp; Apple llama al web service del pase (eso es interno,
  no lo configura nadie).
- **Pases regenerados al vuelo.** No se guardan archivos `.pkpass`: se firman
  cuando el dispositivo los pide, con los sellos del momento.

---

## Antes de vender (checklist técnico)

- [ ] Migración aplicada en Supabase de producción (`0001` + `0002`).
- [ ] `SESSION_SECRET` largo y único.
- [ ] Dominio con HTTPS (Wallet lo exige).
- [ ] Credenciales Apple + Google cargadas y probadas en un iPhone y un Android.
- [ ] Activación de plan por WhatsApp probada (6 meses, 1 año, 3 años, vitalicio).
- [ ] Un negocio de prueba con 2 clientes y un pase instalado en cada teléfono.
- [ ] Backup automático de Supabase activo.

Checklist comercial: [`docs/03-checklist-venta.md`](docs/03-checklist-venta.md).
