# LUVANA Beauty & Care — precios, ventas e inventario

- `index.html` — catálogo para clientas (tiendaluvanabeauty.com)
- `admin.html` — administración privada: registrar ventas, inventario, historial y dashboard. Requiere iniciar sesión.
- `config.js` — URL y clave pública (anon) de Supabase.
- `supabase/schema.sql` — tablas, seguridad (RLS) y funciones de la base de datos.
- `supabase/notas.sql` — notas de lo que piden las clientas y no hay en stock (pestaña Notas).
- `supabase/nuevos.sql` — etiqueta "Nuevo" en el catálogo: cada producto agregado sale de primero durante 7 días (se puede marcar/quitar en *Inventario → Editar*).
- `supabase/masfotos.sql` — hasta 3 fotos por producto (galería en el catálogo; se suben en *Inventario → Editar*). Incluye lo de nuevos.sql.
- `supabase/banner.sql` — elegir desde *Inventario → Editar* hasta 3 productos para el banner del inicio. Incluye nuevos.sql y masfotos.sql.
- `supabase/pedidos.sql` — pedidos del catálogo con código (#1001…): el carrito pide nombre y celular, /admin → Pedidos (Sin confirmar → Pendiente → Pagado/venta → Entregado). Página `privacidad.html` (Ley 1581).
- `supabase/comprobantes.sql` — guarda el celular de la clienta en la venta para enviar/reenviar el comprobante por WhatsApp (Vender, Ventas y Pedidos).
- `supabase/gastos.sql` — gastos del negocio (domicilios, bolsas, publicidad…) para la ganancia neta del dashboard.
- `supabase/mercancia.sql` — entradas de mercancía, proveedor y unidades mínimas por producto (pedido al proveedor).
- `supabase/fotos.sql` — carpeta pública de fotos de productos (solo administradoras pueden subir).

## Puesta en marcha (una sola vez)

1. **Crear el proyecto** en Supabase (región más cercana: São Paulo).
2. **SQL Editor → New query**: pegar `supabase/schema.sql` y **Run**.
3. **SQL Editor → New query**: pegar el archivo privado `luvana-datos-iniciales.sql` (no está en este repositorio porque tiene los costos), cambiar `TU_CORREO@ejemplo.com` por tu correo y **Run**.
4. **Authentication → Users → Add user → Create new user**: tu mismo correo y una contraseña. Marca *Auto Confirm User*.
5. **Authentication → Sign In / Providers**: desactiva **Allow new users to sign up** (así nadie más puede crear cuenta).
6. **Project Settings → API**: copia *Project URL* y la clave *anon / publishable* en `config.js`. Nunca la clave *service_role / secret*.
7. Abre `https://tiendaluvanabeauty.com/admin` e inicia sesión.
8. **SQL Editor → New query**: pegar `supabase/fotos.sql` y **Run**. Crea la carpeta de fotos para poder subirlas desde *Inventario → Editar*.

## Seguridad

- Las tablas solo se pueden leer y modificar con un usuario cuyo correo esté en la tabla `admins`.
- El catálogo público lee la vista `productos_publicos`, que no incluye costos.
- Las ventas se registran con la función `registrar_venta`, que descuenta el inventario y no deja vender más unidades de las que hay.

## Respaldo y mantenimiento

- **Respaldo:** en `/admin`, botón **Descargar respaldo** → Excel con hojas *Productos*, *Ventas* y *Detalle de ventas*. La página avisa si pasan 7 días sin descargar uno (Supabase gratis no guarda respaldos).
- **Mantener activo Supabase:** `worker.js` tiene una tarea programada (`triggers.crons` en `wrangler.jsonc`) que consulta la base una vez al día para que el proyecto gratis no se pause. Se ve en Cloudflare → Workers → luvana → *Settings → Trigger events* y sus ejecuciones en *Logs*.

## Visitas en el Dashboard de /admin (Cloudflare Web Analytics)

El catálogo envía visitas a Cloudflare Web Analytics. El Worker (`worker.js`, ruta `/api/visitas`)
las consulta con una clave de solo lectura y solo responde si quien pregunta es administradora (Supabase `es_admin`).

Configuración (una sola vez) en Cloudflare → Workers & Pages → **luvana** → Settings → Variables and Secrets,
ambos como tipo **Secret** (los secretos no se borran al publicar):
- `CF_API_TOKEN` — API Token con permiso **Account → Account Analytics → Read**.
- `CF_ACCOUNT_ID` — el Account ID de la cuenta de Cloudflare.
