// Lentokoneiden aseet: konetykin kranaatit, raketit, hakeutuvat ohjukset, ristiohjus ja pommimatto.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo } from './props.js';
import { clamp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
let GEO; const shape = () => GEO ||= { rocket: mergeGeo([new THREE.CylinderGeometry(.09, .09, 1.1, 12).rotateX(Math.PI / 2), new THREE.ConeGeometry(.09, .3, 12).rotateX(-Math.PI / 2).translate(0, 0, -.7), new THREE.BoxGeometry(.5, .02, .2).translate(0, 0, .45), new THREE.BoxGeometry(.02, .5, .2).translate(0, 0, .45)]), bomb: mergeGeo([new THREE.SphereGeometry(.3, 16, 12).scale(1, 1, 2.3), new THREE.CylinderGeometry(.16, .27, .5, 12).rotateX(-Math.PI / 2).translate(0, 0, .75), new THREE.BoxGeometry(.85, .03, .36).translate(0, 0, .85), new THREE.BoxGeometry(.03, .85, .36).translate(0, 0, .85)]) };
export const warhead = k => new THREE.Mesh(shape()[k], (MT[k] ||= std({ color: k === 'bomb' ? '#3c4238' : '#c9ccd0', roughness: .45, metalness: .3 }, { key: 'gun' }))); const MT = {};
// päälaukaus ja erikoisase tasoittain: cd = lataus, n = määrä, R = räjähdyksen säde, k = vaikutus rakennuksiin
export const HEAVY = { h2: { n: 2, cd: 1, gap: .12, R: 7, sp: 95, k: .5 }, h3: { n: 4, cd: 1.3, gap: .1, R: 7, sp: 80, home: 3.4, k: .5 }, h4: { n: 1, cd: 2, gap: 0, R: 15, sp: 70, home: 2.2, k: 1, big: 2.6, split: 6 }, h5: { n: 1, cd: 1.2, gap: 0, R: 16, sp: 85, home: 2.4, k: 1, big: 2.6, split: 6 }, h6: { n: 3, cd: 1.7, gap: .16, R: 16, sp: 85, home: 2.6, k: 1, big: 2.6, split: 5 }, jet: { n: 8, cd: 2.6, gap: .13, R: 12, bomb: 1, k: 1 } };
export class Arms {
  constructor(w) { this.w = w; this.L = []; this.cd = 0; this.q = []; this.cool = 0; const g = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2); this.sight = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .85, depthTest: false, depthWrite: false, fog: false })); this.sight.renderOrder = 9; this.sight.visible = false; w.scene.add(this.sight); }
  get kind() { const h = this.w.pilot; return h.guest ? null : h.jet ? 'jet' : h.level > 1 ? 'h' + Math.min(6, h.level) : null; }
  // yksi ammus maailmaan
  add(k, o, v, c = {}) { const m = warhead(k); m.position.copy(o); m.scale.setScalar(c.big || 1); if (c.big) m.castShadow = true; this.w.scene.add(m); this.L.push({ o: m, v, t: 0, ...c }); }
  heavy() { const k = this.kind, H = HEAVY[k]; if (!H || this.cd > 0) return; this.cd = H.cd; for (let i = 0; i < H.n; i++) this.q.push({ t: i * H.gap, H, i }); }
  launch(H, i) {
    const w = this.w, h = w.pilot, Q = h.o.quaternion, s = i % 2 ? 1 : -1; if (H.bomb) { this.add('bomb', h.pos.clone().add(V(s * (1.6 + (i % 4) * .7), -1, .5).applyQuaternion(Q)), V(h.v.x + rnd(1.5), Math.min(0, h.v.y) - 2, h.v.z + rnd(1.5)), { bomb: 1, R: H.R, k: H.k, big: 1.5 }); w.snd.clank?.(); return; }
    const o = h.pos.clone().add(V(s * 2, -1.05, -1.4).applyQuaternion(Q)), f = V(0, 0, -1).applyQuaternion(Q), a = w.pt2 ? w.pt2.clone().sub(o).normalize() : f.clone(); if (a.dot(f) < .1) a.copy(f); this.add('rocket', o, a.multiplyScalar(H.sp), { R: H.R, k: H.k, home: H.home, sp: H.sp, big: H.big || 1.25, split: H.split }); w.snd.shot([150, 40, .5, .7, 1300]); w.recoil(.012, .3); for (let j = 0; j < 4; j++) w.fx.add(o, [-f.x * 6 + rnd(1), rnd(1), -f.z * 6 + rnd(1)], .6, .8, 1, .6, 2.5);
  }
  // konetykin räjähtävä kranaatti: pieni räjähdys osumakohtaan
  pop(p, R, dmg, k) { const w = this.w; for (let i = 0; i < 3; i++) w.fx.add(p, [rnd(4), 2 + Math.random() * 3, rnd(4)], .7 + Math.random() * .5, .25, 0, 1, 1.4, 4); w.fx.add(p, [rnd(1), 1.6, rnd(1)], .9, .9, 1, .6, 2.2); w.bits.burst(p, w.q.low ? 3 : 8, 6, .07, '#eef3fb'); for (const t of w.targets()) { if (t.sub) continue; const a = t.p.clone().sub(p), l = a.length(); if (l < R + t.r) t.hit(dmg, a.normalize().multiplyScalar(.9).add(V(0, 1, 0)), 1); } w.raze.hit(p, R, k); }
  step(dt, on) {
    const w = this.w; this.cd = Math.max(0, this.cd - dt); for (let i = this.q.length - 1; i >= 0; i--) { const e = this.q[i]; if (!on) { this.q.splice(i, 1); continue; } if ((e.t -= dt) <= 0) { this.q.splice(i, 1); this.launch(e.H, e.i); } }
    const T = this.L.some(k => k.home) ? w.targets().filter(t => !t.ghost) : null; for (let i = this.L.length - 1; i >= 0; i--) {
      const k = this.L[i], p = k.o.position, o = p.clone(); k.t += dt; if (k.bomb) { k.v.y -= 15 * dt; } else if (k.home && k.t > .15 && T.length) { let b = null, m = .25; const d = k.v.clone().normalize(); for (const t of T) { const a = t.p.clone().sub(p), l = a.length(); if (l > 190) continue; const c = a.divideScalar(l).dot(d) - l * .002; if (c > m) { m = c; b = a; } } if (b) k.v.lerp(b.multiplyScalar(k.sp), 1 - Math.exp(-k.home * dt)).setLength(k.sp); }
      const n = k.v.length() * dt, d = k.v.clone().normalize(), h = w.cast(o, d, n + .1); let hit = h.t < n || k.t > 7 ? h : null; p.addScaledVector(d, hit ? Math.min(n, h.t) : n); k.o.quaternion.setFromUnitVectors(F0, d); if (!hit && k.t > .05) for (const t of T || []) if (t.p.distanceTo(p) < t.r + 1) { hit = { kind: 'air' }; break; }
      if (!k.bomb) { w.fx.add(p, [rnd(.6), rnd(.6), rnd(.6)], .5 * (k.big || 1), .9, 1, .5, 2.5); w.fx.add(p, [0, 0, 0], .5 * (k.big || 1), .08, 0); } if (!hit) continue; k.o.removeFromParent(); this.L.splice(i, 1); const at = p.clone(); if (hit.kind !== 'air' && hit.n) w.explode(at, k.R, hit); else w.explode(at, k.R); if (k.R > 10) w.fx.boom(at, 1.6); w.raze.hit(at, k.R, k.k); w.raze.fell(at, k.R); if (k.split) for (let j = 0; j < k.split; j++) { const a = j / k.split * 6.283; this.add('bomb', at.clone().add(V(0, 1.5, 0)), V(Math.cos(a) * 9, 11 + rnd(2), Math.sin(a) * 9), { bomb: 1, R: 7, k: .5 }); } }
    // pommitähtäin maassa
    const H = this.w.pilot; if (on && H.jet) { const s = this.sight, a = 7.5, vy = Math.min(0, H.v.y) - 2; let t = 0, x = H.pos.x, z = H.pos.z; for (; t < 7; t += .08) { x = H.pos.x + H.v.x * t; z = H.pos.z + H.v.z * t; if (H.pos.y + vy * t - a * t * t < W.height(x, -z)) break; } const n = W.normal(x, -z, V(), 1.5); s.visible = true; s.position.set(x, W.height(x, -z) + .4, z); s.quaternion.setFromUnitVectors(V(0, 1, 0), V(n.x, n.y, n.z)); s.scale.setScalar(Math.max(7, H.pos.distanceTo(s.position) * .065)); s.material.opacity = this.cd ? .3 : .85; } else this.sight.visible = false;
  }
  clear() { for (const k of this.L) k.o.removeFromParent(); this.L.length = this.q.length = 0; this.sight.visible = false; }
}
const F0 = V(0, 0, -1);
