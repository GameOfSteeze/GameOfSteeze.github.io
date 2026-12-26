// Ravintolan ruletti: yhden nollan pyörä, oikeat kertoimet, vain pelin rahaa.
import * as THREE from 'three';
import { std } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { clamp, smooth } from './util.js';
import { keyText } from './binds.js';

export const ORDER = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
// panoksen portaat: slider liukuu näitä pitkin, viimeinen on kaikki rahat
const STEPS = [5, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000, 100000];
export const stakes = cash => { const c = Math.floor(cash), L = STEPS.filter(v => v < c); if (c >= 5) L.push(c); return L; };
export const AT = { x: 2.2, z: -.45, w: 1.25, d: 2.3 };
const N = 37, SEG = Math.PI * 2 / N, TOP = .8, WZ = -1.02, T = 5.4;
// kentät: [avain, kerroin (voitto), osuuko]
const OUT = { red: [1, n => RED.has(n)], black: [1, n => n > 0 && !RED.has(n)], d1: [2, n => n > 0 && n < 13], d2: [2, n => n > 12 && n < 25], d3: [2, n => n > 24], even: [1, n => n > 0 && n % 2 === 0], odd: [1, n => n % 2 === 1] };
const NAME = {
  fi: { red: 'Punainen', black: 'Musta', even: 'Parillinen', odd: 'Pariton', d1: '1–12', d2: '13–24', d3: '25–36', n0: 'Vihreä 0', num: 'Numero', spin: 'Pyöräytä', stake: 'Panos', pick: 'Valitse kohta', tap: 'Napauta numeroa pyörästä tai valitse alta', win: 'Osumasta saat', won: 'Voitit', lost: 'Hävisit', r: 'PUNAINEN', b: 'MUSTA', g: 'VIHREÄ', out: 'Rahat eivät riitä', close: 'Lopeta', all: 'Kaikki', go: 'Pallo pyörii…', how: 'A ja D: kohta    W ja S: panos    Välilyönti: pyöräytä    E: lopeta' },
  en: { red: 'Red', black: 'Black', even: 'Even', odd: 'Odd', d1: '1–12', d2: '13–24', d3: '25–36', n0: 'Green 0', num: 'Number', spin: 'Spin', stake: 'Bet', pick: 'Pick a spot', tap: 'Tap a number on the wheel or choose below', win: 'A hit pays', won: 'You won', lost: 'You lost', r: 'RED', b: 'BLACK', g: 'GREEN', out: 'Not enough money', close: 'Stop', all: 'All in', go: 'The ball is rolling…', how: 'A and D: spot    W and S: bet    Space: spin    E: stop' },
};
const PICKS = ['red', 'black', 'n0', 'even', 'odd', 'd1', 'd2', 'd3', ...ORDER.slice(1).map(n => 'n' + n)], eur = n => n.toLocaleString('fi') + '\u00a0€';
export const pays = (k, n) => k[0] === 'n' ? (+k.slice(1) === n ? 36 : 0) : OUT[k][1](n) ? OUT[k][0] + 1 : 0;
const col = n => n ? RED.has(n) ? '#b3121b' : '#121214' : '#0f7a3a';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };

export class Roulette {
  constructor(fun) { this.f = fun; this.bets = new Map(); this.last = []; this.stake = 10; this.pick = null; }
  get T() { return NAME[this.f.W.opt.lang === 'fi' ? 'fi' : 'en']; }
  build({ mesh, plain, wall, S }) {
    const { x, z, w, d } = AT, oak = std({ color: '#5a2c14', roughness: .38 }, { key: 'rou-oak', fColor: '{ float g = texture2D(uNoise, vec2(vWP.x * 5. + vWP.y * 3., vWP.z * .5)).r, h = texture2D(uNoise, vec2(vWP.x * 23., vWP.z * 1.7)).r; diffuseColor.rgb *= .55 + .6 * g + .25 * h; }' }), brass = plain('#c99a3c', .22, 1), dark = plain('#15100d', .5);
    // pöytä: pyöristetty kansi, nahkareuna ja kaksi jalkaa
    const slab = (a, b, h, r, bev) => { const s = new THREE.Shape(), u = a / 2 - r, v = b / 2 - r; s.absarc(u, v, r, 0, Math.PI / 2); s.absarc(-u, v, r, Math.PI / 2, Math.PI); s.absarc(-u, -v, r, Math.PI, Math.PI * 1.5); s.absarc(u, -v, r, Math.PI * 1.5, Math.PI * 2); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: bev > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 5, curveSegments: 20 }).rotateX(-Math.PI / 2); };
    const put = (g, m, y = 0) => { const o = mesh(g, m); o.position.set(x, y, z); return o; };
    put(slab(w - .05, d - .05, .1, .3, .02), oak, TOP - .14); { const s = new THREE.Shape(), R = (a, b, r, o) => { const u = a / 2 - r, v = b / 2 - r; o.absarc(u, v, r, 0, Math.PI / 2); o.absarc(-u, v, r, Math.PI / 2, Math.PI); o.absarc(-u, -v, r, Math.PI, Math.PI * 1.5); o.absarc(u, -v, r, Math.PI * 1.5, Math.PI * 2); return o; }; R(w, d, .32, s); s.holes.push(R(w - .2, d - .2, .22, new THREE.Path())); put(new THREE.ExtrudeGeometry(s, { depth: .03, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 6, curveSegments: 20 }).rotateX(-Math.PI / 2), plain('#3a0d10', .42), TOP - .02); }
    put(mergeGeo([-.72, .72].flatMap(q => [new THREE.LatheGeometry([[.28, 0], [.28, .04], [.1, .09], [.07, .2], [.12, .32], [.08, .46], [.2, .66], [.2, .68]].map(p => new THREE.Vector2(...p)), 28).translate(0, 0, q)])), oak);
    // verka ja kentät
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; this.c = c.getContext('2d'); this.tx = new THREE.CanvasTexture(c); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.anisotropy = 8; const felt = std({ map: this.tx, roughness: 1 }, { key: 'rou-felt', fColor: 'diffuseColor.rgb *= .82 + .3 * texture2D(uNoise, vWP.xz * 9.).r;' }), fg = new THREE.PlaneGeometry(w - .19, 1.18).rotateX(-Math.PI / 2); put(fg, felt, TOP + .003).position.z = z + d / 2 - .1 - .59; const bg = put(new THREE.PlaneGeometry(w - .19, d - .19 - 1.18).rotateX(-Math.PI / 2), plain('#0c4a2a', 1), TOP + .002); bg.position.z = z - d / 2 + .1 + (d - .2 - 1.18) / 2; this.felt();
    // pyörä
    const G = this.wh = new THREE.Group(); G.position.set(x, TOP + .035, WZ + z + .45); S.add(G); const lathe = (p, m, to) => { const o = new THREE.Mesh(new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), 72), m); o.castShadow = o.receiveShadow = true; to.add(o); return o; };
    lathe([[0, -.03], [.47, -.03], [.485, 0], [.485, .06], [.47, .085], [.445, .085], [.43, .06], [.36, .022], [.345, .012]], oak, G); lathe([[.448, .083], [.452, .092], [.462, .092], [.466, .083]], brass, G);
    const R = this.rot = new THREE.Group(); G.add(R); const k = document.createElement('canvas'); k.width = k.height = 1024; this.ring(k.getContext('2d')); const kt = new THREE.CanvasTexture(k); kt.colorSpace = THREE.SRGBColorSpace; kt.anisotropy = 8; const disc = new THREE.Mesh(new THREE.CircleGeometry(.345, 96).rotateX(-Math.PI / 2), std({ map: kt, roughness: .35 }, { key: 'rmap' })); disc.position.y = .012; disc.receiveShadow = true; R.add(disc);
    const fr = []; for (let i = 0; i < N; i++) { const a = (i + .5) * SEG; fr.push(box(.0035, .014, .062, 0, .019, .225).rotateY(a)); } fr.push(new THREE.TorusGeometry(.257, .0028, 8, 96).rotateX(Math.PI / 2).translate(0, .015, 0), new THREE.TorusGeometry(.194, .0035, 8, 96).rotateX(Math.PI / 2).translate(0, .02, 0)); R.add(new THREE.Mesh(mergeGeo(fr), brass)); lathe([[.192, .014], [.18, .03], [.1, .055], [.05, .066], [0, .068]], oak, R); lathe([[.045, .064], [.045, .075], [.02, .085], [.012, .12], [.024, .135], [.024, .145], [.01, .155], [0, .157]], brass, R); R.add(new THREE.Mesh(mergeGeo([0, 1].flatMap(i => [cyl(.006, .006, .19, 0, 0, 0, 10).rotateZ(Math.PI / 2).rotateY(i * Math.PI / 2).translate(0, .1, 0), ...[-1, 1].map(s => new THREE.SphereGeometry(.013, 12, 9).translate(s * .095, .1, 0).rotateY(i * Math.PI / 2))])), brass));
    const b = this.ball = new THREE.Mesh(new THREE.SphereGeometry(.0105, 18, 14), plain('#f6f3ea', .12)); b.castShadow = true; G.add(b); this.a = 0; this.idle = 0; this.n = 0; this.place(0, 0);
    wall(x, z, w - .1, d - .1);
  }
  ring(c) { const C = 512; c.translate(C, C); for (let i = 0; i < N; i++) { const a0 = (i - .5) * SEG, a1 = (i + .5) * SEG, n = ORDER[i], sec = (r0, r1, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r1, a0, a1); c.arc(0, 0, r0, a1, a0, true); c.fill(); }; sec(380, 512, col(n)); sec(285, 380, col(n)); c.fillStyle = '#0005'; c.beginPath(); c.arc(0, 0, 380, a0, a1); c.arc(0, 0, 285, a1, a0, true); c.fill(); c.save(); c.rotate(i * SEG); c.translate(448, 0); c.rotate(Math.PI / 2); c.fillStyle = '#fff'; c.font = '700 58px "Archivo Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 3); c.restore(); } }
  // pelikenttä pöydässä, merkit piirretään samalle verkalle
  felt() {
    const c = this.c, T0 = this.T; c.fillStyle = '#0c4a2a'; c.fillRect(0, 0, 1024, 1024); c.lineWidth = 5; c.strokeStyle = '#e9dfc4'; c.textAlign = 'center'; c.textBaseline = 'middle'; this.sp = {}; const cell = (k, x, y, w, h, f, t, s = 40) => { if (f) { c.fillStyle = f; c.fillRect(x, y, w, h); } c.strokeRect(x, y, w, h); c.fillStyle = '#fff'; c.font = `700 ${s}px "Archivo Narrow", sans-serif`; c.fillText(t, x + w / 2, y + h / 2 + 2, w - 8); this.sp[k] = [x + w / 2, y + h / 2]; };
    const X = 60, Y = 60, w = 76, h = 150; cell('n0', X - 30, Y, w + 20, h * 3, '#0f7a3a', '0', 60); for (let n = 1; n < 37; n++) { const i = (n - 1) / 3 | 0, j = 2 - (n - 1) % 3; cell('n' + n, X + 70 + i * w, Y + j * h, w, h, col(n), n, 46); } [['d1', 0], ['d2', 1], ['d3', 2]].forEach(([k, i]) => cell(k, X + 70 + i * w * 4, Y + 3 * h, w * 4, 140, '', T0[k], 60)); ['red', 'even', 'odd', 'black'].forEach((k, i) => cell(k, X + 70 + i * w * 3, Y + 3 * h + 140, w * 3, 170, k === 'red' ? col(1) : k === 'black' ? col(2) : '', T0[k], 50));
    for (const [k, v] of this.bets) { const [x, y] = this.sp[k]; for (let i = 0; i < Math.min(4, 1 + Math.log10(v)); i++) { const q = y - i * 9; c.fillStyle = '#0008'; c.beginPath(); c.arc(x + 4, q + 6, 40, 0, 7); c.fill(); c.fillStyle = ['#e8e4d8', '#c80d15', '#1c5fa8', '#1a1a1c'][i]; c.beginPath(); c.arc(x, q, 40, 0, 7); c.fill(); c.setLineDash([16, 15]); c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(x, q, 34, 0, 7); c.stroke(); c.setLineDash([]); } const t = Math.min(4, Math.ceil(1 + Math.log10(v))) - 1; c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y - t * 9, 24, 0, 7); c.fill(); c.fillStyle = '#111'; c.font = '700 26px "Archivo Narrow", sans-serif'; c.fillText(v, x, y - t * 9 + 1, 44); } this.tx.needsUpdate = true;
  }
  // yksi panos ja yksi kohta kerrallaan: kohta vaihtuu, kun napauttaa toista
  name(k) { return k[0] === 'n' && k !== 'n0' ? `${this.T.num} ${k.slice(1)}` : this.T[k]; }
  mult(k) { return k[0] === 'n' ? 36 : OUT[k][0] + 1; }
  lay() { this.bets.clear(); if (this.pick) this.bets.set(this.pick, this.stake); this.felt(); this.draw(); }
  choose(k) { if (this.t > 0) return; this.pick = k; this.msg = ''; this.show = null; this.f.snd.hit(1500, 900, .05, .12, .6, 5000); this.lay(); }
  bet(i) { const L = stakes(this.f.cash); if (this.t > 0 || !L.length) return; this.stake = L[clamp(i, 0, L.length - 1)]; this.msg = ''; this.lay(); }
  // panos ei voi ylittää rahoja
  fit() { const L = stakes(this.f.cash); let i = L.length - 1; while (i > 0 && L[i] > this.stake) i--; this.stake = L[i] || 5; return i < 0 ? 0 : i; }
  spin() { if (this.t > 0) return; const s = this.stake; if (!this.pick) { this.msg = this.T.pick; this.draw(); this.f.snd.tick(); return; } if (s > this.f.cash) { this.f.W.ui.toast(this.T.out); this.f.snd.tick(); return; } this.f.pay(-s); this.t = T; this.n = Math.floor(Math.random() * N); this.f.game.busy = 1; this.msg = ''; this.show = null; this.tk = 0; this.f.snd.clank(); this.draw(); }
  open() { this.t = 0; this.msg = ''; this.show = null; document.body.classList.add('rouletting'); const p = this.p ||= el('div', 'roul'); if (!p.parentNode) { document.getElementById('wild').append(p); for (const k of ['pointerdown', 'mousedown', 'click', 'touchstart']) p.addEventListener(k, e => e.stopPropagation()); } p.hidden = false; this.lang = null; this.fit(); this.lay(); }
  shut() { document.body.classList.remove('rouletting'); if (this.p) this.p.hidden = true; }
  // paneeli: vasemmalla pyörä, josta numeron voi napauttaa, oikealla panos ja isot kohdat
  panel() {
    const T0 = this.T, p = this.p, W = 640, c = this.wc = el('canvas', 'rw'); c.width = c.height = W; this.b = {};
    c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, l = Math.hypot(x, y); if (l < .5 || l > 1.02) return; const i = Math.round((Math.atan2(y, x) + Math.PI / 2) / SEG); this.choose('n' + ORDER[(i % N + N) % N]); };
    const st = el('label', 'rs'), i = this.sl = el('input'); i.type = 'range'; i.min = 0; i.step = 1; i.setAttribute('aria-label', T0.stake); i.oninput = () => this.bet(+i.value); i.onchange = () => i.blur(); st.append(el('span', '', T0.stake), this.sv = el('b'), i);
    const g = el('div', 'rg'), mk = (k, cl) => { const b = el('button', cl); b.append(el('b', '', k === 'n0' ? T0.n0 : T0[k]), el('em', '', '×' + this.mult(k))); b.onclick = () => { this.choose(k); b.blur(); }; this.b[k] = b; g.append(b); }; mk('red', 'rd big'); mk('black', 'bk big'); mk('n0', 'gr big'); mk('even', 'half'); mk('odd', 'half'); mk('d1', 'big'); mk('d2', 'big'); mk('d3', 'big');
    this.go = el('button', 'go'); this.go.onclick = () => { this.go.blur(); this.spin(); }; const q = el('button', 'cl', T0.close); q.onclick = () => { if (!(this.t > 0)) this.f.quit(); }; const f = el('div', 'rf'); f.append(this.go, q);
    this.info = el('p'); this.hist = el('div', 'rh'); const top = el('div', 'rt'); top.append(this.info, this.hist); const side = el('div', 'rr'); side.append(st, g, f); const main = el('div', 'rm'); main.append(c, side); p.replaceChildren(top, main); if (!this.f.W.ui.isTouch) p.append(el('small', '', keyText(T0.how)));
  }
  // pyörä paneelissa: valittu kohta loistaa, muut himmenevät
  dial() {
    const c = this.wc.getContext('2d'), C = 320, k = this.pick; c.setTransform(1, 0, 0, 1, C, C); c.clearRect(-C, -C, 2 * C, 2 * C); c.fillStyle = '#4a2412'; c.beginPath(); c.arc(0, 0, 318, 0, 7); c.fill(); c.rotate(-Math.PI / 2);
    for (let i = 0; i < N; i++) { const n = ORDER[i], a0 = (i - .5) * SEG, a1 = (i + .5) * SEG, on = !k || pays(k, n) > 0, hit = this.show === n; c.globalAlpha = on || hit ? 1 : .3; c.fillStyle = hit ? '#ffd23a' : col(n); c.beginPath(); c.arc(0, 0, 306, a0, a1); c.arc(0, 0, 176, a1, a0, true); c.closePath(); c.fill(); c.globalAlpha = 1; c.strokeStyle = k && on ? '#ffd23a' : '#c99a3c80'; c.lineWidth = k && on ? 5 : 2; c.stroke(); c.save(); c.rotate(i * SEG); c.translate(258, 0); c.rotate(Math.PI / 2); c.globalAlpha = on || hit ? 1 : .55; c.fillStyle = hit ? '#111' : '#fff'; c.font = '700 42px "Archivo Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 0, 3); c.restore(); }
    c.setTransform(1, 0, 0, 1, C, C); c.fillStyle = '#0b2f1c'; c.beginPath(); c.arc(0, 0, 170, 0, 7); c.fill(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '400 40px "Archivo Black", Impact, sans-serif'; if (k) { c.fillText(this.name(k), 0, -24, 300); c.fillStyle = '#ffd23a'; c.font = '400 66px "Archivo Black", Impact, sans-serif'; c.fillText('×' + this.mult(k), 0, 42); } else { c.font = '400 34px "Archivo Black", Impact, sans-serif'; c.fillText(this.T.pick, 0, 0, 300); }
  }
  draw() {
    const p = this.p, T0 = this.T, on = this.t > 0; if (this.lang !== T0) { this.lang = T0; this.panel(); } for (const [k, b] of Object.entries(this.b)) { b.classList.toggle('on', k === this.pick); b.setAttribute('aria-pressed', k === this.pick); }
    if (!on) { const L = stakes(this.f.cash), i = this.fit(); this.sl.max = Math.max(0, L.length - 1); this.sl.value = i; this.sl.style.setProperty('--p', `${L.length > 1 ? i / (L.length - 1) * 100 : 100}%`); this.sv.textContent = eur(this.stake) + (i && i === L.length - 1 ? `  (${T0.all.toLowerCase()})` : ''); if (this.pick && this.bets.get(this.pick) !== this.stake) { this.bets.set(this.pick, this.stake); this.felt(); } }
    this.go.textContent = `${T0.spin} ${eur(this.stake)}`; this.go.disabled = on || !this.pick || this.stake > this.f.cash; p.classList.toggle('busy', on); p.classList.toggle('win', !!this.gain && !!this.msg); const k = this.pick;
    this.info.textContent = on ? `${this.name(k)}, ${eur(this.stake)}. ${T0.go}` : this.msg || (k ? `${this.name(k)}. ${T0.win} ${eur(this.stake * this.mult(k))}` : T0.tap); this.hist.replaceChildren(...this.last.map(n => el('i', n ? RED.has(n) ? 'rd' : 'bk' : 'gr', n))); this.dial();
  }
  // näppäimet ja ohjain: sivulle kohta, ylös ja alas panos, välilyönti pyöräyttää
  step(dt, inp, act) {
    const e = (v, k) => { const s = Math.abs(v) > .5 ? Math.sign(v) : 0, h = s && s !== this[k]; this[k] = s; return h ? s : 0; }, x = e(inp.x, 'ex'), y = e(inp.y, 'ey'); if (this.t > 0) return; if (x) { const i = PICKS.indexOf(this.pick); this.choose(PICKS[i < 0 ? 0 : (i + x + PICKS.length) % PICKS.length]); } if (y) { this.bet(this.fit() + y); this.f.snd.tick(); } if (act) this.spin();
  }
  place(u, spin) { const i = ORDER.indexOf(this.n), out = 1 - u, th = -this.a + i * SEG + (spin ? 9.5 * Math.PI * 2 * out * out : 0), k = smooth(.55, .92, u), r = .418 - (.418 - .222) * (spin ? k : 1), hop = spin ? Math.abs(Math.sin(u * 46)) * .02 * smooth(.72, .8, u) * (1 - smooth(.86, .97, u)) : 0; this.ball.position.set(Math.cos(th) * r, (spin ? .068 - .045 * k : .023) + hop, Math.sin(th) * r); }
  frame(dt) {
    const on = this.t > 0; this.v = on ? 1.5 : Math.max(.12, (this.v || .12) - dt * .35); this.a += this.v * dt; this.rot.rotation.y = this.a; if (on) { this.t -= dt; const u = clamp(1 - this.t / T); this.place(u, true); this.tk -= dt; if (this.tk < 0 && u < .97) { this.tk = .05 + .22 * u; this.f.snd.hit(2400 + Math.random() * 500, 1500, .03, .05 + .07 * smooth(.6, .8, u), 1.2, 7000); } if (this.t <= 0) this.end(); } else this.place(1, false);
  }
  end() {
    this.t = 0; const f = this.f, n = this.n, T0 = this.T, s = this.stake, w = s * pays(this.pick, n), c = n ? RED.has(n) ? T0.r : T0.b : T0.g; if (f.game) f.game.busy = 0; this.show = n; this.gain = w; this.last.unshift(n); this.last.length = Math.min(9, this.last.length); if (w) { f.pay(w); f.snd.bank(); if (w >= s * 10) { setTimeout(() => f.snd.bank(), 260); f.W.rumble(.7, 300); } } else f.snd.tick(); this.msg = `${n} ${c}. ${w ? `${T0.won} ${eur(w)}` : `${T0.lost} ${eur(s)}`}`; this.fit(); this.lay();
  }
  // pallon pyöriessä kamera menee pyörän ylle
  view(cam) { const w = innerWidth / innerHeight, x = AT.x, z = WZ + AT.z + .45, k = this.vk = clamp((this.vk || 0) + (this.t > 0 ? .03 : -.05)), q = k * k * (3 - 2 * k); cam.position.set(x, 2.1 - .42 * q, z + .75 - .3 * q); cam.lookAt(x, .8, z + (w < 1 ? .5 : .46) * (1 - q)); return w < 1 ? 74 : 58; }
}
