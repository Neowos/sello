-- ============================================================================
-- SELLO — Reconciliación de estados de plan heredados
--
-- Algunas bases de datos creadas con versiones anteriores del esquema tienen
-- el CHECK:
--     plan_status in ('trial', 'active', 'expired')
-- mientras que el esquema nuevo usa:
--     plan_status in ('6meses', '1anio', '3anos', 'vitalicio', 'expired')
--
-- Este script amplía el CHECK para aceptar ambos conjuntos. Es idempotente y
-- NO borra ni modifica filas: los valores existentes siguen siendo válidos.
-- La aplicación nunca asigna 'trial': los planes nuevos son de pago y se
-- activan por WhatsApp.
-- ============================================================================

alter table tenants drop constraint if exists tenants_plan_status_check;

alter table tenants add constraint tenants_plan_status_check
  check (plan_status in (
    '6meses', '1anio', '3anos', 'vitalicio', 'expired',
    -- Valores heredados que aún pueden existir en producción:
    'trial', 'active'
  ));
