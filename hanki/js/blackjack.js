// Ravintolan blackjack: viisi paikkaa, jakaja, botteina ravintolan vieraat ja kaverit moninpelistä. Vain pelin rahaa.
// Ensimmäinen pöytään tullut pyörittää peliä omalla koneellaan ja lähettää tilanteen muille.
import * as THREE from 'three';
import { std } from './shared.js';
import { mergeGeo, cyl } from './props.js';
import { clamp, smooth } from './util.js';
import { keyText } from './binds.js';
import { isFem } from './avatar.js';
import { cleanName } from './net.js';
import { stakes } from './roulette.js';
import { MAP } from './world.js';

export const BJ = { x: -4.55, z: -.35, w: 2.3, d: 1.25 };
const TOP = .84, N = 5, CW = .124, CH = .174, SX = [-.84, -.45, 0, .45, .84], SZ = [-.02, .17, .24, .17, -.02], RY = [-.3, -.15, 0, .15, .3], PX = [-1.36, -.78, 0, .78, 1.36], PZ = [.42, .84, 1.0, .84, .42];
const T0 = {
  fi: { bet: 'Panos', deal: 'Pelaa', hit: 'Kortti', stand: 'Jää', dbl: 'Tuplaa', split: 'Jaa pari', close: 'Lopeta', bot: '+ Botti', all: 'kaikki', me: 'Sinä', join: 'Mennään pöytään…', place: 'Valitse panos ja pelaa', wait: 'Odotetaan muita', wait2: 'Kierros on kesken, pääset seuraavaan', turn: 'Sinun vuorosi', other: 'Vuorossa', dealer: 'Jakaja', dealT: 'Jaetaan kortteja', won: 'Voitit', lost: 'Hävisit', push: 'Tasapeli, panos takaisin', bust: 'YLI', nat: 'BLACKJACK', w: 'VOITTO', l: 'HÄVIÖ', p: 'TASAN', full: 'Pöytä on täynnä', out: 'Rahat eivät riitä', rule: 'Lähimmäs 21:tä. Blackjack maksaa 3:2, jakaja jää 17:ään.', secs: 's', gone: 'Pöydän vetäjä lähti, panos takaisin', how: 'A ja D: panos    Välilyönti: pelaa    E: lopeta', how2: 'Välilyönti: kortti    S: jää    D: tuplaa    A: jaa pari' },
  en: { bet: 'Bet', deal: 'Play', hit: 'Hit', stand: 'Stand', dbl: 'Double', split: 'Split', close: 'Leave', bot: '+ Bot', all: 'all in', me: 'You', join: 'Joining the table…', place: 'Choose a bet and play', wait: 'Waiting for the others', wait2: 'Round in progress, you are in the next one', turn: 'Your turn', other: 'Playing', dealer: 'Dealer', dealT: 'Dealing', won: 'You won', lost: 'You lost', push: 'Push, your bet is back', bust: 'BUST', nat: 'BLACKJACK', w: 'WIN', l: 'LOSS', p: 'PUSH', full: 'The table is full', out: 'Not enough money', rule: 'Get close to 21. Blackjack pays 3:2, dealer stands on 17.', secs: 's', gone: 'The table host left, your bet is back', how: 'A and D: bet    Space: play    E: leave', how2: 'Space: hit    S: stand    D: double    A: split' },
};
const MEN = ['Sami', 'Kalle', 'Joonas', 'Timo', 'Ville', 'Arttu'], WOM = ['Veera', 'Aino', 'Sanni', 'Iida', 'Noora', 'Emmi'], eur = n => n.toLocaleString('fi') + '\u00a0€';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

// --- Säännöt. Kortti on 0–51: arvo c % 13 (0 = ässä), maa c / 13 ---
export const val = c => { const r = c % 13; return r === 0 ? 11 : r > 8 ? 10 : r + 1; };
export function total(h) { let s = 0, a = 0; for (const c of h) { if (c < 0) continue; s += val(c); if (c % 13 === 0) a++; } while (s > 21 && a) { s -= 10; a--; } return { s, soft: a > 0 }; }
const nat = h => h.c.length === 2 && !h.sp && total(h.c).s === 21;
// palautus panokselle: 0 häviö, 1 tasan, 2 voitto, 2,5 blackjack
export function pays(h, D) { const p = total(h.c).s, d = total(D).s, dn = D.length === 2 && d === 21; if (p > 21) return 0; if (nat(h)) return dn ? 1 : 2.5; if (dn) return 0; return d > 21 || p > d ? 2 : p === d ? 1 : 0; }
// perusstrategia boteille
export function advise(h, up, one) {
  const { s, soft } = total(h.c), d = val(up); if (h.c.length === 2 && one && h.c[0] % 13 === h.c[1] % 13 && [0, 7].includes(h.c[0] % 13)) return 'split';
  if (soft) return s > 18 || (s === 18 && d < 9) ? 'stand' : 'hit'; if (s > 16) return 'stand'; if (s > 12) return d < 7 ? 'stand' : 'hit'; if (s === 12) return d > 3 && d < 7 ? 'stand' : 'hit'; if (h.c.length === 2 && (s === 11 || (s === 10 && d < 10))) return 'dbl'; return 'hit';
}
const fresh = () => ({ id: Math.floor(Math.random() * 1e9), r: 0, ph: 'bet', t: 0, tn: null, D: [], S: Array(N).fill(null) });
const shoe = () => { const a = [...Array(312)].map((_, i) => i % 52); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class Blackjack {
  constructor(fun) { this.f = fun; this.s = fresh(); this.host = true; this.my = -1; this.stake = 50; this.paid = 0; this.key = ''; this.cards = new Map(); this.peers = new Map(); this.bots = new Map(); this.w = 0; this.shoe = []; this.at = false; this.seen = -1e9; this.msg = ''; }
  get T() { return T0[this.f.W.opt.lang === 'fi' ? 'fi' : 'en']; }
  get R() { return this.f.r; }
  get mine() { return this.my >= 0 ? this.s.S[this.my] : null; }
  humans() { return this.s.S.filter(p => p && p.g == null); }
  // --- Pöytä ---
  build({ mesh, plain, wall, S }) {
    const { x, z } = BJ, half = r => { const s = new THREE.Shape(); s.moveTo(-1.15 - r, .5 + r); s.lineTo(1.15 + r, .5 + r); s.absellipse(0, .5, 1.15 + r, 1.15 + r, 0, -Math.PI, true); return s; };
    const oak = std({ color: '#4a2412', roughness: .4 }, { key: 'rou-oak', fColor: '{ float g = texture2D(uNoise, vec2(vWP.x * 5. + vWP.y * 3., vWP.z * .5)).r; diffuseColor.rgb *= .6 + .7 * g; }' }), put = (g, m, y) => { const o = mesh(g, m); o.position.set(x, y, z); return o; };
    put(new THREE.ExtrudeGeometry(half(.02), { depth: .09, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 3, curveSegments: 40 }).rotateX(-Math.PI / 2), oak, TOP - .125);
    { const s = half(.05); s.holes.push(half(-.05)); put(new THREE.ExtrudeGeometry(s, { depth: .025, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 5, curveSegments: 40 }).rotateX(-Math.PI / 2), plain('#2a0c0f', .45), TOP - .012); }
    put(mergeGeo([-.62, .62].map(q => new THREE.LatheGeometry([[.26, 0], [.26, .04], [.1, .09], [.07, .2], [.12, .34], [.08, .5], [.2, .7], [.2, .73]].map(p => new THREE.Vector2(...p)), 24).translate(q, 0, .02))), oak, 0);
    // verka, jossa säännöt ja paikat
    const W = 1536, H = 836, c = document.createElement('canvas'), u = v => W / 2 + v * W / 2.3, v = q => (q + .5) * W / 2.3; c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#0d4d33'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e4d6ab'; g.fillStyle = '#e4d6ab'; g.lineWidth = 5; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < N; i++) { g.save(); g.translate(u(SX[i]), v(SZ[i])); g.rotate(-RY[i]); const a = CW * 1.12 * W / 2.3, b = CH * 1.1 * W / 2.3; g.beginPath(); g.roundRect(-a / 2, -b / 2, a, b, 10); g.stroke(); g.restore(); g.beginPath(); g.arc(u(SX[i] + Math.sin(RY[i]) * .145), v(SZ[i] + .145 * Math.cos(RY[i])), 32, 0, 7); g.stroke(); }
    const arc = (t, r, y, px) => { g.font = `700 ${px}px "Archivo Narrow", sans-serif`; const w = g.measureText(t).width; let a = w / r / 2; for (const ch of t) { const q = g.measureText(ch).width / r; a -= q / 2; g.save(); g.translate(u(0) + Math.sin(-a) * r, y + Math.cos(-a) * r); g.rotate(a); g.fillText(ch, 0, 0); g.restore(); a -= q / 2; } };
    arc('BLACKJACK MAKSAA 3:2', 1500, v(-.06) - 1500, 50); arc('JAKAJA JÄÄ 17:ÄÄN', 1500, v(-.005) - 1500, 28); g.font = '400 44px "Archivo Black", Impact, sans-serif'; g.fillStyle = '#c80d15'; g.fillText('LOOJIS', u(-.86), v(-.33));
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const fg = new THREE.ShapeGeometry(half(-.05), 48), P = fg.attributes.position, U = fg.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / 2.3 + .5, 1 - (.5 - P.getY(i)) * (W / 2.3) / H); fg.rotateX(-Math.PI / 2); const felt = put(fg, std({ map: tx, emissiveMap: tx, emissive: '#fff', emissiveIntensity: .22, roughness: 1 }, { key: 'bj-felt', fColor: 'diffuseColor.rgb *= .82 + .3 * texture2D(uNoise, vWP.xz * 9.).r;' }), TOP + .004); felt.receiveShadow = true;
    // kenkä, josta kortit tulevat, ja poistopino
    const dk = plain('#121316', .3), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(.3, 0); sh.lineTo(.3, .15); sh.lineTo(.06, .06); sh.lineTo(0, .03); const so = put(new THREE.ExtrudeGeometry(sh, { depth: .15, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }).translate(0, 0, -.075), dk, TOP + .01); so.position.x += .68; so.position.z -= .33; so.rotation.y = .5;
    this.atlas(); this.grp = new THREE.Group(); S.add(this.grp); this.cards.clear(); this.key3 = '';
    const cg = new THREE.CylinderGeometry(.032, .032, .009, 24), cm = ['#e8e4d8', '#c80d15', '#1c5fa8', '#1f8a4a', '#1a1a1c'].map(k => plain(k, .5)); this.chips = SX.map((_, i) => { const L = []; for (let k = 0; k < 6; k++) { const o = new THREE.Mesh(cg, cm[Math.min(4, k)]); o.castShadow = true; o.visible = false; o.position.set(x + SX[i] + Math.sin(RY[i]) * .145 + (k % 2 ? .002 : -.002), TOP + .012 + k * .01, z + SZ[i] + Math.cos(RY[i]) * .145); this.grp.add(o); L.push(o); } return L; });
    wall(x, z + .02, 2.2, 1.05);
  }
  // kaikki kortit yhdessä kuvassa: 13 saraketta, neljä maata ja kortin selkä
  atlas() {
    const w = 150, h = 210, c = document.createElement('canvas'); c.width = w * 13; c.height = h * 5; const g = c.getContext('2d'), rk = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const suit = (s, x, y, k) => { g.save(); g.translate(x, y); g.scale(k, k); g.beginPath(); if (s === 1) { g.moveTo(0, 42); g.bezierCurveTo(-60, -4, -34, -46, 0, -18); g.bezierCurveTo(34, -46, 60, -4, 0, 42); } else if (s === 2) { g.moveTo(0, -46); g.lineTo(34, 0); g.lineTo(0, 46); g.lineTo(-34, 0); } else if (s === 0) { g.moveTo(0, -46); g.bezierCurveTo(60, 0, 34, 40, 5, 16); g.lineTo(14, 46); g.lineTo(-14, 46); g.lineTo(-5, 16); g.bezierCurveTo(-34, 40, -60, 0, 0, -46); } else { g.arc(0, -22, 20, 0, 7); g.closePath(); g.moveTo(42, 10); g.arc(22, 10, 20, 0, 7); g.closePath(); g.moveTo(-2, 10); g.arc(-22, 10, 20, 0, 7); g.closePath(); g.moveTo(-6, -4); g.lineTo(6, -4); g.lineTo(14, 46); g.lineTo(-14, 46); } g.fill(); g.restore(); };
    for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) { const x = r * w, y = s * h, red = s === 1 || s === 2; g.fillStyle = '#fbf8f0'; g.fillRect(x, y, w, h); g.strokeStyle = '#00000040'; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); g.fillStyle = red ? '#c1121c' : '#15161a'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `400 ${r === 9 ? 62 : 74}px "Archivo Black", Impact, sans-serif`; g.fillText(rk[r], x + 9, y + 46, 88); suit(s, x + 118, y + 42, .5);
      if (r > 9) { g.save(); g.globalAlpha = .13; g.fillRect(x + 26, y + 88, w - 52, h - 106); g.restore(); g.textAlign = 'center'; g.font = '400 100px "Archivo Black", Impact, sans-serif'; g.fillText(rk[r], x + 75, y + 144); } else suit(s, x + 75, y + 142, r ? .98 : 1.25); }
    g.fillStyle = '#a30d14'; g.fillRect(0, h * 4, w, h); g.strokeStyle = '#f6f1e2'; g.lineWidth = 7; g.strokeRect(9, h * 4 + 9, w - 18, h - 18); g.lineWidth = 3; g.save(); g.beginPath(); g.rect(14, h * 4 + 14, w - 28, h - 28); g.clip(); g.strokeStyle = '#ffffff50'; for (let i = -h; i < w; i += 18) { g.beginPath(); g.moveTo(i, h * 4); g.lineTo(i + h, h * 5); g.moveTo(i + h, h * 4); g.lineTo(i, h * 5); g.stroke(); } g.restore(); g.fillStyle = '#a30d14'; g.fillRect(16, h * 4 + 84, w - 32, 42); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '400 30px "Archivo Black", Impact, sans-serif'; g.fillText('LOOJIS', 75, h * 4 + 107);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.cm = std({ map: t, emissiveMap: t, emissive: '#fff', emissiveIntensity: .42, roughness: .55 }, { key: 'rmap2' }); this.geo = {};
  }
  cardG(k) { // etupuoli ylöspäin, selkä alaspäin
    return this.geo[k] ||= (() => { const f = (col, row, up) => { const p = new THREE.PlaneGeometry(CW, CH), U = p.attributes.uv; for (let i = 0; i < 4; i++) U.setXY(i, (col + .012 + U.getX(i) * .976) / 13, 1 - (row + 1 - .01 - U.getY(i) * .98) / 5); return p.rotateX(up ? -Math.PI / 2 : Math.PI / 2).translate(0, up ? .0012 : -.0012, 0); }; return mergeGeo([k < 0 ? f(0, 4, true) : f(k % 13, k / 13 | 0, true), f(0, 4, false)]); })();
  }
  // --- Kortit pöydälle: uusi kortti lentää kengästä paikalleen ---
  lay() {
    const s = this.s, want = new Map(), B = BJ; s.D.forEach((c, i) => want.set('D' + i, [c, B.x - .07 * (s.D.length - 2) / 2 - .065 + i * (CW + .012), B.z - .26, 0, i]));
    s.S.forEach((p, i) => p?.h?.forEach((h, j) => { const n = p.h.length, dx = n > 1 ? (j - .5) * .19 : 0, step = n > 1 ? .03 : Math.min(.054, .16 / h.c.length); h.c.forEach((c, k) => { const a = (k - (h.c.length - 1) / 2) * step + dx, b = -k * .022, C = Math.cos(RY[i]), Q = Math.sin(RY[i]); want.set(`${i}.${j}.${k}`, [c, B.x + SX[i] + a * C + b * Q, B.z + SZ[i] - a * Q + b * C, RY[i], k + j * 6]); }); }));
    for (const [k, o] of this.cards) if (!want.has(k) || o.r !== s.r) { this.grp.remove(o.m); this.cards.delete(k); }
    for (const [k, [c, x, z, ry, n]] of want) { let o = this.cards.get(k); if (!o) { const m = new THREE.Mesh(this.cardG(c), this.cm); m.castShadow = true; m.receiveShadow = true; m.position.set(B.x + .76, TOP + .07, B.z - .3); this.grp.add(m); o = { m, c, t: 0, x0: m.position.x, z0: m.position.z, r: s.r }; this.cards.set(k, o); this.f.snd.sfx('swish', .22, 1.7) || this.f.snd.tick(); } else if (o.c !== c) { o.c = c; o.flip = 1; } else if (o.x !== x || o.z !== z) { o.x0 = o.m.position.x; o.z0 = o.m.position.z; o.t = Math.min(o.t, .5); } Object.assign(o, { x, z, ry, y: TOP + .008 + n * .0028 }); }
    s.S.forEach((p, i) => { const v = p ? (p.h?.length && s.ph !== 'bet' ? p.h.reduce((a, h) => a + h.b, 0) : p.v || 0) : 0, n = v ? clamp(Math.ceil(Math.log10(v) * 1.4), 1, 6) : 0; this.chips[i].forEach((o, k) => { o.visible = k < n; }); });
  }
  // --- Isännän pyörittämä peli ---
  start() { const s = this.s; s.r++; s.ph = 'deal'; s.D = []; s.tn = null; s.t = 0; if (this.shoe.length < 80) this.shoe = shoe(); for (const p of s.S) if (p) { if (p.g != null) p.v = 10 * (1 + Math.floor(Math.random() * 20)); p.h = p.v ? [{ c: [], b: p.v }] : []; } const L = s.S.map((p, i) => p?.h.length ? i : -1).filter(i => i >= 0); this.q = [...L, 'D', ...L, 'D']; this.w = .15; this.sync(); }
  next() { const s = this.s; let [i, j] = s.tn || [0, -1]; for (j++; i < N; i++, j = 0) for (; j < (s.S[i]?.h?.length || 0); j++) { s.tn = [i, j]; s.t = 20; this.w = .55; return true; } s.tn = null; s.ph = 'dealer'; this.w = .6; return false; }
  hostStep(dt) {
    const s = this.s, H = this.humans(), many = H.length > 1; if (s.t > 0 && many) s.t -= dt; if ((this.w -= dt) > 0) return; this.w = 0;
    if (s.ph === 'bet') { const rdy = H.filter(p => p.v > 0).length; if (rdy && (rdy === H.length || s.t <= 0)) this.start(); }
    else if (s.ph === 'deal') { const q = this.q.shift(); if (q == null) { const d = total([this.hole ?? 0, s.D[0]]).s; if (d === 21) { s.ph = 'dealer'; this.w = .7; } else { s.ph = 'play'; this.next(); } this.sync(); return; } const c = this.shoe.pop(); if (q === 'D') { if (s.D.length) { this.hole = c; s.D.push(-1); } else s.D.push(c); } else s.S[q]?.h[0]?.c.push(c); this.w = .34; this.reach(); this.sync(); }
    else if (s.ph === 'play') {
      const [i, j] = s.tn, p = s.S[i], h = p?.h?.[j]; if (!h) { this.next(); this.sync(); return; } if (h.c.length < 2) { h.c.push(this.shoe.pop()); this.w = .5; this.reach(); this.sync(); return; }
      if (h.end || total(h.c).s >= 21) { this.next(); this.sync(); return; } if (p.g != null) { if (!p.think) { p.think = 1; this.w = .5 + Math.random() * .6; return; } p.think = 0; this.act(i, advise(h, s.D[0], p.h.length < 2)); } else if (many && s.t <= 0) this.act(i, 'stand');
    } else if (s.ph === 'dealer') {
      if (s.D[1] < 0) { s.D[1] = this.hole; this.hole = null; this.w = .8; this.reach(); this.sync(); return; } const live = s.S.some(p => p?.h?.some(h => total(h.c).s < 22 && !nat(h)));
      if (live && total(s.D).s < 17) { s.D.push(this.shoe.pop()); this.w = .75; this.reach(); } else { s.ph = 'end'; s.t = many ? 5 : 0; this.w = .3; } this.sync();
    } else if (s.ph === 'end' && many && s.t <= 0) this.clear();
  }
  clear() { const s = this.s; s.ph = 'bet'; s.t = 0; s.D = []; s.tn = null; for (const p of s.S) if (p) { p.v = 0; p.h = []; } this.sync(); }
  act(i, a, v) {
    const s = this.s, p = s.S[i]; if (!p) return;
    if (a === 'bet') { v = Math.floor(clamp(+v || 0, 5, 1e9)); if (s.ph === 'end' && this.humans().length < 2) this.clear(); if (s.ph !== 'bet' || p.v) return; p.v = v; if (!(s.t > 0)) s.t = 12; this.sync(); return; }
    if (s.ph !== 'play' || !s.tn || s.tn[0] !== i) return; const h = p.h[s.tn[1]]; if (!h || h.end || h.c.length < 2 || total(h.c).s > 20) return; const two = h.c.length === 2;
    if (a === 'hit') h.c.push(this.shoe.pop()); else if (a === 'stand') h.end = 1; else if (a === 'dbl' && two) { h.b *= 2; h.c.push(this.shoe.pop()); h.end = 1; } else if (a === 'split' && two && p.h.length < 2 && val(h.c[0]) === val(h.c[1])) p.h.splice(s.tn[1], 1, { c: [h.c[0]], b: h.b, sp: 1 }, { c: [h.c[1]], b: h.b, sp: 1 }); else return;
    s.t = 20; this.w = .5; if (a !== 'stand') this.reach(); if (p.g != null) this.tap(p.g); this.sync();
  }
  // paikat: vapaa paikka tulijalle, tarvittaessa botin tilalle
  seat(p, want = 2) { const s = this.s, o = [want, 2, 1, 3, 0, 4]; let i = o.find(k => s.S[k] === null); if (i == null) { i = o.find(k => s.S[k]?.g != null && !(s.S[k].h?.length && s.ph !== 'end' && s.ph !== 'bet')); if (i == null) return -1; } s.S[i] = p; return i; }
  bot(i) { const s = this.s, p = s.S[i], mid = s.ph !== 'bet' && s.ph !== 'end'; if (p) { if (p.g == null || (mid && p.h?.length)) return; s.S[i] = null; } else { const R = this.R, used = new Set(s.S.map(p => p?.g)), ok = R.guests.filter(g => g !== R.croupier && g !== R.croup2 && g !== this.f.kup.d && g !== this.f.sha.d && !g.dead && !g.away && !g.hide && !(g.mad > 0) && !used.has(g.i)); if (!ok.length) return; const free = ok.filter(g => !this.f.W.gigs?.giver(g)), L = free.length ? free : ok, g = L[Math.floor(Math.random() * L.length)]; s.S[i] = { n: (isFem(g.i) ? WOM : MEN)[g.i % 6], g: g.i, v: 0, h: [] }; } this.sync(); }
  sync() { this.dirty = true; this.sendT = 0; }
  // --- Verkko ---
  view1(y) { const s = this.s; return { id: s.id, r: s.r, ph: s.ph, t: Math.round(s.t * 10) / 10, tn: s.tn, D: s.D, y, S: s.S.map(p => p && { n: p.n, v: p.v, h: p.h, ...(p.g != null && { g: p.g }), ...(p.me && { hs: 1 }) }) }; }
  cast(dt) { const N0 = this.f.W.net; if (!N0?.on || (this.sendT = (this.sendT || 0) - dt) > 0) return; this.sendT = 1; for (const p of N0.peers.values()) { if (p.map !== MAP.id || !(p.flags & 8)) continue; N0.table({ s: this.view1(this.s.S.findIndex(q => q?.u === p.id)) }, p.id); } }
  recv(p, m) {
    if (!m || typeof m !== 'object' || !this.R.on || p.map !== MAP.id) return;
    if (m.s) { const q = this.check(m.s); if (!q) return; if (this.at && this.host) { if (q.id >= this.s.id && this.humans().length) return; this.drop(); } if (!this.host && this.from !== p.id && performance.now() - this.seen < 2500) return; this.host = false; this.from = p.id; this.seen = performance.now(); q.S.forEach((a, i) => { if (a) { if (i === m.s.y) a.me = 1; else if (m.s.S[i].hs) a.hs = 1; } }); this.s = q; this.my = this.at && Number.isInteger(m.s.y) && m.s.y < N ? m.s.y : -1; this.dirty = true; if (this.at && this.my < 0) this.ask('join'); return; }
    if (m.a === 'bye' && !this.host && p.id === this.from) { this.lost(); return; }
    if (!this.host || !this.at) return; const s = this.s, i = s.S.findIndex(q => q?.u === p.id);
    if (m.a === 'join') { if (i < 0 && this.seat({ n: cleanName(p.name) || 'Laskija', u: p.id, v: 0, h: [] }, clamp(m.v | 0, 0, 4)) < 0) return; this.sync(); } else if (m.a === 'leave') { if (i >= 0) this.unseat(i); } else if (m.a === 'bot') this.bot(clamp(m.v | 0, 0, 4)); else if (i >= 0 && ['bet', 'hit', 'stand', 'dbl', 'split'].includes(m.a)) this.act(i, m.a, m.v);
  }
  // muualta tullut tilanne siivotaan ennen käyttöä
  check(s) {
    if (!s || !Array.isArray(s.S) || s.S.length !== N || !Array.isArray(s.D) || !['bet', 'deal', 'play', 'dealer', 'end'].includes(s.ph)) return null; const n = (v, a, b) => clamp(Number.isFinite(+v) ? +v : a, a, b), C = L => (Array.isArray(L) ? L : []).slice(0, 14).map(c => Math.floor(n(c, -1, 51)));
    return { id: n(s.id, 0, 1e9), r: n(s.r, 0, 1e6), ph: s.ph, t: n(s.t, 0, 60), tn: Array.isArray(s.tn) ? [n(s.tn[0], 0, 4) | 0, n(s.tn[1], 0, 1) | 0] : null, D: C(s.D), S: s.S.map(p => p && typeof p === 'object' ? { n: cleanName(p.n), v: n(p.v, 0, 1e9), h: (Array.isArray(p.h) ? p.h : []).slice(0, 2).map(h => ({ c: C(h?.c), b: n(h?.b, 0, 2e9), ...(h?.sp && { sp: 1 }), ...(h?.end && { end: 1 }) })), ...(p.g != null && { g: n(p.g, 0, 40) | 0 }) } : null) };
  }
  ask(a, v) { if (this.host) { if (a === 'bot') this.bot(v); else this.act(this.my, a, v); } else { if (a === 'join' && performance.now() - (this.askT || 0) < 900) return; if (a === 'join') this.askT = performance.now(); this.f.W.net.table({ a, v }, this.from); } }
  unseat(i) { const s = this.s, p = s.S[i]; if (!p) return; s.S[i] = null; if (s.ph === 'play' && s.tn?.[0] === i) { s.tn = [i, 9]; this.next(); } if (s.ph === 'deal') this.q = this.q.filter(k => k !== i); this.sync(); }
  // pöydän vetäjä katosi: panos takaisin, ja ensimmäisellä paikalla istuva jatkaa vetäjänä
  lost() { const old = this.s, was = this.my, first = old.S.findIndex(p => p && p.g == null && !p.hs); this.refund(); this.host = true; this.my = -1; this.s = fresh(); this.dirty = true; if (!this.at) { this.s.S = Array(N).fill(null); return; } old.S.forEach((p, i) => { if (p?.g != null) this.s.S[i] = { ...p, v: 0, h: [] }; }); this.msg = this.T.gone; if (was >= 0 && first >= 0 && first !== was) { this.host = false; this.from = null; this.seen = performance.now(); return; } this.sit(was); }
  refund() { if (this.paid) { this.f.pay(this.paid); this.paid = 0; } }
  drop() { this.refund(); this.my = -1; }
  // --- Pöytään ja pois ---
  sit(want = 2) { const i = this.seat({ n: cleanName(this.f.W.opt.name) || this.T.me, me: 1, v: 0, h: [] }, want < 0 ? 2 : want); this.my = i; this.sync(); }
  spotOf(i) { return [BJ.x + PX[i], BJ.z + PZ[i], Math.atan2(PX[i], PZ[i] + .1)]; }
  open() {
    this.at = true; this.msg = ''; this.paid = 0; this.done = ''; document.body.classList.add('rouletting'); const p = this.p ||= el('div', 'roul bj'); if (!p.parentNode) { document.getElementById('wild').append(p); for (const k of ['pointerdown', 'mousedown', 'click', 'touchstart']) p.addEventListener(k, e => e.stopPropagation()); } p.hidden = false; this.lang = null;
    if (!this.host && performance.now() - this.seen < 3500) { this.my = -1; this.askT = 0; this.ask('join'); } else { this.host = true; this.s = fresh(); this.sit(); } this.dirty = true;
  }
  shut() { if (this.p) this.p.hidden = true; for (const e of this.lab || []) e.hidden = true; if (!this.at) return; document.body.classList.remove('rouletting'); this.at = false; const N0 = this.f.W.net; if (this.R.panic || this.s.ph === 'bet' || !this.mine?.h?.length) this.refund(); if (this.host) { for (const p of N0?.peers.values() || []) if (p.flags & 8) N0.table({ a: 'bye' }, p.id); this.s = fresh(); } else if (this.from) N0?.table({ a: 'leave' }, this.from); this.paid = 0; this.my = -1; this.dirty = true; }
  // ravintolasta lähdetään: vieraat takaisin omille paikoilleen
  leave() { this.shut(); this.host = true; this.s = fresh(); for (const b of this.bots.values()) if (b.g.home === b.at) b.g.home = b.home; this.bots.clear(); this.lay(); }
  // --- Bottien vieraat kävelevät pöytään ja takaisin ---
  walk() {
    const R = this.R, want = new Map(); if (!R.panic) this.s.S.forEach((p, i) => { if (p?.g != null) want.set(p.g, i); });
    for (const [k, b] of this.bots) if (want.get(k) !== b.i) { b.g.home = b.home; b.g.w.rcT = 0; b.g.w.look = 0; if (!b.g.dead && !b.g.away && !(b.g.mad > 0) && !R.panic) R.goHome(b.g); this.bots.delete(k); }
    for (const [k, i] of want) { let b = this.bots.get(k); if (!b) { const g = R.guests.find(g => g.i === k); if (!g || g.dead || g.away) { if (this.host && g) this.s.S[i] = null; continue; } const [x, z, yaw] = this.spotOf(i); b = { g, i, home: g.home, at: { x, z, yaw, seat: null }, go: 0 }; this.bots.set(k, b); }
      if (b.g.dead || b.g.away || b.g.mad > 0) { if (this.host) { this.s.S[i] = null; this.sync(); } continue; } if (!b.go) { if (!R.stand(b.g)) continue; b.go = 1; b.g.home = b.at; R.goHome(b.g); } else if (!b.g.ret) { b.g.w.yaw = b.at.yaw; b.g.w.look = 0; b.g.w.lookAt = 1; } }
  }
  tap(k) { const b = this.bots.get(k); if (b && b.go && !b.g.ret) { b.g.w.rcT = 1; setTimeout(() => { b.g.w.rcT = 0; }, 380); } }
  reach() { this.rt = .3; }
  // --- Joka ruutu ---
  frame(dt) {
    const s = this.s, R = this.R, now = performance.now(); if (R.panic && this.s.S.some(Boolean) && this.host) { this.refund(); this.s = fresh(); this.my = -1; this.dirty = true; }
    if (this.at && this.host) { this.hostStep(dt); const L = this.f.W.net?.peers; s.S.forEach((p, i) => { if (p?.u && (!L?.has(p.u) || !(L.get(p.u).flags & 8))) { p.off = (p.off || 0) + dt; if (p.off > 4) this.unseat(i); } else if (p) p.off = 0; }); this.cast(dt); }
    if (!this.host && now - this.seen > 4000) { if (this.at && this.from == null) { this.host = true; this.sit(); } else this.lost(); } if (!this.host && this.s.t > 0) this.s.t -= dt;
    this.walk(); const c = R.croup2?.w; if (c) { this.rt = Math.max(0, (this.rt || 0) - dt); c.rcT = this.rt > 0 ? 1 : 0; }
    if (this.dirty) { this.dirty = false; this.lay(); this.money(); if (this.at && this.my >= 0 && this.f.game) { const [x, z, yaw] = this.spotOf(this.my), m = R.me; m.x = x; m.z = z; m.yaw = yaw; } if (this.at) this.draw(); }
    for (const o of this.cards.values()) { if (o.t < 1) o.t = Math.min(1, o.t + dt / .32); const e = 1 - (1 - o.t) ** 3; o.m.position.set(o.x0 + (o.x - o.x0) * e, o.y + .09 * Math.sin(Math.PI * o.t), o.z0 + (o.z - o.z0) * e); let rz = 0; if (o.flip > 0) { o.flip = Math.max(0, o.flip - dt / .35); rz = Math.PI * o.flip; if (o.flip < .5 && o.m.geometry !== this.cardG(o.c)) o.m.geometry = this.cardG(o.c); if (o.flip >= .5) rz = Math.PI * (1 - o.flip); else rz = -Math.PI * o.flip; o.m.position.y += .07 * Math.sin(Math.PI * (1 - o.flip)); } o.m.rotation.set(0, o.ry + (1 - e) * 2.4, rz); }
    const sec = Math.ceil(this.s.t); if (this.at && sec !== this.sec) { this.sec = sec; this.info1(); }
  }
  // oma raha: panos lähtee, kun pöytä on hyväksynyt sen, ja voitto maksetaan kierroksen lopussa kerran
  money() {
    const s = this.s, p = this.mine; if (!p || !this.at) return; const busy = s.ph !== 'bet' && s.ph !== 'end', sum = p.h.length ? p.h.reduce((a, h) => a + h.b, 0) : p.v, id = s.id + '.' + s.r; if (this.f.game) this.f.game.busy = busy && p.h.length ? 1 : 0;
    if (s.ph !== 'end' && this.done !== id + 'x') { if (sum > this.paid) { this.f.pay(this.paid - sum); this.paid = sum; this.f.snd.sfx('chipLay', .6) || this.f.snd.tick(); } }
    if (s.ph === 'end' && p.h.length && this.done !== id) { this.done = id; const w = p.h.reduce((a, h) => a + Math.floor(h.b * pays(h, s.D)), 0), net = w - sum, T = this.T; this.paid = 0; if (w) this.f.pay(w); this.gain = net > 0; this.msg = p.h.some(nat) && net > 0 ? `${T.nat}! ${T.won} ${eur(net)}` : net > 0 ? `${T.won} ${eur(net)}` : net < 0 ? `${T.lost} ${eur(-net)}` : T.push; if (net > 0) { this.f.snd.bank('chips', .8); this.f.snd.sfx('win', .45, 1, .15); this.f.W.rumble(.4, 180); } else this.f.snd.tick(); }
    if (busy) this.msg = '';
  }
  // --- Paneeli ---
  fit() { const L = stakes(this.f.cash); let i = L.length - 1; while (i > 0 && L[i] > this.stake) i--; this.stake = L[i] || 5; return i < 0 ? 0 : i; }
  bet(i) { const L = stakes(this.f.cash); if (!L.length) return; this.stake = L[clamp(i, 0, L.length - 1)]; this.draw(); }
  canBet() { const s = this.s, p = this.mine; return !!p && ((s.ph === 'bet' && !p.v) || (s.ph === 'end' && this.humans().length < 2)); }
  deal() { if (!this.canBet()) return; if (this.stake > this.f.cash || this.f.cash < 5) { this.f.W.ui.toast(this.T.out); this.f.snd.tick(); return; } this.msg = ''; this.ask('bet', this.stake); }
  hand() { const s = this.s; return s.ph === 'play' && s.tn?.[0] === this.my && this.my >= 0 ? this.mine?.h[s.tn[1]] : null; }
  can(a) { const h = this.hand(); if (!h || h.end || h.c.length < 2 || total(h.c).s > 20) return false; if (a === 'dbl') return h.c.length === 2 && this.f.cash >= h.b; if (a === 'split') return h.c.length === 2 && this.mine.h.length < 2 && val(h.c[0]) === val(h.c[1]) && this.f.cash >= h.b; return true; }
  play(a) { if (this.can(a)) { this.f.snd.tick(); this.ask(a); } }
  panel() {
    const T = this.T, p = this.p; this.info = el('p'); this.clk = el('b', 'ck'); const top = el('div', 'rt'); top.append(this.info, this.clk); this.row = el('div', 'bs'); this.sb = SX.map((_, i) => { const b = el('button'); b.onclick = () => { b.blur(); const q = this.s.S[i]; if (!q || q.g != null) { this.f.snd.tick(); this.ask('bot', i); } }; this.row.append(b); return b; });
    const st = this.st = el('label', 'rs'), i = this.sl = el('input'); i.type = 'range'; i.min = 0; i.step = 1; i.setAttribute('aria-label', T.bet); i.oninput = () => this.bet(+i.value); i.onchange = () => i.blur(); st.append(el('span', '', T.bet), this.sv = el('b'), i);
    this.go = el('button', 'go'); this.go.onclick = () => { this.go.blur(); this.deal(); }; const q = this.cl = el('button', 'cl', T.close); q.onclick = () => { if (!this.f.game?.busy) this.f.quit(); }; this.ab = {}; const f = el('div', 'rf'); f.append(this.go); for (const a of ['hit', 'stand', 'dbl', 'split']) { const b = this.ab[a] = el('button', 'ba ' + a, T[a]); b.onclick = () => { b.blur(); this.play(a); }; f.append(b); } f.append(q); this.sm = el('small'); p.replaceChildren(top, this.row, st, f); if (!this.f.W.ui.isTouch) p.append(this.sm);
  }
  info1() { if (!this.info) return; const s = this.s, T = this.T, many = this.humans().length > 1, p = this.mine; let t = ''; if (this.my < 0) t = this.msg || T.join; else if (s.ph === 'bet') t = p.v ? T.wait : this.msg || T.place; else if (s.ph === 'end') t = this.msg || (p.h.length ? '' : T.place); else if (!p.h.length) t = T.wait2; else if (s.ph === 'play' && s.tn) t = s.tn[0] === this.my ? T.turn : `${T.other} ${s.S[s.tn[0]]?.n || ''}`; else t = s.ph === 'dealer' ? T.dealer : T.dealT; this.info.textContent = t; this.clk.textContent = many && s.t > 0 && (s.ph === 'bet' || s.ph === 'play') ? Math.ceil(s.t) + ' ' + T.secs : ''; }
  draw() {
    const T = this.T, s = this.s, p = this.p; if (this.lang !== T) { this.lang = T; this.panel(); } const bet = this.canBet(), mine = !!this.hand(), mid = s.ph !== 'bet' && s.ph !== 'end';
    this.sb.forEach((b, i) => { const q = s.S[i], me = i === this.my, bot = q?.g != null; b.className = q ? me ? 'me' : bot ? 'bt' : 'hu' : 'em'; b.textContent = q ? me ? T.me : bot ? `${q.n}  ✕` : q.n : T.bot; b.disabled = !!(q && !bot) || !!(bot && mid && q.h?.length) || this.my < 0; b.classList.toggle('tn', s.ph === 'play' && s.tn?.[0] === i); });
    this.st.hidden = !bet; this.go.hidden = !bet; if (bet) { const L = stakes(this.f.cash), i = this.fit(); this.sl.max = Math.max(0, L.length - 1); this.sl.value = i; this.sl.style.setProperty('--p', `${L.length > 1 ? i / (L.length - 1) * 100 : 100}%`); this.sv.textContent = eur(this.stake) + (i && i === L.length - 1 ? `  (${T.all})` : ''); this.go.textContent = `${T.deal} ${eur(this.stake)}`; this.go.disabled = this.f.cash < 5; }
    for (const [a, b] of Object.entries(this.ab)) { b.hidden = !mine || ((a === 'dbl' || a === 'split') && !this.can(a)); b.disabled = !this.can(a); } this.cl.hidden = !!this.f.game?.busy; p.classList.toggle('win', s.ph === 'end' && !!this.gain && !!this.msg); this.sm.textContent = keyText(mine ? T.how2 : T.how); this.info1();
  }
  // näppäimet ja ohjain
  step(dt, inp, act) {
    const e = (v, k) => { const s = Math.abs(v) > .5 ? Math.sign(v) : 0, h = s && s !== this[k]; this[k] = s; return h ? s : 0; }, x = e(inp.x, 'ex'), y = e(inp.y, 'ey');
    if (this.hand()) { if (act) this.play('hit'); else if (y < 0) this.play('stand'); else if (x > 0) this.play('dbl'); else if (x < 0) this.play('split'); } else if (this.canBet()) { if (x || y) { this.bet(this.fit() + (x || y)); this.f.snd.tick(); } if (act) this.deal(); }
  }
  // kamera pöydän ylle ja summat korttien viereen
  view(cam) {
    const a = innerWidth / innerHeight, tall = a < 1, fov = tall ? clamp(Math.atan(.56 / a) * 360 / Math.PI, 70, 104) : clamp(62 / Math.max(1, a / 1.78 * .5 + .5), 54, 66); cam.position.set(BJ.x, tall ? 2.95 : 2.36, BJ.z + (tall ? .8 : .86)); cam.lookAt(BJ.x, .8, BJ.z + (tall ? .5 : .24)); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const T = this.T, s = this.s, L = this.lab ||= [...Array(11)].map(() => { const e = el('i', 'bjl'); document.getElementById('wild').append(e); return e; }), v = this.v ||= new THREE.Vector3(); let n = 0;
    const put = (x, z, txt, cls) => { const e = L[n++]; v.set(x, TOP + .02, z).project(cam); e.hidden = false; if (e.textContent !== txt) e.textContent = txt; e.className = 'bjl ' + cls; e.style.transform = `translate(${clamp((v.x * .5 + .5) * innerWidth, 6 + txt.length * 5, innerWidth - 6 - txt.length * 5).toFixed(1)}px,${((.5 - v.y * .5) * innerHeight).toFixed(1)}px) translate(-50%,-50%)`; };
    if (s.D.length) { const t = total(s.D).s; put(BJ.x, BJ.z - .4, t > 21 ? `${t} ${T.bust}` : String(t), 'd'); }
    s.S.forEach((p, i) => p?.h?.forEach((h, j) => { if (!h.c.length) return; const t = total(h.c).s, end = s.ph === 'end', k = end ? pays(h, s.D) : 0, on = s.ph === 'play' && s.tn?.[0] === i && s.tn[1] === j, dx = p.h.length > 1 ? (j - .5) * .19 : 0; put(BJ.x + SX[i] + dx - Math.sin(RY[i]) * .158, BJ.z + SZ[i] - .158, t > 21 ? `${t} ${T.bust}` : nat(h) ? T.nat : end && !tall ? `${t} ${k > 1 ? T.w : k ? T.p : T.l}` : String(t), (end ? k > 1 ? 'w' : k ? '' : 'l' : t > 21 ? 'l' : '') + (on ? ' on' : '')); }));
    for (; n < L.length; n++) L[n].hidden = true; return fov;
  }
}
