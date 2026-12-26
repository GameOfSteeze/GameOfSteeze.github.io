// Porukan koneet: jokaisella oma helikopteri ja lentokone omine päivityksineen. Muut näkevät ne ja pääsevät kopterin kyytiin, vain omistaja ohjaa.
import * as THREE from 'three';
import * as W from './world.js';
import { FR } from './anim.js';
import { heliMesh, PLACES } from './chopper.js';
import { jetMesh } from './jet.js';
import { SITS, REF, seatPose } from './seats.js';
import { clamp, damp } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), E = new THREE.Euler(0, 0, 0, 'YXZ');
export const UID = [...crypto.getRandomValues(new Uint8Array(6))].map(v => v.toString(36).padStart(2, '0')).join('').slice(0, 10);
// yhden pelaajan yksi kone muiden ruudulla
class Craft {
  constructor(jet) { this.jet = jet; this.pos = V(); this.q = new THREE.Quaternion(); this.v = V(); this.yaw = 0; this.on = this.vis = false; this.rpm = 0; this.lvl = 0; this.o = null; this.alt = 0; }
  mesh(scene, lvl) { if (this.o && this.lvl === lvl) return; this.o?.removeFromParent(); this.lvl = lvl; this.o = this.jet ? jetMesh() : heliMesh(false, lvl); this.o.rotation.order = 'YXZ'; scene.add(this.o); }
  free() { this.o?.removeFromParent(); this.o = null; this.vis = false; }
}
// matkustaja: samat kentät kuin omalla kopterilla, mutta omistaja lentää
class Guest {
  constructor(fleet) { this.f = fleet; this.guest = true; this.jet = false; this.level = 1; this.p = null; this.seat = 1; this.c = null; this.on = false; this.lost = false; this.pos = V(); this.v = V(); this.out = new Float32Array(FR); this.yaw = 0; this.rpm = 0; }
  get o() { return this.c?.o; } get name() { return this.p?.name || ''; }
  get alt() { return this.c?.alt || 0; }
  get gone() { return !this.c?.vis || !this.f.m.has(this.p); }
  step() { const c = this.c; this.pos.copy(c.pos); this.v.copy(c.v); this.yaw = c.yaw; this.rpm = c.rpm; }
  pose() { return seatPose(this.seat, this.c.pos, this.c.q, this.out, .016); }
  hide() { } fall() { return false; }
}
export class Fleet {
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.m = new Map(); this.guest = new Guest(this); this.key = ''; this.F = new Map(); this.bots = new Map(); this.t = 0; }
  // omat koneet muille: [taso, x, y, z, suunta, nokka, kallistus, lentääkö]
  card() { const e = h => { if (!h.o?.parent || h.lost) return 0; const f = v => Math.round(v * 100) / 100; return h.on ? [h.level, 0, 0, 0, 0, 0, 0, 1] : [h.level, f(h.pos.x), f(h.pos.y), f(h.pos.z), f(h.yaw), f(h.pitch), f(h.roll), 0]; }; return { u: UID, k: [e(this.copter), e(this.jet)], r: this.guest.on && this.guest.p?.uid ? [this.guest.p.uid, this.guest.seat] : 0 }; }
  recv(p, m) {
    p.uid = typeof m.u === 'string' ? m.u.slice(0, 12) : ''; p.k = [0, 1].map(i => { const a = Array.isArray(m.k) && m.k[i]; return Array.isArray(a) && a.length === 8 && a.every(Number.isFinite) && Math.abs(a[1]) < 2000 && Math.abs(a[2]) < 3000 && Math.abs(a[3]) < 5000 ? [clamp(Math.round(a[0]), 1, 7), ...a.slice(1)] : 0; }); p.ride = Array.isArray(m.r) && typeof m.r[0] === 'string' ? [m.r[0].slice(0, 12), clamp(m.r[1] | 0, 1, PLACES.length - 1)] : 0;
    // samaa paikkaa ei voi varata kahdesti: pienempi tunnus jää
    const g = this.guest; if (g.on && p.ride && p.ride[0] === g.p?.uid && p.ride[1] === g.seat && p.uid < UID) { const s = this.free(g.p); if (s) g.seat = s; }
  }
  drop(p) { const L = this.m.get(p); if (L) for (const c of L) c.free(); this.m.delete(p); }
  taken(uid) { return [...this.net.peers.values()].filter(q => q.ride && q.ride[0] === uid).map(q => q.ride[1]); }
  free(p) { const t = this.taken(p.uid); for (let i = 1; i < PLACES.length; i++) if (!t.includes(i)) return i; return 0; }
  // lähin kaverin kopteri, johon mahtuu
  near(x, y, z) { for (const [p, [c]] of this.m) if (c.vis && p.uid && c.alt < 2.2 && Math.hypot(c.pos.x - x, c.pos.z - z) < 4.2 && Math.abs(c.pos.y - y) < 4) { const s = this.free(p); if (!s) continue; const g = this.guest; g.p = p; g.c = c; g.seat = s; g.level = c.lvl; g.lost = false; g.step(); return g; } return null; }
  spots() { const o = []; for (const [c, j] of this.m.values()) for (const k of [c, j]) if (k.vis && !k.on) o.push(k.pos); return o; }
  // muiden koneet paikoilleen; kutsutaan ruudun alussa ennen omaa istumapaikkaa
  update(dt, now, map, inn) {
    this.t += dt; const P = this.net.peers; for (const p of [...this.m.keys()]) if (!P.has(p.id)) this.drop(p); for (const p of P.values()) { if (!p.k) continue; let L = this.m.get(p); if (!L) this.m.set(p, L = [new Craft(false), new Craft(true)]); const here = !inn && p.map === map; p.k.forEach((k, i) => {
      const c = L[i]; if (!k || !here) { c.vis = false; if (c.o) c.o.visible = false; return; } const F = k[7] ? p.sample(now) : null, fly = !!F && Math.round(p.code) === 2 + i; if (k[7] && !fly && !c.vis) return; c.mesh(this.scene, k[0]); const o = c.o; o.visible = c.vis = true; c.on = fly; c.v.copy(c.pos);
      if (fly) { c.q.set(F[3], F[4], F[5], F[6]).normalize().multiply(REF.q); c.pos.set(F[0], F[1], F[2]).sub(V().copy(REF.p).applyQuaternion(c.q)); } else if (!k[7]) { c.pos.set(k[1], k[2], k[3]); c.q.setFromEuler(E.set(k[5], k[4], k[6])); }
      if (dt > 0) c.v.subVectors(c.pos, c.v).divideScalar(dt); if (c.v.length() > 130) c.v.set(0, 0, 0); c.yaw = E.setFromQuaternion(c.q, 'YXZ').y; c.rpm = damp(c.rpm, fly ? 1 : 0, 1.4, dt); c.alt = c.pos.y - W.height(c.pos.x, -c.pos.z) - 1.9; o.position.copy(c.pos); o.quaternion.copy(c.q); o.userData.spin(dt, c.rpm); if (c.jet) o.userData.gear.visible = c.alt < 5;
    }); }
    for (const w of SITS) w.look = .25 * Math.sin(this.t * .4 + w.x * 5) * (w === SITS[0] ? .4 : 1); const k = JSON.stringify(this.card()); if (k !== this.key) { this.key = k; this.tellT = 0; if (this.net.room) this.net.tell(); }
  }
  // istuuko tämä hahmo jossain koneessa: palauttaa asennon, null = piilossa, undefined = ei istu
  sit(p) {
    let c, s; if (p.r) { s = this.bots.get(p); if (!s) return undefined; const h = this.copter; if (!h.o?.parent) return null; c = { pos: h.pos, q: h.o.quaternion }; } else if (p.code > 3.5 && p.ride) { s = p.ride[1]; if (p.ride[0] === UID) { const h = this.copter; if (!h.o?.parent) return null; c = { pos: h.pos, q: h.o.quaternion }; } else { const q = [...this.m.keys()].find(q => q.uid === p.ride[0]); c = q && this.m.get(q)[0]; if (!c?.vis) return null; } } else if (Math.round(p.code) === 2 && this.m.get(p)?.[0].vis) { s = 0; c = this.m.get(p)[0]; } else if (Math.round(p.code) === 3) return null; else return undefined;
    let F = this.F.get(p); if (!F) this.F.set(p, F = new Float32Array(FR)); return seatPose(s, c.pos, c.q, F, .016);
  }
  // yksinpelissä lähellä olevat kaverit hyppäävät kyytiin
  boardBots(L, me) { this.bots.clear(); let k = 1; for (const b of L) if (k < PLACES.length && !b.gone && b.r.mode !== 'lift' && Math.hypot(b.r.pos.x - me.x, b.r.d - me.d) < 90) this.bots.set(b, k++); return k - 1; }
}
