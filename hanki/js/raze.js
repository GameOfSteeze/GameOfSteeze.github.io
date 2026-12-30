// Rakennusten ja tornien räjäytys: kolmiot irrotetaan valmiista geometriasta, kootaan lohkareiksi ja pudotetaan.
import * as THREE from 'three';
import * as W from './world.js';
import { clamp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
// kaupat, ravintola ja hissit kestävät kaiken
export const safe = o => !o.tree && (Math.hypot(o.x - W.LODGE.x, o.d - W.LODGE.d) < 4 || Math.hypot(o.x - W.SHOP.x, o.d - W.SHOP.d) < 6 || (Math.abs(o.x - W.STORE.x) < 9 && Math.abs(o.d - W.STORE.d) < 12) || Math.abs(o.x - W.LIFTX) < 4.5);
export const solid = o => !o.tree && !o.gone && ((o.hw >= 2 && o.h >= 5) || (o.r >= .8 && o.h >= 7));
export class Raze {
  constructor(wild) { this.w = wild; this.parts = []; this.saved = new Map(); this.inst = []; this.lost = []; this.fires = []; this.q = []; this.pend = []; this.lodge = this.tower = false; }
  // paikka rakennuksen pohjan suhteen
  inside(o, x, d, m) { const dx = x - o.x, dd = d - o.d; if (!o.hw) return dx * dx + dd * dd < (o.r + m) ** 2; const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0); return Math.abs(dx * c + dd * s) < o.hw + m && Math.abs(dx * s - dd * c) < o.hl + m; }
  // lentokoneen runko tai räjähdys osuu
  sweep(p, rad = 3, v = null) { let n = 0; for (const o of [...W.obstacles]) if (solid(o) && Math.abs(o.d + p.z) < o.r + rad + 1 && p.y < o.y + o.h + 2 && this.inside(o, p.x, -p.z, rad)) { if (safe(o)) { p.y = Math.min(p.y + 1.6, o.y + o.h + 3); this.spark(p); } else this.boom(o, p, v); n++; } return n; }
  hit(p, R, k = 1) { for (const o of [...W.obstacles]) if (solid(o) && !safe(o) && Math.abs(o.d + p.z) < o.r + R && p.y < o.y + o.h + R && this.inside(o, p.x, -p.z, R * .45)) { o.dam = (o.dam || 0) + k; if (o.dam >= 1) this.boom(o, p); } }
  // Vedon aikana kaikki eteen tuleva hajoaa: iso rakennus lohkareiksi, puu lentoon, kivi kappaleiksi
  // kopterin ohjus kaataa myös puut, kivet, pylväät ja autot räjähdyksen ympäriltä
  fell(p, R) {
    const rr = R * .9 + 1, L = W.obstacles.filter(o => !o.gone && !safe(o) && !o.len && !o.block && !solid(o) && Math.abs(o.d + p.z) < rr + o.r && p.y < o.y + o.h + R).map(o => [Math.hypot(o.x - p.x, o.d + p.z) - o.r, o]).filter(e => e[0] < rr).sort((a, b) => a[0] - b[0]).slice(0, this.w.q.bare ? 4 : this.w.q.low ? 6 : 12);
    let n = 0; for (const [, o] of L) { const dx = o.x - p.x, dz = -o.d - p.z, l = Math.hypot(dx, dz) || 1; if (this.smash(o, p, V(dx / l * 13, 0, dz / l * 13), true)) n++; } if (n) this.w.score(60 * n, this.w.t('thru')); return n;
  }
  spark(p) { const n = performance.now(); if (n < (this.sp || 0)) return; this.sp = n + 220; this.w.bits.burst(p, this.w.q.low ? 5 : 14, 7, .04, '#ffcf80', .5); this.w.snd.clank?.('carDoor', .3); }
  smash(o, p, v, quiet) {
    if (o.gone) return true; if (safe(o)) { this.spark(p); return false; } const w = this.w, low = w.q.low, sp = Math.hypot(v.x, v.z);
    if (o.block) { const i = w.blocks.findIndex(b => b.ob.includes(o)); if (i >= 0) w.blocks.splice(i, 1)[0].drop(); o.gone = true; w.explode(V(o.x, o.y + .6, -o.d), 3); w.score(300, w.t('thru')); return true; }
    if (!o.len) { if (solid(o)) { this.boom(o, p.clone(), v); return true; } const f = w.props().fell(o), lv = clamp(1.2 - Math.hypot(o.x - w.r.com.x, o.d + w.r.com.z) / 120, .1, 1); if (f) { w.snd.sfx('crack', lv, .75); w.snd.sfx('treeFall', .9 * lv, .8, .9); w.snd.sfx('bush', .5 * lv, .8, .5); } if (!f) { this.boom(o, p.clone(), v, quiet ? 2 : 1); return true; }
      w.share?.broke(o, p, v); o.gone = true; W.dropObstacle(o); this.lost.push(o); const at = V(o.x, o.y + Math.min(1.2, o.h * .4), -o.d), n = f.tree ? 1 : low ? 3 : 6;
      for (let i = 0; i < n; i++) { const O = new THREE.Group(), s = f.tree ? f.s : f.s * (.28 + Math.random() * .22); for (const [g, m] of f.parts) { const x = new THREE.InstancedMesh(g, m, 1); x.setMatrixAt(0, ID); x.frustumCulled = false; x.castShadow = !low && !f.tree; O.add(x); } O.scale.setScalar(s); O.rotation.y = Math.random() * 6; O.position.set(o.x + (f.tree ? 0 : rnd(f.s * .5)), f.tree ? o.y : o.y + Math.random() * f.s * .7, -o.d + (f.tree ? 0 : rnd(f.s * .5))); w.scene.add(O);
        const side = Math.sign(o.x - p.x) || 1; this.parts.push({ o: O, keep: true, v: V(v.x * .55 + side * (3 + Math.random() * 4) + rnd(f.tree ? 1 : 5), 6 + Math.random() * 5 + sp * .12, v.z * (.75 + Math.random() * .3)), w: V(rnd(3) - 2.5, rnd(2), rnd(3) - side * 2), t: 0, s: f.tree ? 1 : s, n: 0 }); }
      w.fx.boom(at, f.tree ? .5 : .62); w.bits.burst(at, low ? 14 : 44, 9, .09, f.tree ? '#4a3a2c' : '#6d6a68', 1.2); w.bits.burst(at, low ? 10 : 34, 8, .11, f.tree ? '#2f4a38' : '#f4f8ff', 1.3); }
    else { const now = performance.now(); if (o.pop > now) return true; o.pop = now + 1200; w.fx.boom(p, .5); w.bits.burst(p, low ? 10 : 30, 9, .06, '#c80d15', 1.2); }
    if (!quiet) { w.snd.boom(.55); w.shake(.7); w.rumble(.8, 160); w.score(100, w.t('thru')); } const cap = w.q.bare ? 40 : low ? 70 : 170; while (this.parts.length > cap) this.free(this.parts.shift()); return true;
  }
  boom(o, p, v, small) {
    if (o.gone) return; if (safe(o)) return this.spark(p); this.w.share?.broke(o, p, v); const T = o.set === 'tower' ? W.TOWER : null, set = o.set ? W.obstacles.filter(k => k.set === o.set) : [o]; for (const k of set) { k.gone = true; W.dropObstacle(k); this.lost.push(k); } if (o.set) o = set.reduce((a, b) => b.h > a.h ? b : a); const w = this.w, bare = w.q.bare, G = w.props().group, m = o.hw ? 1.7 : 1.5, tall = o.h > 20, top = o.y + o.h, vol = Math.max(60, T ? 5200 : set.length * (o.hw ? 4 * o.hw * o.hl : 3 * o.r * o.r + 10) * o.h), s = clamp(Math.cbrt(vol / (bare ? 9 : w.q.low ? 16 : 30)), 1.8, bare ? 9 : 4.4);
    if (Math.hypot(o.x - W.LODGE.x, o.d - W.LODGE.d) < 2) this.lodge = true; if (W.TOWER && T) this.tower = true;
    const bin = new Map(), A = V(), B = V(), C = V(), M = new THREE.Matrix4(), L = (x, y, z) => T ? Math.abs(x - T.x) < 8.5 && -z > T.d - 15 && -z < T.d1 + 1 && y > W.height(x, -z) + 1.4 : set.length > 1 ? y > o.y - 2.5 && set.some(k => this.inside(k, x, -z, 3.5)) : y > o.y - 2.5 && this.inside(o, x, -z, y > o.y + 7 && tall ? m + 3.4 : m); G.updateMatrixWorld(); w.props().lod?.full();
    const RR = T ? 100 : set.length > 1 ? 34 : 6, box = new THREE.Box3(V(o.x - o.r - RR, T ? -1e4 : o.y - 3, -o.d - o.r - RR), V(o.x + o.r + RR, top + 40, -o.d + o.r + RR)), bb = new THREE.Box3();
    G.traverse(k => {
      if (!k.isMesh || !k.geometry?.attributes.position || k.isBatchedMesh || k.isNippu) return;
      if (k.isInstancedMesh) { if (k.count > 6000 && bare) return; let ch = false; for (let i = 0; i < k.count; i++) { k.getMatrixAt(i, M); const e = M.elements; if (e[0] || e[2] || e[5]) if (L(e[12], e[13], e[14])) { this.inst.push([k, i, M.clone()]); M.scale(V(0, 0, 0)); k.setMatrixAt(i, M); ch = true; } } if (ch) k.instanceMatrix.needsUpdate = true; return; }
      const g = k.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (!bb.copy(g.boundingBox).applyMatrix4(k.matrixWorld).intersectsBox(box)) return;
      const P = g.attributes.position, I = g.index ? g.index.array : null, n = I ? I.length : P.count, keep = [], mw = k.matrixWorld, idn = mw.equals(ID); let took = 0;
      for (let i = 0; i < n; i += 3) { const a = I ? I[i] : i, b = I ? I[i + 1] : i + 1, c = I ? I[i + 2] : i + 2; A.fromBufferAttribute(P, a); B.fromBufferAttribute(P, b); C.fromBufferAttribute(P, c); A.add(B).add(C).multiplyScalar(1 / 3); if (!idn) A.applyMatrix4(mw);
        if (box.containsPoint(A) && L(A.x, A.y, A.z)) { took++; cut(P, mw, idn, a, b, c, s, (a, b, c, w9, A) => { const key = Math.floor((A.x - o.x) / s) + ',' + Math.floor((A.y - o.y) / s) + ',' + Math.floor((A.z + o.d) / s); let e = bin.get(key); if (!e) bin.set(key, e = { c: V(), n: 0, m: new Map() }); e.c.add(A); e.n++; let t = e.m.get(k); if (!t) e.m.set(k, t = []); t.push([a, b, c, w9]); }); } else keep.push(a, b, c); }
      if (took) { if (!this.saved.has(g)) this.saved.set(g, g.index); g.setIndex(keep.length ? keep : [0, 0, 0]); } });
    const from = v ? v.clone().multiplyScalar(.28) : V(), hy = clamp(p.y, o.y, top);
    for (const e of bin.values()) { e.c.divideScalar(e.n); const O = new THREE.Group(); O.position.copy(e.c); for (const [k, t] of e.m) { const g = k.geometry, ng = new THREE.BufferGeometry(), nm = new THREE.Matrix3().getNormalMatrix(k.matrixWorld); for (const [name, at] of Object.entries(g.attributes)) { const z = at.itemSize, nv = t.length * 3, D = new Float32Array(nv * z), S = at.array, nk = at.normalized ? S.BYTES_PER_ELEMENT === 1 ? 1 / 255 : 1 / 65535 : 1; t.forEach(([a, b, c, u], i) => { for (let v = 0; v < 3; v++) for (let q = 0; q < z; q++) D[(i * 3 + v) * z + q] = u ? (S[a * z + q] * u[v * 3] + S[b * z + q] * u[v * 3 + 1] + S[c * z + q] * u[v * 3 + 2]) * nk : S[(v ? v > 1 ? c : b : a) * z + q] * nk; }); if (name === 'position') for (let i = 0; i < nv; i++) { A.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]).applyMatrix4(k.matrixWorld).sub(e.c); D[i * 3] = A.x; D[i * 3 + 1] = A.y; D[i * 3 + 2] = A.z; } else if (name === 'normal') for (let i = 0; i < nv; i++) { A.set(D[i * 3], D[i * 3 + 1], D[i * 3 + 2]).applyMatrix3(nm).normalize(); D[i * 3] = A.x; D[i * 3 + 1] = A.y; D[i * 3 + 2] = A.z; } ng.setAttribute(name, new THREE.BufferAttribute(D, z)); } const x = new THREE.Mesh(ng, k.material); x.castShadow = !w.q.low; x.receiveShadow = true; O.add(x); }
      w.scene.add(O); const a = V(e.c.x - o.x, 0, e.c.z + o.d), l = a.length() || 1, near = clamp(1.3 - Math.abs(e.c.y - hy) / 9); a.multiplyScalar((2.5 + 9 * near + Math.random() * 3) / Math.max(1.5, l)); this.parts.push({ o: O, v: a.add(from.clone().multiplyScalar(near)).add(V(rnd(2), near * (4 + Math.random() * 8), rnd(2))), w: V(rnd(1.6), rnd(1), rnd(1.6)).multiplyScalar(.4 + near), t: -Math.max(0, (e.c.y - hy) * .012) - Math.random() * .12, s, n: 0 }); }
    if (small === 2) { w.fx.boom(V(o.x, o.y + 1, -o.d), .6); w.bits.burst(V(o.x, o.y + 1, -o.d), w.q.low ? 8 : 24, 9, .08, '#6b6058', 1.2); return; } if (small) { w.fx.boom(p, .6); w.snd.boom(.55); w.shake(.7); w.rumble(.8, 160); w.bits.burst(p, w.q.low ? 10 : 30, 9, .08, '#6b6058', 1.2); w.score(100, w.t('thru')); return; }
    const k = clamp(o.h / 16, .8, 2.6); this.pend.push([0, p.clone(), 1.2 * k], [.18, V(o.x + rnd(o.r * .5), o.y + o.h * .35, -o.d + rnd(o.r * .5)), 1.3 * k], [.42, V(o.x, o.y + o.h * .7, -o.d), 1.1 * k], [.8, V(o.x + rnd(o.r * .6), o.y + 2, -o.d + rnd(o.r * .6)), 1.5 * k]); if (tall) this.pend.push([1.5, V(o.x, o.y + 3, -o.d), 1.6 * k]); this.fires.push({ x: o.x, y: o.y + 1, z: -o.d, r: Math.min(8, o.r * .6), t: 26, e: 0 });
    w.score(tall ? 3000 : 1500, w.t(tall ? 'rztower' : 'rzhouse')); w.goal({ kind: 'raze', tall, plane: w.pilot?.jet && w.r.mode === 'fly' });
    const cap = bare ? 40 : w.q.low ? 70 : 170; while (this.parts.length > cap) this.free(this.parts.shift());
  }
  free(k) { k.o.removeFromParent(); if (k.keep) k.o.children.forEach(x => x.dispose()); else k.o.traverse(x => x.geometry?.dispose()); }
  step(dt) {
    const w = this.w, c = w.r.com; for (let i = this.pend.length - 1; i >= 0; i--) { const e = this.pend[i]; if ((e[0] -= dt) > 0) continue; this.pend.splice(i, 1); const L = Math.hypot(e[1].x - c.x, e[1].y - c.y, e[1].z - c.z); w.fx.boom(e[1], e[2]); w.snd.boom(clamp(1.3 - L / 260, .2, 1)); w.shake(clamp(1.6 - L / 110, 0, 1.4)); w.rumble(clamp(1 - L / 150), 300); w.bits.burst(e[1], w.q.low ? 14 : 40, 13, .2, '#6b6058', 1.2); w.bits.burst(e[1], w.q.low ? 6 : 18, 11, .1, '#cfd8de', 1.3); }
    for (let i = this.parts.length - 1; i >= 0; i--) { const k = this.parts[i], p = k.o.position; k.t += dt; if (k.t < 0) continue; if (k.rest) { if (k.t > 22) { p.y -= dt * .7; if (k.t > 22 + k.s) { this.free(k); this.parts.splice(i, 1); } } continue; }
      k.v.y -= 11 * dt; p.addScaledVector(k.v, dt); k.o.rotation.x += k.w.x * dt; k.o.rotation.y += k.w.y * dt; k.o.rotation.z += k.w.z * dt; const y = W.height(p.x, -p.z) + k.s * .22; if (p.y < y) { p.y = y; const f = Math.abs(k.v.y); if (f > 4) for (let j = 0; j < 2; j++) w.fx.add(p, [rnd(5), 1 + Math.random() * 3, rnd(5)], k.s * .7, 1.4, j ? 2 : 1, .8, 2.2, 1.6); if (f < 4 || ++k.n > 2) { k.rest = true; k.t = Math.random() * 5; p.y -= k.s * .12; } else { k.v.y = f * .28; k.v.x *= .55; k.v.z *= .55; k.w.multiplyScalar(.5); } } else if (Math.random() < dt * 2.2) w.fx.add(p, [0, .5, 0], k.s * .5, .9, Math.random() < .35 ? 0 : 1, .7, 1.8); }
    for (let i = this.fires.length - 1; i >= 0; i--) { const f = this.fires[i]; if ((f.t -= dt) < 0) { this.fires.splice(i, 1); continue; } if ((f.e -= dt) < 0) { f.e = w.q.low ? .3 : .14; const p = V(f.x + rnd(f.r), W.height(f.x, -f.z) + .6, f.z + rnd(f.r)); w.fx.add(p, [rnd(.6), 2.5, rnd(.6)], 1.1, .7, 0, .9, 1.3, 1); w.fx.add(p, [rnd(1) + 1, 5, rnd(1)], 2, 3.4, 1, .55, 2.6, .5, .5); } }
  }
  // rakennukset takaisin, kun aloitetaan alusta
  restore() { for (const [g, i] of this.saved) g.setIndex(i); for (const [k, i, M] of this.inst) { k.setMatrixAt(i, M); k.instanceMatrix.needsUpdate = true; } for (const o of this.lost) { o.gone = false; o.dam = 0; W.addObstacle(o); } this.w.props().regrow(); this.clear(); }
  clear() { for (const k of this.parts) this.free(k); this.parts.length = this.inst.length = this.lost.length = this.fires.length = this.pend.length = 0; this.saved.clear(); this.lodge = this.tower = false; }
}
const ID = new THREE.Matrix4(), PA = V(), PB = V(), PC = V();
// pitkä kolmio puolitetaan pisimmältä sivulta, kunnes palat ovat lohkareen kokoisia
function cut(P, mw, idn, a, b, c, s, out) {
  PA.fromBufferAttribute(P, a); PB.fromBufferAttribute(P, b); PC.fromBufferAttribute(P, c); if (!idn) { PA.applyMatrix4(mw); PB.applyMatrix4(mw); PC.applyMatrix4(mw); } const lim = (s * 1.25) ** 2, mid = V();
  const go = (p, q, r, u, v, w, n) => { const x = p.distanceToSquared(q), y = q.distanceToSquared(r), z = r.distanceToSquared(p), m = Math.max(x, y, z); if (n > 8 || m < lim) { out(a, b, c, n ? [...u, ...v, ...w] : null, mid.copy(p).add(q).add(r).multiplyScalar(1 / 3)); return; } const h = (i, j) => i.map((e, k) => (e + j[k]) / 2);
    if (m === x) { const g = p.clone().lerp(q, .5), f = h(u, v); go(p, g, r, u, f, w, n + 1); go(g, q, r, f, v, w, n + 1); } else if (m === y) { const g = q.clone().lerp(r, .5), f = h(v, w); go(p, q, g, u, v, f, n + 1); go(p, g, r, u, f, w, n + 1); } else { const g = r.clone().lerp(p, .5), f = h(w, u); go(p, q, g, u, v, f, n + 1); go(g, q, r, f, v, w, n + 1); } };
  go(PA.clone(), PB.clone(), PC.clone(), [1, 0, 0], [0, 1, 0], [0, 0, 1], 0);
}
