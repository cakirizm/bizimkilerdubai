// Mekanın kendi sitesindeki resimleri bulur, yönetici aralarından seçer. Sadece yöneticiler kullanabilir.
// {url} gönderilince resim adreslerini, {img} gönderilince seçilen resmin kendisini döner (tarayıcı başka siteden doğrudan alamaz).
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'content-type': 'application/json' } });

async function staff(req: Request) {
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/is_staff`, { method: 'POST', body: '{}', headers: { apikey: req.headers.get('apikey') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? '', authorization: req.headers.get('authorization') ?? '', 'content-type': 'application/json' } });
  return r.ok && (await r.json()) === true;
}

// Sadece internetteki normal siteler: IP adresi, iç ağ adı ve özel port kabul edilmez.
function safe(u: string, base?: string) {
  const x = new URL(u, base);
  if (!/^https?:$/.test(x.protocol) || x.port || x.username || !/\.[a-z][a-z0-9-]*$/i.test(x.hostname) || /\.(local|internal|localhost|test)$/i.test(x.hostname)) throw new Error('adres');
  return x;
}
async function get(u: string, max: number, accept: string) {
  let x = safe(u);
  const signal = AbortSignal.timeout(12000);
  for (let i = 0; i < 5; i++) {
    const r = await fetch(x, { redirect: 'manual', signal, headers: { accept, 'user-agent': 'Mozilla/5.0 (compatible; site-foto/1.0)' } });
    const to = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && to) { await r.body?.cancel(); x = safe(to, x.href); continue; }
    if (!r.ok || !r.body) { await r.body?.cancel(); throw new Error([401, 403, 429, 503].includes(r.status) ? 'engel' : 'cevap ' + r.status); }
    const parts: Uint8Array[] = []; let n = 0;
    for await (const p of r.body as any) { n += p.length; if (n > max) throw new Error('boyut'); parts.push(p); }
    const all = new Uint8Array(n); let at = 0;
    for (const p of parts) { all.set(p, at); at += p.length; }
    return { url: x.href, type: r.headers.get('content-type') ?? '', body: all };
  }
  throw new Error('yonlendirme');
}
async function page(u: string, again = true): Promise<{ url: string; html: string }> {
  const r = await get(u, 4e6, 'text/html'), html = new TextDecoder().decode(r.body);
  const to = again && html.length < 5000 && html.match(/http-equiv=["']refresh["'][^>]*url=([^"'>\s]+)/i)?.[1];   // boş giriş sayfası asıl sayfaya gönderiyor
  return to ? page(new URL(to, r.url).href, false) : { url: r.url, html };
}

const NO = /logo|icon|favicon|flag|sprite|placeholder|avatar|payment|badge|loader|loading|spinner|pattern|qr-?code|whatsapp|facebook|google|app-?store|blank|pixel|sertifika|certificate/i;
function images({ url, html }: { url: string; html: string }) {
  const h = html.replace(/\\u002f/gi, '/').replace(/\\\//g, '/').replace(/&amp;/g, '&').replace(/&quot;|&#0?34;/g, '"');
  const raw: string[] = [];
  for (const [m] of h.matchAll(/<meta\b[^>]*>/gi)) if (/["'](og:image|twitter:image)["']/i.test(m)) raw.push(m.match(/content=["']([^"']+)/i)?.[1] ?? '');
  for (const [m] of h.matchAll(/<(?:img|source)\b[^>]*>/gi)) {
    for (const [, , s] of m.matchAll(/\s(src|data-src|data-lazy-src|data-original)=["']([^"']+)/gi)) raw.push(s);
    for (const [, s] of m.matchAll(/srcset=["']([^"']+)/gi)) raw.push(s.trim().split(/,\s+/).pop()!.trim().split(/\s+/)[0]);   // en büyüğü sonda durur
  }
  // Önce parçala, sonra uzantıya bak: tek kalıpla aramak gömülü uzun verilerde dakikalarca sürüyor
  for (const [s] of h.matchAll(/[^"'\s(),<>\\]+/g)) if (s.length < 1000 && /\.(?:jpe?g|webp|png|avif)(?:\?|$)/i.test(s)) raw.push(s.replace(/^[^/]*?(?=https?:)/, ''));
  const out: string[] = [];
  for (const s of raw) {
    if (!s || /^data:/i.test(s)) continue;
    try {
      let x = safe(s, url);
      const inner = x.pathname.includes('/_next/image') && x.searchParams.get('url');
      if (inner) x = safe(inner, url);
      x.protocol = 'https:';
      if (!NO.test(x.pathname) && !/\.(svg|gif|ico|js|css|mp4|webm)$/i.test(x.pathname)) out.push(x.href);
    } catch { /* bozuk adres */ }
  }
  return out;
}
// Aynı resmin boyları (foto-300x200.jpg, foto.jpg?w=300) tek sayılır, büyük olan kalır.
const size = (u: string) => { const m = u.match(/-(\d{2,4})x\d{2,4}(?=\.\w+(?:\?|$))/) ?? u.match(/[?&](?:w|width)=(\d+)/); return m ? +m[1] : 9999; };
const same = (u: string) => u.replace(/\?.*$/, '').replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, '').replace(/-scaled(?=\.\w+$)/, '');
function unique(l: string[]) {
  const m = new Map<string, string>();
  for (const u of l) { const k = same(u), o = m.get(k); if (!o || size(u) > size(o)) m.set(k, u); }
  return [...m.values()];
}
// Galeri, menü ve Dubai şubesi gibi sayfalara da bakılır.
const MENU = /menu|men%C3%BC|yemek|food|urun|product|shop/i;
function links({ url, html }: { url: string; html: string }, menu = false) {
  const here = new URL(url), s = new Set<string>();
  for (const [, l] of html.matchAll(/<a\b[^>]*?href=["']([^"'#]+)/gi)) {
    try { const x = safe(l, url); x.hash = ''; if (x.hostname === here.hostname && x.href !== here.href && (menu ? MENU : /galer|gallery|foto|photo|dubai|emirates|uae|menu|about|hakk/i).test(x.pathname) && !/\.\w{2,4}$/.test(x.pathname)) s.add(x.href); } catch { /* bozuk adres */ }
  }
  const rank = (u: string) => menu ? (/menu|men%C3%BC/i.test(u) ? 0 : 1) : /galer|gallery|foto|photo/i.test(u) ? 0 : /dubai|emirates|uae/i.test(u) ? 1 : 2;
  return [...s].sort((a, b) => rank(a) - rank(b)).slice(0, 4);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    if (!await staff(req)) return json({ error: 'yetki' }, 403);
    const { url, img, menu } = await req.json();
    if (typeof img === 'string') {
      const r = await get(img, 15e6, 'image/avif,image/webp,image/*');
      if (!/^image\/(jpeg|png|webp|avif)/i.test(r.type)) return json({ error: 'resim degil' }, 415);
      return new Response(r.body, { headers: { ...cors, 'content-type': 'application/octet-stream' } });
    }
    const first = await page(String(url));
    if (/slot\s*gacor|judi\s*online|situs\s*(slot|togel)|togel|deneme\s*bonusu|canl[ıi]\s*bahis|ka[cç]ak\s*(bahis|iddaa)/i.test(first.html)) return json({ error: 'supheli' }, 422);   // ele geçirilmiş site
    const more = await Promise.allSettled(links(first, !!menu).map((u) => page(u)));
    const alt = more.flatMap((r) => r.status === 'fulfilled' ? [r.value] : []);
    return json({ images: unique((menu ? [...alt, first] : [first, ...alt]).flatMap(images)).slice(0, 60) });   // menü istenince menü sayfaları önce
  } catch (x) {
    const m = String((x as Error)?.message ?? x), zaman = (x as Error)?.name === 'TimeoutError';
    console.error('site-foto', m);   // ayrıntı Supabase > Edge Functions > Logs içinde
    return json({ error: zaman ? 'zaman' : m === 'engel' ? 'engel' : 'acilmadi' }, 502);
  }
});
