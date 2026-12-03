-- =====================================================================
-- LUVANA — Pedidos del catálogo con código (#1001, #1002, …)
-- Ejecutar UNA vez en: Supabase → SQL Editor → New query → Run
--
-- • El catálogo (sin sesión) solo puede CREAR pedidos con la función
--   crear_pedido: no puede leer, cambiar ni borrar pedidos.
-- • Revisa que haya unidades suficientes al momento de enviar.
-- • Precios y total los calcula la base de datos con los precios actuales
--   (la clienta no puede mandar un precio inventado).
-- • Límite anti-abuso: máx. 3 pedidos por celular cada 10 min y 30 por minuto en total.
-- • Los pedidos "Sin confirmar" de más de 3 días se borran solos.
-- • /admin → Pedidos: Sin confirmar → Pendiente → Pagado (se vuelve venta) → Entregado.
-- =====================================================================

create sequence if not exists public.pedidos_codigo_seq start 1001;

create table if not exists public.pedidos (
  id          bigserial primary key,
  codigo      integer not null unique default nextval('public.pedidos_codigo_seq'),
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  cliente     text not null check (char_length(cliente) between 2 and 60),
  celular     text not null check (celular ~ '^3[0-9]{9}$'),
  nota        text check (char_length(nota) <= 160),
  items       jsonb not null,   -- [{producto_id, nombre, marca, cantidad, precio}]
  total       integer not null check (total >= 0),
  estado      text not null default 'Sin confirmar'
              check (estado in ('Sin confirmar','Pendiente','Pagado','Entregado','Cancelado')),
  venta_id    bigint references public.ventas(id)
);
alter sequence public.pedidos_codigo_seq owned by public.pedidos.codigo;
create index if not exists pedidos_creado_idx on public.pedidos (creado desc);

alter table public.pedidos enable row level security;
drop policy if exists "admin pedidos" on public.pedidos;
create policy "admin pedidos" on public.pedidos for all to authenticated
  using (public.es_admin()) with check (public.es_admin());

-- ---------------------------------------------------------------------
-- Crear pedido desde el catálogo (la única puerta abierta al público)
-- ---------------------------------------------------------------------
create or replace function public.crear_pedido(items jsonb, cliente text, celular text, nota text default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  it jsonb; p public.productos%rowtype; q integer;
  v_items jsonb := '[]'::jsonb; v_total integer := 0; v_codigo integer;
  v_cli text := btrim(coalesce(cliente, ''));
  v_cel text := regexp_replace(coalesce(celular, ''), '\D', '', 'g');
  v_nota text := nullif(btrim(coalesce(nota, '')), '');
begin
  if v_cel ~ '^57[0-9]{10}$' then v_cel := substr(v_cel, 3); end if;
  if char_length(v_cli) < 2 or char_length(v_cli) > 60 then raise exception 'Escribe tu nombre'; end if;
  if v_cel !~ '^3[0-9]{9}$' then raise exception 'Escribe un celular de 10 dígitos (empieza por 3)'; end if;
  if v_nota is not null and char_length(v_nota) > 160 then v_nota := left(v_nota, 160); end if;
  if items is null or jsonb_typeof(items) <> 'array' or jsonb_array_length(items) = 0 then raise exception 'El pedido no tiene productos'; end if;
  if jsonb_array_length(items) > 40 then raise exception 'Demasiados productos en un solo pedido'; end if;

  -- Anti-abuso
  if (select count(*) from public.pedidos where creado > now() - interval '1 minute') >= 30 then
    raise exception 'Hay muchos pedidos en este momento. Intenta en un minuto.';
  end if;
  if (select count(*) from public.pedidos x where x.celular = v_cel and x.creado > now() - interval '10 minutes') >= 3 then
    raise exception 'Ya recibimos varios pedidos de este celular. Escríbenos por WhatsApp.';
  end if;

  -- Limpieza: pedidos que nunca se confirmaron
  delete from public.pedidos where estado = 'Sin confirmar' and creado < now() - interval '3 days';

  for it in select * from jsonb_array_elements(items) loop
    q := nullif(it ->> 'cantidad', '')::integer;
    if q is null or q <= 0 or q > 99 then raise exception 'Cantidad inválida'; end if;
    select * into p from public.productos where id = nullif(it ->> 'producto_id', '')::bigint and activo;
    if not found then raise exception 'Un producto del carrito ya no está disponible. Actualiza la página.'; end if;
    if p.stock <= 0 then raise exception '"%" se agotó. Quítalo del carrito.', p.nombre; end if;
    if p.stock < q then raise exception 'Solo quedan % de "%". Ajusta la cantidad.', p.stock, p.nombre; end if;
    v_items := v_items || jsonb_build_object('producto_id', p.id, 'nombre', p.nombre, 'marca', p.marca, 'cantidad', q, 'precio', p.precio);
    v_total := v_total + q * p.precio;
  end loop;

  insert into public.pedidos (cliente, celular, nota, items, total)
  values (v_cli, v_cel, v_nota, v_items, v_total)
  returning codigo into v_codigo;
  return v_codigo;
end $$;

revoke all on function public.crear_pedido(jsonb, text, text, text) from public;
grant execute on function public.crear_pedido(jsonb, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Marcar pagado: registra la venta (descuenta inventario) y une el pedido
-- ---------------------------------------------------------------------
create or replace function public.pedido_pagado(p_id bigint, p_metodo text default 'Transferencia')
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare ped public.pedidos%rowtype; v_venta bigint;
begin
  if not public.es_admin() then raise exception 'No autorizado'; end if;
  select * into ped from public.pedidos where id = p_id for update;
  if not found then raise exception 'El pedido no existe'; end if;
  if ped.estado not in ('Sin confirmar','Pendiente') then raise exception 'El pedido #% ya está %', ped.codigo, lower(ped.estado); end if;

  v_venta := public.registrar_venta(
    (select jsonb_agg(jsonb_build_object('producto_id', e ->> 'producto_id', 'cantidad', e ->> 'cantidad')) from jsonb_array_elements(ped.items) e),
    p_metodo, ped.cliente || ' · ' || ped.celular, 'Pedido #' || ped.codigo || coalesce(' — ' || ped.nota, ''));

  update public.pedidos set estado = 'Pagado', venta_id = v_venta, actualizado = now() where id = p_id;
  return v_venta;
end $$;

revoke all on function public.pedido_pagado(bigint, text) from public;
grant execute on function public.pedido_pagado(bigint, text) to authenticated;
