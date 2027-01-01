// İşletmelerin son Instagram gönderileri: Meta'nın resmî Business Discovery bağlantısı.
// Sadece işletme ve içerik üreticisi hesaplarında çalışır.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
const token = Deno.env.get('IG_TOKEN') ?? '', me = Deno.env.get('IG_USER_ID') ?? '', ver = Deno.env.get('IG_API_VERSION') ?? 'v26.0';
const cache = new Map<string, { t: number; v: unknown[] }>();

async function posts(user: string) {
  const c = cache.get(user);
  if (c && Date.now() - c.t < 3 * 36e5) return c.v;
  const f = `business_discovery.username(${user}){media.limit(6){media_type,media_url,thumbnail_url,permalink}}`;
  const d = await fetch(`https://graph.facebook.com/${ver}/${me}?fields=${encodeURIComponent(f)}&access_token=${encodeURIComponent(token)}`).then((r) => r.json());
  const v = (d.business_discovery?.media?.data ?? []).map((m: any) => ({ img: m.media_type === 'VIDEO' ? m.thumbnail_url : m.media_url, link: m.permalink })).filter((m: any) => m.img);
  cache.set(user, { t: Date.now(), v });
  return v;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { venues } = await req.json();
    if (!token || !me || !Array.isArray(venues)) return json({});
    const ids = venues.filter((v) => /^[\w-]{1,60}$/.test(v)).slice(0, 20);
    const srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const rows = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/docs?select=id,data&collection=eq.venues&id=in.(${ids.join(',')})`, { headers: { apikey: srv, authorization: `Bearer ${srv}` } }).then((r) => r.json());
    const out: Record<string, unknown> = {};
    await Promise.all(rows.filter((r: any) => /^[\w.]{1,30}$/.test(r.data.ig ?? '')).map(async (r: any) => { out[r.id] = await posts(r.data.ig).catch(() => []); }));
    return json(out);
  } catch { return json({}, 500); }
});
