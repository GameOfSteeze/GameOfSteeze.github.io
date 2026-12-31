// Lentoradat: jokaisella mapilla oma rengasrata kopterille (alas ja ylös) ja koneelle (kierros). Hehkuvat renkaat leijuvat ilmassa, ja reitti kulkee vuoroin läheltä maastoa ja ylempää.
import * as THREE from 'three';
import * as W from './world.js';
import { rng, clamp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const L = { fi: { go: 'Lentorata', gate: 'Rengas', miss: 'Ohi, +3 s', cut: 'Pylväs meni, +2 s', fin: 'Maali', rec: 'Uusi ennätys', best: 'Ennätys', gold: 'Kulta', silver: 'Hopea', bronze: 'Pronssi', off: 'Rata keskeytyi', tip: 'Mitä nopeampi, sitä enemmän rahaa', end: 'Maali', start: 'Lähtö', nopen: 'Puhdas lento' },
  en: { go: 'Air race', gate: 'Ring', miss: 'Missed, +3 s', cut: 'Pylon hit, +2 s', fin: 'Finish', rec: 'New record', best: 'Record', gold: 'Gold', silver: 'Silver', bronze: 'Bronze', off: 'Race cancelled', tip: 'The faster you fly, the more you earn', end: 'Finish', start: 'Start', nopen: 'Clean flight' } };
const time = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0').replace('.', ',')}`, eur = n => Math.round(n).toLocaleString('fi') + ' €';
// Mapin luonne: mutkan leveys, mutkien tiheys ja vaihe
const SWAY = { kaira: [26, 1, 0], neulat: [34, 1.25, 1], betoni: [6, 1.6, 2], kirsikka: [24, 1.5, .5], vuono: [40, .9, 2.4], jatti: [30, 1.1, 1.6], jaaluola: [12, 1.2, .7], kristalli: [12, 1.3, 1.9], metsa: [22, 1.7, 3] };
export const BASE = { heli: 3000, jet: 8000 };
// Palkkio: vertailuajassa BASE, siitä jyrkästi ylös, kun aika paranee
export const prize = (kind, par, t, rate) => Math.round(BASE[kind] * rate * clamp(Math.pow(par / t, 5), .1, 6) / 10) * 10;

export function course(kind) { // [{x, d, yaw, w, top, y:[maa vasen, oikea]}] ja vertailuaika
  const jet = kind === 'jet', S = SWAY[W.MAP.id] || [26, 1.2, 0], R = rng(jet ? 911 : 407), gap = jet ? 165 : 78, w = jet ? 36 : 23, a0 = jet ? 190 : 118, a1 = W.LEN - (jet ? 130 : 96), n = Math.round((a1 - a0) / gap), P = [], tight = W.MAP.id === 'betoni';
  const line = (i, m, off, back) => { const u = i / m, d = back ? lerp(a1, a0, u) : lerp(a0, a1, u), k = Math.sin((i * S[1] * (jet ? .9 : 1.15)) + S[2] + (back ? 2 : 0)); return { x: W.cx(d) + (off + k * S[0] * (jet ? 1.15 : 1)) * (tight ? .5 : 1) + (R() - .5) * 8, d }; };
  if (!jet) for (let i = 0; i <= n; i++) P.push(line(i, n, 0));
  else { const o = tight ? 4 : 42; for (let i = 0; i <= n; i++) P.push(line(i, n, -o)); const c = W.cx(a1 + 60); P.push({ x: c, d: Math.min(W.LEN + 40, a1 + 112), turn: 1 }); for (let i = 0; i <= n; i++) P.push(line(i, n, o, 1)); }
  // luola radan varrella: kopteri lentää sen läpi pienemmistä renkaista, kone sen yli
  const LU = !W.MAP.look.cave && W.MAP.luola; if (LU && !jet) { const a = LU[0] - 14, b = LU[1] + 14, m = Math.round((b - a) / 39), k = P.findIndex(p => p.d > a - 26), N = Array.from({ length: m + 1 }, (_, i) => { const d = lerp(a, b, i / m); return { x: W.cx(d), d, in: 1 }; }), e = P.findIndex(p => p.d > b + 40); P.splice(k, e - k, ...N); }
  const free = (x, d, r) => { let c = 0; for (const o of W.obstacles) { if (o.gone || Math.abs(o.d - d) > 16) continue; const l = Math.hypot(o.x - x, o.d - d) - (o.r || Math.max(o.hw || 0, o.hl || 0)); if (l < r) c += (r - l) * (o.h > 9 ? 2 : 1); } return c; };
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; p.yaw = p.turn ? Math.atan2(-(p.x - a.x), p.d - a.d) : Math.atan2(-(b.x - a.x), b.d - a.d); p.w = w; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), lx = c * w / 2, ld = -s * w / 2;
    let best = 1e9, bx = p.x, bd = p.d; if (!p.in) for (const e of [0, 6, -6, 12, -12, 18, -18, 25, -25]) for (const f of [0, 8, -8]) { const x = p.x + e * (tight ? .5 : 1), d = p.d + f, q = free(x - lx, d + ld, 2.5) * 3 + free(x + lx, d - ld, 2.5) * 3 + free(x, d, w * .5) * 1.5 + Math.abs(e) * .12 + Math.abs(f) * .1 + (Math.abs(x - W.LIFTX) < w / 2 + 6 ? 60 : 0) + 1.2 * Math.abs(W.height(x - lx, d + ld) - W.height(x + lx, d - ld)) / 4; if (q < best) { best = q; bx = x; bd = d; } }
    p.x = bx; p.d = bd; p.L = [bx - lx, bd + ld]; p.R = [bx + lx, bd - ld]; p.y = [W.height(...p.L), W.height(...p.R)]; let g = Math.max(...p.y); for (const u of [-.3, 0, .3]) g = Math.max(g, W.height(bx + u * 2 * lx, bd - u * 2 * ld)); p.floor = g; p.r = jet ? 16 : 10.5; p.cy = g + p.r + (i === 0 ? (jet ? 24 : 8) : (jet ? [9, 30, 14, 46] : [3, 11, 5, 20])[(i * 3 + (S[2] * 7 | 0)) % 4]); if (p.in) { p.r = 6.2; p.cy = W.height(bx, bd) + 8.4; } else if (LU && !jet && bd > LU[0] - 110 && bd < LU[1] + 110) p.cy = g + p.r + 2; if (LU && jet && bd > LU[0] - 30 && bd < LU[1] + 30) p.cy = Math.max(p.cy, g + 62); if (W.MAP.look.cave) p.cy = Math.min(p.cy, W.roof(bx, bd) - p.r - 7);
  });
  // renkaiden väli ei saa osua maahan eikä esteisiin: nostetaan molempia päitä tarpeen mukaan
  const tilaa = jet ? 12 : 6; for (let z = 0; z < 6; z++) for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i]; if (a.in && b.in || W.MAP.look.cave) continue; let up = 0; const l = Math.hypot(b.x - a.x, b.d - a.d); for (let k = 0; k <= 16; k++) { const u = k / 16, x = lerp(a.x, b.x, u), d = lerp(a.d, b.d, u), y = lerp(a.cy, b.cy, u); let n = W.height(x, d) + tilaa; for (const o of W.obstacles) { if (o.gone || Math.abs(o.d - d) > 16 || Math.abs(o.x - x) > 16) continue; if (Math.hypot(o.x - x, o.d - d) < (o.r || Math.max(o.hw || 0, o.hl || 0)) + 3 + l / 32) if (o.h > 40) { const e = (x < o.x ? -1 : 1) * 2.5; if (!a.in) a.x += e; if (!b.in) b.x += e; } else n = Math.max(n, W.height(o.x, o.d) + (o.h || 0) + 3.5); } up = Math.max(up, n - y); } if (up > 0) { if (!a.in) a.cy += up; if (!b.in) b.cy += up; } }
  for (const p of P) p.top = p.cy + p.r;
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].d - P[i - 1].d, P[i].floor - P[i - 1].floor); return { P, len, par: len / (jet ? 68 : 31) };
}
export class AirRace {
  // o: scene, opt, store, ui, snd, rate(), pay(n), cam
  constructor(o) {
    Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.g = null; this.t = -1; this.i = 0; this.dn = 1; this.msg = 0;
    const mk = (id, h) => { const e = document.createElement('div'); e.id = id; e.hidden = true; e.innerHTML = h; document.body.append(e); return e; }; this.hud = mk('rata', '<b></b><span></span><i></i>'); this.res = mk('ratatulos', '<i></i><b></b><strong></strong><span></span>'); this.arr = mk('rataway', '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 3 37 34 20 26 3 34Z"/></svg><b></b>');
  }
  l(k) { return L[this.opt.lang]?.[k] || L.en[k]; }
  key() { return `${W.MAP.id}_${this.kind}${this.kind === 'heli' && this.dn < 0 ? '_u' : ''}`; }
  get rec() { return this.store.get('lento', {})[this.key()]; }
  show(p) { // rata näkyviin, kun lentäjä nousee ohjaimiin
    this.hide(); if (p.car || p.guest) return; const kind = this.kind = p.jet ? 'jet' : 'heli', C = this.c = course(kind), n = C.P.length * 2; this.dn = 1; this.fall = new Float32Array(n); this.g = new THREE.Group(); this.scene.add(this.g);
    // rengas: kirkas reuna, sisällä juoksevat nuolet kertovat lentosuunnan
    this.glow = [0, 1, 2].map(k => { const o = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.5), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: [1, .7, .45][k] }, hit: { value: 0 }, c: { value: new THREE.Color('#ffc21a') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; varying float z; void main(){ u = uv * 2.5 - 1.25; vec4 p = modelViewMatrix * vec4(position, 1.); z = -p.z; gl_Position = projectionMatrix * p; }', fragmentShader: `varying vec2 u; varying float z; uniform float t, k, hit; uniform vec3 c; void main(){ float r = length(u), a = atan(u.y, u.x), w = .034 + .00012 * z, rim = smoothstep(w * 1.7, w * .7, abs(r - .97)), dash = smoothstep(.014, .0, abs(r - .84) - .014) * step(.35, fract(a * 3.8197 - t * .9)), halo = exp(-abs(r - .97) * 13.) * .5, inn = smoothstep(.97, .5, r) * .05 * (1. - step(.97, r));
      float s = rim + dash * .7 + halo * (.8 + .2 * sin(t * 4.)) + inn; float e = abs(r - .97), core = smoothstep(w * .55, w * .2, e), ol = smoothstep(w * 2.7, w * 2., e) * (1. - rim) * .6; vec3 q = mix(c * (1. + .9 * rim), vec3(1.5), core * .55); q = mix(q, vec3(.02, .018, .05), ol / max(ol + rim + halo * .6, .001)); s += ol; s *= smoothstep(4., 16., z); if (s < .004) discard; gl_FragColor = vec4(q, clamp(s * k, 0., 1.)); }` })); o.renderOrder = 7; o.frustumCulled = false; this.g.add(o); return o; });
    this.reset(p); this.share?.flown();
  }
  // kaverin rata: samat pylväät ilman peliä
  guest(kind) { const g = Object.create(this); g.g = null; g.t = -1; g.share = null; g.hud = {}; g.arr = {}; g.show({ jet: kind === 'jet', pos: { x: 0, y: 0, z: 0 } }); for (const o of g.glow) o.visible = false; return g; }
  hide() { if (!this.g) return; if (this.t >= 0) this.stop(true); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); }); this.g.removeFromParent(); this.g = null; this.hud.hidden = this.arr.hidden = true; this.share?.flown(); }
  place() {}
  at(i) { const P = this.c.P; return P[this.dn > 0 ? i : P.length - 1 - i]; }
  dir(p) { return this.dn > 0 ? [-Math.sin(p.yaw), Math.cos(p.yaw)] : [Math.sin(p.yaw), -Math.cos(p.yaw)]; }   // [x, d]
  // lähtö siitä päästä, kumpi on lähempänä (kopteri); kone aina alusta
  reset(p) { this.t = -1; this.i = 0; this.pen = 0; this.idle = 0; if (this.kind === 'heli') { const P = this.c.P, a = P[0], b = P[P.length - 1]; this.dn = Math.hypot(p.pos.x - a.x, p.pos.z + a.d) <= Math.hypot(p.pos.x - b.x, p.pos.z + b.d) ? 1 : -1; } this.prev = null; this.aim(); this.label(); this.hud.hidden = true; }
  aim() { for (const k of [0, 1, 2]) { const o = this.glow[k], p = this.i + k < this.c.P.length ? this.at(this.i + k) : null; o.visible = !!p; if (!p) continue; const last = this.i + k === this.c.P.length - 1; o.position.set(p.x, p.cy, -p.d); o.rotation.y = p.yaw; o.scale.set(p.r, p.r, 1); o.material.uniforms.c.value.set(this.t < 0 && !k ? '#41e07a' : last ? '#ff2a1a' : '#ff8a00'); } }
  label() { this.txt = this.t < 0 ? `${this.l('go')}: ${this.l('start')}` : this.i === this.c.P.length - 1 ? this.l('end') : `${this.i} / ${this.c.P.length - 1}`; }
  note(t, good) { const e = this.hud.lastChild; e.textContent = t; e.className = good ? 'hyva' : 'huono'; this.msg = 1.7; }
  stop(quiet) { this.t = -1; this.hud.hidden = true; if (!quiet) this.ui.toast(this.l('off')); }
  step(dt, p) {
    if (!this.g) return; const q = p.pos, C = this.c, P = C.P; if (p.lost) { if (this.t >= 0) this.stop(); return; } this.clock = (this.clock || 0) + dt; for (const g of this.glow) g.material.uniforms.t.value = this.clock;
    if (this.t >= 0) { this.t += dt; this.idle += dt; if (this.idle > 30) { this.stop(); this.reset(p); return; } } else if (this.kind === 'heli' && (this.chk = (this.chk || 0) + dt) > 1) { this.chk = 0; const o = this.dn, e = this.prev; this.reset(p); if (o === this.dn) this.prev = e; }
    const g = this.at(this.i), [ux, ud] = this.dir(g), rx = q.x - g.x, rd = -q.z - g.d, f = rx * ux + rd * ud, u = rx * ud - rd * ux; if (this.prev && this.prev.f < 0 && f >= 0 && Math.abs(u) < 130) { const ok = Math.hypot(u, q.y - g.cy) < g.r + 1.5; if (this.t < 0) { if (ok) this.begin(); } else { if (!ok) { this.pen += 3; this.note(this.l('miss')); this.snd.tick?.(); } this.pass(ok, p); } this.prev = null; } else this.prev = { f };
    if (this.t >= 0) { const e = this.hud, s = time(this.t + this.pen); if (e.firstChild.textContent !== s) e.firstChild.textContent = s; const n = `${this.l('gate')} ${this.i} / ${P.length - 1}`; if (e.children[1].textContent !== n) e.children[1].textContent = n; if (this.msg > 0 && (this.msg -= dt) <= 0) e.lastChild.textContent = ''; }
    if (this.shown > 0 && (this.shown -= dt) <= 0) this.res.hidden = true;
  }
  begin() { this.t = 0; this.i = 1; this.pen = 0; this.idle = 0; this.split = [0]; this.fall.fill(0); this.res.hidden = true; this.hud.hidden = false; this.note(this.l('tip'), true); this.msg = 3; this.snd.sfx?.('whistle', .6) || this.snd.tick?.(); this.aim(); this.label(); }
  pass(ok, p) {
    const T = this.t + this.pen, R = this.rec; this.split[this.i] = T; this.idle = 0; if (ok) { this.snd.hit?.(620 + this.i * 14, 900 + this.i * 14, .1, .12, .3, 3000); const o = R?.s?.[this.i]; if (o != null) { const dl = T - o; this.note(`${dl > 0 ? '+' : '−'}${Math.abs(dl).toFixed(1).replace('.', ',')} s`, dl <= 0); } }
    if (++this.i < this.c.P.length) { this.aim(); this.label(); return; }
    // maali
    const par = this.c.par, best = R?.t, isRec = best == null || T < best, full = prize(this.kind, par, T, this.rate()), n = isRec ? full : Math.round(full * .5 / 10) * 10, md = T <= par ? 'gold' : T <= par * 1.15 ? 'silver' : T <= par * 1.4 ? 'bronze' : ''; if (isRec) this.store.set('lento', { ...this.store.get('lento', {}), [this.key()]: { t: +T.toFixed(2), s: this.split.map(v => +v.toFixed(2)) } });
    this.pay(n); this.snd.bank?.('win', .8); const [a, b, c, d] = this.res.children; this.res.className = md; a.textContent = `${md ? this.l(md) + ' · ' : ''}${isRec ? this.l('rec') : this.l('fin')}`; b.textContent = time(T); c.textContent = '+' + eur(n); d.textContent = [`${this.l('gold')} ${time(par)}`, `${this.l('silver')} ${time(par * 1.15)}`, isRec ? this.pen ? '' : this.l('nopen') : `${this.l('best')} ${time(best)}`].filter(Boolean).join(' · '); this.res.hidden = false; this.shown = 7; this.last = { T, n, md, par };
    this.reset(p); this.hud.hidden = true;
  }
  // nuoli seuraavalle portille, ruudun reunassa jos portti ei näy
  draw(cam, on) {
    const e = this.arr; if (this.g) this.g.visible = on; if (!on || !this.g || !this.res.hidden && this.t < 0) { e.hidden = true; if (!on) this.hud.hidden = true; return; } if (this.t >= 0) this.hud.hidden = false; const p = this.at(this.i), w = innerWidth, h = innerHeight, v = (this.v ||= V()).set(p.x, p.top + 1.5, -p.d), D = Math.hypot(cam.position.x - p.x, cam.position.z + p.d); v.applyMatrix4(cam.matrixWorldInverse); const back = v.z > -.5; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -y; }
    const mx = 1 - Math.min(.5, 150 / w), out = back || Math.abs(x) > mx || y > .62 || y < -.55; let rot = 180; if (out) { const k = Math.min(mx / Math.max(1e-3, Math.abs(x)), .56 / Math.max(1e-3, Math.abs(y))); if (back || k < 1) { x *= k; y *= k; } rot = Math.atan2(x * w, y * h) * 57.3; }
    e.hidden = false; e.style.transform = `translate(${((x * .5 + .5) * w).toFixed(1)}px,${((.5 - y * .5) * h).toFixed(1)}px) translate(-50%,${out ? '-50' : '-100'}%)`; e.firstChild.style.transform = `rotate(${rot.toFixed(1)}deg)`; const t = `${this.txt}  ${Math.round(D / 10) * 10} m`; if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
  }
}
