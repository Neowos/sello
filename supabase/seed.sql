-- ============================================================================
-- SELLO — Datos de ejemplo (opcional, solo para desarrollo)
-- Ejecutar DESPUÉS de 0001_init.sql
--
-- Acceso del negocio de ejemplo:
--   Panel del dueño: PIN 123456
--   Caja:            PIN 1234
--   Enlace público:  /cafe-demo
-- ============================================================================

insert into tenants (
  slug, name, category, primary_color, accent_color,
  stamps_required, reward_text, address, hours, phone,
  owner_pin_hash, cashier_pin_hash,
  plan_started_at, plan_expires_at, plan_status
) values (
  'cafe-demo',
  'Café Aurora',
  'Cafetería',
  '#4c1d95',
  '#fbbf24',
  8,
  'Un café de especialidad gratis',
  'Av. Principal 123, Centro',
  'Lun a Sáb · 7:00 a 21:00',
  '+52 555 123 4567',
  -- 123456
  'scrypt$4380a0aba4eef97026cbbfe480437f40$eb8dbbca37d6fed78fbde7a8efe897e19bf781111c19e56a10de7050c70aeb6b',
  -- 1234
  'scrypt$85c68460678458b8906eed248a893026$7aa925825daa8ef00ed0cf2785b13a3d76ad85083cd0580d1041bdea09e3de05',
  now(), now() + interval '365 days', 'active'
) on conflict (slug) do nothing;

insert into promotions (tenant_id, title, description, badge, starts_at, ends_at, active)
select id, '2x1 en frappés', 'Solo por esta semana, de 3 a 6 pm.', '2x1',
       current_date, current_date + 7, true
  from tenants t
 where t.slug = 'cafe-demo'
   and not exists (
     select 1 from promotions p where p.tenant_id = t.id and p.title = '2x1 en frappés'
   );
