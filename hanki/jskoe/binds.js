// Nappien vaihto: näppäin käännetään pelin omaksi napiksi ennen kuin kukaan muu ehtii lukea sen.
// Koko muu peli puhuu oletusnapeista (KeyW, Space...), joten vaihto tarvitsee tehdä vain täällä.
const mem = new Map(), store = { get(k, d) { if (mem.has(k)) return mem.get(k) ?? d; try { return JSON.parse(localStorage.getItem('hanki.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hanki.' + k, JSON.stringify(v)); mem.delete(k); } catch { mem.set(k, v); } } };
export const ACTIONS = [
  ['ride', ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ShiftLeft']], ['grabs', ['KeyQ', 'KeyE', 'KeyR', 'KeyC', 'KeyY', 'KeyZ']],
  ['acts', ['KeyK', 'KeyJ', 'KeyH', 'KeyG', 'KeyM', 'KeyT', 'KeyV', 'KeyF', 'KeyI']], ['view', ['KeyO', 'KeyU', 'KeyB', 'KeyL', 'KeyX', 'KeyN', 'KeyP']],
];
const ALL = ACTIONS.flatMap(a => a[1]), OFF = /^(Escape|Tab|Enter|NumpadEnter|Digit\d|Numpad\d|Arrow\w+|F\d+|Meta\w*|OSLeft|OSRight|ContextMenu|CapsLock|Unidentified|)$/;
const DEF = { KeyT: 'AltLeft' }; // oletusnäppäin, jos se ei ole pelin oma nappi
let map = {}, rev = {}, wait = null, lang = 'fi'; // map: oletusnappi -> [näppäin, nimi]
const index = () => { rev = {}; for (const a of ALL) rev[used(a)] = a; }, used = a => map[a]?.[0] || DEF[a] || a;
const NAMES = { Space: ['Välilyönti', 'Space'], ShiftLeft: ['Shift', 'Shift'], ShiftRight: ['Oikea Shift', 'Right Shift'], ControlLeft: ['Ctrl', 'Ctrl'], ControlRight: ['Oikea Ctrl', 'Right Ctrl'], AltLeft: ['Alt', 'Alt'], AltRight: ['Alt Gr', 'Alt Gr'], Backspace: ['Askelpalautin', 'Backspace'] };
export const setLang = l => { lang = l; };
const nameOf = (code, own) => NAMES[code]?.[lang === 'fi' ? 0 : 1] || own || code.replace(/^Key|^Numpad/, '');
export const label = a => nameOf(used(a), map[a]?.[1]);
export const changed = a => used(a) !== a; export const any = () => Object.keys(map).length > 0;
{ const m = store.get('napit', {}), seen = new Set(); if (m && typeof m === 'object') for (const a of ALL) { const v = m[a]; if (Array.isArray(v) && typeof v[0] === 'string' && !OFF.test(v[0])) map[a] = [v[0], String(v[1] || '').slice(0, 12)]; } for (const a of ALL) if (!map[a] && ALL.some(b => map[b]?.[0] === used(a))) { const f = [a, 'KeyT', 'Comma', 'Period', 'Minus'].find(k => !ALL.some(b => used(b) === k && (b !== a || k !== used(a)))); if (f) map[a] = [f, { Comma: ',', Period: '.', Minus: '-' }[f] || f.slice(3)]; } for (const a of ALL) { if (seen.has(used(a))) { map = {}; break; } seen.add(used(a)); } index(); }
// uusi näppäin toiminnolle: jos se on jo käytössä, toiminnot vaihtavat näppäimiä keskenään
export function bind(a, code, key) {
  if (OFF.test(code)) return false; const other = rev[code], old = map[a] || [used(a), '']; if (other === a) return true; const put = (k, v) => { if (v[0] === (DEF[k] || k)) delete map[k]; else map[k] = v; };
  if (other) put(other, old); put(a, [code, /^[^\s]$/u.test(key || '') ? key.toUpperCase() : '']); index(); store.set('napit', map); return other || true;
}
export function reset() { map = {}; index(); store.set('napit', map); }
// seuraava painallus tulee tähän; Esc peruu
export const listen = fn => { wait = fn; };
const isIn = t => t?.matches?.('input, textarea');
addEventListener('keydown', e => {
  if (wait) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const f = wait; wait = null; f(e.code === 'Escape' ? null : e); return; }
  if (e.altKey && /^Key/.test(e.code) && !isIn(e.target)) e.preventDefault(); if (tap(e)) return; if (altT) altT = e.code === 'Tab' ? 0 : altT; swap(e);
}, true);
addEventListener('keyup', e => { if (!tap(e)) swap(e); }, true); addEventListener('blur', () => { altT = 0; });
// Alt toimii vasta, kun se päästetään irti yksinään: Alt + Tab ei laukaise mitään
let altT = 0;
function tap(e) {
  if (!/^Alt/.test(e.code) || !rev[e.code] || isIn(e.target)) return false; e.preventDefault(); e.stopImmediatePropagation();
  if (e.type === 'keydown') { if (!e.repeat) altT = performance.now(); return true; }
  const ok = altT && performance.now() - altT < 700; altT = 0; if (ok) for (const t of ['keydown', 'keyup']) { const k = new KeyboardEvent(t, { code: rev[e.code], bubbles: true, cancelable: true }); k.own = true; (e.target || document.body).dispatchEvent(k); } return true;
}
function swap(e) {
  if (isIn(e.target) || e.own) return; const c = e.code, a = rev[c] || (c === 'ShiftRight' && !changed('ShiftLeft') ? c : ALL.includes(c) || c === 'ShiftRight' ? 'None' : c); if (a === c) return;
  if (c === 'Space' || /^(Alt|Control)/.test(c)) e.preventDefault(); Object.defineProperty(e, 'code', { value: a });
}
// tekstien napit: yksittäinen kirjain, välilyönti ja shift vaihtuvat omiin
const TOK = { 'Välilyönti': 'Space', 'välilyönti': 'Space', Space: 'Space', Shift: 'ShiftLeft' };
export const word = w => { const a = TOK[w] || (/^[A-Z]$/.test(w) ? 'Key' + w : null); return a && ALL.includes(a) && changed(a) ? '\u2060' + label(a) : w; };   // näkymätön merkki estää saman napin vaihtumisen kahdesti
export const keyText = s => typeof s !== 'string' ? s : s.replace(/(?<![\p{L}\d'\u2060])(Välilyönti|välilyönti|Space|Shift|[A-Z])(?![\p{L}\d'’])/gu, (m, w, i) => w === 'A' && /^ (?!and |ja |S |D )\p{Ll}/u.test(s.slice(i + 1)) ? m : word(w));
