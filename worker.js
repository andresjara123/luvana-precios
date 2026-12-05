// Worker de LUVANA en Cloudflare.
// - fetch: sirve la página (archivos estáticos) igual que antes.
//          /api/visitas → estadísticas de Cloudflare Web Analytics para el Dashboard de /admin
//          (solo responde a la cuenta administradora; la clave de Cloudflare queda escondida aquí).
// - scheduled: una vez al día consulta Supabase para que el proyecto gratis
//   no se pause por inactividad (Supabase pausa tras 7 días sin uso).
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // www.tiendaluvanabeauty.com → tiendaluvanabeauty.com (una sola dirección)
    if (url.hostname.startsWith('www.')) {
      url.hostname = url.hostname.slice(4);
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/api/visitas') return visitas(request, env, url);
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    ctx.waitUntil(mantenerActivo(env));
  },
};

async function mantenerActivo(env) {
  const url = `${env.SUPABASE_URL}/rest/v1/productos_publicos?select=id&limit=1`;
  const res = await fetch(url, {
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: `Bearer ${env.SUPABASE_ANON_KEY}` },
  });
  console.log(`Supabase keep-alive: HTTP ${res.status}`);
  if (!res.ok) throw new Error(`Supabase respondió ${res.status}`);
}

// ---------------------------------------------------------------- visitas
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

// ¿El token de la sesión de /admin pertenece a una cuenta administradora?
async function esAdmin(request, env) {
  const auth = request.headers.get('authorization') || '';
  if (!/^Bearer\s+\S+/.test(auth)) return false;
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/es_admin`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: auth, 'content-type': 'application/json' },
    body: '{}',
  });
  if (!res.ok) return false;
  return (await res.json()) === true;
}

const QUERY = `query ($cuenta: String!, $filtro: AccountRumPageloadEventsAdaptiveGroupsFilter_InputObject) {
  viewer { accounts(filter: { accountTag: $cuenta }) {
    total:   rumPageloadEventsAdaptiveGroups(limit: 1, filter: $filtro) { count sum { visits } }
    porDia:  rumPageloadEventsAdaptiveGroups(limit: 100, filter: $filtro, orderBy: [date_ASC]) { count sum { visits } dimensions { date } }
    origen:  rumPageloadEventsAdaptiveGroups(limit: 25, filter: $filtro, orderBy: [sum_visits_DESC]) { sum { visits } dimensions { refererHost } }
    equipo:  rumPageloadEventsAdaptiveGroups(limit: 10, filter: $filtro, orderBy: [sum_visits_DESC]) { sum { visits } dimensions { deviceType } }
  } }
}`;

async function visitas(request, env, url) {
  if (request.method !== 'GET') return json({ error: 'Método no permitido' }, 405);
  if (!(await esAdmin(request, env))) return json({ error: 'No autorizado' }, 401);
  if (!env.CF_API_TOKEN || !env.CF_ACCOUNT_ID) return json({ error: 'sin_configurar' }, 503);

  // Rango en hora de Colombia (UTC-5). Cloudflare guarda hasta ~6 meses; se limita a 180 días.
  const dias = Math.min(180, Math.max(1, parseInt(url.searchParams.get('dias') || '7', 10) || 7));
  const ahora = new Date();
  const hoyCo = new Date(ahora.getTime() - 5 * 3600e3); hoyCo.setUTCHours(0, 0, 0, 0);
  const desde = new Date(hoyCo.getTime() - (dias - 1) * 864e5 + 5 * 3600e3);
  const host = env.SITIO || 'tiendaluvanabeauty.com';
  const filtro = { AND: [{ datetime_geq: desde.toISOString(), datetime_leq: ahora.toISOString() }, { requestHost: host }] };

  const res = await fetch('https://api.cloudflare.com/client/v4/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.CF_API_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({ query: QUERY, variables: { cuenta: env.CF_ACCOUNT_ID, filtro } }),
  });
  const r = await res.json().catch(() => null);
  if (!res.ok || !r || r.errors?.length || !r.data?.viewer?.accounts?.[0]) {
    console.log('Cloudflare analytics error', res.status, JSON.stringify(r?.errors || r));
    return json({ error: 'cloudflare', detalle: r?.errors?.[0]?.message || `HTTP ${res.status}` }, 502);
  }
  const a = r.data.viewer.accounts[0], t = a.total[0];
  return json({
    dias,
    visitas: t?.sum?.visits || 0,
    paginas: t?.count || 0,
    porDia: a.porDia.map(x => ({ fecha: x.dimensions.date, visitas: x.sum.visits, paginas: x.count })),
    origen: a.origen.map(x => ({ host: x.dimensions.refererHost || '', visitas: x.sum.visits })),
    equipo: a.equipo.map(x => ({ tipo: x.dimensions.deviceType || '', visitas: x.sum.visits })),
  });
}
