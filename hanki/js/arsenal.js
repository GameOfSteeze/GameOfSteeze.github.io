// Uudet aseet: kimpoavat kranaatit, ketjusalama ja rinnettä alas vyöryvä jättilumipallo.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo, cyl } from './props.js';
import { solid } from './raze.js';
import { SOOT, DENT } from './impact.js';
import { clamp } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (k = 1) => (Math.random() - .5) * 2 * k, F0 = V(0, 0, 1);
let GEO; const geo = () => GEO ||= {
  nade: mergeGeo([new THREE.SphereGeometry(.062, 18, 12), cyl(.062, .062, .07, 0, -.035, 0, 18), cyl(.05, .05, .02, 0, -.08, 0, 18)]), ring: new THREE.TorusGeometry(.064, .009, 8, 24).rotateX(Math.PI / 2),
  ball: (() => { const g = new THREE.IcosahedronGeometry(1, 12), p = g.attributes.position, q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const n = Math.sin(q.x * 5.1 + q.y * 3.3) * Math.cos(q.z * 4.7 - q.x * 2) * .045 + Math.sin(q.x * 13 + q.z * 9) * Math.sin(q.y * 15 + 1) * .022 + Math.sin(q.y * 31 + q.x * 23) * Math.sin(q.z * 29) * .011; q.multiplyScalar(1 + n); p.setXYZ(i, q.x, q.y, q.z); } g.deleteAttribute('uv'); g.computeVertexNormals(); return g; })(),
};
let MT; const mat = () => MT ||= { nade: std({ color: '#3e4a2c', roughness: .5, metalness: .3 }, { key: 'gun' }), ring: std({ color: '#d9a21c', roughness: .4, metalness: .6 }, { key: 'gun' }),
  ball: std({ color: '#eef4fc', roughness: .92 }, { key: 'lumipallo', vHead: 'varying vec3 vL;', vPos: 'vL = position;', fHead: 'varying vec3 vL;', fColor: '{ float a = texture2D(uNoise, vL.xy * .9 + vL.z * .6).r, b = texture2D(uNoise, vL.zy * 3.1 + vL.x).r; diffuseColor.rgb *= .7 + .28 * a + .16 * b; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.34, .36, .37), smoothstep(.66, .74, b) * .35); }' }) };

// --- Salama: jokainen lenkki on oma murtoviiva, joka vaihtaa muotoaan joka ruudulla ---
class Sparks {
  constructor(n) { this.n = n; this.L = []; const g = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true).translate(0, .5, 0).rotateX(Math.PI / 2), m = (c, k, o) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); this.a = new THREE.InstancedMesh(g, m('#d8ecff', 5, 1), n); this.b = new THREE.InstancedMesh(g, m('#3f86ff', 1.6, .3), n); for (const x of [this.a, this.b]) { x.frustumCulled = false; x.count = 0; } this.b.renderOrder = 5; this.a.renderOrder = 6; this.o = new THREE.Object3D(); }
  add(a, b, w = 1, life = .2) { this.L.push({ a: a.clone(), b: b.clone(), w, l: life, m: life, s: Math.random() * 99 }); if (this.L.length > 26) this.L.shift(); }
  clear() { this.L.length = 0; }
  update(dt, frame) {
    let n = 0; const O = this.o, put = (p, q, w) => { if (n >= this.n) return; O.position.copy(p); O.lookAt(q); const l = p.distanceTo(q); O.scale.set(w, w, l * 1.02); O.updateMatrix(); this.a.setMatrixAt(n, O.matrix); O.scale.set(w * 5.5, w * 5.5, l * 1.02); O.updateMatrix(); this.b.setMatrixAt(n++, O.matrix); };
    const line = (a, b, w, k, deep) => { const l = a.distanceTo(b), N = clamp(Math.round(l / .55), 3, 16), d = b.clone().sub(a).normalize(), x = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1) : V(0, 1)).normalize(), y = V().crossVectors(x, d); let p = a; for (let i = 1; i <= N; i++) { const u = i / N, j = i < N ? Math.min(.75, l * .05 + .06) * (.6 + Math.sin(u * 3.14)) * Math.min(1, .2 + u * 2.4) : 0, q = a.clone().lerp(b, u).addScaledVector(x, rnd(j)).addScaledVector(y, rnd(j)); put(p, q, w * k * (deep ? 1 - u * .8 : 1)); if (!deep && i < N && Math.random() < .16) line(q, q.clone().addScaledVector(d, .5 + Math.random()).addScaledVector(x, rnd(1.4)).addScaledVector(y, rnd(1.4)), w * .5, k, true); p = q; } };
    for (let i = this.L.length - 1; i >= 0; i--) { const o = this.L[i]; o.l -= dt; if (o.l <= 0) { this.L.splice(i, 1); continue; } const k = o.l / o.m; line(o.a, o.b, .016 * o.w, (.35 + .65 * k) * (Math.random() < .2 ? .4 : 1)); }
    for (const x of [this.a, this.b]) { x.count = n; x.visible = n > 0; x.instanceMatrix.needsUpdate = true; }
  }
}
export class Arsenal {
  constructor(w) { this.w = w; this.N = []; this.S = []; this.z = new Sparks(w.q.low ? 220 : 520); w.root.add(this.z.a, this.z.b); }
  get busy() { return this.N.length + this.S.length; }
  // oman vauhdin osuus ammuksen lähtönopeuteen
  drift(k = 1) { const w = this.w, v = w.r.vel; return w.inn() ? V() : V(v.x * k, v.y * k * .5, v.z * k); }
  // --- Kranaatinheitin ---
  nade(o, d, lv, far = 20) { const inn = this.w.inn(), m = new THREE.Group(), a = new THREE.Mesh(geo().nade, mat().nade); a.castShadow = true; m.add(a, new THREE.Mesh(geo().ring, mat().ring)); m.position.copy(o); m.scale.setScalar(inn ? 1 : 1.5); this.w.root.add(m); this.N.push({ o: m, v: d.clone().multiplyScalar(inn ? 13 : 38).add(V(0, inn ? 1 : clamp(7.5 * far / 38, 1.5, 9), 0)).add(this.drift(.9)), t: 0, n: 0, lv, R: 5 + .5 * lv, inn, w: V(rnd(12), rnd(12), rnd(12)) }); }
  burst(k, h) { const w = this.w, p = k.o.position.clone(); w.explode(p, k.R, h); if (k.lv > 2 && !k.sub) for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + rnd(.4), m = k.o.clone(); m.scale.setScalar(k.inn ? .7 : 1.05); m.position.copy(p).add(V(0, .5, 0)); w.root.add(m); this.N.push({ o: m, v: V(Math.cos(a) * (k.inn ? 3 : 7), k.inn ? 4 : 9 + rnd(2), Math.sin(a) * (k.inn ? 3 : 7)), t: rnd(.2), n: 0, lv: k.lv, R: 3.6, inn: k.inn, sub: 1, w: V(rnd(12), rnd(12), rnd(12)) }); } }
  nades(dt, inn, T) {
    const w = this.w; for (let i = this.N.length - 1; i >= 0; i--) { const k = this.N[i]; if (k.inn !== inn) { k.o.removeFromParent(); this.N.splice(i, 1); continue; } k.t += dt; let hit = k.t > (k.sub ? 1.1 : 2.6), h = null; const p = k.o.position;
      for (let s = 0, left = dt; s < 3 && left > 1e-4 && !hit; s++) { k.v.y -= 15 * left; const l = k.v.length(), d = k.v.clone().divideScalar(l || 1), n = l * left; h = w.cast(p.clone(), d, n + .08); if (h.kind !== 'air' && h.n && h.t < n + .08) { p.addScaledVector(d, Math.max(0, h.t - .07)); const vn = k.v.dot(h.n); if (vn < 0) k.v.addScaledVector(h.n, -1.5 * vn); k.v.multiplyScalar(.74); k.n++; left *= 1 - clamp(h.t / (n || 1)); w.snd.impact(h.kind === 'snow' ? 'snow' : 'metal', w.cam0?.position.distanceTo(p) || 8); for (let j = 0; j < 4; j++) w.fx.add(p, [rnd(1), 1 + Math.random() * 2, rnd(1)], .22, .45, 2, .85, 2, 2, -4); if (k.v.length() < 1.2) hit = k.t > .5; } else { p.addScaledVector(d, n); left = 0; } }
      if (!k.sub || k.t > .35) for (const t of T()) if (!t.sub && !t.pal && t.p.distanceTo(p) < t.r + (k.inn ? .4 : t.boss ? 2 : .8)) { hit = true; h = null; break; } if (p.y < (inn ? -1 : W.height(p.x, -p.z) - 3)) hit = true;
      k.o.rotation.x += k.w.x * dt; k.o.rotation.z += k.w.z * dt; if (Math.random() < dt * 40) w.fx.add(p, [rnd(.3), .4, rnd(.3)], .16, .7, 1, .45, 2.2, 2); if (hit) { this.N.splice(i, 1); this.burst(k, h?.n ? h : null); k.o.removeFromParent(); } }
  }
  // --- Salamakivääri: osuma hyppää seuraavaan viholliseen ---
  bolt(o, d, g, lv, pw) {
    const w = this.w, inn = w.inn(), R0 = inn ? 12 : g.range, L = w.L.filter(t => !t.sub), key = t => t.F || t.p; let best = null, bs = 1; for (const t of L) { const a = t.p.clone().sub(o), l = a.length(); if (l > R0 + t.r) continue; const off = a.angleTo(d) - t.r / Math.max(1, l), lim = t.pal ? .03 : .13; if (off < lim && off / lim < bs && w.cast(o, a.divideScalar(l), l).t > l - t.r - .7) { bs = Math.max(0, off / lim); best = t; } }
    const zap = p => { for (let i = 0; i < 5; i++) w.fx.add(p, [rnd(4), rnd(4) + 1, rnd(4)], .07, .22, 0, 1, .3, 1.5, -6); w.fx.add(p, [0, .6, 0], .3, .5, 1, .35, 2.4); };
    if (!best) { const h = w.cast(o, d, R0), p = o.clone().addScaledVector(d, Math.min(h.t, R0)); this.z.add(o, p, 1.1); if (h.n && h.kind !== 'air') { zap(p); w.mark(p, h.n, h.kind, d, null); (inn ? w.mkI : w.mkO).add(p, h.n, .5, SOOT); } return; }
    const done = new Set(); let at = o, t = best, dmg = g.dmg * pw; for (let i = 0; i < 3 + lv && t; i++) { done.add(key(t)); const p = t.p.clone(); this.z.add(at, p, i ? .8 : 1.25, .22 + i * .03); zap(p); const v = p.clone().sub(at).normalize().multiplyScalar(.7).add(V(0, .35, 0)); if (t.F) w.snd.voice(.8, t.p2 || 1, dmg > 90); t.hit(dmg, v, 1); dmg *= .8; at = p; let b = null, m = inn ? 5 : 15; for (const q of L) { if (done.has(key(q)) || q.pal || q.boss && t.boss) continue; const l = q.p.distanceTo(at); if (l < m) { m = l; b = q; } } t = b; }
    if (w.hX) { w.hX.className = 'wx'; w.hX.style.left = w.mx + 'px'; w.hX.style.top = w.my + 'px'; void w.hX.offsetWidth; w.hX.className = 'wx on'; }
  }
  // --- Lumitykki: pallo vyöryy, kasvaa ja vie kaiken mukanaan ---
  snow(o, d, lv, pw, far = 15) { while (this.S.length > 3) this.S.shift().o.removeFromParent(); const inn = this.w.inn(), m = new THREE.Mesh(geo().ball, mat().ball); m.castShadow = true; const r = inn ? .28 : .55; m.position.copy(o).addScaledVector(d, r); m.scale.setScalar(r); this.w.root.add(m); this.S.push({ o: m, v: d.clone().multiplyScalar(inn ? 10 : 16).add(V(0, inn ? .6 : clamp(8 * far / 16, 2, 10), 0)).add(this.drift(1)), r, top: inn ? .34 : 2.3 + .4 * lv, t: 0, pw, inn, hit: new Map(), tr: 0 }); }
  crumble(k, big = 1) { const w = this.w, p = k.o.position; k.o.removeFromParent(); w.bits.burst(p, w.q.low ? 26 : 80, 5 + k.r * 3, .06 + .09 * k.r, '#f4f8ff', 1.3); for (let i = 0; i < 12; i++) w.fx.add(p, [rnd(5), 1 + Math.random() * 5, rnd(5)], k.r * (.7 + Math.random() * .7), .8 + Math.random() * .6, 2, .9, 1.8, 2, -4); w.snd.sfx('hitSnow', big, .55); w.snd.hit(110, 34, .3, .5 * big, 1.2, 420); }
  balls(dt, inn, T) {
    const w = this.w; let near = 0; for (let i = this.S.length - 1; i >= 0; i--) { const k = this.S[i], p = k.o.position; if (k.inn !== inn) { k.o.removeFromParent(); this.S.splice(i, 1); continue; } k.t += dt; k.v.y -= 16 * dt; const o = p.clone(); let end = k.t > (inn ? 3 : 11);
      if (inn) { const l = k.v.length(), d = k.v.clone().divideScalar(l || 1), h = w.cast(p.clone(), d, l * dt + k.r); if (h.t < l * dt + k.r) { if (h.n && h.n.y > .7) { p.addScaledVector(d, Math.max(0, h.t - k.r)); k.v.y = Math.abs(k.v.y) * .3; p.y += .02; } else end = true; w.spill(p, .8, 3); } else p.addScaledVector(d, l * dt); }
      else {
        // pallo kaartaa kohti lähintä vihollista edessään, ei kaveria
        { let b = null, m = 45; const sp = Math.hypot(k.v.x, k.v.z) || 1; for (const t of T()) { if (t.sub || t.pal || t.metal || (k.hit.get(t.boss ? 'b' : t.F) || 0) > performance.now()) continue; const dx = t.p.x - p.x, dz = t.p.z - p.z, l = Math.hypot(dx, dz); if (l < m && (dx * k.v.x + dz * k.v.z) / (l * sp || 1) > .55) { m = l; b = [dx / l, dz / l, t]; } } if (b) { const q = 1 - Math.exp(-(b[2].boss ? 3.4 : 2) * dt), s = sp + (b[2].boss ? 9 * dt : 0); k.v.x += (b[0] * s - k.v.x) * q; k.v.z += (b[1] * s - k.v.z) * q; if (b[2].boss && b[2].p.y - p.y > 1 && m < 16) k.v.y += 24 * dt; } }
        p.addScaledVector(k.v, dt); const h = W.height(p.x, -p.z), n = W.normal(p.x, -p.z, V(), .8), N = V(n.x, n.y, n.z), on = p.y - k.r * .94 < h; if (on) { p.y = h + k.r * .94; const vn = k.v.dot(N); if (vn < 0) k.v.addScaledVector(N, -(vn < -5 ? 1.25 : 1) * vn); k.v.addScaledVector(V(N.x, 0, N.z), 11 * dt); const s = k.v.length(), sp = Math.hypot(k.v.x, k.v.z); if (s > 25) k.v.multiplyScalar(25 / s); k.r = Math.min(k.top, k.r + sp * dt * .05); if (sp < 1.2 && k.t > 1.5) end = true;
          if ((k.tr += sp * dt) > k.r * .8) { k.tr = 0; w.mkO.add(V(p.x, h, p.z), N, k.r * 1.7, DENT); } if (Math.random() < dt * (w.q.low ? 14 : 34)) w.fx.add(V(p.x + rnd(k.r * .7), h + .2, p.z), [rnd(2), 1.5 + Math.random() * 2.5, -k.v.z * .15], .35 * k.r, .7, 2, .8, 2, 1.8, -4); }
        for (const q of [...W.obstacles]) { if (q.gone || Math.hypot(q.x - p.x, q.d + p.z) > q.r + k.r || p.y - k.r > q.y + q.h || p.y + k.r < q.y) continue; if (Math.hypot(q.x - W.LODGE.x, q.d - W.LODGE.d) < 2 || solid(q) || q.len) { end = true; break; } if (k.r < .8 && !q.tree) { end = true; break; } w.raze.smash(q, p.clone().add(V(0, 0, 0)), k.v.clone(), true); w.score(60, w.t('thru')); k.v.multiplyScalar(.9); }
        if (p.x < W.cx(-p.z) - W.hw(-p.z) - 60 || p.x > W.cx(-p.z) + W.hw(-p.z) + 60 || -p.z > W.LEN + 20 || -p.z < -20) end = true; near = Math.max(near, clamp(1 - p.distanceTo(w.r.com) / 60) * Math.min(1, k.r)); }
      const now = performance.now(); for (const t of T()) { if (t.sub) continue; const id = t.F || 'm', a = t.p.clone().sub(p); if (a.length() > k.r + t.r + (t.boss ? 1.2 : .15) || (k.hit.get(t.boss ? 'b' : id) || 0) > now) continue; k.hit.set(t.boss ? 'b' : id, now + 900); const v = k.v.clone().setLength(1.2).add(V(0, .7, 0)); w.blast = 1; t.hit(t.boss ? 90 + 110 * k.r * k.pw : inn ? 70 : 1000, v, 1); w.blast = 0; w.snd.sfx('hitBody', .8, .7); w.snd.sfx('punchB', .9, .7); if (t.boss) end = true; }
      const dx = p.x - o.x, dz = p.z - o.z, l = Math.hypot(dx, dz); if (l > 1e-4) k.o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(dz / l, 0, -dx / l), l / k.r)); k.o.scale.setScalar(k.r); if (end) { this.crumble(k); this.S.splice(i, 1); } }
    if (near !== this.nz) { this.nz = near; w.snd.layer?.('lumi', near * .9, 90); } if (near > .5) w.shake?.(near * .06);
  }
  step(dt, play) { const inn = this.w.inn(); this.z.update(play ? dt : 0); if (!play || !this.busy) { if (this.nz) { this.nz = 0; this.w.snd.layer?.('lumi', 0, 90); } return; } let L = null; const T = () => L ||= this.w.targets(); if (this.N.length) this.nades(Math.min(dt, .05), inn, T); if (this.S.length) this.balls(Math.min(dt, .05), inn, T); }
  clear() { for (const k of [...this.N, ...this.S]) k.o.removeFromParent(); this.N.length = this.S.length = 0; this.z.clear(); this.w.snd.layer?.('lumi', 0, 90); }
}
export const zapLines = n => new Sparks(n);
export const snowball = r => { const m = new THREE.Mesh(geo().ball, mat().ball); m.scale.setScalar(r); return m; };
