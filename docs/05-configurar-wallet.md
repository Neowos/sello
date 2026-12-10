# Configurar Apple Wallet y Google Wallet

Se hace **una sola vez** para toda la plataforma. Todos los comercios comparten
las credenciales; cada uno se diferencia por su clase/objeto y su slug.

---

## Apple Wallet

### 1. Cuenta

- Alta en [Apple Developer Program](https://developer.apple.com/programs/) ($99/año).
- Necesitas un **Team ID** (10 caracteres): Developer → Membership.

### 2. Pass Type ID

1. Developer → Certificates, Identifiers & Profiles → **Identifiers** → “Pass Type IDs”.
2. Crea uno, ej. `pass.com.tudominio.sello`.
3. Copia el identificador → `APPLE_PASS_TYPE_ID`.

### 3. Certificado de firma

En Linux/macOS (OpenSSL):

```bash
# 1) Llave privada + solicitud
openssl req -new -newkey rsa:2048 -nodes \
  -keyout signerKey.key -out request.csr \
  -subj "/CN=Sello Pass"

# 2) En el portal: Pass Type ID → Create Certificate → sube request.csr
#    Descarga pass.cer

# 3) Convierte a PEM
openssl x509 -inform DER -in pass.cer -out signerCert.pem
openssl pkcs8 -topk8 -nocrypt -in signerKey.key -out signerKey.pem

# 4) Certificado WWDR G4 de Apple
#    https://www.apple.com/certificateauthority/  →  "Worldwide Developer Relations - G4"
openssl x509 -inform DER -in AppleWWDRCAG4.cer -out wwdr.pem

# 5) A base64 (una línea)
base64 -w0 signerCert.pem  > signerCert.b64
base64 -w0 signerKey.pem   > signerKey.b64
base64 -w0 wwdr.pem        > wwdr.b64
```

Variables:

```
APPLE_TEAM_ID=ABCDE12345
APPLE_PASS_TYPE_ID=pass.com.tudominio.sello
APPLE_SIGNER_CERT_B64=...
APPLE_SIGNER_KEY_B64=...
APPLE_WWDR_CERT_B64=...
APPLE_SIGNER_KEY_PASSPHRASE=      # vacío si usaste -nocrypt
```

> El certificado de pase **vence cada año**. Anótalo en el calendario; si vence,
> los pases dejan de actualizarse.

### 4. APNs (notificaciones al pase)

1. Developer → **Keys** → “+” → nombre “Sello APNs”.
2. Marca **Pass Type IDs** (no necesita Push Notifications de apps).
3. Descarga `AuthKey_XXXXXXXXXX.p8` (**solo se puede una vez**).
4. Anota el **Key ID**.

```
APNS_KEY_ID=XXXXXXXXXX
APNS_KEY_B64=$(base64 -w0 AuthKey_XXXXXXXXXX.p8)
```

### 5. Web service del pase

Ya está implementado en `/api/wallet/apple/v1/...`. Apple lo llama solo.
Requisitos:

- HTTPS público (Vercel ya lo da).
- `NEXT_PUBLIC_APP_URL` correcto (se escribe dentro del pase).
- La tabla `wallet_registrations` recibe los dispositivos automáticamente.

### 6. Probar

1. Crea una tarjeta con `/setup` y abre `/{slug}/tarjeta/{serial}`.
2. Toca “Añadir a Apple Wallet” en un iPhone (Safari).
3. Suma un sello desde `/caja`.
4. Debe llegar el aviso a la pantalla bloqueada (“¡Ahora tienes 1 sellos!”)
   en segundos.

---

## Google Wallet

### 1. Google Cloud

1. Crea un proyecto en [Google Cloud Console](https://console.cloud.google.com/).
2. Habilita la **Google Wallet API**.
3. Crea una **Service Account** con rol “Wallet Object Issuer”.
4. Genera una llave JSON y copia:
   - `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `private_key` → `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY` (con `\n`)

### 2. Issuer

1. Entra a [Google Pay & Wallet Console](https://pay.google.com/business/console).
2. Crea un **Issuer** (tu empresa).
3. Copia el **Issuer ID** (número largo) → `GOOGLE_WALLET_ISSUER_ID`.
4. En “Users”, agrega el correo de la service account como **Developer**.

### 3. Variables

```
GOOGLE_WALLET_ISSUER_ID=3388000000012345678
GOOGLE_SERVICE_ACCOUNT_EMAIL=wallet@sello-123.iam.gserviceaccount.com
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

### 4. Estado de revisión

El código crea las clases con `reviewStatus: "UNDER_REVIEW"`. Eso permite
probar con **cuentas de prueba** de inmediato. Para que cualquier usuario pueda
guardar la tarjeta en producción, solicita la aprobación del programa desde la
consola (una vez, para toda la plataforma).

### 5. Probar

1. Abre `/{slug}/tarjeta/{serial}` en un Android.
2. Toca “Añadir a Google Wallet” → se abre el guardado.
3. Suma un sello → el objeto se actualiza (`loyaltyPoints`).
4. Publica una oferta → debe aparecer el mensaje en el pase.

> Google permite **3 notificaciones cada 24 h por pase**. El sistema ya limita
> los envíos masivos a **1 cada 24 h por comercio**, así que nunca se alcanza
> el límite por esta vía.

---

## Stripe (anualidad)

1. Crea un **Producto** “Licencia Sello” con **precio de pago único** de
   $200 USD (no suscripción: la renovación se hace con un nuevo pago al año).
2. Copia el `price_...` → `STRIPE_PRICE_ID`.
3. Copia la clave secreta → `STRIPE_SECRET_KEY`.
4. El retorno del pago va a `/api/billing/confirm`, que verifica el pago y
   extiende la licencia. **No hace falta configurar webhooks.**

---

## Verificación final (5 minutos)

- [ ] Un iPhone instala el pase y recibe el push del sello.
- [ ] Un Android guarda el pase y ve la oferta.
- [ ] El panel muestra el conteo de clientes y sellos del día.
- [ ] El cartel QR abre la página de alta correcta.
- [ ] Un pago de prueba en Stripe extiende `plan_expires_at` 365 días.
