// Lentoradat: jokaisella mapilla oma porttirata kopterille (alas ja ylös) ja koneelle (kierros). Portti on kahden ilmatäytteisen pylvään väli.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo } from './props.js';
import { rng, clamp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const L = { fi: { go: 'Lentorata', gate: 'Portti', miss: 'Ohi, +3 s', cut: 'Pylväs meni, +2 s', fin: 'Maali', rec: 'Uusi ennätys', best: 'Ennätys', gold: 'Kulta', silver: 'Hopea', bronze: 'Pronssi', off: 'Rata keskeytyi', tip: 'Mitä nopeampi, sitä enemmän rahaa', end: 'Maali', start: 'Lähtö', nopen: 'Puhdas lento' },
  en: { go: 'Air race', gate: 'Gate', miss: 'Missed, +3 s', cut: 'Pylon hit, +2 s', fin: 'Finish', rec: 'New record', best: 'Record', gold: 'Gold', silver: 'Silver', bronze: 'Bronze', off: 'Race cancelled', tip: 'The faster you fly, the more you earn', end: 'Finish', start: 'Start', nopen: 'Clean flight' } };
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
  const free = (x, d, r) => { let c = 0; for (const o of W.obstacles) { if (o.gone || Math.abs(o.d - d) > 16) continue; const l = Math.hypot(o.x - x, o.d - d) - (o.r || Math.max(o.hw || 0, o.hl || 0)); if (l < r) c += (r - l) * (o.h > 9 ? 2 : 1); } return c; };
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; p.yaw = Math.atan2(-(b.x - a.x), b.d - a.d); p.w = w; const c = Math.cos(p.yaw), s = Math.sin(p.yaw), lx = c * w / 2, ld = -s * w / 2;
    let best = 1e9, bx = p.x, bd = p.d; for (const e of [0, 6, -6, 12, -12, 18, -18, 25, -25]) for (const f of [0, 8, -8]) { const x = p.x + e * (tight ? .5 : 1), d = p.d + f, q = free(x - lx, d + ld, 2.5) * 3 + free(x + lx, d - ld, 2.5) * 3 + free(x, d, w * .3) + Math.abs(e) * .12 + Math.abs(f) * .1 + (Math.abs(x - W.LIFTX) < w / 2 + 6 ? 60 : 0) + 1.2 * Math.abs(W.height(x - lx, d + ld) - W.height(x + lx, d - ld)) / 4; if (q < best) { best = q; bx = x; bd = d; } }
    p.x = bx; p.d = bd; p.L = [bx - lx, bd + ld]; p.R = [bx + lx, bd - ld]; p.y = [W.height(...p.L), W.height(...p.R)]; let g = Math.max(...p.y); for (const u of [-.3, 0, .3]) g = Math.max(g, W.height(bx + u * 2 * lx, bd - u * 2 * ld)); p.floor = g; p.top = g + (jet ? 30 : 21);
  });
  let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].d - P[i - 1].d, P[i].floor - P[i - 1].floor); return { P, len, par: len / (jet ? 68 : 34.5) };
}
// Ilmatäytteinen kartio, korkeus 1: pullistuvat renkaat, joka toinen punainen. Köydet ja painosäkit erikseen.
function pylon(jet) {
  const r0 = jet ? 2.5 : 1.75, r1 = jet ? .75 : .5, N = 8, out = [[], []], seam = []; for (let k = 0; k < N; k++) { const p = []; for (let i = 0; i <= 8; i++) { const u = (k + i / 8) / N; p.push(new THREE.Vector2(lerp(r0, r1, u) * (1 + .055 * Math.sin(i / 8 * Math.PI)), u)); } if (k === N - 1) p.push(new THREE.Vector2(r1 * .6, 1.012), new THREE.Vector2(.01, 1.018)); out[k % 2].push(new THREE.LatheGeometry(p, 26)); }
  const foot = [new THREE.LatheGeometry([[r0 + 2.6, -2.2], [r0 + 1.5, -.35], [r0 + .9, .16], [r0 + .1, .42], [r0 - .3, .5]].map(q => new THREE.Vector2(...q)), 26)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, g = new THREE.SphereGeometry(.5, 12, 8).scale(1.25, .55, .8).rotateY(-a + 1.57).translate(Math.cos(a) * (r0 + .55), .5, Math.sin(a) * (r0 + .55)); seam.push(g); }
  return { red: mergeGeo(out[0]), white: mergeGeo(out[1]), foot: mergeGeo(foot), sack: mergeGeo(seam) };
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
    this.hide(); if (p.car || p.guest) return; const kind = this.kind = p.jet ? 'jet' : 'heli', C = this.c = course(kind), G = pylon(kind === 'jet'), n = C.P.length * 2; this.dn = 1; this.g = new THREE.Group(); this.scene.add(this.g);
    const m = (c, r, k = 'pylvas') => std({ color: c, roughness: r }, { key: k }), I = (g, mt, sh = true) => { const o = new THREE.InstancedMesh(g, mt, n); o.frustumCulled = false; o.castShadow = sh; o.receiveShadow = true; this.g.add(o); return o; };
    this.red = I(G.red, m('#c80d15', .48)); this.white = I(G.white, m('#eef0f2', .5)); this.foot = I(G.foot, m('#f4f7fb', .9), false); this.sack = I(G.sack, m('#26282c', .85)); this.fall = new Float32Array(n);
    this.glow = [0, 1].map(k => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: k ? .28 : 1 }, s: { value: new THREE.Vector2(1, 1) }, c: { value: new THREE.Color('#ffc21a') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; uniform float t, k; uniform vec2 s; uniform vec3 c; void main(){ vec2 p = u * s, e = min(p, s - p); float d = min(e.x, e.y), a = smoothstep(1.05, .85, d) * smoothstep(.0, .1, d) + .5 * exp(-d * .55); a *= .8 + .2 * sin(t * 5. - p.y * .5); gl_FragColor = vec4(c * 1.6, clamp(a * k * .85, 0., 1.)); }' })); o.renderOrder = 7; o.frustumCulled = false; this.g.add(o); return o; });
    this.place(); this.reset(p); this.share?.flown();
  }
  // kaverin rata: samat pylväät ilman peliä
  guest(kind) { const g = Object.create(this); g.g = null; g.t = -1; g.share = null; g.hud = {}; g.arr = {}; g.show({ jet: kind === 'jet', pos: { x: 0, y: 0, z: 0 } }); for (const o of g.glow) o.visible = false; return g; }
  hide() { if (!this.g) return; if (this.t >= 0) this.stop(true); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); o.isInstancedMesh && o.dispose(); }); this.g.removeFromParent(); this.g = null; this.hud.hidden = this.arr.hidden = true; this.share?.flown(); }
  // kaatunut pylväs painuu kasaan
  place(only = -1) { const m = new THREE.Object3D(), P = this.c.P; for (let j = only < 0 ? 0 : only; j < (only < 0 ? P.length * 2 : only + 1); j++) { const p = P[j >> 1], e = j & 1, [x, d] = e ? p.R : p.L, y = p.y[e], h = p.top - y + .4, f = this.fall[j]; m.position.set(x, y - .4, -d); m.rotation.set(0, p.yaw, (e ? -1 : 1) * f * 1.15, 'YXZ'); m.scale.set(1 + f * .25, h * (1 - f * .45), 1 - f * .3); m.updateMatrix(); this.red.setMatrixAt(j, m.matrix); this.white.setMatrixAt(j, m.matrix); m.rotation.set(0, j, 0); m.scale.setScalar(1); m.position.y = y; m.updateMatrix(); this.foot.setMatrixAt(j, m.matrix); this.sack.setMatrixAt(j, m.matrix); } for (const o of [this.red, this.white, this.foot, this.sack]) o.instanceMatrix.needsUpdate = true; }
  at(i) { const P = this.c.P; return P[this.dn > 0 ? i : P.length - 1 - i]; }
  dir(p) { return this.dn > 0 ? [-Math.sin(p.yaw), Math.cos(p.yaw)] : [Math.sin(p.yaw), -Math.cos(p.yaw)]; }   // [x, d]
  // lähtö siitä päästä, kumpi on lähempänä (kopteri); kone aina alusta
  reset(p) { this.t = -1; this.i = 0; this.pen = 0; this.idle = 0; if (this.kind === 'heli') { const P = this.c.P, a = P[0], b = P[P.length - 1]; this.dn = Math.hypot(p.pos.x - a.x, p.pos.z + a.d) <= Math.hypot(p.pos.x - b.x, p.pos.z + b.d) ? 1 : -1; } this.prev = null; this.aim(); this.label(); this.hud.hidden = true; }
  aim() { for (const k of [0, 1]) { const o = this.glow[k], p = this.i + k < this.c.P.length ? this.at(this.i + k) : null; o.visible = !!p; if (!p) continue; const y = Math.min(...p.y), h = p.top - y, last = this.i + k === this.c.P.length - 1; o.position.set(p.x, y, -p.d); o.rotation.y = p.yaw; o.scale.set(p.w, h, 1); o.material.uniforms.s.value.set(p.w, h); o.material.uniforms.c.value.set(this.t < 0 && !k ? '#41e07a' : last ? '#ff4a3a' : '#ffc21a'); } }
  label() { this.txt = this.t < 0 ? `${this.l('go')}: ${this.l('start')}` : this.i === this.c.P.length - 1 ? this.l('end') : `${this.i} / ${this.c.P.length - 1}`; }
  note(t, good) { const e = this.hud.lastChild; e.textContent = t; e.className = good ? 'hyva' : 'huono'; this.msg = 1.7; }
  stop(quiet) { this.t = -1; this.hud.hidden = true; if (!quiet) this.ui.toast(this.l('off')); }
  step(dt, p) {
    if (!this.g) return; const q = p.pos, C = this.c, P = C.P; if (p.lost) { if (this.t >= 0) this.stop(); return; } this.clock = (this.clock || 0) + dt; for (const g of this.glow) g.material.uniforms.t.value = this.clock;
    for (let j = 0; j < this.fall.length; j++) if (this.fall[j] > 0 && this.fall[j] < 1) { this.fall[j] = Math.min(1, this.fall[j] + dt * 2.2); this.place(j); }
    if (this.t >= 0) { this.t += dt; this.idle += dt; if (this.idle > 30) { this.stop(); this.reset(p); return; } } else if (this.kind === 'heli' && (this.chk = (this.chk || 0) + dt) > 1) { this.chk = 0; const o = this.dn; this.reset(p); if (o !== this.dn) this.prev = null; }
    // pylvääseen osuminen
    const r = p.jet ? 5.2 : 3.2; if (this.t >= 0) for (const k of [this.i, this.i - 1]) { if (k < 0 || k >= P.length) continue; const g = this.at(k), b = P.indexOf(g) * 2; for (const e of [0, 1]) { if (this.fall[b + e] || q.y > g.top + .5) continue; const [x, d] = e ? g.R : g.L; if (Math.hypot(q.x - x, q.z + d) < r) { this.fall[b + e] = .01; this.share?.put(['f', b + e]); this.pen += 2; this.note(this.l('cut')); this.snd.sfx?.('hitSnow', 1, .6); this.snd.puff?.(500, 1.2, .5, .5, .05); } } }
    const g = this.at(this.i), [ux, ud] = this.dir(g), rx = q.x - g.x, rd = -q.z - g.d, f = rx * ux + rd * ud, u = rx * ud - rd * ux; if (this.prev && this.prev.f < 0 && f >= 0 && Math.abs(u) < 130) { const ok = Math.abs(u) < g.w / 2 + 1 && q.y < g.top + 5; if (this.t < 0) { if (ok) this.begin(); } else { if (!ok) { this.pen += 3; this.note(this.l('miss')); this.snd.tick?.(); } this.pass(ok, p); } this.prev = null; } else this.prev = { f };
    if (this.t >= 0) { const e = this.hud, s = time(this.t + this.pen); if (e.firstChild.textContent !== s) e.firstChild.textContent = s; const n = `${this.l('gate')} ${this.i} / ${P.length - 1}`; if (e.children[1].textContent !== n) e.children[1].textContent = n; if (this.msg > 0 && (this.msg -= dt) <= 0) e.lastChild.textContent = ''; }
    if (this.shown > 0 && (this.shown -= dt) <= 0) this.res.hidden = true;
  }
  begin() { this.t = 0; this.i = 1; this.pen = 0; this.idle = 0; this.split = [0]; this.fall.fill(0); this.place(); this.res.hidden = true; this.hud.hidden = false; this.note(this.l('tip'), true); this.msg = 3; this.snd.sfx?.('whistle', .6) || this.snd.tick?.(); this.aim(); this.label(); }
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
    const e = this.arr; if (this.g) this.g.visible = on; if (!on || !this.g || !this.res.hidden && this.t < 0) { e.hidden = true; if (!on) this.hud.hidden = true; return; } if (this.t >= 0) this.hud.hidden = false; const p = this.at(this.i), w = innerWidth, h = innerHeight, v = (this.v ||= V()).set(p.x, p.top + 2.5, -p.d), D = Math.hypot(cam.position.x - p.x, cam.position.z + p.d); v.applyMatrix4(cam.matrixWorldInverse); const back = v.z > -.5; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -y; }
    const mx = 1 - Math.min(.5, 150 / w), out = back || Math.abs(x) > mx || y > .62 || y < -.55; let rot = 180; if (out) { const k = Math.min(mx / Math.max(1e-3, Math.abs(x)), .56 / Math.max(1e-3, Math.abs(y))); if (back || k < 1) { x *= k; y *= k; } rot = Math.atan2(x * w, y * h) * 57.3; }
    e.hidden = false; e.style.transform = `translate(${((x * .5 + .5) * w).toFixed(1)}px,${((.5 - y * .5) * h).toFixed(1)}px) translate(-50%,${out ? '-50' : '-100'}%)`; e.firstChild.style.transform = `rotate(${rot.toFixed(1)}deg)`; const t = `${this.txt}  ${Math.round(D / 10) * 10} m`; if (e.lastChild.textContent !== t) e.lastChild.textContent = t;
  }
}
