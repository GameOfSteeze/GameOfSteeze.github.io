// Flashbang: kimpoaa, räjähtää 1,4 sekunnin päästä ja sokaisee kaikki, jotka katsovat kohti. Toimii myös kavereihin.
import * as THREE from 'three';
import * as W from './world.js';
import { std, canvasTex } from './shared.js';
import { mergeGeo, cyl } from './props.js';
import { clamp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (k = 1) => (Math.random() - .5) * 2 * k, FUSE = 1.4, FAR = 34;
let M; export function flashMesh() {
  const m = M ||= { body: std({ color: '#3c4138', roughness: .55, metalness: .35 }, { key: 'gun' }), steel: std({ color: '#9aa0a4', roughness: .3, metalness: .85 }, { key: 'gun' }), dark: std({ color: '#0d0e0f', roughness: .9 }, { key: 'gun' }), band: std({ map: canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1d1c'; c.font = '900 58px "Archivo Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('VÄLÄYS', w * .25, h * .54, w * .42); c.fillText('VÄLÄYS', w * .75, h * .54, w * .42); }), roughness: .6 }, { key: 'canm' }) };
  const g = new THREE.Group(), add = (q, x) => { const o = new THREE.Mesh(q, x); o.castShadow = true; g.add(o); }, H = [], L = V(); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const a = (i + r % 2 * .5) / 7 * 6.283; H.push(new THREE.CylinderGeometry(.0052, .0052, .002, 12).rotateX(Math.PI / 2).translate(0, 0, .0251).rotateY(a).translate(0, -.045 + r * .017 + (r > 1 ? .028 : 0), 0)); }
  const hx = (y, R, h) => new THREE.CylinderGeometry(R, R, h, 6).translate(0, y, 0); add(cyl(.025, .025, .115, 0, 0, 0, 36), m.body); add(mergeGeo(H), m.dark); add(new THREE.CylinderGeometry(.0253, .0253, .02, 36, 1, true).translate(0, -.004, 0), m.band);
  add(mergeGeo([hx(-.06, .029, .012), hx(.06, .029, .012), cyl(.012, .014, .026, 0, .078, 0, 20), new THREE.BoxGeometry(.013, .004, .034).translate(0, .093, .012), new THREE.BoxGeometry(.012, .075, .003).rotateX(-.1).translate(0, .053, .033), new THREE.TorusGeometry(.012, .0016, 8, 26).translate(.026, .08, 0)]), m.steel); return g;
}
export class Bangs {
  // w = Wild: osumatesti, kaverit, äänet ja kohteet
  constructor(w) { this.w = w; this.L = []; this.k = 0; const e = this.e = document.createElement('div'); e.className = 'vilku'; e.hidden = true; document.body.append(e); }
  toss(p, v, inn, own = true) { const o = flashMesh(); o.position.copy(p); (inn ? this.w.rest.scene : this.w.scene).add(o); this.L.push({ o, v: v.clone(), t: 0, inn, own, w: [rnd(8) - 8, rnd(3), rnd(6)] }); while (this.L.length > 12) this.L.shift().o.removeFromParent(); if (own && this.w.net.on) this.w.net.boss({ fl: [...p.toArray(), ...v.toArray()].map(x => Math.round(x * 100) / 100), n: inn ? 1 : 0 }); }
  recv(m, inn) { const a = m.fl; if (!Array.isArray(a) || a.length !== 6 || !a.every(x => Number.isFinite(x) && Math.abs(x) < 6000) || !!m.n !== !!inn || this.L.length > 8) return; const v = V(...a.slice(3)); if (v.length() < 70) this.toss(V(...a.slice(0, 3)), v, inn, false); }
  step(dt, inn, cam) {
    if (this.k > 0) { this.k = Math.max(0, this.k - dt); const u = this.k / this.k0; this.e.style.opacity = (this.top * Math.min(1, u * 1.7) * (u < .6 ? .55 + u * .75 : 1)).toFixed(3); this.e.hidden = this.k <= 0; }
    for (let i = this.L.length - 1; i >= 0; i--) { const b = this.L[i], p = b.o.position; if (b.inn !== inn) { b.o.removeFromParent(); this.L.splice(i, 1); continue; } b.t += dt;
      if (!b.still) { b.v.y -= 11 * dt; const s = b.v.length(), d = b.v.clone().multiplyScalar(1 / (s || 1)), h = this.w.cast(p.clone(), d, s * dt + .05); if (h.t < s * dt + .05 && h.kind !== 'air' && h.n) { p.addScaledVector(d, Math.max(0, h.t - .04)); const k = b.v.dot(h.n); if (k < 0) b.v.addScaledVector(h.n, -k * 1.42); b.v.multiplyScalar(.62); b.w = b.w.map(x => x * -.6); if (s > 2.5) this.w.snd.hit(1900, 900, .05, .16, .5, 4200); if (b.v.length() < 1) { b.still = true; } } else p.addScaledVector(b.v, dt); b.o.rotation.x += b.w[0] * dt; b.o.rotation.z += b.w[2] * dt; }
      if (b.t >= FUSE) { this.bang(b, cam); b.o.removeFromParent(); this.L.splice(i, 1); } }
  }
  // sokaisu: etäisyys, katseen suunta ja näkeekö räjähdyksen suoraan
  seen(p, eye, look) { const d = p.clone().sub(eye), l = d.length(); if (l < 1.2) return 1; if (l > FAR) return 0; d.multiplyScalar(1 / l); const h = this.w.cast(eye.clone(), d, l - .3), open = h.t >= l - .6 || h.kind === 'air'; return clamp((1.25 - l / FAR) * (open ? .32 + .68 * clamp((look.dot(d) + .1) / .75) : .12)); }
  bang(b, cam) {
    const w = this.w, p = b.o.position.clone(); p.y += .12; const P = w.party; if (P && !b.inn) { P.f.add(p, [0, 0, 0], 13, [14, 14, 15], .14); for (let i = 0; i < 40; i++) P.f.add(p, [rnd(16), rnd(9) + 6, rnd(16)], .1, [6, 5.6, 5], .25 + Math.random() * .35, { g: 9, d: 2 }); for (let i = 0; i < 9; i++) P.s.add(p, [rnd(2.4), .6 + Math.random() * 1.6, rnd(2.4)], .9, [.8, .81, .84], 1.6 + Math.random(), { gr: 2.4, a: .34, d: 1.6 }); }
    const l = p.distanceTo(cam.position), s = this.seen(p, cam.position, cam.getWorldDirection(V())), v = clamp(1.2 - l / 70, .08, 1); w.snd.hit(2600, 180, .16, .95 * v, 2.2, 7000); w.snd.boom(.6 * v); if (s > .06) { this.white(s); w.snd.ring?.(s); } if (l < 16) w.recoil?.(.004, .5 * (1 - l / 16));
    if (!b.own || b.inn) return; for (const t of w.bots()) { if (!t.on || t.gone || !t.r || t.r.mode === 'crash' || t.r.mode === 'lift') continue; const q = t.r.pos, k = p.distanceTo(V(q.x, q.y + 1.4, q.z)), y = t.r.yaw, a = V(-Math.sin(y), 0, -Math.cos(y)); if (k < 26 && this.seen(p, V(q.x, q.y + 1.5, q.z), a) > .34) t.r.crash('sokaisu'); }
  }
  white(s) { const soft = matchMedia('(prefers-reduced-motion: reduce)').matches; if (s * 4.6 < this.k) return; this.k = this.k0 = .5 + s * 4.1; this.top = soft ? .6 : Math.min(1, .35 + s); this.e.hidden = false; this.e.style.opacity = this.top; }
  clear() { for (const b of this.L) b.o.removeFromParent(); this.L.length = 0; this.k = 0; this.e.hidden = true; }
}
