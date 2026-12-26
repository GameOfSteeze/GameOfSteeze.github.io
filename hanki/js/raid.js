// Poliisit rynnäköivät ravintolaan ovesta: ryöstö tai ammuskelu kutsuu paikalle partion kerrallaan.
import * as THREE from 'three';
import { WC } from './rooms.js';
import { clamp, damp, wrapPi } from './util.js';
import { starOf } from './police.js';
import { ready } from './avatar.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - .5) * 2 * a;
export class Raid {
  constructor(rest) { this.r = rest; this.pool = []; this.L = []; this.left = 0; this.t = 0; this.n = 0; }
  get busy() { return this.left > 0 || this.L.some(u => !u.dead); }
  // k = teon vakavuus; toinen teko tuo lisää väkeä
  call(k = 1) { if (this.r.wild.silbon) return; ready(); const W = this.r.wild, add = 1 + k; W.heat = Math.max(W.heat, .1) + 16 * k; if (!this.busy) this.t = 7; this.left = Math.min(8, this.left + add); if (!this.told) { this.told = 1; W.ui.toast(this.r.fun.t('raid')); } }
  clear() { for (const u of this.L) { u.b.group.visible = false; this.r.wild.letGo(u); this.pool.push(u); } this.L.length = 0; this.left = 0; this.told = 0; }
  dispose() { this.L.length = 0; this.pool.length = 0; this.left = 0; }
  spawn() {
    const R = this.r, W = R.wild, army = starOf(W.heat) > 3; let u = this.pool.findIndex(p => p.army === army); u = u < 0 ? null : this.pool.splice(u, 1)[0]; if (!u) { u = R.make(20 + this.L.length, { uni: army ? 'army' : 'cop', ski: 0, jacket: 0, pants: 0, head: 0, fit: 1 }, null, null, true); u.army = army; u.raid = 1; } Object.assign(u, { dead: 0, rag: null, hp: army ? 120 : 100, wc: false, way: null, shootT: 1 + Math.random() * .6, burst: 0, kick: 0, aimD: null, mad: 0, away: false, t: 0, side: rnd(2.6), stop: 3.4 + this.n++ % 3 * 1.1 }); u.w.x = 2.5; u.w.z = 5.75; u.w.y = 0; u.w.yaw = 0; u.w.v = 2; u.w.st = 0; u.w.hid = u.w.hidT = 0; u.win = null; { const i = this.n % 4 === 2 ? 0 : 4; if (this.n % 2 === 0 && !R.wc && !this.L.some(o => o.win)) { u.win = { i, t: 0 }; Object.assign(u.w, { x: R.panes[i].x, z: -8.6, y: .95, yaw: Math.PI, hid: .5, hidT: .5 }); } } u.b.group.visible = true; this.L.push(u); W.snd.clank('doorOpen', .5); R.scare(); return u;
  }
  step(dt) {
    const R = this.r, W = R.wild, m = R.me; if (this.left > 0 && (this.t -= dt) < 0 && this.L.filter(u => !u.dead).length < 3 && !W.end) { this.spawn(); this.left--; this.t = 1.1; } while (this.L.length > 7) { const i = this.L.findIndex(u => u.dead); if (i < 0) break; const u = this.L.splice(i, 1)[0]; u.b.group.visible = false; this.pool.push(u); }
    // väliä toisiin, ettei porukka seiso sisäkkäin
    { const A = this.L.filter(u => !u.dead); for (const a of A) for (const b of [...A, { w: { x: m.x, z: m.z } }]) { if (a === b) continue; const x = a.w.x - b.w.x, z = a.w.z - b.w.z, l = Math.hypot(x, z) || .01, k = (1.05 - l) * Math.min(1, 5 * dt) * .6; if (l < 1.05 && !R.blocked(a.w.x + x / l * k, a.w.z + z / l * k, a.wc)) { a.w.x += x / l * k; a.w.z += z / l * k; } } }
    for (const u of this.L) {
      if (u.dead) { W.letGo(u); continue; } const w = u.w, dx = m.x - w.x, dz = m.z - w.z, l = Math.hypot(dx, dz), same = u.wc === R.wc; u.b.group.visible = same; if (u.win) { this.vault(u, dt); continue; } u.kick = Math.max(0, u.kick - dt * 8);
      if (R.ko) { w.v = damp(w.v, 0, 8, dt); continue; }
      if (!same) { const d = u.wc ? [WC.x, WC.z - WC.d / 2 + .6] : [-5.6, 5.85]; if (R.go(u, d[0], d[1], 3.4, dt) < .35) { u.wc = R.wc; w.x = u.wc ? WC.x : -5.6; w.z = u.wc ? WC.z - WC.d / 2 + .6 : 5.8; u.way = null; } continue; }
      const face = Math.atan2(-dx, -dz), P = V(w.x, 1.5, w.z), see = l < 13 && W.cast(P, V(m.x, m.sit > .5 ? 1 : 1.35, m.z).sub(P).normalize(), l).t > l - .4; if ((!see && l > 1.6) || l > u.stop) R.go(u, m.x + (see ? u.side : 0), m.z, 2.7, dt); else { w.v = damp(w.v, 0, 7, dt); if (l < 2.2) { const x = w.x - dx / l * dt * 1.4, z = w.z - dz / l * dt * 1.4; if (!R.blocked(x, z, u.wc)) { w.x = x; w.z = z; w.v = .9; } } }
      if (see) w.yaw += wrapPi(face - w.yaw) * (1 - Math.exp(-9 * dt)); w.look = 0; if (!see) { u.see = false; (u.aimD ||= V(0, -.5, -1)).lerp(V(-Math.sin(w.yaw), -.62, -Math.cos(w.yaw)), 1 - Math.exp(-9 * dt)).normalize(); continue; } const F = w.out, T = V(m.out[7], m.out[8] - .1, m.out[9]), d = T.clone().sub(V(F[7], F[8], F[9])).normalize(); u.aimD ||= d.clone(); u.aimD.lerp(d, 1 - Math.exp(-7 * dt)).normalize(); u.see = see;
      if (see && !W.end && (u.shootT -= dt) < 0) { const o = V(F[30], F[31], F[32]).addScaledVector(u.aimD, u.army ? .8 : .36).add(V(0, .05, 0)), h = W.cast(o, u.aimD, l); if (h.t < l - .9 || this.L.some(b => { if (b === u || b.dead) return false; const x = b.w.x - w.x, z = b.w.z - w.z, t = (x * dx + z * dz) / l; return t > .3 && t < l && Math.abs(x * dz - z * dx) / l < .4; })) { u.shootT = .3; const s = u.side < 0 ? -1 : 1, x = w.x + dz / l * s * .12, z = w.z - dx / l * s * .12; if (!R.blocked(x, z, u.wc)) { w.x = x; w.z = z; } else u.side = -u.side; continue; } u.shootT = u.army ? .12 : .42; if (++u.burst > (u.army ? 4 : 2)) { u.burst = 0; u.shootT = 1 + Math.random() * 1.1; } u.kick = 1; const hit = Math.random() < (m.v > 1.5 ? .26 : .45), q = T.clone().add(hit ? V(rnd(.1), rnd(.1), rnd(.1)) : V(rnd(.7), rnd(.5), rnd(.7))); W.tr.add(o, q, .011); W.fx.add(o, [u.aimD.x * 2, 0, u.aimD.z * 2], .24, .06, 0, 1, .5); W.snd.shot([420, 90, .1, .3, 2600]); if (hit) { W.bleed(T, u.aimD, .6); R.hurt(u.army ? 6 : 8, u.aimD); } else { const h2 = W.cast(q, u.aimD, 9); W.mark(q.addScaledVector(u.aimD, h2.t), h2.n || V(0, 1, 0), 'wall', u.aimD, null); } }
    }
    if (!this.busy && this.told && this.L.length) { this.told = 0; W.ui.toast(R.fun.t('clear')); W.score(1500, R.fun.t('clear')); }
  }
  // hyppy ikkunan läpi: lasi rikki, laskeutuminen polvilleen
  vault(u, dt) { const w = u.w, k = u.win; k.t += dt / .8; const t = Math.min(1, k.t); w.z = -8.6 + 3.1 * t; w.y = .95 * (1 - t) + 1.5 * t * (1 - t); w.v = 0; w.yaw = Math.PI; w.hidT = t < .75 ? .5 : .3; if (!k.hit && w.z > -6.9) { k.hit = 1; this.r.crash(k.i); } if (t >= 1) { w.y = 0; w.hidT = 0; w.kn = .8; u.win = null; u.way = null; this.r.wild.snd.thud(); } }
  // aseet käsiin asennon jälkeen
  arm(u, F) { const W = this.r.wild; if (u.dead || !u.aimD) return false; const k = W.kick; W.kick = u.kick; W.twist(F, u.aimD, u.tws ||= {}, true, u.army); W.arms(F, u.aimD, u.army ? 2 : 1); W.kick = k; return true; }
}
