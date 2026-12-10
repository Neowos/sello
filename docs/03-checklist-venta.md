# Checklist de venta y entrega en 5 minutos

Objetivo: cobrar la anualidad, dejar al negocio operando y no volver a
escuchar de él salvo para renovar.

---

## Antes de la primera venta (una sola vez)

- [ ] Sistema desplegado con dominio HTTPS.
- [ ] Apple Wallet probado en un iPhone real (instalar, sumar sello, ver push).
- [ ] Google Wallet probado en un Android real (guardar, sumar sello, ver promo).
- [ ] Stripe con precio anual de $200 activo.
- [ ] Cartel de muestra impreso (te sirve de demo en la mesa).
- [ ] Cuenta demo con 2 clientes de prueba.

---

## La venta (2 minutos)

1. **Muestra la demo en tu teléfono.** Escanea, suma un sello, muestra cómo
   salta el contador y cómo se ve la promo en la pantalla bloqueada.
2. **Cobra la anualidad** con el link de pago de Stripe (o efectivo/transferencia
   y activas el plan manualmente).
3. **Precio único:** $200 USD/año, clientes ilimitados, sin instalación.

---

## La entrega (3 minutos, con el dueño al lado)

En su celular, abre `https://tudominio/setup`:

- [ ] **Logo**: pídeselo por WhatsApp y súbelo desde la galería.
- [ ] **Nombre y enlace**: ej. `cafe-aurora`.
- [ ] **Giro** (opcional).
- [ ] **Colores**: elige el preset más parecido a su marca.
- [ ] **Sellos y premio**: “8 visitas = un café gratis”.
- [ ] **PIN del dueño** (6 números): que lo escriba él y lo guarde.
- [ ] **PIN de caja** (4 números): el que usará el personal.
- [ ] **Crear programa**.

Luego, en el panel:

- [ ] Abrir **“Imprimir cartel”** → imprimir o guardar PDF.
- [ ] Pegar el cartel en el mostrador, a la altura de los ojos.
- [ ] Abrir **“Abrir caja”**, poner el PIN y **escanear tu propia tarjeta** para
      validar la cámara.
- [ ] Crear una tarjeta de prueba con el nombre del dueño.
- [ ] Enviar a la caja del negocio un WhatsApp con:
  - link del panel,
  - link de caja,
  - link de la vitrina,
  - PDF del cartel,
  - los dos PIN (en mensajes separados si es posible).

---

## Guion de WhatsApp para el dueño

> Listo, {nombre}. Tu programa de sellos ya está activo.
>
> 🔗 Tu página: {url}/{slug}
> 📲 Caja del personal: {url}/{slug}/caja (PIN de caja: {pin})
> 🖨️ Cartel para imprimir: {url}/{slug}/cartel
>
> Tus clientes escanean el cartel, guardan la tarjeta en su Wallet y en cada
> visita les sumas un sello desde la caja. Al completar {n} sellos, se ganan
> {premio}. Cualquier oferta la publicas desde el panel y les llega al teléfono.

---

## Renovación (sin soporte)

| Cuándo | Acción |
|---|---|
| 30 días antes | Tarjeta del panel dice “Vence en 30 días”. Nada más. |
| 7 días antes | Enviar el link de pago al dueño por WhatsApp. |
| Al vencer | El programa se pausa solo; la vitrina avisa con amabilidad. |
| Al pagar | Stripe redirige a `confirm` y extiende 365 días automáticamente. |

Plantilla:

> Hola {nombre}, tu programa de sellos vence el {fecha}. Para que tus clientes
> sigan juntando, renueva aquí: {link}. Son $200 por otro año completo.

---

## Problemas frecuentes (y respuesta en 10 segundos)

| Síntoma | Causa | Solución |
|---|---|---|
| “La cámara no abre” | Permiso denegado o HTTP | Usar HTTPS; permitir cámara; si no, modo “Código”. |
| “Ya recibió un sello” | Cooldown 5 min | Es correcto. Esperar. |
| “No encontramos esa tarjeta” | Código mal tecleado | Son 6 caracteres, sin O/0 ni I/1. |
| No llega la promo | Límite 24 h o sin pases instalados | Revisar el aviso en el panel. |
| “PIN incorrecto” | PIN de caja vs dueño | Caja = 4 números; panel = 6. |
| Cliente perdió la tarjeta | Cambió de teléfono | En `/unirse` con el mismo correo/teléfono se recupera. |
| Programa pausado | Licencia vencida | Renovar desde el panel o link de pago. |

---

## Operación interna (solo tú)

### Regenerar el PIN de un dueño que lo olvidó

```bash
node scripts/hash-pin.mjs 482913
```

Copia el resultado y:

```sql
update tenants
set owner_pin_hash = 'scrypt$...'
where slug = 'cafe-aurora';
```

### Extender un plan manualmente (pago en efectivo)

```sql
update tenants
set plan_expires_at = greatest(plan_expires_at, now()) + interval '365 days',
    plan_status = 'active'
where slug = 'cafe-aurora';
```

### Dar de baja un comercio (sin borrar datos del cliente final)

```sql
update tenants set plan_status = 'expired', plan_expires_at = now() where slug = '...';
```

### Ver salud del sistema

```sql
-- sellos por día (últimos 7)
select date_trunc('day', created_at) d, count(*)
from stamp_logs where action = 'add'
group by 1 order by 1 desc limit 7;

-- envíos de notificación fallidos
select * from notification_logs where ok = false order by created_at desc limit 20;
```
