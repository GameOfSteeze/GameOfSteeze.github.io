// Asetusten salakoodi ja huijaukset. Koodia ei lue täällä selväkielisenä, vain sen tiiviste.
const HASH = '66123d3b2ea4eacc7838e238790b0d17fec8a6662f7b220ea661f0620a63e062', TOP = 999999999;
const TX = {
  fi: { code: 'Salakoodi', open: 'Avaa', bad: 'Väärä koodi', ok: 'Huijaukset auki', h: 'Huijaukset', eur: 'Rahaa (€)', add: 'Lisää', set: 'Aseta', have: 'Sinulla on', hp: 'Kuolematon', maps: 'Kaikki mapit', guns: 'Aseet', gunb: 'Kaikki aseet täysillä', gunk: 'Kaikki aseet, ammukset ja liivi saatu', hide: 'Lukitse huijaukset', on: 'Päällä', off: 'Pois', num: 'Kirjoita summa numeroina' },
  en: { code: 'Secret code', open: 'Unlock', bad: 'Wrong code', ok: 'Cheats unlocked', h: 'Cheats', eur: 'Money (€)', add: 'Add', set: 'Set', have: 'You have', hp: 'Immortal', maps: 'All maps', guns: 'Weapons', gunb: 'All weapons, maxed', gunk: 'All weapons, ammo and vest unlocked', hide: 'Lock cheats', on: 'On', off: 'Off', num: 'Type the amount in digits' },
};
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export class Cheat {
  // o: { store, opt, cash(), pay(n), arm(), toast(s), changed() }
  constructor(o) { this.o = o; this.s = o.store.get('huijaus', null) || {}; }
  get immortal() { return !!(this.s.on && this.s.hp); }
  get maps() { return !!(this.s.on && this.s.maps); }
  save() { this.o.store.set('huijaus', this.s); this.o.changed(); }
  async check(v) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('loojis:' + v.trim().toUpperCase())); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') === HASH; }
  field(label, max, num) { const w = el('label', 'fld'), i = el('input'); i.maxLength = max; i.autocomplete = 'off'; i.spellcheck = false; if (num) i.inputMode = 'numeric'; w.append(el('span', '', label), i); return [w, i]; }
  // asetussivun loppuun; draw piirtää sivun uudestaan
  panel(draw) {
    const T = TX[this.o.opt.lang] || TX.fi, o = this.o, s = this.s, box = el('div', 'cheat'), row = el('div', 'codef'), btn = (t, f) => { const b = el('button', 'alt', t); b.type = 'button'; b.onclick = f; return b; };
    if (!s.on) { const [w, i] = this.field(T.code, 24), go = async () => { if (!i.value.trim()) return i.focus(); if (await this.check(i.value)) { this.s = { ...this.s, on: true }; this.save(); o.toast(T.ok); draw(); } else { i.value = ''; o.toast(T.bad); i.focus(); } }; i.onkeydown = e => { if (e.key === 'Enter') go(); }; row.append(w, btn(T.open, go)); box.append(row); return box; }
    const seg = (label, k) => { const w = el('div', 'set'), g = el('div', 'seg'); for (const v of [true, false]) { const b = el('button', !!s[k] === v ? 'on' : '', v ? T.on : T.off); b.setAttribute('aria-pressed', !!s[k] === v); b.onclick = () => { s[k] = v; this.save(); draw(); }; g.append(b); } w.append(el('span', 'lb', label), g); return w; };
    const [w, i] = this.field(T.eur, 15, true), have = el('p', 'mini'), show = () => { have.textContent = `${T.have} ${o.cash().toLocaleString('fi')} €`; }, put = set => { const t = i.value.replace(/[\s.,€]/g, ''); if (!/^\d+$/.test(t)) { o.toast(T.num); return i.focus(); } const n = Math.min(TOP, +t), now = o.cash(); o.pay(Math.min(TOP, set ? n : now + n) - now); show(); };
    i.placeholder = '100 000'; i.oninput = () => { const t = i.value.replace(/\D/g, '').slice(0, 9); i.value = t ? (+t).toLocaleString('fi') : ''; }; i.onkeydown = e => { if (e.key === 'Enter') put(false); }; show(); row.append(w, btn(T.add, () => put(false)), btn(T.set, () => put(true)));
    const g = el('div', 'set'); g.append(el('span', 'lb', T.guns), btn(T.gunb, () => { o.arm(); o.toast(T.gunk); }));
    box.append(el('h2', '', T.h), row, have, seg(T.hp, 'hp'), seg(T.maps, 'maps'), g, btn(T.hide, () => { this.s = {}; this.save(); draw(); })); return box;
  }
}
