// Porolauma: porotorvi kutsuu lauman, joka jyrää rinteen alas tai ravintolan läpi. Yksi malli, juoksu lasketaan varjostimessa.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { surf, cone, smin, ell } from './body.js';
import { clamp, damp, lerp, wrapPi } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (k = 1) => (Math.random() - .5) * 2 * k, PI = Math.PI, REST = 25;
// oheneva putki: sarvet ja häntä
const horn = (pts, r0, r1, n = 14) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), g = new THREE.TubeGeometry(c, n, r0, 7), p = g.attributes.position, q = V(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const k = lerp(1, r1 / r0, i / n); for (let j = 0; j <= 7; j++) { const a = i * 8 + j; p.setXYZ(a, lerp(q.x, p.getX(a), k), lerp(q.y, p.getY(a), k), lerp(q.z, p.getZ(a), k)); } } return g; };
const both = f => [f(-1), f(1)].flat();
// osalle väri ja jalan tiedot: lonkan korkeus ja syvyys, juoksun vaihe, 1 = reisi, 2 = sääri
function part(g, col, leg = [0, 0, 0, 0]) {
  const p = g.attributes.position, n = p.count, c = new Float32Array(n * 3), l = new Float32Array(n * 4), C = new THREE.Color();
  for (let i = 0; i < n; i++) { C.set(typeof col === 'string' ? col : col(p.getX(i), p.getY(i), p.getZ(i))); c.set([C.r, C.g, C.b], i * 3); l.set(leg, i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('leg', new THREE.BufferAttribute(l, 4)); return g;
}
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(t));
function model() {
  const G = [], A = V, body = (x, y, z) => { const a = Math.abs(x);
    let d = smin(ell(x, y - .86, z + .3, .2, .29, .3), ell(x, y - .9, z - .32, .205, .25, .32), .16); d = smin(d, ell(x, y - .85, z, .2, .24, .5), .14);
    d = smin(d, cone(x, y, z, A(0, .96, -.42), A(0, 1.2, -.74), .165, .1), .16); d = smin(d, ell(x, y - .9, z + .62, .085, .2, .13), .12);
    d = smin(d, cone(x, y, z, A(0, 1.27, -.78), A(0, 1.12, -1.09), .092, .056), .07); d = smin(d, ell(x, y - 1.1, z + 1.1, .058, .05, .055), .05);
    d = smin(d, cone(a, y, z, A(.07, 1.33, -.73), A(.19, 1.36, -.66), .03, .012), .03); return smin(d, cone(x, y, z, A(0, 1.0, .62), A(0, .86, .72), .05, .03), .05); };
  const coat = (x, y, z) => { const n = Math.sin(x * 31 + z * 17) * Math.sin(y * 23 - z * 11) * .12; if (z > .56 && y < 1.02) return '#efe9dc'; if (z < -1.08) return '#2a221d'; const neck = clamp((-.36 - z) / .22) * clamp((1.24 - y) / .1 + .4); let c = mix('#4b392b', '#8b7762', (.98 - y) / .3 + n); c = mix(c, '#ddd2bf', neck * .85 + n * neck); if (z < -.74 && y > 1.1) c = mix('#5e4a39', '#33291f', (-z - .82) / .22); return mix(c, '#e6ddcc', (.69 - y) / .08); };
  G.push(part(surf(body, [-.3, .52, -1.24], [.3, 1.46, .82], .024), coat));
  const leg = (s, z, hy, ky, kz, ph, w) => { const x = s * .12, L = [hy, z, ph, 1], M = [ky, kz, ph, 2], up = (px, y, q) => smin(ell(px - x, y - hy, q - z, .085, .19 * w, .13 * w), cone(px, y, q, A(x, hy - .1, z), A(x * .95, ky, kz), .07 * w, .036), .08), lo = (px, y, q) => smin(cone(px, y, q, A(x * .95, ky, kz), A(x * .95, .1, z - .01), .037, .024), cone(px, y, q, A(x * .95, .11, z), A(x * .95, .05, z - .03), .027, .034), .04);
    G.push(part(surf(up, [x - .13, ky - .07, Math.min(z, kz) - .19], [x + .13, hy + .24, Math.max(z, kz) + .19], .026), (a, y) => mix('#5a4636', '#3d3026', (.72 - y) / .25), L)); G.push(part(surf(lo, [x - .08, .02, Math.min(z, kz) - .09], [x + .08, ky + .06, Math.max(z, kz) + .08], .016), (a, y) => mix('#3b2e25', '#d8cdba', clamp((.19 - y) / .06)), M));
    for (const e of [-1, 1]) G.push(part(new THREE.SphereGeometry(1, 10, 8).scale(.02, .036, .05).translate(x * .95 + e * .018, .033, z - .055), '#17130f', M)); };
  leg(-1, -.34, .78, .42, -.34, 0, .8); leg(1, -.34, .78, .42, -.34, .75, .8); leg(-1, .4, .84, .46, .5, 2.7, 1); leg(1, .4, .84, .46, .5, 3.4, 1);
  const bone = (x, y) => mix('#5d4634', '#c9b493', (y - 1.4) / .6);
  G.push(...both(s => { const X = p => p.map(([x, y, z]) => [x * s, y, z]); return [horn(X([[.045, 1.34, -.76], [.12, 1.47, -.62], [.27, 1.68, -.47], [.36, 1.93, -.5], [.33, 2.14, -.7]]), .024, .009, 20), horn(X([[.055, 1.36, -.77], [.075, 1.42, -.93], [.05, 1.52, -1.05]]), .016, .006), horn(X([[.06, 1.46, -.97], [.06, 1.4, -1.07]]), .011, .004, 6), horn(X([[.2, 1.58, -.53], [.24, 1.68, -.68], [.2, 1.8, -.78]]), .015, .005), horn(X([[.355, 1.86, -.48], [.42, 1.98, -.38], [.42, 2.1, -.36]]), .013, .004, 8), horn(X([[.36, 1.98, -.54], [.42, 2.12, -.6], [.4, 2.24, -.66]]), .012, .004, 8), horn(X([[.35, 2.07, -.62], [.27, 2.2, -.62]]), .011, .004, 6)].map(g => part(g, bone)); }));
  for (const s of [-1, 1]) G.push(part(new THREE.SphereGeometry(.017, 12, 9).translate(s * .073, 1.265, -.86), '#080605'));
  // punainen kaulapanta kulkee kaulan pintaa pitkin, kello roikkuu alimmassa kohdassa
  const bellAt = V();
  { const o = V(0, 1.075, -.575), ax = V(0, .24, -.32).normalize(), up = V(0, .32, .24).normalize(), P = []; let low = o; for (let i = 0; i < 40; i++) { const t = i / 40 * 2 * PI, e = V(Math.sin(t)).addScaledVector(up, Math.cos(t)), q = o.clone(); for (let r = .04; r < .4 && body(q.x, q.y, q.z) < .004; r += .004) q.copy(o).addScaledVector(e, r); P.push(q); if (q.y < low.y) low = q; }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 80, .016, 7, true), p = g.attributes.position, c = V(), A0 = new THREE.CatmullRomCurve3(P, true); for (let i = 0; i <= 80; i++) { A0.getPointAt(i / 80 % 1, c); for (let j = 0; j <= 7; j++) { const k = i * 8 + j, d = V(p.getX(k), p.getY(k), p.getZ(k)).sub(c), f = d.dot(ax); d.addScaledVector(ax, f * 1.1); p.setXYZ(k, c.x + d.x, c.y + d.y, c.z + d.z); } } G.push(part(g, '#c80d15')); bellAt.copy(low); }
  G.push(part(new THREE.LatheGeometry([[0, .07], [.02, .07], [.03, .05], [.036, .012], [.048, 0], [.04, 0], [0, .02]].map(p => new THREE.Vector2(...p)), 16).translate(bellAt.x, bellAt.y - .075, bellAt.z - .02), '#c8962e'));
  const N = G.reduce((a, g) => a + g.attributes.position.count, 0), o = new THREE.BufferGeometry(), I = []; for (const [k, s] of [['position', 3], ['normal', 3], ['color', 3], ['leg', 4]]) { const A = new Float32Array(N * s); let b = 0; for (const g of G) { A.set(g.attributes[k].array, b); b += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(A, s)); }
  let b = 0; for (const g of G) { const x = g.index.array; for (let i = 0; i < x.length; i++) I.push(x[i] + b); b += g.attributes.position.count; } o.setIndex(I); return o;
}
let GEO, MAT; const mat = () => MAT ||= std({ color: '#ffffff', roughness: .92, vertexColors: true }, { key: 'poro',
  vHead: 'attribute vec4 leg; attribute vec2 gait; varying vec3 vL;', vPos: `vL = position; if (leg.w > .5) { float a = gait.x + leg.z, th = sin(a) * .78 * gait.y - .1 * gait.y, kb = max(0., cos(a)) * (leg.y > 0. ? 1.15 : -1.35) * gait.y; vec3 q = transformed; float hy = leg.y > 0. ? .84 : .78, hz = leg.y > 0. ? .4 : -.34; if (leg.w > 1.5) { vec2 k = vec2(leg.x, leg.y), v = q.yz - k; float c = cos(kb), s = sin(kb); q.yz = k + vec2(v.x * c - v.y * s, v.x * s + v.y * c); } vec2 h = vec2(hy, hz), v = q.yz - h; float c = cos(th), s = sin(th); q.yz = h + vec2(v.x * c - v.y * s, v.x * s + v.y * c); transformed = q; }`,
  fHead: 'varying vec3 vL;', fColor: '{ float a = texture2D(uNoise, vL.zy * vec2(1.4, 5.) + vL.x).r, b = texture2D(uNoise, vL.zy * vec2(6., 21.) + vL.x * 9.).r; float s = texture2D(uNoise, vec2(vL.z * 9. + vL.y * 4., vL.y * 46. + vL.x * 30. + vL.z * 14.)).r; diffuseColor.rgb *= (.5 + .5 * a + .45 * b) * (.55 + .9 * s); }' });

// pieni rivi poroja muuallekin: set antaa listan [x, y, z, suunta, vaihe]
export function deerMesh(n) { GEO ||= model(); const g = GEO.clone(), a = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('gait', a); const m = new THREE.InstancedMesh(g, mat(), n); m.frustumCulled = false; m.castShadow = true; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color().setScalar(.72 + (i * 37 % 11) / 22)); m.userData.gait = a; return m; }
export function deerRow(scene, n) { const m = deerMesh(n), o = new THREE.Object3D(); scene.add(m); return { set(f) { const L = []; f(L); L.forEach((q, i) => { o.position.set(q[0], q[1] + .1 * Math.max(0, Math.sin(q[4])), q[2]); o.rotation.set(Math.sin(q[4] + .9) * .085, q[3], 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.userData.gait.setXY(i, q[4], 1); }); m.count = L.length; m.instanceMatrix.needsUpdate = m.userData.gait.needsUpdate = true; } }; }

export class Herd {
  constructor(w) { this.w = w; this.n = w.q.low ? 8 : 14; this.L = []; this.wait = 0; this.rest = 0; this.m = null; this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; }
  build() { const m = this.m = deerMesh((this.w.q.low ? 8 : 14) + 6); this.gait = m.userData.gait; this.w.root.add(m); }
  get left() { return Math.max(0, this.rest); }
  // puhallus: lauma lähtee liikkeelle vajaan sekunnin päästä
  blow() { const w = this.w, inn = w.inn(), lv = w.lv(8); this.rest = REST - 4 * lv; this.n = (w.q.low ? 8 : 14) + 2 * lv; const s = !inn && w.dir.z > .35 ? -1 : 1, c = { inn, x: inn ? 0 : w.r.pos.x, d: inn ? 0 : w.r.d, s }; this.call(c, .7); if (!inn && w.net.on) w.net.boss({ h: [Math.round(c.x), Math.round(c.d), s] }); }
  call(c, t, far = false) { this.at = { ...c, far }; this.wait = t; this.L.length = 0; if (this.m) this.m.count = 0; if (!this.m) this.build(); }
  remote(h) { if (this.L.length || this.wait > 0 || this.w.inn()) return; const [x, d, s] = h.map(Number); if (![x, d, s].every(isFinite) || d < 0 || d > W.LEN) return; this.w.snd.horn(clamp(1 - Math.abs(d - this.w.r.d) / 250, .1, .8)); this.call({ inn: false, x, d, s: s < 0 ? -1 : 1 }, .7, true); }
  clear() { this.L.length = 0; this.wait = 0; if (this.m) this.m.count = 0; this.w.snd.layer('herd', 0, 150); }
  start() {
    const a = this.at, w = this.w; if (a.inn) { const n = Math.min(this.n, 9); for (let i = 0; i < n; i++) this.L.push({ i, u: -.02 - Math.floor(i / 3) * .13 - Math.random() * .05, R: 2.9 + (i % 3) * 1.65, y: 0, ph: rnd(3), k: .92 + Math.random() * .1, hit: new Map() }); return; }
    const v = Math.max(18, (a.far ? 12 : w.r.speed) + 7); for (let i = 0; i < this.n; i++) { const row = i >> 1, sd = i % 2 ? 1 : -1, d = clamp(a.d + a.s * (9 + row * 3.4 + Math.random() * 2 + (a.far ? 0 : w.r.speed * .25)), 2, W.LEN - 2), x = W.clampX(a.x + sd * (3.4 + row * .55 + Math.random() * 1.6), d, 1); for (let k = 0; k < 7; k++) w.fx.add({ x: x + rnd(.6), y: W.height(x, d) + .3, z: -d + rnd(.8) }, [rnd(2.4), 1.5 + Math.random() * 3, rnd(2.4)], .7 + Math.random() * .5, .7, 2, .9, 2); this.L.push({ i, x, d, y: W.height(x, d) - .9, vy: 6.5, rise: 1, vx: 0, vx: 0, off: rnd(7.5), v: v * (.94 + Math.random() * .16), ph: rnd(3), k: 1.08 + Math.random() * .24, t: 0, hit: new Map() }); }
  }
  // yksi osuma: kohde lentää, pomo ottaa vain osan
  ram(p, x, y, z, dx, dz, T) {
    const w = this.w, now = performance.now(); for (const t of T) { if (t.sub) continue; const r = (t.boss ? t.r + 1.5 : 1.25), a = t.p.x - x, b = t.p.z - z; if (a * a + b * b > r * r || Math.abs(t.p.y - y - 1) > (t.boss ? 5 : 2)) continue; const id = t.boss ? 'b' : t.F; if ((p.hit.get(id) || 0) > now) continue; p.hit.set(id, now + 1100);
      const v = V(dx, .55 + Math.random() * .35, dz).multiplyScalar(t.boss ? 1 : 1.9); if (t.F) w.bleed(t.p.clone(), v.clone().normalize(), .8); w.blast = 2; t.hit(t.boss ? 90 * w.pw(8) : 1000, v, 1); w.blast = 0; w.snd.sfx('punchB', .9, .8) || w.snd.hit(120, 40, .18, .6, 1, 700); w.rumble(.4, 80); }
  }
  // jokaiselle porolle oma vihollinen: pomo ensin, sitten poliisit ja sotilaat, sitten muut laskijat. Lauma jakautuu, eikä kaveria jahdata.
  hunt(T) {
    const s = this.at.s, F = T.filter(t => !t.sub && !t.metal && !t.pal), key = t => t.boss ? 'b' : t.F, n = new Map(), now = performance.now(), P = this.pos ||= new Map(); for (const t of F) { const k = key(t), o = P.get(k), e = o ? (now - o.t) / 1000 : 0; if (!o || e > .5) P.set(k, { x: t.p.x, z: t.p.z, vx: 0, vz: 0, t: now }); else if (e > .08) { o.vx = lerp(o.vx, clamp((t.p.x - o.x) / e, -30, 30), .6); o.vz = lerp(o.vz, clamp((t.p.z - o.z) / e, -40, 40), .6); o.x = t.p.x; o.z = t.p.z; o.t = now; } }
    for (const p of this.L) { let best = null, b = 1e9; if (p.d !== undefined) for (const t of F) { const k = key(t); if ((p.hit.get(k) || 0) > now) continue; const dx = t.p.x - p.x, dd = -t.p.z - p.d, l = Math.hypot(dx, dd); if (l > 160 || t.p.y - W.height(t.p.x, -t.p.z) > (l < 30 ? 6 : 4)) continue; const back = Math.max(0, -(dx * Math.sin(p.hd) + dd * Math.cos(p.hd)) / (l || 1)), c = l * (1 + back) + (t.boss ? -90 : t.foe ? -30 : 0) + ((-t.p.z - this.w.r.d) * s < 4 && !t.boss ? 70 : 0) + (n.get(k) || 0) * (t.boss ? 4 : 16) - (p.aim === k ? 7 : 0); if (c < b) { b = c; best = t; } }
      if (best) { const k = key(best); n.set(k, (n.get(k) || 0) + 1); p.aim = k; const q = P.get(k), l = Math.hypot(best.p.x - p.x, -best.p.z - p.d), e = Math.min(1.6, l / 30); p.up = l < 9 && best.p.y - p.y > 2.2 ? best.p.y - p.y - .4 : 0; p.tx = best.p.x + q.vx * e; p.td = -best.p.z - q.vz * e; } else { p.aim = null; p.up = 0; } }
  }
  step(dt, play) {
    this.rest = Math.max(0, this.rest - (play ? dt : 0)); if (!play || (!this.L.length && !(this.wait > 0))) return; const w = this.w, inn = w.inn(); if (inn !== this.at.inn) { this.clear(); return; }
    if (this.wait > 0) { if ((this.wait -= dt) > 0) return; this.start(); } const m = this.m, O = this.o, T = this.at.far ? [] : w.targets(), me = w.r, s = this.at.s; let near = 99, n = 0; if (!inn && !this.at.far) this.hunt(T);
    for (let j = this.L.length - 1; j >= 0; j--) { const p = this.L[j]; p.ph += dt * 15.5; let px, py, pz, yaw, pitch = 0;
      if (inn) { p.u += dt * .36; if (p.u > 1.04) { this.L.splice(j, 1); continue; } // kaari ikkunoista sisään, salin läpi ja takaisin ulos
        const f = u => [-Math.cos(u * PI) * p.R * .92, -8.6 + Math.sin(u * PI) * (p.R + 4.6)], [x, z] = f(p.u), [x2, z2] = f(p.u + .02), l = Math.hypot(x2 - x, z2 - z) || 1, top = p.u > .06 && p.u < .94 ? w.rest.top(x, z, 1.5) : .45; p.y = damp(p.y, top + .1 * Math.max(0, Math.sin(p.ph)), 11, dt); px = x; pz = z; py = p.y; yaw = Math.atan2(-(x2 - x), -(z2 - z)); near = Math.min(near, 5);
        if (z > -7.6 && !p.in) { p.in = 1; this.smash(x); } if (z < -6.4 && p.u > .6 && !p.out) { p.out = 1; this.smash(x); } if (p.u > 0) { this.ram(p, x, py, z, (x2 - x) / l, (z2 - z) / l, T); if (Math.random() < dt * 9) w.spill(V(x, .85, z), .8, 3.2); }
      } else {
        p.t += dt; const v = p.v * Math.min(1, .5 + p.t); p.hd ??= s > 0 ? 0 : PI; let want = Math.atan2(clamp((W.clampX(lerp(this.at.x, W.cx(p.d), clamp(p.t / 5)) + p.off, p.d, 1.5) - p.x) * .12, -.8, .8), s); if (p.t > 13 || p.d < 3 || (p.d > W.LEN - 3 && !p.aim) || (p.t > 5 && Math.abs(p.d - me.d) > 170)) { this.L.splice(j, 1); continue; }
        if (p.aim) want = Math.atan2(p.tx - p.x, p.td - p.d);
        const ex = p.x - me.pos.x, ed = p.d - me.d; if (!this.at.far && Math.abs(ex) < 2 && ed * s < 1 && ed * s > -9 && w.r.mode !== 'lift') want = Math.atan2(ex >= 0 ? .5 : -.5, s); const tu = wrapPi(want - p.hd); p.hd += clamp(tu * 6, -3.4, 3.4) * dt; p.sp = damp(p.sp ?? v, v * lerp(1, .5, clamp(Math.abs(tu) / 1.6)) * (p.aim ? 1.12 : 1), 5, dt); p.vx = Math.sin(p.hd) * p.sp; p.vd = Math.cos(p.hd) * p.sp; p.x += p.vx * dt; p.d = Math.min(p.d + p.vd * dt, W.LEN - 2);
        const q = W.pushOut(p.x, p.y, p.d, .55); if (q) { p.x = q.x; p.d = lerp(p.d, q.d, .5); p.stuck = (p.stuck || 0) + dt; if (p.stuck > .5) { for (let i = 0; i < 8; i++) w.fx.add({ x: p.x, y: p.y + 1, z: -p.d }, [rnd(3), 2 + Math.random() * 3, rnd(3)], .8, .8, 2, .9, 2); this.L.splice(j, 1); continue; } } else p.stuck = 0;
        const h = W.height(p.x, p.d); p.vy -= 13 * dt; p.y += p.vy * dt; const air = p.y > h + .06; if (!air) { p.vy = clamp((h - (p.h ?? h)) / dt, -14, 9); p.y = h; if (p.up > 0) { p.vy = Math.sqrt(2 * 13 * Math.min(p.up, 6)); p.y += .08; p.up = 0; } } p.h = h; px = p.x; py = p.y + .1 * Math.max(0, Math.sin(p.ph)); pz = -p.d; yaw = Math.atan2(-p.vx, p.vd); const ux = Math.sin(p.hd) * .9, ud = Math.cos(p.hd) * .9, g1 = W.height(p.x + ux, p.d + ud), g0 = W.height(p.x - ux, p.d - ud); p.pt = damp(p.pt ?? 0, air ? clamp(p.vy * .03, -.4, .3) : Math.atan2(g1 - g0, 1.8), 9, dt); pitch = p.pt;
        this.ram(p, p.x, p.y, pz, Math.sin(p.hd), -Math.cos(p.hd), T); near = Math.min(near, Math.hypot(ex, ed)); if (!air && Math.random() < dt * (w.q.low ? 8 : 20)) w.fx.add({ x: p.x + rnd(.3), y: p.y + .15, z: pz + s * .5 }, [rnd(1.2), 1.4 + Math.random() * 2.4, s * -(v * .35) + rnd(1)], .3 + Math.random() * .45, .5 + Math.random() * .4, 2, .85, 1.8, 1.4, -4);
        if (!air && !w.q.low && Math.random() < dt * 7) w.bits.add({ x: p.x, y: p.y + .1, z: pz }, [rnd(2), 2 + Math.random() * 3, -s * v * .3], .04 + Math.random() * .05, '#f3f7ff', 1.2);
      }
      O.position.set(px, py, pz); O.rotation.set(pitch + Math.sin(p.ph + .9) * .085, yaw, 0); O.scale.setScalar(p.k); O.updateMatrix(); m.setMatrixAt(n, O.matrix); this.gait.setXY(n, p.ph, 1); n++; }
    m.count = n; m.instanceMatrix.needsUpdate = this.gait.needsUpdate = true; const v = clamp(1.2 - near / 55); w.snd.layer('herd', n ? v * 1.5 : 0, 150); if (v > .3) { w.shake?.(v * .1); if (Math.random() < dt * 16) { w.snd.sfx('hitSnow', .55 * v, 1.1) || w.snd.hit(95 + Math.random() * 45, 42, .08, .22 * v, .8, 420); } if (Math.random() < dt * 7) w.snd.bell(v); }
  }
  smash(x) { const w = this.w, P = w.rest.panes; let b = 0; P.forEach((p, i) => { if (Math.abs(p.x - x) < Math.abs(P[b].x - x)) b = i; }); w.rest.crash(b); w.shake?.(.4); }
}
