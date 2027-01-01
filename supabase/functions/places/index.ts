// Google puanı, yorumları ve fotoğrafları. Google şartları gereği sadece yer kimliği saklanır, gerisi her seferinde canlı çekilir.
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });
const key = Deno.env.get('GOOGLE_PLACES_KEY') ?? '', base = Deno.env.get('SUPABASE_URL'), srv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const head = { apikey: srv, authorization: `Bearer ${srv}`, 'content-type': 'application/json' };
const rest = (p: string, o: RequestInit = {}) => fetch(`${base}/rest/v1/${p}`, { ...o, headers: { ...head, ...(o.headers ?? {}) } });

async function placeId(id: string, d: any, i: number) {
  const b = d.branches?.[i] ?? { a: d.area }, q = `${d.name} ${b.n ?? ''} ${b.a ?? ''} Dubai`.replace(/\s+/g, ' '), k = `${id}#${i}`;
  const [hit] = await rest(`place_ids?select=q,place_id&k=eq.${encodeURIComponent(k)}`).then((r) => r.json());
  if (hit?.q === q) return hit.place_id;
  const g = await fetch('https://places.googleapis.com/v1/places:searchText', { method: 'POST', headers: { 'content-type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id' }, body: JSON.stringify({ textQuery: q, regionCode: 'AE', pageSize: 1 }) }).then((r) => r.json());
  const pid = g.places?.[0]?.id;
  if (pid) await rest('place_ids', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ k, q, place_id: pid }) });
  return pid;
}
const detail = (pid: string, mask: string) => fetch(`https://places.googleapis.com/v1/places/${pid}?languageCode=tr`, { headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': mask } }).then((r) => r.json());

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const { ids, venue, branch = 0 } = await req.json();
    const want = (Array.isArray(ids) ? ids.slice(0, 20) : [venue]).filter((v) => /^[\w-]{1,60}$/.test(v ?? ''));
    if (!key || !want.length) return json({});
    const rows = (await rest(`docs?select=id,data&collection=eq.venues&id=in.(${want.join(',')})`).then((r) => r.json())).filter((r: any) => !r.data.st);
    if (Array.isArray(ids)) {
      const out: Record<string, unknown> = {};
      await Promise.all(rows.map(async (r: any) => { const pid = await placeId(r.id, r.data, 0); if (!pid) return; const p = await detail(pid, 'rating,userRatingCount,businessStatus'); const closed = p.businessStatus === 'CLOSED_PERMANENTLY'; if (p.rating || closed) out[r.id] = { rating: p.rating, count: p.userRatingCount, ...(closed ? { closed } : {}) }; }));
      return json(out);
    }
    const pid = rows[0] && await placeId(rows[0].id, rows[0].data, Number(branch) || 0);
    if (!pid) return json({});
    const p = await detail(pid, 'rating,userRatingCount,reviews,photos,googleMapsUri,businessStatus,formattedAddress,internationalPhoneNumber,regularOpeningHours.weekdayDescriptions');
    // İşletmenin kendi yüklediği kareler önce gelir, en fazla 6 fotoğraf (her biri ayrı ücretli istek)
    const low = (t = '') => t.toLocaleLowerCase('tr').replace(/[^a-z0-9ığüşöç]/g, ''), nm = low(rows[0].data.name);
    const own = (f: any) => { const b = low(f.authorAttributions?.[0]?.displayName); return b.length > 2 && (b.includes(nm) || nm.includes(b)) ? 0 : 1; };
    const best = (p.photos ?? []).filter((f: any) => (f.widthPx ?? 0) >= 1000).sort((x: any, y: any) => own(x) - own(y));
    const photos = (await Promise.all((best.length ? best : p.photos ?? []).slice(0, 6).map(async (f: any) => {
      const m = await fetch(`https://places.googleapis.com/v1/${f.name}/media?maxWidthPx=1600&skipHttpRedirect=true`, { headers: { 'X-Goog-Api-Key': key } }).then((r) => r.json());
      return { img: m.photoUri, by: f.authorAttributions?.[0]?.displayName ?? 'Google Haritalar' };
    }))).filter((f) => f.img);
    return json({
      rating: p.rating, count: p.userRatingCount, link: p.googleMapsUri, photos, closed: p.businessStatus === 'CLOSED_PERMANENTLY', address: p.formattedAddress, phone: p.internationalPhoneNumber, hours: p.regularOpeningHours?.weekdayDescriptions,
      reviews: (p.reviews ?? []).map((r: any) => ({ by: r.authorAttribution?.displayName, link: r.authorAttribution?.uri, stars: r.rating, when: r.relativePublishTimeDescription, text: r.text?.text ?? '' })),
    });
  } catch { return json({}, 500); }
});
