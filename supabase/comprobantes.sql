-- =====================================================================
-- LUVANA — Comprobante de venta por WhatsApp
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
-- Guarda el celular de la clienta en la venta (opcional) para poder
-- enviarle / reenviarle el comprobante desde /admin.
-- =====================================================================
alter table public.ventas add column if not exists celular text;
alter table public.ventas drop constraint if exists ventas_celular_ok;
alter table public.ventas add constraint ventas_celular_ok check (celular is null or celular ~ '^3[0-9]{9}$');
