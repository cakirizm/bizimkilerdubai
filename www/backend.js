// Aynı ekranlar üç yerde çalışır: Supabase (App Store), Claude sayfası (önizleme), telefonda yerel deneme.
window.BIZ = (() => {
  const conf = window.BIZ_CONFIG || {};
  // io: {load(c, where, limit), put(c, id, data), del(c, id)}. Her sorgu kendi satırlarını tutar.
  const makeDb = io => {
    const live = new Set();
    const emit = q => q.ok && q.f({ docs: Object.entries(q.rows).sort((a, b) => q.desc ? (b[1].at || 0) - (a[1].at || 0) : 0).slice(0, q.n).map(([id, d]) => ({ id, data: () => d })), metadata: { fromCache: false } });
    const change = (c, id, d) => live.forEach(q => { if (q.c !== c) return; if (d && q.w.every(([k, v]) => d[k] === v)) q.rows[id] = d; else if (id in q.rows) delete q.rows[id]; else return; emit(q); });
    const query = (c, w = [], desc = false, n = 1000) => ({
      where: (k, _, v) => query(c, [...w, [k, v]], desc, n), orderBy: () => query(c, w, true, n), limit: m => query(c, w, desc, m),
      onSnapshot(f, bad) { const q = { c, w, desc, n, f, rows: {}, ok: false }; live.add(q);
        io.load(c, w, n).then(o => { q.rows = { ...o, ...q.rows }; q.ok = true; emit(q); }).catch(x => bad && bad(x)); return () => live.delete(q); } });
    const doc = p => { const i = p.indexOf('/'), c = p.slice(0, i), id = p.slice(i + 1); return {
      async set(d) { change(c, id, await io.put(c, id, d) || d); }, async delete() { await io.del(c, id); change(c, id, null); } }; };
    // Canlı hat kopup geri gelince arada kaçanları almak için açık sorguları yeniden çeker
    const tazele = l => Promise.all([...live].filter(q => q.ok && (!l || l.includes(q.c))).map(q => io.load(q.c, q.w, q.n).then(o => { if (!live.has(q) || JSON.stringify(o) === JSON.stringify(q.rows)) return; q.rows = o; emit(q); }).catch(() => {})));
    return { doc, change, tazele, collection: c => ({ ...query(c), add: d => doc(c + '/' + crypto.randomUUID()).set(d) }) };
  };
  const script = s => new Promise((ok, no) => { const e = document.createElement('script'); e.src = s; e.onload = ok; e.onerror = no; document.head.append(e); });

  async function supa() {
    await script('vendor/supabase.js');
    const sb = window.supabase.createClient(conf.url, conf.anonKey);
    const { data: { session } } = await sb.auth.getSession(); const uid = session?.user.id || null;
    const bad = e => { if (e) throw { code: e.code === '42501' ? 'invalid_argument' : 'unavailable', message: e.message }; };
    const db = makeDb({
      async load(c, w, n) { let q = sb.from('docs').select('id,data').eq('collection', c); for (const [k, v] of w) q = q.eq('data->>' + k, v); const { data, error } = await q.order('updated_at', { ascending: false }).limit(n); bad(error); return Object.fromEntries(data.map(r => [r.id, r.data])); },
      async put(c, id, data) { const { data: r, error } = await sb.from('docs').upsert({ collection: c, id, data }).select('data').maybeSingle(); bad(error); return r?.data; },
      async del(c, id) { const { error } = await sb.from('docs').delete().eq('collection', c).eq('id', id); bad(error); }
    });
    // Önce oturum, sonra canlı hat. Sıra ters olursa hat üyeliksiz açılıyor ve özel mesajlar gelmiyor.
    await sb.realtime.setAuth().catch(() => {});
    let hat = '', ilk = 1, sonT = Date.now();
    const canli = () => { if (!sb.realtime.isConnected()) sb.realtime.connect(); if (Date.now() - sonT < 5000) return db.tazele(['msgs', 'okundu']); sonT = Date.now(); db.tazele(); };
    sb.channel('docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => { const r = p.eventType === 'DELETE' ? p.old : p.new; db.change(r.collection, r.id, p.eventType === 'DELETE' ? null : r.data); }).subscribe(s => { hat = s; if (s === 'SUBSCRIBED') { if (!ilk) canli(); ilk = 0; } });
    setInterval(() => { if (!document.hidden && hat !== 'SUBSCRIBED') db.tazele(['msgs', 'okundu']); }, 8000);   // hat yokken mesajlar yine gelsin
    const owner = uid ? !!(await sb.rpc('is_admin')).data : false;
    const call = (n, body) => sb.functions.invoke(n, { body }).then(r => r.error ? null : r.data).catch(() => null);
    return { mode: 'supabase', db, canli, telefonEkle: t => sb.rpc('telefon_ekle', { t }).then(r => !r.error), telefonSil: t => sb.rpc('telefon_sil', { t }).then(r => !r.error), user: { id: async () => uid, isOwner: async () => owner, can: async () => true },
      assets: uid && { async upload(b) { const id = `${uid}/${crypto.randomUUID()}.jpg`; const { error } = await sb.storage.from('photos').upload(id, b, { contentType: 'image/jpeg' }); bad(error); return { id }; } },
      assetUrl: a => sb.storage.from('photos').getPublicUrl(a).data.publicUrl,
      places: (venue, branch) => call('places', { venue, branch }), ratings: conf.googleCards === false ? null : ids => call('places', { ids }), instagram: venues => call('instagram', { venues }),
      siteFoto: (url, menu) => sb.functions.invoke('site-foto', { body: { url, menu: !!menu } }).then(async r => r.error ? await r.error.context.json() : r.data).catch(() => ({ error: 'baglanti' })), siteFotoAl: img => call('site-foto', { img }),
      auth: { pass: conf.login === 'sifre', join: (email, password) => sb.auth.signUp({ email, password }).then(r => { if (r.error) throw r.error; if (r.data.user?.identities?.length === 0) throw { code: 'user_already_exists' }; return !!r.data.session; }), code: email => sb.auth.signInWithOtp({ email }).then(r => bad(r.error)), verify: (email, token) => sb.auth.verifyOtp({ email, token, type: 'email' }).then(r => bad(r.error)), password: (email, password) => sb.auth.signInWithPassword({ email, password }).then(r => { if (r.error) throw r.error; }), out: () => sb.auth.signOut(),
        // Üyelik onayı: e-postaya kod gider (Supabase "Confirm signup" şablonunda {{ .Token }} olmalı), kod tutunca oturum açılır.
        joinCode: (email, token) => sb.auth.verifyOtp({ email, token, type: 'email' }).then(r => { if (r.error) throw r.error; }),
        joinAgain: email => sb.auth.resend({ type: 'signup', email }).then(r => { if (r.error) throw r.error; }),
        // Şifre yenileme: e-postaya kod gider (Supabase "Reset password" şablonunda {{ .Token }} olmalı), kod tutunca oturum açılır.
        forgot: email => sb.auth.resetPasswordForEmail(email).then(r => { if (r.error) throw r.error; }),
        resetCode: (email, token) => sb.auth.verifyOtp({ email, token, type: 'recovery' }).then(r => { if (r.error) throw r.error; }),
        newPass: password => sb.auth.updateUser({ password }).then(r => { if (r.error) throw r.error; }) },
      async deleteAccount() {
        const { data } = await sb.storage.from('photos').list(uid, { limit: 1000 });
        if (data?.length) bad((await sb.storage.from('photos').remove(data.map(f => uid + '/' + f.name))).error);
        bad((await sb.rpc('delete_account')).error); await sb.auth.signOut(); } };
  }
  async function local() {
    const K = 'biz-docs'; let own = {}; try { own = JSON.parse(localStorage.getItem(K)) || {}; } catch {}
    const seed = await fetch('seed.json').then(r => r.json()).catch(() => ({}));
    const keep = () => { try { localStorage.setItem(K, JSON.stringify(own)); } catch { throw { code: 'quota_exceeded' }; } };
    const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
    return { mode: 'local', user: { id: async () => 'ben', isOwner: async () => true, can: async () => true }, assetUrl: a => a, small: true,
      assets: { upload: async b => ({ id: await b64(b) }) },
      db: makeDb({
        async load(c, w) { const o = { ...seed[c], ...own[c] }; for (const k in o) if (!o[k] || !w.every(([f, v]) => o[k][f] === v)) delete o[k]; return o; },
        async put(c, id, d) { (own[c] ||= {})[id] = d; keep(); }, async del(c, id) { (own[c] ||= {})[id] = null; keep(); } }) };
  }
  async function claude() {
    const use = n => window.claude.use(n).catch(() => null);
    const [db, user] = await Promise.all([use('db'), use('user')]);
    return { mode: 'claude', db, user, assetUrl: a => '/_blob/' + encodeURIComponent(a), late: use('assets') };
  }
  return { connect: () => conf.url ? supa() : window.claude?.use ? claude() : local() };
})();
