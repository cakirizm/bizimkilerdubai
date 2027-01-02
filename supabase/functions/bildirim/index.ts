// Yeni mesajı iPhone'a bildirir. Veritabanındaki "bildir" tetikleyicisi çağırır, gövdede sadece kaydın adı gelir.
// Kime ne gideceğine veritabanı karar verir (bildirim_al) ve her kayıt bir kez bildirilir; dışarıdan çağıran bir şey elde edemez.
// Gerekenler (Supabase > Edge Functions > Secrets): APNS_KEY (.p8 dosyasının içi), APNS_KEY_ID, APNS_TEAM_ID
import { createClient } from 'npm:@supabase/supabase-js@2';
const env = (k: string) => Deno.env.get(k)?.trim() || '';
const sb = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const b64 = (x: Uint8Array | string) => btoa(typeof x === 'string' ? x : String.fromCharCode(...x)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
let jwt = '', jwtAt = 0;
async function bilet() {
  if (jwt && Date.now() - jwtAt < 40 * 6e4) return jwt;
  const der = Uint8Array.from(atob(env('APNS_KEY').replace(/-----[^-]+-----/g, '').replace(/\\n|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const g = b64(JSON.stringify({ alg: 'ES256', kid: env('APNS_KEY_ID') })) + '.' + b64(JSON.stringify({ iss: env('APNS_TEAM_ID'), iat: Math.floor(Date.now() / 1000) }));
  const im = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(g));
  jwtAt = Date.now(); return jwt = g + '.' + b64(new Uint8Array(im));
}
Deno.serve(async req => {
  const ok = (o: unknown) => new Response(JSON.stringify(o), { headers: { 'Content-Type': 'application/json' } });
  if (!env('APNS_KEY') || !env('APNS_KEY_ID') || !env('APNS_TEAM_ID')) return ok({ durum: 'anahtar yok' });
  const { c, i } = await req.json().catch(() => ({}));
  if (!/^(msgs|replies)$/.test(c) || typeof i !== 'string' || i.length > 200) return ok({ durum: 'geçersiz' });
  const { data, error } = await sb.rpc('bildirim_al', { c, i });
  if (error) { console.error(error.message); return ok({ durum: 'hata' }); }
  let t = ''; if (data?.length) try { t = await bilet(); } catch (x) { console.error('APNS_KEY okunamadı', String(x)); return ok({ durum: 'anahtar hatalı' }); }
  await Promise.all((data || []).map(async (x: Record<string, string | number>) => {
    const r = await fetch('https://api.push.apple.com/3/device/' + x.token, {
      method: 'POST', headers: { authorization: 'bearer ' + t, 'apns-topic': 'com.cakirizm.bizimkiler', 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 86400) },
      body: JSON.stringify({ aps: { alert: { title: x.baslik, body: x.metin }, sound: 'default', badge: x.rozet || undefined, 'thread-id': x.oda }, a: x.a, v: x.v }),
    }).catch(e => { console.error('Apple’a ulaşılamadı', String(e)); return null; });
    if (!r || r.ok) return;
    const why = (await r.json().catch(() => ({}))).reason; console.error('Apple reddetti', r.status, why);
    if (r.status === 410 || why === 'BadDeviceToken') await sb.from('telefonlar').delete().eq('token', x.token);
  }));
  return ok({ durum: 'tamam' });
});
