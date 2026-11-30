-- =====================================================================
-- LUVANA — elegir desde /admin los productos del banner del inicio
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
-- Se marcan en Inventario → Editar → "Mostrar en el banner" (máximo 3).
-- (Incluye lo de nuevos.sql y masfotos.sql, así que sirve aunque falte alguno.)
-- =====================================================================

alter table public.productos add column if not exists nuevo_desde timestamptz;
alter table public.productos alter column nuevo_desde set default now();
alter table public.productos add column if not exists fotos_extra text[] not null default '{}';

alter table public.productos add column if not exists en_banner boolean not null default false;

-- Máximo 3 productos en el banner.
create or replace function public.max_3_banner() returns trigger
language plpgsql as $$
begin
  if new.en_banner and (select count(*) from public.productos where en_banner and id <> new.id) >= 3 then
    raise exception 'Ya hay 3 productos en el banner. Quita uno antes de agregar otro.';
  end if;
  return new;
end $$;
drop trigger if exists productos_max_3_banner on public.productos;
create trigger productos_max_3_banner before insert or update of en_banner on public.productos
  for each row execute function public.max_3_banner();

create or replace view public.productos_publicos as
  select id, nombre, marca, categoria, precio, stock, foto,
         coalesce(nuevo_desde > now() - interval '7 days', false) as nuevo,
         fotos_extra,
         en_banner
  from public.productos
  where activo;
grant select on public.productos_publicos to anon, authenticated;
