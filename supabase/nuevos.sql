-- =====================================================================
-- LUVANA — etiqueta "Nuevo" en el catálogo
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
-- Cada producto que se agregue al inventario desde ahora aparece como
-- "Nuevo" (y de primero en el catálogo) durante 7 días.
-- Los productos que ya existían NO quedan marcados como nuevos.
-- =====================================================================

alter table public.productos add column if not exists nuevo_desde timestamptz;
-- El valor por defecto solo aplica a productos que se creen de aquí en adelante.
alter table public.productos alter column nuevo_desde set default now();

create or replace view public.productos_publicos as
  select id, nombre, marca, categoria, precio, stock, foto,
         coalesce(nuevo_desde > now() - interval '7 days', false) as nuevo
  from public.productos
  where activo;
grant select on public.productos_publicos to anon, authenticated;
