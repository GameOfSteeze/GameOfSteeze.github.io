// Kolme tallennuspaikkaa. Vaihto tehdään sivun latautuessa ennen kuin mikään muu lukee tallennusta, jotta vanha peli ei ehdi kirjoittaa uuden päälle.
const P = 'hanki.', YHT = new Set(['napit', 'tier', 'gpu', 'mitta', 'virhe', 'karsittu', 'liteTip', 'paikka', 'vaihto', 'koe', 'vinkit']), ASET = ['gfx', 'vol', 'lang', 'names', 'xray', 'ff', 'q', 'tips'];
export const N = 3;
const rd = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, wr = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const keys = () => Object.keys(localStorage).filter(k => k.startsWith(P) && !YHT.has(k.slice(P.length)));
export const nyt = () => { const n = rd(P + 'paikka'); return n >= 0 && n < N ? n | 0 : 0; };
const dump = () => Object.fromEntries(keys().map(k => [k.slice(P.length), localStorage.getItem(k)]));
function swap(to) {
  const from = nyt(), cur = dump(), next = rd('hanki_t' + to) || {}, o = JSON.parse(cur.opt || '{}') || {}, n = JSON.parse(next.opt || '{}') || {}; if (from === to) return;
  localStorage.setItem('hanki_t' + from, JSON.stringify(cur));      // ensin varmuuskopio: jos tila loppuu, mitään ei katoa
  for (const k of keys()) localStorage.removeItem(k); for (const k in next) localStorage.setItem(P + k, next[k]);
  for (const k of ASET) if (k in o) n[k] = o[k]; wr(P + 'opt', n); wr(P + 'paikka', to);
}
try { const v = rd(P + 'vaihto'); if (v !== null) { localStorage.removeItem(P + 'vaihto'); if (v >= 0 && v < N) swap(v | 0); } } catch { /* yksityinen ikkuna: yksi tallennus riittää */ }
export function vaihda(i) { try { wr(P + 'vaihto', i); } catch { return; } location.reload(); }
export function tyhjenna(i) { if (i !== nyt()) localStorage.removeItem('hanki_t' + i); }
// lista valikkoon: tyhjä = uusi peli
export function lista() { const c = nyt(); return Array.from({ length: N }, (_, i) => { const s = i === c ? dump() : rd('hanki_t' + i), g = (k, d) => { try { return JSON.parse(s[k]) ?? d; } catch { return d; } }; return s && Object.keys(s).length > 1 ? { i, on: i === c, sil: g('sil', 0) | 0, cash: +g('cash', 0) || 0 } : { i, on: i === c, tyhja: i !== c, sil: 0, cash: 0 }; }); }
