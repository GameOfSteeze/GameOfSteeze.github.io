// Pelaajan lennettävä helikopteri: paikka lähdössä, lento ja istuma-asennot. Malli on chopper.js:ssä.
import * as THREE from 'three';
import * as W from './world.js';
import { FR } from './anim.js';
import { seatPose } from './seats.js';
import { heliMesh, SKID } from './chopper.js';
import { clamp, damp, smooth, wrapPi } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export { heliMesh };
export class Pilot {
  constructor(scene) { this.scene = scene; this.o = null; this.on = false; this.pos = V(); this.v = V(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.rpm = 0; this.base = SKID + .05; this.level = 1; this.hp = this.top; this.backT = 0; this.hitT = 9; this.out = new Float32Array(FR); this.others = () => []; }
  // kestävyys: pelaajalla on 100, kopterilla moninkertaisesti ja päivitykset lisäävät
  get top() { return this.jet ? 900 : (500 + 60 * ((this.level || 1) - 1)) * (this.arm ? 2 : 1); }
  // paikka lähtöalueen vieressä
  park() { this.used = false; if (!this.o || this.lv !== this.level) { this.o?.removeFromParent(); this.lv = this.level; this.o = heliMesh(false, this.level); } this.place([8, -8, 10, -10, 13, -13, 17, -17, 22, -22]); }
  place(X0, rad = 5, far = 0) { this.hp = this.top; this.backT = 0; this.scene.add(this.o); let b = null; for (let d = 21; d < 75 && !b; d += 3) for (const x of X0) { const X = W.cx(d) + x, y = W.height(X, d); if ([[-3, 0], [3, 0], [0, 4], [0, -4], ...(far ? [[-far, 0], [far, 0], [0, far]] : [])].every(([a, e]) => Math.abs(W.height(X + a, d + e) - y) < (far ? 3.2 : 1.5)) && !W.obstacles.some(o => Math.hypot(o.x - X, o.d - d) < o.r + rad) && W.onFeature(X, d) < .05 && !W.rails.some(r => d > r.d - 6 && d < r.d1 + 6 && Math.abs(r.x - X) < 6) && Math.abs(X - W.LIFTX) > 9 && !this.others().some(o => Math.hypot(o.x - X, o.z + d) < 13)) { b = [X, y, d]; break; } } b ||= [W.cx(8) + 10, W.height(W.cx(8) + 10, 8), 8]; this.pos.set(b[0], b[1] + this.base, -b[2]); this.v.set(0, 0, 0); this.yaw = 0; this.settle(1); this.rpm = 0; this.on = this.lost = false; this.draw(0); }
  // seisoo rinteen suuntaisesti molemmilla jalaksilla
  settle(k) { const p = this.pos, c = Math.cos(this.yaw), s = Math.sin(this.yaw), h = (a, b) => W.height(p.x + a * c + b * s, -(p.z - a * s + b * c)), pt = Math.atan2((h(-1.36, -1.8) + h(1.36, -1.8) - h(-1.36, 1.4) - h(1.36, 1.4)) / 2, 3.2), rl = Math.atan2((h(1.36, -.2) - h(-1.36, -.2)), 2.72); this.pitch += (clamp(pt, -.4, .4) - this.pitch) * k; this.roll += (clamp(rl, -.35, .35) - this.roll) * k; }
  hide() { this.o?.removeFromParent(); this.on = this.lost = false; }
  // tyhjä kone putoaa kierien; palauttaa true, kun se osuu maahan
  fall(dt) { const p = this.pos; this.v.y -= 7 * dt; p.addScaledVector(this.v, dt); this.yaw += 3.4 * dt; this.pitch = damp(this.pitch, .5, 1, dt); this.roll = damp(this.roll, .7, .8, dt); this.draw(dt); return p.y < W.height(p.x, -p.z) + 1; }
  near(x, z) { return !!this.o?.parent && !this.on && !this.lost && Math.hypot(x - this.pos.x, z - this.pos.z) < 3.6; }
  get alt() { return this.pos.y - this.base - W.height(this.pos.x, -this.pos.z); }
  step(dt, x, y, up, down) {
    this.rpm = damp(this.rpm, 1, 1.4, dt); const k = smooth(.5, .9, this.rpm), low = this.alt < .15, fly = !low || up; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = -(this.v.x * s + this.v.z * c), side = this.v.x * c - this.v.z * s; if (fly) this.yaw -= x * dt * (1.5 - .5 * clamp(Math.abs(f) / 34)) * k;
    const nf = damp(f, fly ? y * (y > 0 ? 34 : 16) : 0, y ? .9 : .7, dt), ns = damp(side, 0, 1.2, dt), vy = damp(this.v.y, (up ? 10 : 0) - (down ? 11 : 0) - (low && !up ? 1 : 0), 2.4, dt) * k; this.v.set(-Math.sin(this.yaw) * nf + Math.cos(this.yaw) * ns, vy, -Math.cos(this.yaw) * nf - Math.sin(this.yaw) * ns);
    const p = this.pos; p.addScaledVector(this.v, dt); p.x = clamp(p.x, W.cx(-p.z) - 170, W.cx(-p.z) + 170); p.z = clamp(p.z, -W.LEN - 70, 70); for (let i = 0; i < 2; i++) { const o = W.pushOut(p.x, p.y - 1.2, -p.z, 1.9); if (!o) break; p.x = o.x; p.z = -o.d; this.v.multiplyScalar(.8); } const g = Math.max(W.height(p.x, -p.z), W.height(p.x - s * 1.6, -(p.z - c * 1.6)) - .2) + this.base; if (p.y < g) { p.y = g; if (this.v.y < 0) this.v.y = 0; if (low) { this.v.x *= 1 - 3 * dt; this.v.z *= 1 - 3 * dt; } } p.y = Math.min(p.y, g + 150, W.roof(p.x, -p.z) - 5.5);
    this.pitch = damp(this.pitch, fly ? -clamp((y * 34 - f) * .012 + f * .006, -.35, .38) : 0, 3, dt); this.roll = damp(this.roll, fly ? -x * clamp(.1 + Math.abs(f) * .014, 0, .5) : 0, 3, dt); if (!fly) this.settle(1 - Math.exp(-6 * dt)); this.t = (this.t || 0) + dt; this.draw(dt);
  }
  draw(dt) { const o = this.o; if (!o) return; o.position.copy(this.pos); o.position.y += this.on ? .04 * Math.sin((this.t || 0) * 2.1) : 0; o.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); o.userData.spin(dt, this.rpm); }
  pose() { return seatPose(0, this.pos, this.o.quaternion, this.out, .016); }
}
