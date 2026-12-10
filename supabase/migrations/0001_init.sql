-- ============================================================================
-- SELLO — Esquema inicial (PostgreSQL / Supabase)
-- Ejecutar en el SQL Editor de Supabase, o con `supabase db push`.
-- Es idempotente: se puede volver a correr sin romper nada.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TENANTS (comercios)
-- Un comercio que usa el sistema de sellos. No hay trial de 30 días.
-- El plan empieza cuando el pago es confirmado.
-- Planes disponibles:
--   - 6meses: 6 meses por $85 USD (al contratar)
--   - 1anio: 1 año por $150 USD (al contratar)
--   - 3anos: 3 años por $200 USD (al contratar)
--   - vitalicio: licencia vitalicia por $700 USD (al contratar)
-- ----------------------------------------------------------------------------
create table if not exists tenants (
  id                uuid primary key default gen_random_uuid(),
  slug              text not null unique
                    check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$'),
  name              text not null check (char_length(name) between 2 and 80),
  category          text,
  logo_url          text,
  primary_color     text not null default '#0f172a',
  accent_color      text not null default '#f59e0b',
  stamps_required   int  not null default 8 check (stamps_required between 3 and 20),
  reward_text       text not null default 'Un producto gratis',
  address           text,
  hours             text,
  phone             text,
  -- PINs hasheados con scrypt (formato: scrypt$<salt hex>$<hash hex>)
  owner_pin_hash    text not null,
  cashier_pin_hash  text not null,
  -- Licencia y planes
  plan_started_at   timestamptz not null default now(),
  plan_expires_at   timestamptz not null default now() + interval '180 days',
  plan_status       text not null default '6meses'
                    check (plan_status in ('6meses', '1anio', '3anos', 'vitalicio', 'expired')),
  plan_price_cents  int not null default 8500 check (plan_price_cents in (8500,15000,20000,70000)),
  -- Anti-spam de notificaciones push masivas (máx. 1 cada 24 h)
  last_push_at      timestamptz,
  -- Id del LoyaltyClass de Google Wallet (se crea la primera vez)
  google_class_id   text,
  -- Última sesión de Stripe aplicada (evita extender dos veces el mismo pago)
  stripe_session_id text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Columnas agregadas después de la primera versión (idempotente).
alter table tenants add column if not exists plan_price_cents int not null default 8500;
alter table tenants add column if not exists stripe_session_id text;
create unique index if not exists tenants_stripe_session_idx
  on tenants(stripe_session_id) where stripe_session_id is not null;

-- ----------------------------------------------------------------------------
-- 2. CUSTOMERS (clientes finales)
-- ----------------------------------------------------------------------------
create table if not exists customers (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references tenants(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  email       text,
  phone       text,
  created_at  timestamptz not null default now()
);
create index if not exists customers_tenant_idx on customers(tenant_id);

-- ----------------------------------------------------------------------------
-- 3. LOYALTY_CARDS (tarjeta de sellos de cada cliente)
-- `serial` va dentro del código de barras del pase (QR).
-- `short_code` es el código de 6 caracteres que el cliente muestra/lee
-- cuando el cajero no puede escanear.
-- ----------------------------------------------------------------------------
create table if not exists loyalty_cards (
  id                    uuid primary key default gen_random_uuid(),
  tenant_id             uuid not null references tenants(id) on delete cascade,
  customer_id           uuid not null references customers(id) on delete cascade,
  serial                text not null unique,
  short_code            text not null,
  stamps                int  not null default 0 check (stamps >= 0),
  rewards               int  not null default 0 check (rewards >= 0),
  total_stamps          int  not null default 0,
  last_stamp_at         timestamptz,
  -- Token que Apple envía en cada llamada al web service del pase.
  apple_auth_token      text not null default encode(gen_random_bytes(16), 'hex'),
  google_object_id      text,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  unique (tenant_id, short_code)
);
create index if not exists cards_tenant_idx on loyalty_cards(tenant_id);
create index if not exists cards_customer_idx on loyalty_cards(tenant_id, customer_id);

-- ----------------------------------------------------------------------------
-- 4. STAMP_LOGS (auditoría: cada sello, canje o ajuste)
-- ----------------------------------------------------------------------------
create table if not exists stamp_logs (
  id            bigserial primary key,
  tenant_id     uuid not null references tenants(id) on delete cascade,
  card_id       uuid not null references loyalty_cards(id) on delete cascade,
  action        text not null check (action in ('add', 'redeem', 'reset')),
  delta         int  not null,
  stamps_after  int  not null,
  actor         text not null default 'cashier'
                check (actor in ('cashier', 'self', 'system')),
  created_at    timestamptz not null default now()
);
create index if not exists stamp_logs_tenant_idx on stamp_logs(tenant_id, created_at desc);
create index if not exists stamp_logs_card_idx on stamp_logs(card_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 5. PROMOTIONS (ofertas que se publican y notifican)
-- ----------------------------------------------------------------------------
create table if not exists promotions (
  id            uuid primary key default gen_random_uuid(),
  tenant_id     uuid not null references tenants(id) on delete cascade,
  title         text not null check (char_length(title) between 2 and 80),
  description   text,
  badge         text,                          -- ej: "-20%" o "2x1"
  starts_at     date not null default current_date,
  ends_at       date not null,
  active        boolean not null default true,
  notified_at   timestamptz,
  created_at    timestamptz not null default now(),
  check (ends_at >= starts_at)
);
create index if not exists promotions_tenant_idx on promotions(tenant_id, active, ends_at);

-- ----------------------------------------------------------------------------
-- 6. NOTIFICATION_LOGS (qué se envió, a quién y cómo salió)
-- ----------------------------------------------------------------------------
create table if not exists notification_logs (
  id            bigserial primary key,
  tenant_id     uuid not null references tenants(id) on delete cascade,
  promotion_id  uuid references promotions(id) on delete set null,
  channel       text not null check (channel in ('apple', 'google', 'both')),
  recipients    int  not null default 0,
  ok            boolean not null default false,
  detail        text,
  created_at    timestamptz not null default now()
);
create index if not exists notification_logs_tenant_idx
  on notification_logs(tenant_id, created_at desc);

-- ----------------------------------------------------------------------------
-- 7. WALLET_REGISTRATIONS (dispositivos Apple que tienen el pase instalado)
-- Lo llena Apple automáticamente al instalar el pase.
-- ----------------------------------------------------------------------------
create table if not exists wallet_registrations (
  device_library_id  text not null,
  pass_type_id       text not null,
  serial             text not null,
  push_token         text not null,
  card_id            uuid not null references loyalty_cards(id) on delete cascade,
  created_at         timestamptz not null default now(),
  primary key (device_library_id, pass_type_id, serial)
);
create index if not exists wallet_reg_serial_idx on wallet_registrations(serial);

-- ----------------------------------------------------------------------------
-- 8. RATE_LIMITS (intentos de PIN, altas, etc. — sin servicios externos)
-- ----------------------------------------------------------------------------
create table if not exists rate_limits (
  key           text primary key,
  window_start  timestamptz not null default now(),
  count         int not null default 0
);

-- ----------------------------------------------------------------------------
-- 9. Trigger updated_at
-- ----------------------------------------------------------------------------
create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists tenants_touch on tenants;
create trigger tenants_touch before update on tenants
  for each row execute function touch_updated_at();

drop trigger if exists cards_touch on loyalty_cards;
create trigger cards_touch before update on loyalty_cards
  for each row execute function touch_updated_at();

-- ============================================================================
-- 10. FUNCIONES DE NEGOCIO (transaccionales y atómicas)
-- ============================================================================

-- Suma un sello con cooldown de 5 minutos por cliente.
-- Devuelve JSON con el estado nuevo, o lanza excepción con un código
-- que la API traduce a un mensaje en español cotidiano.
create or replace function add_stamp(p_card_id uuid, p_actor text default 'cashier')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c        loyalty_cards;
  t        tenants;
  v_new    int;
  v_earned int := 0;
  v_wait   int;
begin
  select * into c from loyalty_cards where id = p_card_id for update;
  if not found then
    raise exception 'card_not_found';
  end if;

  select * into t from tenants where id = c.tenant_id;

  if t.plan_expires_at < now() then
    raise exception 'plan_expired';
  end if;

  -- Anti doble escaneo: 5 minutos por cliente.
  if c.last_stamp_at is not null
     and now() - c.last_stamp_at < interval '5 minutes' then
    v_wait := ceil(extract(epoch from (c.last_stamp_at + interval '5 minutes' - now())))::int;
    raise exception 'cooldown' using detail = v_wait::text;
  end if;

  v_new := c.stamps + 1;
  if v_new >= t.stamps_required then
    v_new    := v_new - t.stamps_required;
    v_earned := 1;
  end if;

  update loyalty_cards
     set stamps        = v_new,
         rewards       = rewards + v_earned,
         total_stamps  = total_stamps + 1,
         last_stamp_at = now()
   where id = c.id
   returning * into c;

  insert into stamp_logs (tenant_id, card_id, action, delta, stamps_after, actor)
  values (t.id, c.id, 'add', 1, v_new, p_actor);

  return jsonb_build_object(
    'ok', true,
    'card_id', c.id,
    'tenant_id', t.id,
    'serial', c.serial,
    'stamps', v_new,
    'required', t.stamps_required,
    'rewards', c.rewards,
    'earned', v_earned
  );
end $$;

-- Canjea un premio disponible (no toca los sellos en curso).
create or replace function redeem_reward(p_card_id uuid, p_actor text default 'cashier')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c loyalty_cards;
  t tenants;
begin
  select * into c from loyalty_cards where id = p_card_id for update;
  if not found then
    raise exception 'card_not_found';
  end if;

  select * into t from tenants where id = c.tenant_id;
  if t.plan_expires_at < now() then
    raise exception 'plan_expired';
  end if;

  if c.rewards < 1 then
    raise exception 'no_rewards';
  end if;

  update loyalty_cards set rewards = rewards - 1
   where id = c.id
   returning * into c;

  insert into stamp_logs (tenant_id, card_id, action, delta, stamps_after, actor)
  values (t.id, c.id, 'redeem', -1, c.stamps, p_actor);

  return jsonb_build_object(
    'ok', true,
    'card_id', c.id,
    'stamps', c.stamps,
    'required', t.stamps_required,
    'rewards', c.rewards
  );
end $$;

-- Estadísticas del panel en una sola consulta (no trunca a 1.000 filas).
create or replace function tenant_stats(p_tenant_id uuid)
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'customers', (
      select count(*) from customers where tenant_id = p_tenant_id
    ),
    'stamps_today', (
      select count(*) from stamp_logs
       where tenant_id = p_tenant_id
         and action = 'add'
         and created_at >= date_trunc('day', now())
    ),
    'pending_rewards', (
      select coalesce(sum(rewards), 0) from loyalty_cards
       where tenant_id = p_tenant_id
    )
  );
$$;

-- Extiende la licencia 365 días de forma idempotente.
-- Si el mismo pago de Stripe se confirma dos veces, no regala un año extra.
create or replace function extend_plan(p_tenant_id uuid, p_session_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  t      tenants;
  v_base timestamptz;
  v_months int;
  v_cents  int;
  v_status text;
begin
  select * into t from tenants where id = p_tenant_id for update;
  if not found then
    raise exception 'tenant_not_found';
  end if;

  if t.stripe_session_id = p_session_id then
    return jsonb_build_object(
      'ok', true,
      'extended', false,
      'slug', t.slug,
      'expires', t.plan_expires_at,
      'plan_status', t.plan_status
    );
  end if;

  -- Determinar extensión según plan actual
  case t.plan_status
    when '6meses' then
      -- De 6meses a 1anio: 6 meses más + 2 meses gratis = 8 meses adicionales
      v_months := 8;
      v_cents  := 15000; -- $150 (rebajado de 175)
      v_status := '1anio';
    when '1anio' then
      -- De 1anio a 3anos: 2 años más + 3 meses gratis
      v_months := 27; -- 24 + 3 gratis
      v_cents  := 20000; -- $200
      v_status := '3anos';
    when '3anos' then
      -- De 3anos a vitalicio
      v_months := 999; -- efecto "vitalicio" (muy largo periodo)
      v_cents  := 70000; -- $700
      v_status := 'vitalicio';
    when 'vitalicio' then
      -- Vitalicio: se mantiene de por vida (no se suma más tiempo)
      return jsonb_build_object(
        'ok', true,
        'extended', false,
        'slug', t.slug,
        'expires', t.plan_expires_at,
        'plan_status', 'vitalicio',
        'message', 'Plan vitalicio activo de por vida.'
      );
    when 'expired' then
      -- Plan vencido: el sistema sugiere el plan de 6 meses por $85
      v_months := 6;
      v_cents  := 8500;
      v_status := '6meses';
  end case;

  v_base := greatest(now(), t.plan_expires_at);

  update tenants
     set plan_expires_at   = v_base + (v_months || ' months')::interval,
         plan_status       = v_status,
         stripe_session_id = p_session_id,
         plan_price_cents  = v_cents
   where id = t.id
   returning * into t;

  return jsonb_build_object(
    'ok', true,
    'extended', true,
    'slug', t.slug,
    'expires', t.plan_expires_at,
    'plan_status', v_status,
    'price_cents', v_cents,
    'months', v_months,
    'message', case v_status
      when '6meses' then 'Plan de 6 meses (6 + 1 gratis = 7 meses) por $85 USD'
      when '1anio' then 'Plan de 1 año (12 + 2 meses gratis = 14 meses) por $150 USD'
      when '3anos' then 'Plan de 3 años por $200 USD'
      when 'vitalicio' then 'Licencia vitalicia por $700 USD'
      else 'Plan activado'
    end
  );
end $$;

-- Rate limit atómico. Devuelve true si la acción está permitida.
create or replace function hit_rate_limit(p_key text, p_max int, p_window interval)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  insert into rate_limits (key, window_start, count)
  values (p_key, now(), 1)
  on conflict (key) do update set
    count = case
      when rate_limits.window_start < now() - p_window then 1
      else rate_limits.count + 1
    end,
    window_start = case
      when rate_limits.window_start < now() - p_window then now()
      else rate_limits.window_start
    end
  returning count into v_count;

  return v_count <= p_max;
end $$;

-- ============================================================================
-- 11. SEGURIDAD
-- Toda la app pasa por el servidor con la service_role key.
-- El navegador NUNCA habla directo con Supabase.
-- Por eso: RLS activo y sin políticas de acceso público = nadie entra
-- con la anon key, aunque la conozca.
-- ============================================================================
alter table tenants              enable row level security;
alter table customers            enable row level security;
alter table loyalty_cards        enable row level security;
alter table stamp_logs           enable row level security;
alter table promotions           enable row level security;
alter table notification_logs    enable row level security;
alter table wallet_registrations enable row level security;
alter table rate_limits          enable row level security;

revoke all on tenants              from anon, authenticated;
revoke all on customers            from anon, authenticated;
revoke all on loyalty_cards        from anon, authenticated;
revoke all on stamp_logs           from anon, authenticated;
revoke all on promotions           from anon, authenticated;
revoke all on notification_logs    from anon, authenticated;
revoke all on wallet_registrations from anon, authenticated;
revoke all on rate_limits          from anon, authenticated;

-- ============================================================================
-- 12. STORAGE: bucket público para logos
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152,
        array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

-- ============================================================================
-- 13. VISTA PÚBLICA (solo campos que puede ver cualquiera)
-- ============================================================================
create or replace view public_tenant_info as
select id, slug, name, category, logo_url, primary_color, accent_color,
       stamps_required, reward_text, address, hours, phone,
       (plan_expires_at >= now()) as is_active
  from tenants;

grant select on public_tenant_info to anon, authenticated;
