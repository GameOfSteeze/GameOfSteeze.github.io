// Piilotetut aarteet: joka mapissa yksi, kaukana ladun ulkopuolella. Pieni merkki lumessa, helinä lähellä ja kunnon löytöhetki.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { clamp, lerp, smooth } from './util.js';
const R = Math.random, rnd = (k = 1) => (R() - .5) * 2 * k;
// Palkkio pomoja kaadettu 0..6: ensin yhden tai kahden aseen verran, lopussa miljoona
export const PRIZE = [1000, 5000, 20000, 60000, 150000, 400000, 1000000];
// f = kohta rinteessä, s = puoli laskijasta katsoen; toinen paikka on pelin läpäisseelle
const T = {
  kaira: { at: [[.36, -1], [.8, 1]], wood: '#6d4526', iron: '#3a3d42', round: 1, fi: ['Kullankaivajan arkku', 'Kullankaivaja jätti lapionsa hankeen pystyyn eikä ehtinyt hakea sitä.'], en: ["Gold digger's chest", 'The gold digger left his shovel standing in the snow and never came back for it.'] },
  neulat: { at: [[.62, 1], [.3, -1]], wood: '#54707f', iron: '#b9c4cc', round: 0, fi: ['Jäätikön arkku', 'Köysistö hävisi jäätikölle. Hangesta näkyy enää yksi jäähakku.'], en: ['Glacier coffer', 'A rope team vanished on the glacier. Only one ice axe still shows.'] },
  betoni: { at: [[.3, 1], [.7, -1]], wood: '#4b5157', iron: '#22252a', round: 0, fi: ['Ryöstäjän kassakaappi', 'Pakoauto löytyi, saalis ei. Joku merkitsi paikan liikennekartiolla, jota kukaan ei kaipaa.'], en: ["Robber's safe", 'They found the getaway car but not the loot. Someone marked the spot with a traffic cone nobody misses.'] },
  kirsikka: { at: [[.72, -1], [.34, 1]], wood: '#7c1218', iron: '#d2a640', round: 0, fi: ['Samurain arkku', 'Viimeinen lyhty sammui kauan sitten. Se seisoo yhä vartiossa.'], en: ["Samurai's chest", 'The last lantern went out long ago. It still stands guard.'] },
  vuono: { at: [[.4, -1], [.74, 1]], wood: '#5a3a22', iron: '#9a6b2f', round: 1, fi: ['Merirosvon arkku', 'Ankkuri ei kuulu rinteeseen. Yksi on silti täällä.'], en: ["Pirate's chest", 'An anchor has no place on a slope. There is one here anyway.'] },
  jatti: { at: [[.5, 1], [.24, -1]], wood: '#1d1e22', iron: '#d7dbe0', round: 0, fi: ['Promoottorin salkku', 'Promoottori katosi kesken kisan. Hänen katkennut suksensa ei.'], en: ["Promoter's case", 'The promoter vanished mid-contest. His broken ski did not.'] },
  metsa: { at: [[.55, -1], [.82, 1]], wood: '#4a4029', iron: '#5d5246', round: 1, fi: ['Pontikankeittäjän kätkö', 'Pontikankeittäjä merkitsi kätkönsä tyhjällä pullolla kepin nokassa.'], en: ["Moonshiner's stash", 'The moonshiner marked his stash with an empty bottle on a stick.'] },
};
const L = { fi: { dig: 'Välilyönti: kaiva', dig_t: 'Hyppy: kaiva', got: 'AARRE LÖYTYI', of: 'aarretta löydetty', now: 'Palkkio nyt', gone: 'Löydetty', again: 'Uusi aarre piilotettu', head: 'Aarteet', how: 'Joka mapissa on yksi aarre syrjässä radalta. Kun kuulet helinän, olet lähellä. Palkkio kasvaa joka kaadetusta pomosta, joten myöhemmin löydetty on arvokkaampi. Kun olet kaatanut kaikki pomot, löytämiesi tilalle ilmestyy uusi aarre uuteen paikkaan.' },
  en: { dig: 'Space: dig', dig_t: 'Pop: dig', got: 'TREASURE FOUND', of: 'treasures found', now: 'Reward now', gone: 'Found', again: 'A new treasure is hidden', head: 'Treasures', how: 'Every map hides one treasure away from the run. A chime means you are close. The reward grows with every boss you beat, so a later find is worth more. Once every boss is down, a new treasure appears in a new spot for each one you have found.' } };
const eur = n => Math.round(n).toLocaleString('fi') + ' €';
export const TREASURES = Object.keys(T);
// Paikka: haetaan annetun kohdan ympäriltä tasainen ja esteetön kohta 13-21 m laatan reunasta. Sama kaikille pelaajille.
export function spot(id, k) {
  const [f, s] = T[id].at[k]; let best = null, bs = -1e9;
  for (let i = -22; i <= 22; i++) for (let j = 0; j < 5; j++) for (const sd of [s, -s]) {
    const d = W.LEN * f + i * 3.5, x = W.cx(d) + sd * (W.hw(d) + 13 + j * 2); if (d < 60 || d > W.LEN - 60 || Math.abs(x - W.LIFTX) < 9 || Math.hypot(x - W.SHOP.x, d - W.SHOP.d) < 34 || Math.hypot(x - W.STORE.x, d - W.STORE.d) < 16) continue;
    const h = W.height(x, d); if (h < W.SEA + 3) continue; let g = 0; for (const [a, b] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) g = Math.max(g, Math.abs(W.height(x + a, d + b) - h)); let c = 9, hid = 0;
    for (const o of W.obstacles) { if (Math.abs(o.d - d) > 16) continue; c = Math.min(c, Math.hypot(o.x - x, o.d - d) - o.r); if ((o.x - W.cx(o.d)) * sd > 0 && Math.abs(o.x - W.cx(o.d)) < Math.abs(x - W.cx(d)) && Math.abs(o.d - d) < 9) hid++; }
    if (c < 1.7 || W.onFeature(x, d) > .1) continue; const q = -g * 5 - Math.abs(i) * .12 + Math.min(hid, 8) * .35 + j * .3 - (sd === s ? 0 : 4) - (W.tunnels.some(t => d > t.d - 4 && d < t.d + t.L + 4) ? 3 : 0); if (q > bs) { bs = q; best = { x, d, s: sd }; }
  }
  return best;
}
export class Tresor {
  // o: scene, q, store, opt, ui, snd, spray, bits(), pay(n), beaten(), hero() = { x, y, z, yaw }, foot()
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.g = null; this.id = null; this.t = -1; this.chT = 0; this.e = document.createElement('div'); this.e.id = 'aarre'; this.e.hidden = true; document.body.append(this.e); }
  l(k) { return L[this.opt.lang][k]; }
  get found() { return this.store.get('aarteet', {}); }
  get count() { return Object.keys(this.found).length; }
  get prize() { return PRIZE[clamp(this.beaten(), 0, 6)]; }
  // mikä kätkö mapissa on nyt: 0, 1 (läpäisseen uusi) tai -1 = ei mitään
  slot(id = W.MAP.id) { const f = this.found[id]; if (!f) return 0; return this.beaten() >= 6 && f < 2 ? 1 : -1; }
  get busy() { return this.t >= 0 && this.t < 8.6; }
  drop() { this.g?.removeFromParent(); this.g?.traverse(o => o.geometry?.dispose()); this.g = this.c = null; this.id = null; this.t = -1; this.e.hidden = true; document.body.classList.remove('aarreon'); }
  build() {
    this.drop(); this.id = W.MAP.id; const k = this.k = this.slot(), D = T[this.id]; if (k < 0 || !D) return; const p = this.p = spot(this.id, k); if (!p) return; const y = W.height(p.x, p.d), g = this.g = new THREE.Group(); g.position.set(p.x, y, -p.d); this.scene.add(g);
    const m = (c, r = .6, me = .1, x = {}) => std({ color: c, roughness: r, metalness: me, ...x }, { key: 'aarre' + (x.emissive ? 'e' : '') }), add = (G, mt, o = g) => { const n = new THREE.Mesh(G, mt); n.castShadow = n.receiveShadow = true; o.add(n); return n; }, wood = m('#8a5a34', .8), iron = m('#565b61', .45, .7), M = this.mark = new THREE.Group(); g.add(M);
    // merkki, joka näkyy hangen läpi
    if (this.id === 'kaira') { M.rotation.z = .16; add(cyl(.018, .02, 1.05, 0, .42, 0, 10), wood, M); add(mergeGeo([box(.2, .035, .035, 0, .95, 0), box(.03, .12, .03, .09, .9, 0), box(.03, .12, .03, -.09, .9, 0)]), wood, M); }
    if (this.id === 'neulat') { M.rotation.z = -.3; add(cyl(.017, .02, .7, 0, .25, 0, 10), m('#c8381d', .5), M); add(mergeGeo([box(.34, .035, .025, .02, .6, 0), box(.09, .02, .09, -.17, .6, 0)]), iron, M); }
    if (this.id === 'betoni') { M.rotation.set(.1, 0, .22); add(mergeGeo([cyl(.03, .15, .46, 0, .2, 0, 20)]), m('#e2571b', .6), M); add(cyl(.062, .09, .1, 0, .27, 0, 20), m('#e9e9e6', .5), M); }
    if (this.id === 'kirsikka') { add(mergeGeo([cyl(.1, .13, .3, 0, .1, 0, 8), box(.3, .06, .3, 0, .28, 0), cyl(.04, .3, .16, 0, .6, 0, 4)]), m('#7b7f80', .95), M); add(mergeGeo([-1, 1].flatMap(a => [-1, 1].map(b => box(.05, .22, .05, a * .09, .42, b * .09)))), m('#7b7f80', .95), M); M.rotation.z = .07; }
    if (this.id === 'vuono') { M.rotation.set(-.2, .5, .35); const ring = new THREE.TorusGeometry(.09, .02, 8, 20).translate(0, .78, 0), arc = new THREE.TorusGeometry(.3, .035, 8, 20, Math.PI).rotateZ(Math.PI).translate(0, .22, 0); add(mergeGeo([ring, arc, box(.05, .75, .05, 0, .36, 0), box(.36, .04, .04, 0, .6, 0)]), m('#5e4335', .85, .4), M); }
    if (this.id === 'jatti') { M.rotation.set(-.35, .4, .2); add(mergeGeo([box(.1, .62, .02, 0, .2, 0), box(.1, .2, .02, 0, .55, .04, 0, .5)]), m('#c80d15', .4), M); }
    if (this.id === 'metsa') { M.rotation.z = .12; add(cyl(.016, .022, .8, 0, .3, 0, 8), wood, M); add(mergeGeo([cyl(.045, .045, .17, 0, .76, 0, 16), cyl(.016, .04, .06, 0, .64, 0, 16), cyl(.016, .016, .06, 0, .59, 0, 12)]), m('#2f5a35', .15, .1), M); }
    // arkku: runko, rautavanteet, kansi saranalla ja kulta sisällä
    const c = this.c = new THREE.Group(), w = m(D.wood, .62), b = m(D.iron, .38, .75); c.visible = false; g.add(c); const B = [box(1.06, .5, .05, 0, .3, .33), box(1.06, .5, .05, 0, .3, -.33), box(.05, .5, .66, .505, .3, 0), box(.05, .5, .66, -.505, .3, 0), box(1.06, .06, .7, 0, .06, 0)]; add(mergeGeo(B), w, c);
    const bands = [], bx = [-.36, .36]; for (const x of bx) bands.push(box(.09, .53, .74, x, .3, 0)); for (const x of [-.52, .52]) for (const z of [-.34, .34]) bands.push(box(.07, .53, .07, x, .3, z)); bands.push(box(1.1, .05, .74, 0, .07, 0)); const inner = add(box(.99, .02, .6, 0, .5, 0), m('#f2b632', .32, .85, { emissive: '#8a4d00', emissiveIntensity: .9 }), c); inner.visible = false; this.inner = inner; add(mergeGeo(bands), b, c);
    const h = this.lid = new THREE.Group(); h.position.set(0, .56, -.35); c.add(h); if (D.round) { const u = (r, l, x) => { const q = new THREE.CylinderGeometry(r, r, l, 24, 1, false, 0, Math.PI); q.rotateZ(Math.PI / 2); return q.scale(1, .72, 1).translate(x, 0, .35); }; const w2 = m(D.wood, .62, .1, { side: THREE.DoubleSide }), b2 = m(D.iron, .38, .75, { side: THREE.DoubleSide }); add(u(.355, 1.06, 0), w2, h); add(mergeGeo([...bx, -.5, .5].map(x => u(.372, .09, x))), b2, h); } else { add(box(1.06, .16, .7, 0, .08, .35), w, h); add(mergeGeo([...bx.map(x => box(.09, .18, .73, x, .085, .35)), box(1.09, .04, .73, 0, .02, .35)]), b, h); }
    this.lock = add(box(.15, .19, .05, 0, -.05, .72), m('#d2a640', .3, .85), h);
    // kolikot ja setelit lentävät arkusta ja jäävät hankeen
    const n = this.q.low ? 70 : 170, co = this.co = new THREE.InstancedMesh(new THREE.CylinderGeometry(.034, .034, .009, 14), m('#f5bb35', .26, .9, { emissive: '#7a4300', emissiveIntensity: .55 }), n), nb = this.q.low ? 16 : 40, bi = this.bi = new THREE.InstancedMesh(new THREE.PlaneGeometry(.16, .075, 3, 1), m('#5f9a63', .8, 0, { side: THREE.DoubleSide }), nb); { const a = bi.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.abs(a.getX(i)) * .25); bi.geometry.computeVertexNormals(); } for (const o of [co, bi]) { o.frustumCulled = false; o.visible = false; o.castShadow = o === co && !this.q.low; g.add(o); }
    this.parts = [...Array(n + nb)].map((_, i) => ({ b: i >= n, on: 0, at: R() * (i >= n ? 1.4 : 2.1), p: [0, 0, 0], v: [0, 0, 0], r: [R() * 6, R() * 6, R() * 6], w: [rnd(9), rnd(9), rnd(9)] })); this.n = n;
    const gl = this.glow = new THREE.Mesh(new THREE.ConeGeometry(.95, 2.6, 28, 1, true).rotateX(Math.PI).translate(0, 1.3, 0), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 }, t: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 P; void main(){ P = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 P; uniform float k, t; void main(){ float a = atan(P.x, P.z), r = .55 + .25 * sin(a * 7. + t * .9) + .2 * sin(a * 13. - t * 1.4); float h = 1. - clamp(P.y / 2.6, 0., 1.); gl_FragColor = vec4(vec3(1., .66, .2) * r * h * h * k * .55, 1.); }' })); gl.position.y = .5; gl.visible = false; gl.renderOrder = 7; c.add(gl);
    c.rotation.y = this.face = p.s > 0 ? -.5 : .5; const nn = W.normal(p.x, p.d, {}, .6); c.rotation.z = clamp(-nn.x, -.25, .25) * .6; c.rotation.x = clamp(nn.z, -.25, .25) * .6;
  }
  near(P) { return this.g && this.t < 0 && Math.hypot(P.x - this.p.x, P.z + this.p.d) < 2.3; }
  hint() { return this.l(this.ui.isTouch ? 'dig_t' : 'dig'); }
  start() { if (!this.g || this.t >= 0) return false; this.t = 0; this.digN = 0; this.a0 = null; document.body.classList.add('aarreon'); const n = this.amount = this.prize, f = { ...this.found }; f[this.id] = this.k ? 2 : this.beaten() >= 6 ? 2 : 1; this.store.set('aarteet', f); this.paid = 0; this.snd.sfx('hitSnow', .8, .9); return true; }
  // rahat tilille heti, kun kansi aukeaa; näytössä luku juoksee
  settle() { if (this.paid || this.t < 0) return; this.paid = 1; this.pay(this.amount); }
  step(dt, P, live) {
    if (this.id !== W.MAP.id || (this.k !== this.slot() && !this.busy && (!this.g || this.t < 0 || Math.hypot(P.x - this.p.x, P.z + this.p.d) > 70))) { if (this.t >= 0) this.settle(); this.build(); } const g = this.g; if (!g || !live) return; const X = this.p.x, Z = -this.p.d, D = Math.hypot(P.x - X, P.z - Z);
    if (this.t < 0) { g.visible = D < 160; if (D < 48) { if ((this.chT -= dt) <= 0) { this.chT = lerp(.75, 3.4, clamp(D / 48)); const v = .085 * Math.pow(1 - D / 52, 1.3); this.snd.hit(2093, 2085, .55, v, 0); setTimeout(() => this.snd.hit(3136, 3128, .7, v * .7, 0), 110); } if (D < 20 && R() < dt * 5) this.bits().add({ x: X + rnd(.5), y: g.position.y + .15, z: Z + rnd(.5) }, [0, 1.1 + R(), 0], .012, '#ffd873', .7); } return; }
    const t0 = this.t, t = this.t += dt, y = g.position.y, at = k => t0 < k && t >= k;
    if (t < 2.3) { const n = Math.floor(t / .42); if (n !== this.digN) { this.digN = n; this.snd.sfx('stepSnow', 1.2, .7) || this.snd.hit(300, 120, .12, .2, 1.2, 1600); for (let i = 0; i < 16; i++) { const a = R() * 6.28, v = 1 + R() * 2; this.spray.emit(X + Math.cos(a) * .3, y + .1, Z + Math.sin(a) * .3, Math.cos(a) * v, 1.6 + R() * 2.4, Math.sin(a) * v, .1 + R() * .25, .6, .4); } } this.mark.position.y = -t * .12; }
    if (at(2.3)) { this.face = Math.atan2(P.x - X, P.z - Z) + 1.15; this.c.visible = true; this.snd.sfx('landSnow', 1.2, .6) || this.snd.hit(90, 40, .5, .5, 1, 700); for (let i = 0; i < 46; i++) { const a = R() * 6.28, v = 1.5 + R() * 2.6; this.spray.emit(X + Math.cos(a) * .6, y + .1, Z + Math.sin(a) * .6, Math.cos(a) * v, 2 + R() * 2.5, Math.sin(a) * v, .2 + R() * .4, .9, .45); } }
    if (t > 2.3) { const u = clamp((t - 2.3) / .8), e = 1 - Math.pow(1 - u, 3); this.c.position.y = lerp(-1.05, -.05, e); this.c.rotation.y = this.face + (1 - e) * .5; { const F = this.face, a = .85 * e, z = -.8 * e; this.mark.position.set(a * Math.cos(F) + z * Math.sin(F), -.27, -a * Math.sin(F) + z * Math.cos(F)); } }
    if (at(3.35)) { this.snd.sfx('latch', 1, .7); } if (at(3.6)) { this.settle(); this.snd.sfx('doorOpen', .8, .7); this.snd.bank('win', .8); this.inner.visible = this.glow.visible = this.co.visible = this.bi.visible = true; this.show(); }
    if (t > 3.6) { const u = clamp((t - 3.6) / .65), e = 1 - Math.pow(1 - u, 3) + Math.sin(u * Math.PI) * .12; this.lid.rotation.x = -1.95 * e; this.glow.material.uniforms.k.value = smooth(3.6, 4.2, t) * (1 - .55 * smooth(7, 10, t)); this.glow.material.uniforms.t.value = t; this.coins(dt, t - 3.75); const k = clamp((t - 3.7) / 2.7), v = this.amount * (1 - Math.pow(1 - k, 3)); this.num.textContent = eur(k < 1 ? Math.round(v / 10) * 10 : this.amount); if (k < 1 && (this.tk = (this.tk || 0) - dt) <= 0) { this.tk = .13; this.snd.sfx('coins', .5, .9 + k * .5); } if (at(6.45)) this.snd.sfx('register', .8); }
    if (at(8.6)) { document.body.classList.remove('aarreon'); this.e.classList.add('pois'); setTimeout(() => { this.e.hidden = true; }, 600); }
  }
  coins(dt, t) {
    if (this.still) return; const o = this.O ||= new THREE.Object3D(), cy = this.c.position.y + .55; let mv = t < 6; this.parts.forEach((q, i) => { const M = q.b ? this.bi : this.co, j = q.b ? i - this.n : i; if (t < q.at) { o.scale.setScalar(0); o.position.set(0, 0, 0); o.updateMatrix(); M.setMatrixAt(j, o.matrix); return; }
      if (!q.on) { q.on = 1; const a = R() * 6.28, s = (q.b ? .5 : .7) + R() * 1.3; q.p = [rnd(.35), cy, rnd(.2)]; q.v = [Math.cos(a) * s, (q.b ? 2.6 : 3.1) + R() * 1.9, Math.sin(a) * s]; }
      if (q.on === 1) { const f = q.b ? 1.7 : .1, k = Math.exp(-f * dt); q.v[0] *= k; q.v[2] *= k; q.v[1] = q.b ? Math.max(-.8, q.v[1] * k - 5 * dt) : q.v[1] - 9.8 * dt; if (q.b) { q.v[0] += Math.sin(t * 5 + i) * dt * 1.5; } for (let a = 0; a < 3; a++) { q.p[a] += q.v[a] * dt; q.r[a] += q.w[a] * dt; }
        const gy = W.height(this.p.x + q.p[0], this.p.d - q.p[2]) - this.g.position.y + .012; if (q.p[1] < gy && q.v[1] < 0) { q.p[1] = gy; if (!q.b && q.v[1] < -1.6) { q.v[1] *= -.28; q.v[0] *= .4; q.v[2] *= .4; } else { q.on = 2; q.r = q.b ? [-Math.PI / 2 + rnd(.2), 0, R() * 6] : [rnd(.3), R() * 6, rnd(.3)]; } } }
      o.scale.setScalar(1); o.position.set(...q.p); o.rotation.set(...q.r); o.updateMatrix(); M.setMatrixAt(j, o.matrix); }); this.co.instanceMatrix.needsUpdate = this.bi.instanceMatrix.needsUpdate = true; if (!mv) this.still = true;
  }
  show() { const e = this.e, el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; n.textContent = x; return n; }; this.still = false; e.className = ''; e.hidden = false; this.num = el('b', '', eur(0)); e.replaceChildren(el('span', '', this.l('got')), this.num, el('i', '', T[this.id][this.opt.lang][0]), el('small', '', `${this.count} / ${TREASURES.length} ${this.l('of')}`)); }
  // kamera kiertää arkun ympäri laskijan puolelta
  view(cam, dt, P) { if (!this.busy) { this.cp = null; return false; } const t = this.t, X = this.p.x, Z = -this.p.d, y = this.g.position.y, a0 = Math.atan2(P.x - X, P.z - Z), a = (this.a0 ??= a0) + lerp(2.15, 1.05, smooth(0, 8.6, t)), D = lerp(3.4, 2.9, smooth(2, 5, t)) + .8 * smooth(5.5, 8, t), c = new THREE.Vector3(X + Math.sin(a) * D, 0, Z + Math.cos(a) * D); c.y = Math.max(y + 1.55, W.height(c.x, -c.z) + .7); if (!this.cp) this.cp = cam.position.clone(); this.cp.lerp(c, 1 - Math.exp(-4.5 * dt)); cam.position.copy(this.cp); cam.lookAt(X + (P.x - X) * .42, y + lerp(.6, 1.12, smooth(3, 5, t)), Z + (P.z - Z) * .42); return true; }
  // Tarina-sivun osio: löydetyt, palkkio ja arvoitus
  page() { const e = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }, u = e('ul', 'goals saga'), names = this.names; for (const id of TREASURES) { const k = this.slot(id), li = e('li', k < 0 ? 'ok' : k ? 'on' : ''), d = e('div'); d.append(e('b', '', names(id)), e('span', '', k < 0 ? T[id][this.opt.lang][0] : k ? this.l('again') + '. ' + T[id][this.opt.lang][1] : T[id][this.opt.lang][1])); li.append(d, e('i', '', k < 0 ? this.l('gone') : eur(this.prize))); u.append(li); } return [e('h2', 'th', `${this.l('head')} ${this.count} / ${TREASURES.length}`), e('p', 'mini', this.l('how')), u]; }
}
