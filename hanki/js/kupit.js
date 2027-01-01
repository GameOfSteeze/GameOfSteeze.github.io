// Kuppipeli: panos jää yhden kupin alle, kupit sekoitetaan niin nopeasti, ettei silmä pysy mukana. Osuma 1/3, voitto 3x, vain pelin rahaa.
import * as THREE from 'three';
import { std } from './shared.js';
import { mergeGeo } from './props.js';
import { clamp, damp, lerp, smooth } from './util.js';
import { keyText } from './binds.js';
import { stakes } from './roulette.js';

export const KP = { x: 3.85, z: 3.55 };
const TOP = .93, GAP = .215, SZ = -.02, DZ = -.6, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eur = n => n.toLocaleString('fi') + '\u00a0€';
const SHOW = 1.15, IN = .28, SPIN = 1.15, OUT = .38, RO = .088;      // kesto: panos näkyviin, kupit yhteen, pyöritys, takaisin riviin
const TX = {
  fi: { stake: 'Panos', all: 'kaikki', go: 'Sekoita', lift: 'Nosta kuppi', close: 'Lopeta', c: ['Vasen', 'Keski', 'Oikea'], idle: 'Arvaa, minkä kupin alla panos on. Osumasta saat', look: 'Panos menee kupin alle…', mix: 'Kupit pyörivät…', pick: 'Minkä kupin alla panos on?', won: 'Oikein! Sait', lost: 'Ohi. Hävisit', out: 'Rahat eivät riitä', how: 'A ja D: kuppi    W ja S: panos    Välilyönti: sekoita ja nosta    E: lopeta' },
  en: { stake: 'Bet', all: 'all in', go: 'Shuffle', lift: 'Lift the cup', close: 'Leave', c: ['Left', 'Middle', 'Right'], idle: 'Guess which cup hides your bet. A hit pays', look: 'Your bet goes under a cup…', mix: 'The cups are spinning…', pick: 'Which cup hides your bet?', won: 'Correct! You got', lost: 'Missed. You lost', out: 'Not enough money', how: 'A and D: cup    W and S: bet    Space: shuffle and lift    E: leave' },
};
const SAY = { mix: [['Pidä silmät auki.', 'Keep your eyes open.'], ['Katso tarkkaan.', 'Watch closely.'], ['Nyt mennään.', 'Here we go.']], won: [['Hyvä silmä. Tai hyvä tuuri.', 'Good eye. Or good luck.'], ['Hitto. Se oli siinä.', 'Damn. That was it.']], lost: [['Melkein.', 'So close.'], ['Kupit voittivat.', 'The cups win.'], ['Uudestaan?', 'Once more?']] };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, pick = a => a[Math.random() * a.length | 0];
const slotX = i => (i - 1) * GAP;

// Vaihtojen sarja: jokainen vaihto edellistä nopeampi, ei samaa paria kahdesti peräkkäin
export function plan(R = Math.random) {
  const L = [], P = [[0, 1], [1, 2], [0, 2]]; let last = -1; for (let i = 0; i < 9; i++) { let k; do k = Math.floor(R() * 3); while (k === last); last = k; L.push({ a: P[k][0], b: P[k][1], T: lerp(.34, .085, Math.pow(i / 8, .7)), dir: R() < .5 ? 1 : -1 }); }
  const fin = [0, 1, 2]; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [fin[i], fin[j]] = [fin[j], fin[i]]; } return { L, fin, ball: Math.floor(R() * 3) };
}

export class Kupit {
  constructor(fun) { this.f = fun; this.st = 'idle'; this.t = 0; this.stake = 10; this.sel = 1; this.last = []; this.at = false; this.slot = [0, 1, 2]; this.ball = 1; this.lift = [0, 0, 0]; this.msg = ''; }
  get T() { return TX[this.f.W.opt.lang === 'fi' ? 'fi' : 'en']; }
  build({ mesh, plain, wall, S }) {
    const { x, z } = KP, lat = (p, n = 72) => new THREE.LatheGeometry(p.map(a => new THREE.Vector2(...a)), n), put = (g, m, c) => { const o = mesh(g, m, c); o.position.set(x, 0, z); return o; };
    const oak = std({ color: '#5a2c14', roughness: .36 }, { key: 'rou-oak', fColor: '{ float g = texture2D(uNoise, vec2(vWP.x * 5. + vWP.y * 3., vWP.z * .5)).r; diffuseColor.rgb *= .55 + .75 * g; }' }), brass = plain('#c99a3c', .24, 1);
    // pöytä: sorvattu jalka, pyöreä kansi, messinkireunus ja verka
    put(lat([[0, 0], [.3, 0], [.315, .02], [.3, .05], [.16, .085], [.085, .15], [.06, .26], [.095, .38], [.105, .44], [.07, .52], [.055, .64], [.09, .76], [.2, .83], [.24, .85]]), oak);
    put(lat([[0, .85], [.44, .85], [.475, .862], [.488, .885], [.488, .912], [.476, .934], [.455, .942], [.437, .938], [.43, .926]]), oak); put(lat([[.428, .925], [.431, .934], [.438, .937], [.442, .930]]), brass);
    const c = document.createElement('canvas'); c.width = c.height = 1024; { const g = c.getContext('2d'), m = v => 512 + v / .43 * 512; g.fillStyle = '#5c0f1a'; g.fillRect(0, 0, 1024, 1024); g.strokeStyle = '#e4c98a'; g.lineWidth = 5; g.beginPath(); g.arc(512, 512, 478, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(512, 512, 464, 0, 7); g.stroke(); g.lineWidth = 4; for (const i of [0, 1, 2]) { g.beginPath(); g.arc(m(slotX(i)), m(SZ), 84, 0, 7); g.stroke(); } g.fillStyle = '#e4c98a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '400 76px "Archivo Black", Impact, sans-serif'; g.fillText('KOLME KUPPIA', 512, m(.2), 760); g.font = '700 46px "Archivo Narrow", sans-serif'; g.fillText('OSUMA MAKSAA 3x', 512, m(.275), 620); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const felt = put(new THREE.CircleGeometry(.43, 72).rotateX(-Math.PI / 2), std({ map: tx, roughness: 1 }, { key: 'rou-felt', fColor: 'diffuseColor.rgb *= .82 + .3 * texture2D(uNoise, vWP.xz * 9.).r;' }), false); felt.position.y = TOP - .002;
    // kupit: vasaroitua kuparia, paksu suu ja kaksi rengasta
    const cu = std({ color: '#c8713f', roughness: .33, metalness: .72, envMapIntensity: 1.6, side: THREE.DoubleSide }, { key: 'kuppi', vHead: 'varying vec3 vKu;', vPos: 'vKu = position;', fHead: 'varying vec3 vKu;', fRough: '{ float n = texture2D(uNoise, vec2(atan(vKu.x, vKu.z) * 1.1, vKu.y * 9.)).r; roughnessFactor = clamp(roughnessFactor + .3 * (n - .5), .12, .7); }', fColor: '{ float n = texture2D(uNoise, vec2(atan(vKu.x, vKu.z) * .7, vKu.y * 5.)).r; diffuseColor.rgb *= .74 + .42 * n; diffuseColor.rgb *= .55 + .45 * smoothstep(.0, .004, abs(vKu.y - .024)) * smoothstep(.0, .004, abs(vKu.y - .092)); }' });
    const cg = lat([[.0505, .004], [.053, .0], [.0585, .001], [.0605, .006], [.0585, .012], [.0555, .016], [.0535, .024], [.049, .062], [.0465, .092], [.0445, .108], [.039, .1165], [.03, .1195], [0, .1205]], 64); this.G = new THREE.Group(); this.G.position.set(x, TOP, z); S.add(this.G); this.cups = [0, 1, 2].map(i => { const o = new THREE.Mesh(cg, cu); o.castShadow = o.receiveShadow = true; o.position.set(slotX(i), 0, SZ); this.G.add(o); return o; });
    // vauhdissa kupit sulavat yhdeksi pyöriväksi renkaaksi
    this.smM = std({ color: '#c8713f', roughness: .42, metalness: .5, envMapIntensity: 1.5, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }, { key: 'kuppivauhti', vHead: 'varying vec3 vKu;', vPos: 'vKu = position;', fHead: 'varying vec3 vKu;', fColor: '{ float a = atan(vKu.x, vKu.z), n = texture2D(uNoise, vec2(a * .16 - uTime * 2.3, length(vKu.xz) * 9. + vKu.y * 6.)).r; diffuseColor.rgb *= .7 + .6 * n; diffuseColor.a *= .9 + .2 * n; }' });
    this.sm = new THREE.Mesh(lat([[RO - .058, .002], [RO - .05, .06], [RO - .042, .106], [RO - .03, .118], [RO + .03, .118], [RO + .042, .106], [RO + .05, .06], [RO + .058, .002]], 80), this.smM); this.sm.position.z = SZ - .02; this.sm.renderOrder = 3; this.sm.visible = false; this.G.add(this.sm);
    // panos: kolme pelimerkkiä pinossa
    const chip = (r, col, k) => new THREE.Mesh(mergeGeo([lat([[0, 0], [r - .002, 0], [r, .002], [r, .007], [r - .002, .009], [0, .009]], 40)]), plain(col, k, k < .3 ? .8 : 0)); this.bet3 = new THREE.Group(); ['#c80d15', '#f2efe6', '#d9a62c'].forEach((col, i) => { const o = chip(.033 - i * .0005, col, i === 2 ? .22 : .5); o.position.set((i - 1) * .002, i * .0092, 0); o.castShadow = true; this.bet3.add(o); }); this.G.add(this.bet3); this.bet3.visible = false;
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.074, .0055, 10, 56).rotateX(Math.PI / 2), std({ color: '#2a2008', emissive: '#ffc53a', emissiveIntensity: 3.4 }, { key: 'pl0' })); this.ring.position.set(0, .006, SZ); this.ring.visible = false; this.G.add(this.ring); const p = new THREE.SpotLight('#ffd9a0', 11, 3.4, .5, .6, 1.6); p.position.set(x + .35, 2.3, z + .95); p.target.position.set(x, TOP, z); S.add(p, p.target); this.lamp = p;
    this.block = [x - .46, x + .46, z - .46, z + .46]; this.f.r.block.push(this.block); this.place();
  }
  // pelinhoitaja pöydän takana. make = ravintolan hahmontekijä
  cast(make) { const n = make(23, { jacket: 15, pants: 1, ski: 0, head: 3, fit: 1 }, null); Object.assign(n.w, { x: KP.x, z: KP.z + DZ, yaw: Math.PI }); return this.d = n; }
  free() { const d = this.d; return !!d && !this.f.r.panic && !d.dead && !d.away && !d.ret && !(d.mad > 0); }
  spot(add, m) { if (this.free()) add('kup', clamp(m.x, KP.x - .3, KP.x + .3), KP.z + .5, 1.1, [KP.x, 1.5, KP.z + .1], () => this.f.play('kup', KP.x, KP.z + .92, 0)); }
  // --- Peli ---
  open() { this.at = true; this.st = 'bet'; this.t = 0; this.msg = ''; this.won = 0; document.body.classList.add('rouletting'); const p = this.p ||= el('div', 'roul kup'); if (!p.parentNode) { document.getElementById('wild').append(p); for (const k of ['pointerdown', 'mousedown', 'click', 'touchstart']) p.addEventListener(k, e => e.stopPropagation()); } p.hidden = false; this.lang = null; this.tapOn ||= (addEventListener('pointerdown', e => this.tap(e)), true); this.fit(); this.draw(); }
  shut() { if (this.p) this.p.hidden = true; if (!this.at) return; document.body.classList.remove('rouletting'); if (['look', 'mix', 'pick'].includes(this.st)) this.f.pay(this.B); else if (this.st === 'end' && !this.paid && this.hit) this.f.pay(this.B * 3); this.paid = this.swapped = false; this.at = false; this.st = 'idle'; this.lift = [0, 0, 0]; this.slot = [0, 1, 2]; this.bet3.visible = this.ring.visible = this.sm.visible = false; for (const c of this.cups) c.visible = true; if (this.d) this.d.w.grabT = 0; this.place(); }
  go() {
    const f = this.f; if (this.st === 'pick') return this.choose(); if (this.st !== 'bet') return; const L = stakes(f.cash); if (!L.length || this.stake > f.cash) { f.W.ui.toast(this.T.out); f.snd.tick(); return; }
    this.B = this.stake; f.pay(-this.B); f.snd.sfx('chipLay', .7) || f.snd.tick(); const q = plan(); this.seq = q.L; this.fin = q.fin; this.ball = q.ball; this.slot = [0, 1, 2]; this.i = 0; this.st = 'look'; this.t = 0; this.msg = ''; this.won = 0; f.game.busy = 1; f.say(this.d, pick(SAY.mix), 2.2); this.draw();
  }
  choose() {
    if (this.st !== 'pick' || this.t < .12) return; this.st = 'end'; this.t = 0; const f = this.f, k = this.slot.indexOf(this.sel), at = this.slot[this.ball]; this.cup = k; this.hit = k === this.ball; this.last.unshift([at + 1, this.hit]); this.last.length = Math.min(8, this.last.length); f.snd.sfx('hitWood', .3, 1.7) || f.snd.tick(); this.draw();
  }
  pay() { const f = this.f, w = this.hit ? this.B * 3 : 0; this.won = w; if (w) { f.pay(w); f.snd.bank('chips', .8); f.snd.sfx('win', .45, 1, .15); f.W.rumble(.5, 220); } else f.snd.thud(); this.msg = w ? `${this.T.won} ${eur(w)}` : `${this.T.lost} ${eur(this.B)}`; f.say(this.d, pick(SAY[w ? 'won' : 'lost']), 2.4); this.draw(); }
  tap(e) { if (!this.at || this.st !== 'pick' || !this.cam || e.target?.id !== 'c') return; let b = -1, m = 110; for (let i = 0; i < 3; i++) { const v = V(KP.x + slotX(i), TOP + .06, KP.z + SZ).project(this.cam), d = Math.hypot((v.x * .5 + .5) * innerWidth - e.clientX, (.5 - v.y * .5) * innerHeight - e.clientY); if (d < m) { m = d; b = i; } } if (b >= 0) { this.sel = b; this.choose(); } }
  fit() { const L = stakes(this.f.cash); let i = L.length - 1; while (i > 0 && L[i] > this.stake) i--; this.stake = L[i] || 5; return Math.max(0, i); }
  bet(i) { const L = stakes(this.f.cash); if (!L.length || this.st !== 'bet') return; this.stake = L[clamp(i, 0, L.length - 1)]; this.msg = ''; this.won = 0; this.draw(); }
  step(dt, inp, act) {
    if (!this.free() && !['end'].includes(this.st)) { this.f.game.busy = 0; this.f.quit(); return; } const e = (v, k) => { const s = Math.abs(v) > .5 ? Math.sign(v) : 0, h = s && s !== this[k]; this[k] = s; return h ? s : 0; }, x = e(inp.x, 'ex'), y = e(inp.y, 'ey');
    if (this.st === 'pick' && x) { this.sel = clamp(this.sel + x, 0, 2); this.f.snd.tick(); this.draw(); } if (this.st === 'bet' && y) { this.bet(this.fit() + y); this.f.snd.tick(); } if (act) this.go();
  }
  // --- Liike ---
  place() { this.cups.forEach((c, k) => { const l = this.lift[k]; c.position.set(slotX(this.slot[k]), .15 * l, SZ - .035 * l); c.rotation.set(-.62 * l, 0, 0); }); const b = this.cups[this.ball].position; this.bet3.position.set(b.x, .001, SZ); }
  hands(R, L, k = 1) { const w = this.d?.w; if (!w) return; w.grabT = k; w.lean = .3; const g = (o, p) => (o ||= V(p.x, p.y, p.z)).set(p.x, p.y, p.z); w.grabR = g(w.grabR, R); w.grabL = g(w.grabL, L); w.poleR = w.poleL = undefined; }
  frame(dt) {
    if (!this.cups) return; const d = this.d, f = this.f; if (!this.at) { if (d && d.w.grabT) d.w.grabT = 0; return; } this.t += dt; const t = this.t, w = (dx, y, dz) => ({ x: KP.x + dx, y: TOP + y, z: KP.z + dz }), rest = [w(-.27, .05, -.2), w(.27, .05, -.2)], on = (c, s) => w(c.position.x + s * .05, c.position.y + .15, c.position.z - .1 - .05 * this.lift[this.cups.indexOf(c)]); let R = rest[0], L = rest[1];
    if (this.st === 'look') { this.bet3.visible = true; this.lift[this.ball] = smooth(0, .22, t) * (1 - smooth(SHOW - .32, SHOW - .08, t)); this.place(); const c = this.cups[this.ball]; if (this.ball < 2) R = on(c, -1); else L = on(c, 1); if (t >= SHOW) { this.st = 'mix'; this.t = 0; this.i = 0; this.lift[this.ball] = 0; f.snd.sfx('hitWood', .25, 1.5); this.draw(); } }
    else if (this.st === 'mix') {
      const s = this.seq[this.i]; this.place();
      if (s) { // kaksi kuppia vaihtaa paikkaa: toinen kiertää edestä, toinen takaa
        const u = clamp(t / s.T), e = u * u * (3 - 2 * u), A = this.slot.indexOf(s.a), B = this.slot.indexOf(s.b), x0 = slotX(s.a), x1 = slotX(s.b), dz = Math.sin(Math.PI * e) * .078 * s.dir; this.cups[A].position.set(lerp(x0, x1, e), 0, SZ + dz); this.cups[B].position.set(lerp(x1, x0, e), 0, SZ - dz); const q = this.cups[A].position.x > this.cups[B].position.x; R = on(this.cups[q ? B : A], -1); L = on(this.cups[q ? A : B], 1);
        if (u >= 1) { this.slot[A] = s.b; this.slot[B] = s.a; this.i++; this.t = 0; this.place(); f.snd.sfx('hitWood', .1 + .12 * Math.random(), 1.9 + Math.random() * .5, 0, 10) || f.snd.tick(); if (this.i === this.seq.length) { this.a = 0; this.sp = 2; this.at0 = this.cups.map(c => c.position.clone()); f.snd.sfx('swish', .5, .8); } }
      } else { // lopuksi kaikki kolme samaan pyöritykseen: järjestys arvotaan tasan, eikä sitä voi seurata edes kuva kerrallaan
        const k = smooth(0, IN, t), o = smooth(IN + SPIN, IN + SPIN + OUT, t), fast = smooth(.05, IN + .25, t) * (1 - smooth(IN + SPIN - .05, IN + SPIN + .2, t)); this.a += dt * 2 * Math.PI * (2 + 13 * fast); const mid = t > IN + SPIN * .5; if (mid && !this.swapped) { this.swapped = true; this.slot = [...this.fin]; }
        this.cups.forEach((c, i) => { const h = this.a + this.slot[i] * 2.0944, x = Math.cos(h) * RO, z = SZ - .02 + Math.sin(h) * RO; c.visible = fast < .8; if (!mid) c.position.set(lerp(this.at0[i].x, x, k), 0, lerp(this.at0[i].z, z, k)); else c.position.set(lerp(x, slotX(this.slot[i]), o), 0, lerp(z, SZ, o)); }); this.sm.visible = fast > .02; this.smM.opacity = smooth(.25, .85, fast); this.bet3.visible = false; const q = this.a * .5; R = w(-.12 + .02 * Math.cos(q), .1, SZ - .1 + .025 * Math.sin(q)); L = w(.12 + .02 * Math.cos(q + 2), .1, SZ - .1 + .025 * Math.sin(q + 2)); this.wh = (this.wh || 0) - dt; if (this.wh < 0 && fast > .3) { this.wh = .07; f.snd.sfx('hitWood', .1, 2.2 + Math.random() * .5, 0, 10); }
        if (t >= IN + SPIN + OUT) { this.st = 'pick'; this.t = 0; this.sel = 1; this.sm.visible = false; this.swapped = false; this.bet3.visible = true; for (const c of this.cups) c.visible = true; this.place(); this.draw(); }
      }
      const b = this.cups[this.ball].position; this.bet3.position.set(b.x, .001, b.z);
    } else if (this.st === 'pick') { R = w(-.3, .05, -.24); L = w(.3, .05, -.24); }
    else if (this.st === 'end') { // valittu kuppi nousee, häviön jälkeen näytetään, missä panos oli
      const all = smooth(1.15, 1.4, t), dn = 1 - smooth(2.5, 2.8, t); this.lift = [0, 1, 2].map(k => k === this.cup ? smooth(.12, .42, t) * dn : this.hit || k !== this.ball ? 0 : all * dn); this.place(); const a = this.cups[this.cup], b = this.cups[this.ball], pr = (c, on1) => { if (c.position.x < (c === b && a.position.x < .05 ? -.05 : .05)) R = on1 ? on(c, -1) : R; else L = on1 ? on(c, 1) : L; }; if (t < 2.85) pr(a, t < (this.hit ? 2.8 : 2.85)); if (!this.hit && t > .95 && t < 2.85) pr(b, true);
      if (!this.paid && t > .4) { this.paid = true; this.pay(); } if (t > 2.6 && this.won) this.bet3.visible = false; if (t >= 2.85) { this.st = 'bet'; this.t = 0; this.paid = false; this.bet3.visible = false; this.lift = [0, 0, 0]; this.slot = [0, 1, 2]; this.ball = 1; this.place(); if (f.game) f.game.busy = 0; this.fit(); this.draw(); }
    }
    this.ring.visible = this.st === 'pick' || (this.st === 'end' && t < .4); this.ring.position.x = damp(this.ring.position.x, slotX(this.sel), 22, dt); this.hR = this.ease(this.hR, R, dt); this.hL = this.ease(this.hL, L, dt); this.hands(this.hR, this.hL);
  }
  ease(h, p, dt) { h ||= V(p.x, p.y, p.z); const k = 1 - Math.exp(-(this.st === 'mix' ? 45 : 14) * dt); h.x += (p.x - h.x) * k; h.y += (p.y - h.y) * k; h.z += (p.z - h.z) * k; return h; }
  // --- Paneeli ---
  panel() {
    const T = this.T, p = this.p; this.info = el('p'); this.hist = el('div', 'rh'); const top = el('div', 'rt'); top.append(this.info, this.hist); const st = this.sr = el('label', 'rs'), i = this.sl = el('input'); i.type = 'range'; i.min = 0; i.step = 1; i.setAttribute('aria-label', T.stake); i.oninput = () => this.bet(+i.value); i.onchange = () => i.blur(); st.append(el('span', '', T.stake), this.sv = el('b'), i);
    this.rg = el('div', 'rg'); this.cb = T.c.map((n, k) => { const b = el('button', 'bk'); b.append(el('b', '', n)); b.onclick = () => { b.blur(); this.sel = k; this.choose(); }; this.rg.append(b); return b; }); this.gb = el('button', 'go'); this.gb.onclick = () => { this.gb.blur(); this.go(); }; this.q = el('button', 'cl', T.close); this.q.onclick = () => { if (!this.f.game?.busy) this.f.quit(); };
    const f = el('div', 'rf'); f.append(this.gb, this.q); const side = el('div', 'rr'); side.append(st, this.rg, f); const main = el('div', 'rm'); main.append(side); p.replaceChildren(top, main); if (!this.f.W.ui.isTouch) p.append(el('small', '', keyText(T.how)));
  }
  draw() {
    if (!this.p) return; const T = this.T, s = this.st, pk = s === 'pick', bt = s === 'bet'; if (this.lang !== T) { this.lang = T; this.panel(); } this.p.classList.toggle('busy', !pk && !bt); this.p.classList.toggle('win', !!this.won); this.sr.hidden = this.q.hidden = !bt; this.rg.hidden = !pk; this.cb.forEach((b, i) => b.classList.toggle('on', i === this.sel));
    if (bt) { const L = stakes(this.f.cash), i = this.fit(); this.sl.max = Math.max(0, L.length - 1); this.sl.value = i; this.sl.style.setProperty('--p', `${L.length > 1 ? i / (L.length - 1) * 100 : 100}%`); this.sv.textContent = eur(this.stake) + (i && i === L.length - 1 ? `  (${T.all})` : ''); } this.gb.textContent = pk ? T.lift : `${T.go} ${eur(this.stake)}`; this.gb.disabled = bt && this.stake > this.f.cash;
    this.info.textContent = this.msg || (s === 'look' ? T.look : s === 'mix' ? T.mix : pk ? T.pick : s === 'end' ? '…' : `${T.idle} ${eur(this.stake * 3)}`); this.hist.replaceChildren(...this.last.map(([n, w]) => el('i', w ? 'gr' : 'rd', n)));
  }
  view(cam) { this.cam = cam; const n = innerWidth < innerHeight, k = this.vk = lerp(this.vk ?? 0, this.st === 'bet' ? 0 : 1, .06); cam.position.set(KP.x, 1.7 - .04 * k, KP.z + (n ? 1.3 : 1.22) - .2 * k); cam.lookAt(KP.x, 1.06 - .05 * k, KP.z - .2); return n ? 68 : 54; }
}

// --- Lukitut pelit: suojakangas pelin päällä ja kyltti, joka kertoo, missä mapissa peli aukeaa ---
// w, d = jalanjälki, h = korkeus, r = kulman pyöristys, dome = kohouma keskellä, y0 = helman korkeus lattiasta
export function drape(w, d, h, { r = .2, dome = 0, y0 = .03, flare = .07, seed = 0 } = {}) {
  const LA = [], N = 340, M = 26, P = [], I = [], a = w / 2 - r, b = d / 2 - r, per = [2 * a, Math.PI / 2 * r, 2 * b, Math.PI / 2 * r, 2 * a, Math.PI / 2 * r, 2 * b, Math.PI / 2 * r], L = per.reduce((s, v) => s + v, 0);
  const edge = s => { s = ((s % L) + L) % L; let i = 0; while (s > per[i] && i < 7) s -= per[i++]; const q = per[i] ? s / per[i] : 0, arc = (cx, cz, a0) => { const t = a0 + q * Math.PI / 2; return [cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t), 1 - Math.abs(q * 2 - 1)]; }; return [[a - 2 * a * q, b + r, 0, 1, 0], arc(-a, b, Math.PI / 2), [-a - r, b - 2 * b * q, -1, 0, 0], arc(-a, -b, Math.PI), [-a + 2 * a * q, -b - r, 0, -1, 0], arc(a, -b, -Math.PI / 2), [a + r, -b + 2 * b * q, 1, 0, 0], arc(a, b, 0)][i]; };
  // sametti laskeutuu kulmista ja reunalta pehmeinä putkina: harjanteet leveitä, laaksot teräviä, osa laskoksista yhtyy helmaa kohti
  const K = Math.max(8, Math.round(L / .25)), T = 8; for (let j = 0; j <= M; j++) for (let i = 0; i < N; i++) {
    const s = i / N * L, [x, z, nx, nz, cor] = edge(s), a0 = s / L * Math.PI * 2, u = a0 * K / 2 + 1.1 * Math.sin(a0 * 3 + seed) + .5 * Math.sin(a0 * 7 + seed * 2.1), ri = Math.pow(Math.abs(Math.sin(u)), .62), iso = .5 + .5 * Math.sin(a0 * 5 + seed * 1.7), ko = .62 + .38 * iso;
    if (j <= T) { const k = j / T, q = Math.sin(k * Math.PI / 2), e = 1 - Math.pow(k, 5), m = k ** 6; P.push(x * q + nx * .012 * ri * m, h - .02 * (1 - e) + dome * (1 - k * k) ** 2 + .004 * Math.sin(x * q * 23 + seed) * Math.sin(z * q * 19) * k, z * q + nz * .012 * ri * m); LA.push(.9 + .1 * ri * m, -1 + k, s); }
    else { const t = (j - T) / (M - T), y = lerp(h - .02, y0, Math.pow(t, .9)), g = smooth(0, .5, t), ho = Math.abs(Math.sin(u * .5 + .4)) ** .7, am = flare > .03 ? 1 : flare * 14, amp = (.012 + (.06 + .05 * cor) * g) * am, f = lerp(ri, ho, .35 * t) * ko, out = .012 + flare * .55 * Math.pow(t, 1.4) * (1 + cor) + amp * f; P.push(x + nx * out, y + .014 * (1 - f) * t * t, z + nz * out); LA.push(lerp(1, .3 + .7 * smooth(.1, .8, f), .35 + .65 * g), t * (h - y0), s); }
  }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const p = j * N + i, q = j * N + (i + 1) % N; I.push(p, q, p + N, q, q + N, p + N); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('laskos', new THREE.Float32BufferAttribute(LA, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// milloin peli aukeaa: montako pomoa on voitettu, eli monesko uusi mappi on auki
export const OPEN = { slot: 0, kup: 1, sha: 1, roul: 2, dart: 3, kisa: 3, bj: 4, box: 5 };
