// Poliisit rynnäköivät ravintolaan ovesta: ryöstö tai ammuskelu kutsuu paikalle partion kerrallaan.
import * as THREE from 'three';
import { WC } from './rooms.js';
import { clamp, damp, wrapPi } from './util.js';
import { starOf } from './police.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
export class Raid {
  constructor(rest) { this.r = rest; this.pool = []; this.L = []; this.left = 0; this.t = 0; this.wave = 0; }
  get busy() { return this.left > 0 || this.L.some(u => !u.dead); }
  // k = teon vakavuus; toinen teko tuo lisää väkeä
  call(k = 1) { const W = this.r.wild, add = 1 + k; W.heat = Math.max(W.heat, .1) + 16 * k; if (!this.busy) this.t = 7; this.left = Math.min(8, this.left + add); if (!this.told) { this.told = 1; W.ui.toast(this.r.fun.t('raid')); } }
  clear() { for (const u of this.L) { u.b.group.visible = false; this.r.wild.letGo(u); this.pool.push(u); } this.L.length = 0; this.left = 0; this.told = 0; }
  dispose() { this.L.length = 0; this.pool.length = 0; this.left = 0; }
  spawn() {
    const R = this.r, W = R.wild, army = starOf(W.heat) > 3; let u = this.pool.findIndex(p => p.army === army); u = u < 0 ? null : this.pool.splice(u, 1)[0]; if (!u) { u = R.make(20 + this.L.length, { uni: army ? 'army' : 'cop', ski: 0, jacket: 0, pants: 0, head: 0, fit: 1 }, null, null, true); u.army = army; u.raid = 1; } Object.assign(u, { dead: 0, rag: null, hp: army ? 120 : 100, wc: false, way: null, shootT: 1 + Math.random() * .6, burst: 0, kick: 0, aimD: null, mad: 0, away: false, t: 0, side: rnd(2.6) }); u.w.x = 2.5; u.w.z = 5.75; u.w.yaw = 0; u.w.v = 2; u.w.st = 0; u.b.group.visible = true; this.L.push(u); W.snd.clank(); R.scare(); return u;
  }
  step(dt) {
    const R = this.r, W = R.wild, m = R.me; if (this.left > 0 && (this.t -= dt) < 0 && this.L.filter(u => !u.dead).length < 3 && !W.end) { this.spawn(); this.left--; this.t = 1.1; } while (this.L.length > 7) { const i = this.L.findIndex(u => u.dead); if (i < 0) break; const u = this.L.splice(i, 1)[0]; u.b.group.visible = false; this.pool.push(u); }
    for (const u of this.L) {
      if (u.dead) { W.letGo(u); continue; } const w = u.w, dx = m.x - w.x, dz = m.z - w.z, l = Math.hypot(dx, dz), same = u.wc === R.wc; u.b.group.visible = same; u.kick = Math.max(0, u.kick - dt * 8);
      if (R.ko) { w.v = damp(w.v, 0, 8, dt); continue; }
      if (!same) { const d = u.wc ? [WC.x, WC.z - WC.d / 2 + .6] : [-5.6, 5.85]; if (R.go(u, d[0], d[1], 3.4, dt) < .35) { u.wc = R.wc; w.x = u.wc ? WC.x : -5.6; w.z = u.wc ? WC.z - WC.d / 2 + .6 : 5.8; u.way = null; } continue; }
      const face = Math.atan2(-dx, -dz), see = l < 11 && R.clear(w.x, w.z, m.x, m.z); if (!see || l > 5.5) R.go(u, m.x + (see ? u.side : 0), m.z, 2.7, dt); else { w.v = damp(w.v, 0, 7, dt); if (l < 2.2) { const x = w.x - dx / l * dt * 1.4, z = w.z - dz / l * dt * 1.4; if (!R.blocked(x, z, u.wc)) { w.x = x; w.z = z; w.v = .9; } } }
      if (see) w.yaw += wrapPi(face - w.yaw) * (1 - Math.exp(-9 * dt)); w.look = 0; const F = w.out, T = V(m.out[7], m.out[8] - .1, m.out[9]), d = T.clone().sub(V(F[7], F[8], F[9])).normalize(); u.aimD ||= d.clone(); u.aimD.lerp(d, 1 - Math.exp(-7 * dt)).normalize(); u.see = see;
      if (see && !W.end && (u.shootT -= dt) < 0) { const o = V(F[30], F[31], F[32]).addScaledVector(u.aimD, .5), h = W.cast(o, u.aimD, l); if (h.t < l - .9) { u.shootT = .3; continue; } u.shootT = u.army ? .12 : .42; if (++u.burst > (u.army ? 4 : 2)) { u.burst = 0; u.shootT = 1 + Math.random() * 1.1; } u.kick = 1; const hit = Math.random() < (m.v > 1.5 ? .33 : .55), q = T.clone().add(hit ? V(rnd(.1), rnd(.1), rnd(.1)) : V(rnd(.7), rnd(.5), rnd(.7))); W.tr.add(o, q, .018); W.fx.add(o, [u.aimD.x * 2, 0, u.aimD.z * 2], .24, .06, 0, 1, .5); W.snd.shot([420, 90, .1, .3, 2600]); if (hit) { W.bleed(T, u.aimD, .6); R.hurt(u.army ? 6 : 8, u.aimD); } else { const h2 = W.cast(q, u.aimD, 9); W.mark(q.addScaledVector(u.aimD, h2.t), h2.n || V(0, 1, 0), 'wall', u.aimD, null); } }
    }
    if (!this.busy && this.told && this.L.length) { this.told = 0; W.ui.toast(R.fun.t('clear')); W.score(1500, R.fun.t('clear')); }
  }
  // aseet käsiin asennon jälkeen
  arm(u, F) { const W = this.r.wild; if (u.dead || !u.aimD || !u.see) return false; const k = W.kick; W.kick = u.kick; W.arms(F, u.aimD, u.army ? 2 : 1); W.kick = k; return true; }
}
