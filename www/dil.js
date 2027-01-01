// Dil: uygulama Türkçe yazılır. İngilizce ve Arapça seçilince ekrandaki yazılar sözlükten (dil/en.js, dil/ar.js) çevrilir.
// Sözlükte olmayan yazı (yer adı, adres, üyelerin yazdıkları) olduğu gibi kalır. # işareti sayı demektir.
window.DIL = (() => {
  let lg = ''; try { lg = JSON.parse(localStorage.getItem('biz-dil')) || ''; } catch { }
  if (!/^(en|ar)$/.test(lg)) lg = '';
  const H = document.documentElement, NUM = /\d+(?:[.,:]\d+)*/g, HARF = /[A-Za-zÇĞİÖŞÜçğıöşü]/;
  H.lang = lg || 'tr'; if (lg === 'ar') H.dir = 'rtl'; if (lg) H.classList.add('d-' + lg);
  const set = k => { try { localStorage.setItem('biz-dil', JSON.stringify(k)); } catch { } location.reload(); };
  const LC = { en: 'en-GB', ar: 'ar-AE-u-nu-latn' }[lg] || 'tr-TR';
  if (!lg) return { lg, LC, t: s => s, set };
  document.write(`<script src="dil/${lg}.js"><\/script>`);
  const V = lg === 'ar' ? '، ' : ', ', memo = new Map();
  // 103.000 -> 103,000 ve 14,12 -> 14.12
  const say = s => s.replace(/(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d+)(,\d+)?(?![\d]|[.,]\d)/g, (m, a, b) => a.replace(/\./g, ',') + (b ? '.' + b.slice(1) : ''));
  let JK; const joker = s => { JK ??= Object.keys(window.SOZ || {}).filter(k => k.includes('*')).map(k => [new RegExp('^' + k.replace(/[.?+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '(.+?)').replace(/#/g, '(\\d+(?:[.,:]\\d+)*)') + '$'), window.SOZ[k], k.match(/[#*]/g)]);
    for (const [r, o, tp] of JK) { const m = s.match(r); if (!m) continue; const sa = [], ad = []; m.slice(1).forEach((x, z) => (tp[z] === '#' ? sa : ad).push(x)); let i = 0, q = 0; return o.replace(/[#*]/g, c => c === '#' ? sa[i++] ?? '' : t(ad[q++] ?? '')); } return null; };
  const one = s => { const D = window.SOZ || {}; if (Object.hasOwn(D, s)) return D[s];
    const n = s.match(NUM); if (!n) return null; const k = s.replace(NUM, '#'); if (Object.hasOwn(D, k)) { let i = 0; return D[k].replace(/#/g, () => n[i++] ?? ''); }
    const m = s.match(/^(.+?)( \(?\d+\)?)$/); if (m) { const a = one(m[1]); if (a) return a + m[2]; } return null; };
  const list = s => { const p = s.split(', '); if (p.length < 2) return null; let i = 0, hit = 0; const o = [];
    while (i < p.length) { let k = p.length, r = null; for (; k > i; k--) { r = one(p.slice(i, k).join(', ')); if (r) break; } if (r) { o.push(r); hit = 1; i = k; } else o.push(p[i++]); } return hit ? o.join(V) : null; };
  const core = s => { let r = one(s) ?? joker(s); if (r !== null) return r;
    let m = s.match(/^(.+?): (.+)$/s); if (m) { const a = one(m[1]), b = core(m[2]); if (a || b) return (a || m[1]) + ': ' + (b || m[2]); }
    if (/[.?!] /.test(s)) { const p = s.split(/(?<=[.?!]) /), q = p.map(x => core(x)); if (q.some(x => x !== null)) return q.map((x, i) => x ?? p[i]).join(' '); }
    r = list(s); if (r) return r; m = s.match(/^(.+)([.,:])$/s); if (m) { r = one(m[1]); if (r) return r + (m[2] === ',' ? V.trim() : m[2]); }
    return null; };
  function t(s) { return tt(s); }
  const tt = s => { s = String(s ?? ''); if (!HARF.test(s)) return say(s); if (memo.has(s)) return memo.get(s);
    const [, a, b, c] = s.match(/^(\s*)([\s\S]*?)(\s*)$/), r = core(b.replace(/\s+/g, ' ')), o = say(r === null ? s : a + r + c); if (memo.size > 6000) memo.clear(); memo.set(s, o); return o; };
  const AT = ['placeholder', 'aria-label', 'alt', 'title'], son = new WeakMap(), NO = '.tx,.msg,.ar,script,style,textarea,[data-cevirme]';
  const yazi = n => { if (son.get(n) === n.data || n.parentElement?.closest(NO)) return; const r = t(n.data); if (r !== n.data) { son.set(n, r); n.data = r; } };
  const sonA = new WeakMap(), nit = (n, a) => { const v = n.getAttribute(a), o = sonA.get(n) || {}; if (!v || o[a] === v) return; const r = t(v); if (r !== v) { o[a] = r; sonA.set(n, o); n.setAttribute(a, r); } };
  const gez = n => { if (n.nodeType === 3) return yazi(n); if (n.nodeType !== 1) return; const w = document.createTreeWalker(n, 5); let x = n; do { if (x.nodeType === 3) yazi(x); else for (const a of AT) if (x.hasAttribute(a)) nit(x, a); } while (x = w.nextNode()); };
  new MutationObserver(l => { for (const m of l) if (m.type === 'childList') m.addedNodes.forEach(gez); else if (m.type === 'characterData') yazi(m.target); else nit(m.target, m.attributeName); })
    .observe(H, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: AT });
  document.addEventListener('DOMContentLoaded', () => gez(document.body));
  return { lg, LC, t, set };
})();
