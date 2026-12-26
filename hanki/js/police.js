// Virkavalta GTA-tyyliin: jalan edestä ja nurkkien takaa, tiesulut, hississä vastaantulevista tuoleista.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { Rider } from './physics.js';
import { Animator } from './anim.js';
import { Walker } from './rest.js';
import { ride } from './lift.js';
import { clamp, damp, wrapPi, lerp } from './util.js';
const rnd = (a = 1) => (Math.random() - .5) * 2 * a;
export const starOf = h => h <= 0 ? 0 : h < 22 ? 1 : h < 60 ? 2 : h < 115 ? 3 : h < 190 ? 4 : 5;
export class Cop {
  constructor(i, army) {
    this.i = i; this.uni = army ? 'army' : 'cop'; this.army = army; this.name = ''; this.look = { uni: this.uni, ski: 1, jacket: 0, pants: 0, head: 0, fit: 1 }; this.hp = 100; this.gun = army ? 2 : 1; this.shootT = .7 + Math.random() * .8; this.burst = 0; this.foot = 1; this.t = 0; this.back = 0;
    this.w = new Walker(); this.w.gy = (x, z) => W.height(x, -z); this.r = new Rider(); this.an = new Animator(); this.flags = 0; this.fx = this.vx = this.vz = 0; this.on = false; this.s = 0; this.out = null; this.seat = null; this.goal = null; this.str = Math.random() < .5 ? -1 : 1;
  }
  get map() { return W.MAP.id; }
  get d() { return -this.w.z; }
  sample() { return this.on ? this.out : null; }
  put(x, d) { const w = this.w; w.x = x; w.z = -d; w.y = W.height(x, d); return this; }
  // suojan takaa tai rinteen reunalta pelaajan eteen
  spawn(me, up) {
    const s = up ? -1 : 1, D = clamp(me.d + s * (clamp(26 + me.v * 2.5, 28, 74) + Math.random() * 18), 4, W.LEN + 34), C = W.obstacles.filter(o => Math.abs(o.d - D) < 17 && o.r < 5 && o.h > 1 && !o.block && Math.abs(o.x - W.cx(o.d)) < W.hw(o.d) + 10 && Math.abs(o.x - me.x) < 34 && s * (o.d - me.d) > 20);
    if (C.length && !up) { const o = C[Math.floor(Math.random() * C.length)], dx = o.x - me.x, dd = o.d - me.d, l = Math.hypot(dx, dd), r = (o.hw ? Math.max(o.hw, o.hl) : o.r) + .75; this.put(o.x + dx / l * r, o.d + dd / l * r); } else { const e = up ? this.str * (5 + Math.random() * 7) + me.x : W.cx(D) + this.str * (W.hw(D) + 3 + Math.random() * 4); this.put(e, D); }
    const lane = me.x + me.vx * 1.2 + rnd(6), gd = this.d - s * (2 + Math.random() * 7); this.goal = up ? null : [W.clampX(lerp(this.w.x, lane, .55 + Math.random() * .3), gd, 1.5), gd]; return this;
  }
  step(dt, me, lift) {
    const w = this.w; this.t += dt;
    if (this.seat) { const p = this.seat(dt); if (!p || p.s < ride.s - 18) return false; w.x = p.x; w.y = p.y; w.z = p.z; w.v = 0; w.sit = w.sitT = p.sit; w.gy = null; const a = Math.atan2(-(me.x - w.x), me.d + w.z), da = wrapPi(a - p.yaw); w.yaw = p.sit ? p.yaw + clamp(da, -.5, .5) : damp(w.yaw, w.yaw + wrapPi(a - w.yaw), 8, dt); w.look = clamp(wrapPi(a - w.yaw), -1.1, 1.1); }
    else {
      const dx = me.x - w.x, dd = me.d - this.d, l = Math.hypot(dx, dd), gap = lift ? -dd : dd; if (gap > 3) this.back += dt; else this.back = 0; if (this.back > 1 && (gap > 30 || this.back > 5) || l > 135) return false;
      let tx = 0, td = 0, v = 0; if (this.goal && !this.hold) { tx = this.goal[0] - w.x; td = this.goal[1] - this.d; const L = Math.hypot(tx, td); if (L < .6) this.goal = null; else v = 4.4; } else if (!this.hold) { if (me.v < 4 && l > (this.arrest ? .5 : 7)) { tx = dx; td = dd; v = this.arrest ? 4.6 : l > 16 ? 4 : 1.6; } else { tx = -dd * this.str; td = dx * this.str; v = .9; if (Math.random() < dt * .5) this.str *= -1; } }
      const L = Math.hypot(tx, td) || 1; w.v = damp(w.v, v, 8, dt); let x = w.x + tx / L * w.v * dt, d = this.d + td / L * w.v * dt; for (let k = 0; k < 2; k++) { const o = W.pushOut(x, w.y, d, .3) || W.railSide(x, w.y, d, .24); if (!o) break; x = o.x; d = o.d; if (this.goal && this.t > 4) this.goal = null; } w.x = x; w.z = -d; const g = W.height(x, d); w.y = damp(w.y, g, 18, dt); if (w.y < g - .1) w.y = g;
      const run = v > 3, face = Math.atan2(-dx, dd), head = Math.atan2(-tx, td), a = run && Math.abs(wrapPi(face - head)) > 1.3 ? head : face; w.yaw += wrapPi(a - w.yaw) * (1 - Math.exp(-9 * dt)); w.look = clamp(wrapPi(face - w.yaw), -1, 1);
    }
    this.vx = 0; this.vz = 0; this.out = w.pose(dt); this.flags = 4 | 16 | this.gun << 5; return true;
  }
  // räsynuken lähtöasento kävelyasennosta
  fall() { const r = this.r, w = this.w; this.an.reset(); this.an.load(this.out); this.an.flat = undefined; r.pos.x = w.x; r.pos.y = w.y; r.pos.z = w.z; r.vel.x = -Math.sin(w.yaw) * w.v; r.vel.y = 0; r.vel.z = -Math.cos(w.yaw) * w.v; r.mode = 'ground'; }
}
// Hississä: vastaantulevat tuolit ja saman puolen naapurituolit
export const seatDown = i => () => {  if (!ride.half || !ride.down) return null; const s = ride.L - ((i / ride.half * ride.L + ride.off) % ride.L); return place(s, ride.down, 0); };
// edellä kulkeva tuoli: lähestyy ensin, jää sitten ampumaetäisyydelle
export const seatUp = (c, k) => { let g = 74 + k * 13; return dt => { g = damp(g, 19 + k * 13, .5, dt || 0); const s = ride.s + g; c.seatS = s; if (s > ride.L - 1) return null; const p = place(s, 0, Math.PI); if (ride.sit) { p.sit = 0; p.y += .44; p.z += .02; } return p; }; };
// ilmaradalla edellisen vaunun katolla
export const seatRoof = k => () => { const s = ride.s + 10.6 + (k % 3 - 1) * 2; if (s > ride.L - 1) return null; const p = ride.at(s, P); return { x: p.x + (k % 2 ? .55 : -.55), y: p.y + 3, z: p.z, yaw: Math.PI, sit: 0, s }; };
const P = {}; function place(s, side, yaw) { const p = ride.at(s, P), f = ride.foot; return { x: p.x + side + (side ? 1 : -1) * Math.abs(f.x) * .6, y: p.y + f.y + (ride.sit ? .02 : 0), z: p.z, yaw, sit: ride.sit ? 1 : 0, s }; }

// Moottorikelkka vilkkuineen tiesulkuun
let SG; const sledGeo = () => SG ||= (() => {
  const hood = new THREE.SphereGeometry(1, 26, 16).scale(.42, .34, .82).translate(0, .52, -.72), tank = new THREE.SphereGeometry(1, 22, 14).scale(.3, .26, .5).translate(0, .66, -.12), seat = new THREE.CapsuleGeometry(.19, .86, 6, 16).rotateX(Math.PI / 2).scale(1, .72, 1).translate(0, .74, .62), belly = new THREE.CapsuleGeometry(.27, 1.5, 6, 16).rotateX(Math.PI / 2).scale(1, .7, 1).translate(0, .36, .2);
  const track = new THREE.CapsuleGeometry(.19, 1.62, 8, 16).rotateX(Math.PI / 2).scale(1.05, 1, 1).translate(0, .19, .52), ski = s => mergeGeo([new THREE.CapsuleGeometry(.055, .95, 4, 10).rotateX(Math.PI / 2).scale(1.3, .4, 1).translate(s * .47, .05, -1.1), new THREE.CapsuleGeometry(.05, .2, 4, 10).rotateX(Math.PI / 2 + .9).scale(1.3, .6, 1).translate(s * .47, .14, -1.66), cyl(.026, .026, .52, 0, 0, 0, 8).rotateZ(s * .75).translate(s * .33, .3, -1.02)]);
  const bar = [cyl(.016, .016, .78, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(0, 1.06, -.34), cyl(.02, .02, .42, 0, 0, 0, 10).rotateX(-.5).translate(0, .9, -.42), ...[-1, 1].map(s => cyl(.026, .026, .14, 0, 0, 0, 12).rotateZ(Math.PI / 2).translate(s * .36, 1.06, -.34))], shield = new THREE.CylinderGeometry(.5, .56, .42, 22, 1, true, Math.PI - .85, 1.7).rotateX(.55).translate(0, .98, -.42);
  return { paint: mergeGeo([hood, tank]), dark: mergeGeo([seat, belly, track, ski(-1), ski(1), ...bar]), glass: shield, lamp: mergeGeo([-1, 1].map(s => new THREE.SphereGeometry(.075, 14, 10).scale(1.3, .8, .5).translate(s * .17, .58, -1.5))), l1: new THREE.CapsuleGeometry(.05, .14, 4, 12).rotateZ(Math.PI / 2).translate(-.13, 1.17, .96), l2: new THREE.CapsuleGeometry(.05, .14, 4, 12).rotateZ(Math.PI / 2).translate(.13, 1.17, .96), pole: mergeGeo([cyl(.018, .018, .42, 0, .96, .96, 8), box(.5, .03, .1, 0, 1.12, .96)]) };
})();
export class Block {
  constructor(scene, x, d, army) {
    this.d = d; this.g = new THREE.Group(); this.L = []; this.ob = []; this.t = 0; for (const s of [-1, 1]) { const q = sledGeo(), o = new THREE.Group(), px = x + s * 2.9, pd = d + s * .5, y = W.height(px, pd), add = (g, m) => { const k = new THREE.Mesh(g, m); k.castShadow = true; k.receiveShadow = true; o.add(k); return k; };
      add(q.paint, std({ color: army ? '#4b5535' : '#f2f4f7', roughness: .3, metalness: .15 }, { key: army ? 'sldA' : 'sldP', fColor: army ? 'diffuseColor.rgb *= .75 + .5 * texture2D(uNoise, vWP.xz * .7).r;' : 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .06, .32), step(.0, vWN.y - .1) * step(vWN.y, .55));' })); add(q.dark, std({ color: '#14161a', roughness: .6 }, { key: 'gun' })); add(q.pole, std({ color: '#14161a', roughness: .6 }, { key: 'gun' })); const gl = add(q.glass, std({ color: '#0b1218', roughness: .06, metalness: .4, transparent: true, opacity: .55, side: THREE.DoubleSide }, { key: 'pl4' })); gl.castShadow = false; add(q.lamp, std({ color: '#222', emissive: '#fff3da', emissiveIntensity: 5 }, { key: 'pl0' }));
      const a = add(q.l1, std({ color: '#0a1440', emissive: '#1f4bff', emissiveIntensity: 0 }, { key: 'pl0' })), b = add(q.l2, std({ color: army ? '#0a1440' : '#400a0a', emissive: army ? '#1f4bff' : '#ff1f1f', emissiveIntensity: 0 }, { key: 'pl0' })); this.L.push([a.material, b.material]);
      const e = .7, n = W.normal(px, pd, new THREE.Vector3(), .8); o.position.set(px, y, -pd); o.up.set(n.x, n.y, n.z); const yaw = s * 1.15; o.lookAt(px + Math.sin(yaw), y - (n.x * Math.sin(yaw) + n.z * Math.cos(yaw)) / n.y, -pd + Math.cos(yaw)); this.g.add(o); const O = { x: px, d: pd, y, hw: 1.5, hl: e, ry: 0, h: 1.1, block: 1 }; W.addObstacle(O); this.ob.push(O); }
    scene.add(this.g);
  }
  step(dt) { this.t += dt; const f = Math.floor(this.t * 9); this.L.forEach(([a, b], i) => { a.emissiveIntensity = (f + i) % 4 < 1 || (f + i) % 4 === 2 ? 0 : 9; b.emissiveIntensity = (f + i) % 4 < 2 ? 9 : 0; }); }
  drop() { this.g.removeFromParent(); this.g.traverse(o => o.material?.dispose()); for (const o of this.ob) W.dropObstacle(o); }
}
// tasainen paikka tiesululle
export function blockSpot(me) { for (let a = 92; a < 150; a += 6) { const d = me.d + a; if (d > W.LEN - 24) return null; const x = W.clampX(lerp(W.cx(d), me.x, .5), d, 6); if ([-5, -2.5, 0, 2.5, 5].every(k => W.onFeature(x + k, d) < .05 && W.onFeature(x + k, d + 2) < .05 && !W.hitObstacle(x + k, W.height(x + k, d), d)) && !W.rails.some(r => d > r.d - 3 && d < r.d1 + 3 && Math.abs(r.x - x) < 7) && !W.tunnels.some(t => d > t.d - 8 && d < t.d + t.L + 8)) return [x, d]; } return null; }
