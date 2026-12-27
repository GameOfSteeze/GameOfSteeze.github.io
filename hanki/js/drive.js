// Ajaminen: arcade-ajoneuvo lumella. Sama rajapinta kuin helikopterilla (Pilot), joten istuminen, kestävyys ja verkko toimivat samoin.
import * as THREE from 'three';
import * as W from './world.js';
import { FR } from './anim.js';
import { Pilot } from './heli.js';
import { AUTOS, autoMesh } from './autos.js';
import { seatPose } from './seats.js';
import { clamp, damp, wrapPi, lerp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, G = 13;
// kuljettajan paikka: kelkassa istutaan penkillä, autoissa kuljettaja on lasien takana piilossa
export const RIDER = V(.48, .88, 1.98);
export const riderPose = (pos, q, out, back = 0) => { const p = RIDER.clone().add(V(0, back * .06, back * .5)).applyQuaternion(q).add(pos); return seatPose(0, p, q, out, .016); };
export class Auto extends Pilot {
  constructor(s, low) { super(s); this.car = true; this.low = low; this.base = 0; this.level = 0; this.kind = -1; this.steer = 0; this.air = 0; this.spin = V(); this.turnt = 0; this.tip = 0; this.slip = 0; this.f = 0; this.ev = []; this.out = new Float32Array(FR); }
  get spec() { return AUTOS[Math.max(0, this.kind)]; }
  get top() { return AUTOS[Math.max(0, this.kind)]?.hp || 300; }
  set(k) { if (this.kind === k && this.o) return; const up = !!this.o?.parent; this.o?.removeFromParent(); this.kind = k; this.level = k + 1; this.o = autoMesh(k, this.low); this.o.rotation.order = 'YXZ'; if (up) this.scene.add(this.o); }
  park() { if (this.kind < 0) return; this.used = false; this.place([5, -5, 7, -7, 9, -9, 12, -12, 15, -15, 19, -19], 2.6); this.reset(); }
  // omistajan viereen: kaupan pihalle tai kutsuttaessa
  bring(x, z, yaw) { this.hp = this.top; this.backT = 0; this.scene.add(this.o); this.on = this.lost = false; for (const [a, b] of [[4, -2], [-4, -2], [4, -6], [-4, -6], [0, -7], [6, 2], [-6, 2], [0, 7], [8, -8], [-8, -8]]) { const X = x + a * Math.cos(yaw) + b * Math.sin(yaw), Z = z - a * Math.sin(yaw) + b * Math.cos(yaw); if (W.obstacles.some(o => Math.hypot(o.x - X, o.d + Z) < o.r + 2.4)) continue; this.pos.set(X, W.height(X, -Z), Z); this.yaw = yaw; this.reset(); return true; } this.pos.set(x + 4, W.height(x + 4, -z), z); this.yaw = yaw; this.reset(); return false; }
  reset() { this.v.set(0, 0, 0); this.air = this.tip = this.slip = this.f = this.turnt = 0; this.spin.set(0, 0, 0); this.ev.length = 0; this.settle(1); this.draw(0); }
  near(x, z) { if (!this.o?.parent || this.on || this.lost) return false; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = x - this.pos.x, dz = z - this.pos.z, h = this.o.userData.half; return Math.abs(dx * c - dz * s) < h[0] + 1.5 && Math.abs(dx * s + dz * c) < h[1] + 1.3; }
  // maan muoto neljän renkaan alla
  ground(yaw = this.yaw) { const p = this.pos, c = Math.cos(yaw), s = Math.sin(yaw), [a, b] = this.o.userData.base, w = this.o.userData.half[0] * .85, h = (x, z) => W.height(p.x + x * c + z * s, -(p.z - x * s + z * c)), f = (h(-w, a) + h(w, a)) / 2, k = (h(-w, b) + h(w, b)) / 2, l = (h(-w, a) + h(-w, b)) / 2, r = (h(w, a) + h(w, b)) / 2; return { y: Math.max((f + k) / 2, W.height(p.x, -p.z) - .22), p: Math.atan2(f - k, b - a), r: Math.atan2(r - l, 2 * w) }; }
  settle(k) { if (!this.o) return; const g = this.ground(); this.pitch += wrapPi(g.p - this.pitch) * k; this.roll += wrapPi(g.r - this.roll) * k; if (k === 1) this.pos.y = g.y; }
  get alt() { return this.air > .12 ? this.pos.y - W.height(this.pos.x, -this.pos.z) : 0; }
  fall(dt) { const p = this.pos; this.v.y -= G * dt; p.addScaledVector(this.v, dt); this.pitch += this.spin.x * dt + .6 * dt; this.draw(dt); return p.y < W.height(p.x, -p.z) + .2; }
  step(dt, x, y, brake) { const n = Math.max(1, Math.ceil(dt * 90)); for (let i = 0; i < n; i++) this.tick(dt / n, x, y, brake); this.rpm = damp(this.rpm, 1, 3, dt); this.draw(dt); }
  tick(h, x, y, brake) {
    const A = this.spec, p = this.pos, v = this.v; if (this.tip > 0) { this.tip -= h; x = y = 0; } this.steer = damp(this.steer, x, 7, h); const s = Math.sin(this.yaw), c = Math.cos(this.yaw); let f = -(v.x * s + v.z * c), q = v.x * c - v.z * s;
    if (this.air <= 0) {
      const af = Math.abs(f), kf = brake ? .16 : 1, grip = A.g * kf / (1 + af * .012); // nopeudessa kääntyy loivemmin; käsijarru irrottaa perän
      this.yaw = wrapPi(this.yaw - this.steer * h * Math.sign(f || 1) * Math.min(1, af / 5) * (brake ? 2.6 : 1.95) / (1 + af * .022)); if (y > 0) f += A.a * y * Math.max(0, 1 - f / A.v) * h * (brake ? .4 : 1); else if (y < 0) f += f > .5 ? -19 * h : A.a * .6 * y * Math.max(0, 1 + f / 10) * h; else f *= 1 - .25 * h; if (brake) f *= 1 - .7 * h; if (f > A.v) f -= (f - A.v) * .9 * h; f -= G * .55 * Math.sin(this.pitch) * h * (y || af > 1 ? 1 : 0); if (!y && Math.abs(f) < .35) f *= 1 - 6 * h;
      const nq = damp(q, 0, grip, h); f += Math.sign(f) * (Math.abs(q) - Math.abs(nq)) * .55; q = nq; this.slip = damp(this.slip, clamp(Math.abs(q) / 7 + (brake && af > 4 ? .4 : 0) + (y > 0 && af < 6 ? .5 : 0)), 9, h);
      const s2 = Math.sin(this.yaw), c2 = Math.cos(this.yaw); v.x = -s2 * f + c2 * q; v.z = -c2 * f - s2 * q;
    } else {
      // ilmassa: W ja S voltit, A ja D kierre; ilman ohjausta nokka seuraa lentorataa
      if (this.held && Math.sign(y) === this.held) y = 0; else this.held = 0; // kaasu pohjassa hyppyriin ei vielä kierrä
      this.air += h; const rate = this.o.userData.half[1] > 2.4 ? 3.9 : 4.6; this.spin.x = damp(this.spin.x, y ? -y * rate : 0, y ? 3.4 : 2.2, h); this.spin.y = damp(this.spin.y, -x * 2.8, 3, h); this.pitch += this.spin.x * h; this.yaw = wrapPi(this.yaw + this.spin.y * h); this.turnt += this.spin.x * h; this.whirl = (this.whirl || 0) + this.spin.y * h; if (!y) { const t = Math.atan2(v.y, Math.hypot(v.x, v.z)) * .7; this.pitch += wrapPi(t - this.pitch) * (1 - Math.exp(-1.7 * h)); } this.roll *= 1 - 1.1 * h; v.y -= G * h; this.slip = damp(this.slip, 0, 6, h);
    }
    this.f = f; const y0 = p.y; p.x += v.x * h; p.z += v.z * h; p.x = clamp(p.x, W.cx(-p.z) - 170, W.cx(-p.z) + 170); p.z = clamp(p.z, -W.LEN - 70, 70); this.bump(A);
    const g = this.ground(), vy = (g.y - y0) / h;
    if (this.air <= 0) { const free = y0 + v.y * h - G * h * h; if (g.y < free - .025 && v.y - vy > 2.2) { this.air = h; this.held = Math.sign(y); this.turnt = this.whirl = 0; p.y = free; this.spin.x = clamp((g.p - this.pitch) * 1, -.6, .6); this.v0 = f; this.y0 = y0; } else { p.y = g.y; v.y = damp(v.y, clamp(vy, -60, 40), 26, h); const k = 1 - Math.exp(-13 * h); this.pitch += wrapPi(g.p - this.pitch) * k; this.roll += wrapPi(g.r + clamp(-this.steer * Math.abs(f) * .0035, -.09, .09) - this.roll) * k; } }
    else { p.y = y0 + v.y * h; if (p.y <= g.y) { p.y = g.y; const hit = vy - v.y, off = Math.cos(wrapPi(this.pitch - g.p)) * Math.cos(this.roll - g.r), t = this.air; this.air = 0; v.y = clamp(vy, -60, 30); const side = Math.abs(v.x * Math.cos(this.yaw) - v.z * Math.sin(this.yaw)), n = Math.round(Math.abs(this.turnt) / (2 * PI)); this.pitch = wrapPi(this.pitch); if (off < .35) { this.tip = 1.1; v.multiplyScalar(.25); this.hp -= 40; this.ev.push(['roll', hit]); } else { if (hit > 9) v.multiplyScalar(.9); this.ev.push(['land', hit, t, n, Math.sign(this.turnt), Math.round(Math.abs(this.whirl || 0) / PI) * 180, side]); } } }
  }
  // esteet: monsteriauto jyrää, muut kimpoavat
  bump(A) { const p = this.pos, H = this.o.userData.half; for (const e of [-1, 1]) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), k = e * (H[1] - H[0] * .8), X = p.x + s * k, D = -(p.z + c * k), o = W.pushOut(X, p.y + .5, D, H[0]); if (!o) continue; const vx = this.v.x, vd = -this.v.z, n = vx * o.nx + vd * o.nd; if (this.crush?.(o.o, this)) continue; p.x += o.x - X; p.z -= o.d - D; if (n >= 0) continue; this.v.x -= o.nx * n * 1.3; this.v.z += o.nd * n * 1.3; this.yaw = wrapPi(this.yaw + clamp(-(o.nx * c + -o.nd * -s) * e * n * -.004, -.05, .05)); if (n < -3) { this.ev.push(['hit', -n]); if (n < -9) this.hp -= (-n - 9) * 4; } } }
  draw(dt) { const o = this.o; if (!o) return; o.position.copy(this.pos); o.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); o.userData.spin(dt, this.f || 0, -this.steer * .5); }
  pose() { return riderPose(this.pos, this.o.quaternion, this.out); }
}
