-- =====================================================================
-- LUVANA — hasta 3 fotos por producto
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
-- "foto" sigue siendo la principal; "fotos_extra" guarda hasta 2 más.
-- (Incluye lo de nuevos.sql, así que sirve aunque no lo hayas corrido.)
-- =====================================================================

alter table public.productos add column if not exists nuevo_desde timestamptz;
alter table public.productos alter column nuevo_desde set default now();

alter table public.productos add column if not exists fotos_extra text[] not null default '{}';
alter table public.productos drop constraint if exists productos_max_3_fotos;
alter table public.productos add constraint productos_max_3_fotos check (cardinality(fotos_extra) <= 2);

create or replace view public.productos_publicos as
  select id, nombre, marca, categoria, precio, stock, foto,
         coalesce(nuevo_desde > now() - interval '7 days', false) as nuevo,
         fotos_extra
  from public.productos
  where activo;
grant select on public.productos_publicos to anon, authenticated;
