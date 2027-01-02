// Yönetim paneli: #yonetim adresinde tam ekran açılır, sadece yöneticiler görür. Yetkiyi asıl veritabanı kuralları korur.
// app.js içindeki yardımcılar X ile gelir. Formlar ve mekan sayfası her zamanki pencerede, panelin üstünde açılır.
window.PANEL = X => {
  const { $, e, svg, btn, chips, opts, put, raw, one, recent, ago, nick, face, pic, vPics, branches, where, hit, low, CAT, KIND, OPEN, RAW, S, WHY } = X;
  const BOL = {
    ozet: ['Özet', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
    onay: ['Onaylar', 'M5 12l5 5L20 7'],
    mekan: ['Mekanlar', 'M12 21c-5-6-7-8-7-11a7 7 0 0 1 14 0c0 3-2 5-7 11M12 7.500a2.500 2.500 0 1 0 0 5a2.500 2.500 0 0 0 0-5'],
    foto: ['Fotoğraflar', 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01'],
    sikayet: ['Şikayetler', 'M4 5h16v11H10l-5 4v-4H4zM12 8v3M12 13.500h.01'],
    uye: ['Üyeler', 'M9 4a4 4 0 1 0 0 8a4 4 0 0 0 0-8M2 20c0-4 3-6 7-6s7 2 7 6M16 4.500a4 4 0 0 1 0 7M18 14.500c3 1 4 3 4 5.500'],
    icerik: ['İçerikler', 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5'],
    ayar: ['Ayarlar', 'M4 7h10M18 7h2M16 5v4M4 17h2M10 17h10M8 15v4']
  };
  // Eksik süzgeçleri: [ad, eksik mi]. Özetteki çubuklar ve mekan listesi aynı kuralı kullanır.
  const EKSIK = {
    foto: ['Fotoğraf', v => !vPics(v).length], web: ['Web sitesi', v => !v.web], tel: ['Telefon', v => !branches(v).some(b => b.p)],
    ig: ['Instagram', v => !v.ig], adres: ['Adres', v => !branches(v)[0].a], saat: ['Çalışma saati', v => !v.hours && !branches(v).some(b => b.h)]
  };
  const UNLU = 'bosporus,gunaydin,nusret,cznburak,huqqa,huqqabaz,zouzou,turkish-village,kasibeyaz,mado,hafiz,doors,sultansaray,sirali,ruya,urla,gal,kapadokya,bebek,cesme,divan,midyeciahmet'.split(',');
  const TUR = { reviews: 'Yorumlar', posts: 'Sorular', replies: 'Cevaplar', ads: 'İlanlar', shares: 'Paylaşımlar', groups: 'Gruplar', events: 'Etkinlikler', deals: 'İndirimler' };
  const GIT = { reviews: x => ['venue', x.venue], posts: x => ['post', x.id], replies: x => ['post', x.post], ads: x => ['ad', x.id], shares: x => ['akis', x.id], groups: x => ['group', x.id], events: x => ['event', x.id], deals: x => ['venue', x.venue] };
  // İnternetten bulunan bilgiler: siteler.json (web) ve eksikler.json (instagram, telefon, adres, saat). Sadece boş alana yazılır.
  const ALAN = { ig: ['Instagram', 'ig'], web: ['Web sitesi', 'web'], phone: ['Telefon', 'tel'], area: ['Adres', 'adres'], hours: ['Çalışma saati', 'saat'], branches: ['Şube bilgisi'] };
  let BUL = null, yaziyor = 0;
  const bulAc = () => { if (BUL) return; BUL = {}; Promise.all(['eksikler.json', 'siteler.json'].map(u => fetch(u).then(r => r.json()))).then(([x, w]) => { for (const i in w) (x[i] ||= {}).web = w[i]; BUL = x; ciz(); }).catch(() => { BUL = null; }); };
  // sube: { şube adı: { p: telefon, h: saat } }. Şubenin sadece boş telefonu ve saati dolar.
  const subeler = (v, s) => { let n = 0; const l = v.branches.map(b => { const y = Object.fromEntries(Object.entries(s[b.n] || {}).filter(([k]) => (k === 'p' || k === 'h') && !b[k])); n += Object.keys(y).length; return { ...b, ...y }; }); return n ? l : null; };
  const yeniler = v => {
    const x = BUL?.[v.id] || {}, sb = v.branches?.length ? 1 : 0, y = Object.fromEntries(Object.entries(x).filter(([k]) => k !== 'branches' && ALAN[k] && EKSIK[ALAN[k][1]][1](v) && !(sb && (k === 'phone' || k === 'area'))));
    const l = sb && x.sube ? subeler(v, x.sube) : null; if (l) y.branches = l; return y;
  };
  const bulunan = () => S.venues.map(v => [v, yeniler(v)]).filter(x => Object.keys(x[1]).length);
  const bulBag = (k, t) => k === 'ig' ? `<a href="https://www.instagram.com/${e(t)}/" target="_blank" rel="noopener">@${e(t)}</a>` : k === 'web' ? `<a href="${e(t)}" target="_blank" rel="noopener">${e(t.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40))}</a>` : k === 'branches' ? t.map(b => [b.n, b.p, b.h].filter(Boolean).map(e).join(', ')).join('<br>') : e(t);
  const bulKutu = () => {
    const l = bulunan(); if (!l.length) return '';
    const n = k => l.filter(x => x[1][k]).length;
    return `<div class="box y-bul"><p><b>${l.length} mekanın eksik bilgisi bulundu.</b></p><p class="mut">${Object.entries(ALAN).filter(([k]) => n(k)).map(([k, [t]]) => `<span>${t}: ${n(k)}</span>`).join(', ')}</p><p class="mut">Sadece boş alanlar dolar, yazılı bilgiler değişmez.</p>
    ${yaziyor ? '<p aria-live="polite">Kaydediliyor, uygulamayı kapatma.</p>' : `<p style="margin:10px 0">${btn('y-bulhep', '', 'Hepsini ekle', 'sun')}</p>`}
    <details><summary>Listeye bak</summary>${l.map(([v, y]) => `<div class="y-bs"><p><b class="tx">${e(v.name)}</b>${Object.entries(y).map(([k, t]) => `<small><span>${ALAN[k][0]}</span>: <span class="tx">${bulBag(k, t)}</span></small>`).join('')}</p>${yaziyor ? '' : dug('y-bulek', v.id, 'Ekle')}</div>`).join('')}</details></div>`;
  };
  const D = { q: '', cat: '', ek: '', sira: 'ad', gizli: '', n: 40, onay: 'wait', foto: 'bul', tur: 'reviews', rol: '' };
  let bolum = '', acikti = false;

  const hash = () => location.hash.slice(1).split('/');
  const acik = () => hash()[0] === 'yonetim' && X.staff();
  const git = (b = 'ozet') => { location.hash = 'yonetim' + (b === 'ozet' ? '' : '/' + b); };
  const bekleyen = () => X.waiting(), red = () => Object.keys(KIND).flatMap(c => RAW[c].filter(x => x.st === 'no').map(x => [c, x]));
  const resim = (src, c = 'y-im') => src ? `<img class="${c}" src="${pic(src)}" alt="" loading="lazy">` : `<span class="${c} y-bos">${svg(BOL.foto[1])}</span>`;
  const kucuk = t => t === 'Instagram' ? t : low(t);
  const bos = t => `<p class="y-yok">${t}</p>`;
  const daha = n => n > D.n ? `<p style="margin-top:16px">${btn('y-daha', '', `Daha fazla göster (${n - D.n})`)}</p>` : '';
  const sil = (c, id, t = 'Sil', k = ' kir') => `<button class="y-b${k}" data-a="del" data-c="${c}" data-v="${e(id)}">${t}</button>`;
  const dug = (a, v, t, x = '') => `<button class="y-b" data-a="${a}" data-v="${e(v)}" ${x}>${t}</button>`;
  const sec = (id, o, on, ad) => `<select data-y="${id}" aria-label="${ad}">${opts(o, on)}</select>`;
  const ara = t => `<input type="search" data-y="q" placeholder="${t}" aria-label="${t}">`;
  const fotolar = () => [...recent(RAW.photos.filter(p => !p.st)).map(p => ({ a: p.asset, v: p.venue, id: p.id, uid: p.uid })), ...RAW.venues.flatMap(v => [...(v.photos || []), ...(v.menuPhotos || [])].map(a => ({ a, v: v.id })))];
  const metin = (c, x) => c === 'reviews' ? `${'★'.repeat(Math.max(1, Math.min(5, +x.stars || 1)))} ${x.text || ''}` : x.title || x.name || x.text || '';
  const yeri = (c, x) => c === 'reviews' || c === 'deals' ? raw('venues', x.venue)?.name : c === 'replies' ? raw('posts', x.post)?.title : '';

  // Her bölüm: bas = arama ve süzgeçler (yazarken yeniden çizilmez), ic = liste
  const CIZ = {
    ozet: {
      ic() {
        const w = bekleyen().length, r = RAW.reports.length, v = S.venues, is = (b, n, t, alt) => `<button class="y-is${n ? ' var' : ''}" data-a="y-git" data-v="${b}"><strong>${n}</strong><b>${t}</b><span>${alt}</span></button>`;
        const son = recent([...RAW.members.map(x => ({ at: x.at, t: 'Yeni üye', m: x.nick, a: 'who', v: x.id })), ...['reviews', 'posts', 'replies', 'ads', 'shares', 'events'].flatMap(c => RAW[c].filter(x => x.uid && !x.st).map(x => ({ at: x.at, t: { reviews: 'Yorum', posts: 'Soru', replies: 'Cevap', ads: 'İlan', shares: 'Paylaşım', events: 'Etkinlik' }[c], m: metin(c, x), k: nick(x.uid), a: GIT[c](x)[0], v: GIT[c](x)[1] })))]).slice(0, 10);
        return `<div class="y-isler">${is('onay', w, 'Onay bekliyor', w ? 'Bak ve karar ver' : 'Hepsi tamam')}${is('sikayet', r, 'Şikayet ve mesaj', r ? 'Cevap bekliyor' : 'Yeni bir şey yok')}</div>
        <dl class="y-say">${[['Yayındaki mekan', v.length], ['Üye', RAW.members.length], ['Yorum', S.reviews.length], ['İlan', S.ads.length], ['Forum sorusu', S.posts.length]].map(([t, n]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>
        <div class="y-iki"><section><h3>Mekan bilgileri ne kadar tam?</h3><p class="mut">Satıra dokun, eksik mekanlar listelensin.</p>${Object.entries(EKSIK).map(([k, [t, f]]) => { const n = v.filter(f).length, y = v.length ? Math.round((v.length - n) / v.length * 100) : 0; return `<button class="y-cub" data-a="y-eksik" data-v="${k}"><span><b>${t}</b><em>${n ? `${n} eksik` : 'Tamam'}</em></span><i><u style="width:${y}%"></u></i></button>`; }).join('')}</section>
        <section><h3>Son olanlar</h3>${son.map(x => `<button class="y-son" data-a="${x.a}" data-v="${e(x.v)}"><b>${x.t}</b><span class="tx">${e(x.m)}</span><small>${x.k ? `<span class="tx">${e(x.k)}</span>, ` : ''}<span>${ago(x.at || 0)}</span></small></button>`).join('') || bos('Üyeler yazmaya başlayınca burada görünür.')}</section></div>`;
      }
    },
    onay: {
      bas: () => chips('y-onay', { wait: `Bekleyenler (${bekleyen().length})`, no: `Yayında olmayanlar (${red().length})` }, D.onay),
      ic() {
        const l = (D.onay === 'wait' ? bekleyen() : red()).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
        return l.slice(0, D.n).map(([c, x]) => {
          const y = raw('venues', x.venue), im = c === 'photos' ? [x.asset] : x.photos || [], ad = x.name || x.title || y?.name || 'Silinmiş mekan';
          const ay = c === 'venues' ? [CAT[x.cat]?.[0], where(x), branches(x)[0].p] : c === 'ads' ? [X.price(x), x.area] : c === 'deals' ? [y?.name, x.until] : [];
          return `<article class="y-kart"><p class="y-et">${KIND[c]}</p><h3 class="tx">${e(ad)}</h3>${ay.filter(Boolean).length ? `<p>${e(ay.filter(Boolean).join(', '))}</p>` : ''}${x.desc || x.text ? `<p class="tx y-metin">${e(x.desc || x.text)}</p>` : ''}${im.length ? `<div class="y-fo">${im.slice(0, 6).map(p => `<button data-a="zoom" data-v="${pic(p)}" aria-label="Büyüt">${resim(p)}</button>`).join('')}</div>` : ''}
          <p class="mut">${x.uid ? X.who(x.uid) : 'Bizimkiler ekibi'}, <span>${ago(x.at || 0)}</span>${x.mine ? ', <span>işletme sahibi olduğunu söylüyor</span>' : ''}</p>${x.st === 'no' && x.note ? `<p class="mut">Not: <span class="tx">${e(x.note)}</span></p>` : ''}
          <div class="y-dg">${btn('ok', x.id, x.st === 'no' ? 'Yayına al' : 'Onayla', '', `data-c="${c}"`)}${c === 'venues' && x.mine && x.uid && x.st === 'wait' ? btn('ok', x.id, 'Onayla, sayfayı ona ver', 'alt', `data-c="${c}" data-o="1"`) : ''}${x.st === 'wait' ? btn('no', x.id, 'Reddet', 'alt', `data-c="${c}"`) : ''}${c === 'venues' ? dug('fVenue', x.id, 'Düzenle') : ''}${OPEN[c] ? dug(OPEN[c], x.id, 'Sayfasını aç') : ''}</div></article>`;
        }).join('') + daha(l.length) || bos(D.onay === 'wait' ? 'Onay bekleyen yok. Yeni bir yer, ilan veya fotoğraf gönderilince burada çıkar.' : 'Reddedilen veya yayından kaldırılan bir şey yok.');
      }
    },
    mekan: {
      sag: () => btn('fVenue', '', 'Yer ekle', ''),
      bas: () => `<div class="y-suz">${ara('Mekan adı, semt veya telefon ara')}${sec('cat', { '': 'Tüm kategoriler', ...Object.fromEntries(Object.entries(CAT).map(([k, c]) => [k, c[0]])) }, D.cat, 'Kategori')}${sec('ek', { '': 'Tüm mekanlar', ...Object.fromEntries(Object.entries(EKSIK).map(([k, [t]]) => [k, t + ' eksik'])), unlu: 'En bilinenler', gizli: 'Yayında olmayanlar' }, D.ek, 'Süz')}${sec('sira', { ad: 'Ada göre', yeni: 'En yeni', eksik: 'En çok eksiği olan' }, D.sira, 'Sırala')}</div>`,
      liste() {
        const ek = v => Object.values(EKSIK).filter(y => y[1](v)).length;
        const l = RAW.venues.filter(v => (D.ek === 'gizli' ? v.st : !v.st) && (!D.cat || v.cat === D.cat) && (D.ek !== 'unlu' || UNLU.includes(v.id)) && (!EKSIK[D.ek] || EKSIK[D.ek][1](v)) && (!D.q || hit(D.q, v.name, branches(v).map(b => [b.n, b.a, b.p, b.p?.replace(/\s/g, '')].join(' ')), CAT[v.cat]?.[0] || '')));
        return l.sort((a, b) => D.sira === 'yeni' ? (b.at || 0) - (a.at || 0) : (D.sira === 'eksik' ? ek(b) - ek(a) : 0) || low(a.name).localeCompare(low(b.name), 'tr'));
      },
      ic() {
        const l = this.liste();
        return bulKutu() + `<p class="mut y-adet">${l.length} mekan</p>` + l.slice(0, D.n).map(v => {
          const yok = Object.entries(EKSIK).filter(y => y[1][1](v));
          return `<article class="y-sat"><button class="y-gor" data-a="venue" data-v="${e(v.id)}">${resim(vPics(v)[0])}<span><b>${e(v.name)}</b><small>${e([CAT[v.cat]?.[0], where(v)].filter(Boolean).join(', '))}</small></span></button>
          <p class="y-yoklar">${v.st ? `<span class="kir">${v.st === 'wait' ? 'Onay bekliyor' : 'Yayında değil'}</span>` : ''}${yok.length ? `<span>Eksik: ${yok.map(y => kucuk(y[1][0])).join(', ')}</span>` : '<span class="tam">Bilgileri tam</span>'}</p>
          <div class="y-dg">${dug('fVenue', v.id, 'Düzenle')}${dug('photo', v.id, 'Fotoğraf ekle')}${v.st ? dug('ok', v.id, 'Yayına al', 'data-c="venues"') : dug('y-gizle', v.id, 'Yayından kaldır')}</div></article>`;
        }).join('') + daha(l.length) + (l.length ? '' : bos('Bu seçimde mekan yok. Aramayı veya süzgeci değiştir.'));
      }
    },
    foto: {
      bas: () => chips('y-foto', { ...(X.B().siteFoto ? { bul: 'Toplu resim bul', menu: 'Menü fotoğrafı bul' } : {}), var: `Yayındakiler (${fotolar().length})` }, X.B().siteFoto ? D.foto : 'var') + (D.foto === 'var' || !X.B().siteFoto ? `<div class="y-suz">${ara('Mekan adı ara')}</div>` : ''),
      ic() {
        if (D.foto === 'bul' && X.B().siteFoto) return X.topHtml();
        if (D.foto === 'menu' && X.B().siteFoto) return X.menHtml();
        const l = fotolar().filter(p => !D.q || hit(D.q, raw('venues', p.v)?.name || ''));
        return `<div class="y-gal">${l.slice(0, D.n).map(p => `<div><button data-a="zoom" data-v="${pic(p.a)}" aria-label="Büyüt">${resim(p.a)}</button><b>${e(raw('venues', p.v)?.name || 'Silinmiş mekan')}</b><small>${p.uid ? `<span class="tx">${e(nick(p.uid))}</span>` : 'Yönetim ekledi'}</small>${p.id ? sil('photos', p.id) : `<button class="y-b kir" data-a="y-fsil" data-c="${e(p.v)}" data-v="${e(p.a)}">Sil</button>`}</div>`).join('')}</div>` + daha(l.length) + (l.length ? '' : bos('Fotoğraf yok. “Toplu resim bul” ile başlayabilir veya Mekanlar’dan tek tek ekleyebilirsin.'));
      }
    },
    sikayet: {
      ad: 'Şikayet ve mesajlar',
      ic: () => recent(RAW.reports).map(r => {
        const y = raw(r.col, r.ref), kapat = t => sil('reports', r.id, t, ''), yer = raw('venues', r.venue), g = GIT[r.col] && y ? GIT[r.col](y) : r.col === 'venues' && y ? ['venue', y.id] : r.col === 'members' && y ? ['who', y.id] : null;
        if (r.col === 'geri') return `<article class="y-kart"><p class="y-et">${r.venue ? 'Yanlış bilgi bildirimi' : 'Mesaj'}</p>${r.venue ? `<h3>${e(yer?.name || 'Silinmiş mekan')}</h3>` : ''}${r.why ? `<p>${WHY[r.why] || ''}</p>` : ''}${r.text ? `<p class="tx y-metin">${e(r.text)}</p>` : ''}<p class="mut">${X.who(r.uid)}, <span>${ago(r.at)}</span></p><div class="y-dg">${yer ? btn('fVenue', r.venue, 'Yeri düzelt', '') : ''}${kapat('Tamam, kapat')}</div></article>`;
        return `<article class="y-kart"><p class="y-et">${r.by ? 'Özel mesaj şikayeti' : 'Şikayet edilen içerik'}</p><p class="tx y-metin">${e(r.by ? r.text : y?.text || y?.title || y?.name || y?.nick || 'Mesaj, fotoğraf veya silinmiş içerik')}</p><p class="mut">${r.by || y?.uid ? `Yazan: ${X.who(r.by || y.uid)}, ` : ''}bildiren: ${X.who(r.uid)}, <span>${ago(r.at)}</span></p><div class="y-dg">${g ? dug(g[0], g[1], 'Yerinde gör') : ''}${!r.by && r.col !== 'members' ? sil(r.col, r.ref, 'İçeriği sil').replace('data-a', `data-r="${e(r.id)}" data-a`) : ''}${kapat('Bildirimi kapat')}</div></article>`;
      }).join('') || bos('Şikayet veya mesaj yok.')
    },
    uye: {
      bas: () => `<div class="y-suz">${ara('İsim, iş veya semt ara')}${sec('rol', { '': 'Tüm üyeler', yon: 'Yöneticiler' }, D.rol, 'Süz')}</div>${X.owner() ? '' : '<p class="mut" style="margin-top:10px">Yönetici atamayı sadece uygulamanın sahibi yapar.</p>'}`,
      ic() {
        const say = (c, u) => RAW[c].filter(x => x.uid === u).length, l = recent(RAW.members).filter(m => (!D.rol || raw('staff', m.id) || X.owner() && m.id === X.uid()) && (!D.q || hit(D.q, m.nick, m.job || '', m.area || '', m.home || '')));
        return `<p class="mut y-adet">${l.length} üye</p>` + l.slice(0, D.n).map(m => {
          const ben = m.id === X.uid(), y = raw('staff', m.id);
          return `<article class="y-sat"><button class="y-gor" data-a="who" data-v="${e(m.id)}">${face(m.id, m.nick)}<span><b class="tx">${e(m.nick)}</b><small>${e([m.job, m.area].filter(Boolean).join(', ') || 'Dubai')}</small></span></button><p class="y-yoklar">${ben && X.owner() ? '<span class="tam">Sahip</span>' : y ? '<span class="tam">Yönetici</span>' : ''}<span>${say('reviews', m.id)} yorum, ${say('ads', m.id)} ilan</span><span>Katıldı: <span>${ago(m.at || 0)}</span></span></p><div class="y-dg">${X.owner() && !ben ? dug('y-yon', m.id, y ? 'Yöneticilikten al' : 'Yönetici yap') : ''}</div></article>`;
        }).join('') + daha(l.length) + (l.length ? '' : bos('Bu aramada üye yok.'));
      }
    },
    icerik: {
      bas: () => chips('y-tur', Object.fromEntries(Object.entries(TUR).map(([k, t]) => [k, `${t} (${RAW[k].filter(x => !x.st).length})`])), D.tur) + `<div class="y-suz">${ara('Yazı veya kişi ara')}</div>`,
      ic() {
        const c = D.tur, l = recent(RAW[c].filter(x => !x.st && (!D.q || hit(D.q, metin(c, x), x.text || '', yeri(c, x) || '', nick(x.uid)))));
        return l.slice(0, D.n).map(x => { const g = GIT[c](x); return `<article class="y-sat"><button class="y-gor" data-a="${g[0]}" data-v="${e(g[1])}"><span><b class="tx y-iki2">${e(metin(c, x))}</b><small>${yeri(c, x) ? `<span class="tx">${e(yeri(c, x))}</span>, ` : ''}<span class="tx">${e(nick(x.uid))}</span>, <span>${ago(x.at || 0)}</span></small></span></button><div class="y-dg">${sil(c, x.id)}</div></article>`; }).join('') + daha(l.length) || bos('Burada henüz bir şey yok.');
      }
    },
    ayar: {
      ic() {
        const a = X.app(), h = one('venues', a.week), sat = (t, alt, b) => `<div class="y-ay"><div><b>${t}</b><p class="mut">${alt}</p></div>${b}</div>`;
        return sat('İlan onayı', X.adsDirect() ? 'İlanlar onaysız yayınlanıyor.' : 'İlanlar sen onaylayınca yayınlanıyor.', btn('adsd', '', X.adsDirect() ? 'Onay iste' : 'Onaysız yayınla'))
          + sat('Haftanın mekanı', h ? `Seçili: ${e(h.name)}` : 'Seçilmedi, uygulama kendisi seçiyor.', `<select data-y="week" aria-label="Haftanın mekanı">${opts(Object.fromEntries([['', 'Uygulama seçsin'], ...[...S.venues].sort((x, y) => low(x.name).localeCompare(low(y.name), 'tr')).map(v => [v.id, v.name])]), a.week || '')}</select>`)
          + (h ? sat('Sponsorlu yazısı', a.sponsored ? 'Haftanın mekanında “Sponsorlu” yazıyor.' : 'Ücretli tanıtımsa “Sponsorlu” yazdır.', btn('spons', '', a.sponsored ? 'Sponsorlu yazısını kaldır' : 'Sponsorlu yaz')) : '')
          + sat('Yöneticiler', `${RAW.staff.length} yönetici var.`, btn('y-rol', '', 'Yöneticileri gör'))
          + sat('Üye gözüyle bak', 'Yönetim düğmeleri gizlenir. Profil sayfasından geri dönersin.', btn('pv', '', 'Üye gibi gör'));
      }
    }
  };

  function ciz() {
    const a = acik(), n = $('yon'); if (!a && !acikti) return;
    if (a !== acikti) { acikti = a; n.hidden = !a; document.body.style.overflow = a ? 'hidden' : ''; bolum = ''; }
    if (!a) return;
    const b = CIZ[hash()[1]] ? hash()[1] : 'ozet', w = { onay: bekleyen().length, sikayet: RAW.reports.length }, c = CIZ[b], yeni = b !== bolum;
    if (yeni) { bolum = b; D.q = ''; D.n = 40; if (b === 'foto') X.topAc(); if (b === 'mekan') bulAc(); }
    put('y-nav', Object.entries(BOL).map(([k, [t, i]]) => `<button data-a="y-git" data-v="${k}"${k === b ? ' aria-current="page"' : ''}>${svg(i)}<span>${t}</span>${w[k] ? `<b class="un">${w[k]}</b>` : ''}</button>`).join(''));
    if (yeni) $('y-nav').querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    put('y-ust', `<h2>${c.ad || BOL[b][0]}</h2>${c.sag ? c.sag() : ''}`);
    const kay = $('y-bas').querySelector('.chips')?.scrollLeft || 0;
    if (put('y-bas', c.bas ? c.bas() : '')) { const q = $('y-bas').querySelector('[data-y=q]'); if (q) q.value = D.q; const k = $('y-bas').querySelector('.chips'); if (k) k.scrollLeft = yeni ? 0 : kay; }
    const lis = $('y-ic').querySelector('.y-bul details')?.open;
    if (put('y-ic', c.ic()) && lis && !yeni) { const d = $('y-ic').querySelector('.y-bul details'); if (d) d.open = true; }
    if (yeni) $('y-ana').scrollTop = 0;
  }
  async function tik(a, v, c, b, sure) {
    if (a === 'git') return git(v);
    if (a === 'cik') { location.hash = 'profil'; return; }
    if (a === 'eksik') { D.ek = v; D.cat = ''; return git('mekan'); }
    if (a === 'rol') { D.rol = 'yon'; return git('uye'); }
    if (a === 'daha') { D.n += 40; return ciz(); }
    if (a === 'onay' || a === 'foto' || a === 'tur') { D[a] = v; D.n = 40; D.q = ''; $('y-bas')._h = ''; ciz(); const k = $('y-bas').querySelector('[aria-pressed=true]'); return k?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    try {
      if (a === 'bulek') { const x = raw('venues', v); await X.patch('venues', v, yeniler(x)); return X.say('Kaydedildi.'); }
      if (a === 'bulhep') {
        if (yaziyor) return; yaziyor = 1; ciz(); let n = 0;
        try { for (const [x] of bulunan()) { const y = yeniler(raw('venues', x.id) || { id: '' }); if (Object.keys(y).length) { await X.patch('venues', x.id, y); n++; } } } finally { yaziyor = 0; ciz(); }
        return X.say(`${n} mekana eklendi.`);
      }
      if (a === 'gizle') { if (!sure('Emin misin? Kaldır')) return; await X.patch('venues', v, { st: 'no', note: 'Yönetim yayından kaldırdı.', done: Date.now() }); return X.say('Yayından kaldırıldı. “Yayında olmayanlar” bölümünden geri alabilirsin.'); }
      if (a === 'fsil') { if (!sure('Emin misin? Sil')) return; const x = raw('venues', c), at = l => (l || []).filter(p => p !== v); await X.patch('venues', c, { photos: at(x.photos), ...(x.menuPhotos ? { menuPhotos: at(x.menuPhotos) } : {}) }); return X.say('Silindi.'); }
      if (a === 'yon') { if (!sure('Emin misin?')) return; raw('staff', v) ? await X.sil('staff', v) : await X.save('staff', v, { at: Date.now() }); return X.say('Kaydedildi.'); }
    } catch (x) { X.err(x); }
  }
  let bek;
  $('yon').addEventListener('input', ev => { if (ev.target.dataset.y !== 'q') return; D.q = ev.target.value.trim(); D.n = 40; clearTimeout(bek); bek = setTimeout(ciz, 120); });
  $('yon').addEventListener('change', async ev => {
    const k = ev.target.dataset.y, v = ev.target.value; if (!k || k === 'q') return;
    if (k === 'week') { try { await X.setApp({ week: v, sponsored: false }); X.say('Kaydedildi.'); } catch (x) { X.err(x); } return; }
    D[k] = v; D.n = 40; ciz();
  });
  return { ciz, tik, git, acik, geri: () => { if (!acik()) return false; if (bolum !== 'ozet') git(); else location.hash = 'profil'; return true; } };
};
