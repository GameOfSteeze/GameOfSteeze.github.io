// Kaverien yhteinen maailma: laukaukset, räjähdykset, hajonneet paikat, poliisit ja vuorokaudenaika näkyvät kaikilla samoina.
// Tapahtuma lähtee siltä, joka sen teki. Muut toistavat sen ilman vahinkoa, sillä osumat kulkevat jo omaa reittiään (net.hit).
import * as THREE from 'three';
import * as W from './world.js';
import { pack, unpack, Peer, SIZE } from './net.js';
import { Cop } from './police.js';
import { GUNS } from './guns.js';
import { heliMesh } from './chopper.js';
import { clamp } from './util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), r1 = x => Math.round(x * 10) / 10, r2 = x => Math.round(x * 100) / 100, ok = (a, n) => Array.isArray(a) && a.length === n && a.every(x => typeof x === 'number' && isFinite(x) && Math.abs(x) < 7000), rnd = (k = 1) => (Math.random() - .5) * 2 * k;
const MAXC = 9, HC = 10;     // näin monta poliisia, paketin otsikko
export class Together {
  // o: wild, net, crew, opt, inn(), code(), time(n), q
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.buf = []; this.lone = 0; this.wait = []; this.rata = new Map(); this.fly0 = 0; this.t = 0; this.ct = 0; this.log = []; this.far = new Map(); this.at = 0; this.rank = Math.random(); this.mute = false; this.H = new Map(); }
  get on() { return this.net.on && this.net.peers.size > 0; }
  put(e) { if (this.on && !this.mute && this.buf.length < 40) this.buf.push(e); }
  // --- omat tapahtumat ---
  shot(g, o, ps) { if (!this.on) return; this.put(['s', g, r2(o.x), r2(o.y), r2(o.z), ...ps.slice(0, 4).flatMap(p => [r1(p.x), r1(p.y), r1(p.z)])]); }
  boom(p, R) { this.put(['x', r1(p.x), r1(p.y), r1(p.z), r1(R)]); }
  fly(k, o, v) { this.put([k, r1(o.x), r1(o.y), r1(o.z), r1(v.x), r1(v.y), r1(v.z)]); }
  zap(a, b) { this.put(['z', r1(a.x), r1(a.y), r1(a.z), r1(b.x), r1(b.y), r1(b.z)]); }
  broke(o, p, v) { const e = [r1(o.x), r1(o.d)]; this.log.push(e); if (this.log.length > 160) this.log.shift(); this.put(['d', ...e, r1(p.x), r1(p.y), r1(p.z), r1(v?.x || 0), r1(v?.z || 0)]); }
  // huipulle palatessa rikottu maailma korjautuu vain, jos ketään muuta ei ole samassa mapissa
  shared() { return this.on && [...this.net.peers.values()].some(p => p.map === W.MAP.id); }
  timed(n) { this.at = Date.now(); if (this.on) this.net.event({ m: W.MAP.id, t: n, a: this.at, r: this.rank }); }
  joined(p) { if (p.map !== W.MAP.id) return; this.net.event({ m: W.MAP.id, t: this.opt.time, a: this.at, r: this.rank, l: this.log.slice(-160).flat(), ...this.mine() }, p.id); }
  // lentorata: pylväät näkyvät kaikille, kun joku samassa mapissa lentää
  mine() { const r = this.race; return { r1: r.g ? r.kind : '', f: r.g ? [...r.fall].flatMap((x, i) => x ? [i] : []) : [] }; }
  flown() { if (this.on) this.net.event({ m: W.MAP.id, ...this.mine() }); this.course(); }
  course() { const want = new Set([...this.net.peers.values()].filter(p => p.map === W.MAP.id && p.lento && !(this.race.g && this.race.kind === p.lento)).map(p => p.lento)); for (const [k, g] of this.rata) { if (!want.has(k)) { g.hide(); this.rata.delete(k); } else g.g.visible = !this.inn(); } for (const k of want) if (!this.rata.has(k)) { const g = this.race.guest(k); this.rata.set(k, g); for (const i of this.fell || []) if (Number.isInteger(i) && i >= 0 && i < g.fall.length) { g.fall[i] = 1; g.place(i); } } }
  pole(i) { for (const g of [...this.rata.values(), this.race]) if (g.g && i >= 0 && i < g.fall.length && !g.fall[i]) { g.fall[i] = g === this.race ? .01 : 1; g.place(i); } }
  // poliisi kaatuu kaikilla räsynukkena
  fall(p, a) { const L = this.far.get(p), c = L?.find(c => c.cid === a[0]), m = c && this.crew.m.get(c); if (!m || !ok(a, 4) || !c.out || !c.on) return; const k = new Cop(c.cid, c.army); k.out = Float32Array.from(c.out); k.on = true; k.w.x = k.out[0]; k.w.z = k.out[2]; k.w.y = W.height(k.w.x, -k.w.z); this.wild.letGo(c, m.gear); this.crew.m.delete(c); this.crew.m.set(k, m); L.splice(L.indexOf(c), 1); this.wild.body(k, V(a[1], a[2], a[3]), 4.5); }
  foe(a) { const w = this.wild, o = V(a[0], a[1], a[2]), v = this.vol(a); w.tr.add(o, V(a[3], a[4], a[5]), .028); w.fx.add(o, [0, 0, 0], .3, .06, 0, 1, .5); if (v > .02) w.snd.shot([260, 60, .1, .35 * v * v, 2200]); }
  clear() { this.log.length = 0; this.buf.length = 0; this.wait.length = 0; for (const g of this.rata.values()) g.hide(); this.rata.clear(); for (const p of this.net.peers.values()) p.lento = ''; for (const p of this.far.keys()) this.drop(p); }
  drop(p) { const L = this.far.get(p); if (L) for (const c of L) if (c) this.crew.drop(c); this.far.delete(p); const h = this.H.get(p); if (h) for (const k of h) k?.o.removeFromParent(); this.H.delete(p); }
  // --- muiden tapahtumat ---
  recv(p, m) {
    if (!m || typeof m !== 'object' || m.m !== W.MAP.id) return; if (!this.ready()) { if (m.l || m.t || m.r1 !== undefined) this.wait.length < 12 && this.wait.push([p, m]); return; } if (m.r1 !== undefined) { p.lento = m.r1 === 'heli' || m.r1 === 'jet' ? m.r1 : ''; this.fell = Array.isArray(m.f) ? m.f.slice(0, 80) : []; this.course(); } if (typeof m.t === 'string' && Number.isFinite(m.a) && Number.isFinite(m.r)) { if (m.a > this.at || m.a === this.at && m.r > this.rank) { this.at = Math.min(m.a, Date.now()); this.rank = m.r; if (m.t !== this.opt.time) this.time(m.t); } }
    if (Array.isArray(m.l) && m.l.length <= 320 && !this.inn()) for (let i = 0; i + 1 < m.l.length; i += 2) this.gone(m.l[i], m.l[i + 1]); if (!Array.isArray(m.e)) return; const inn = this.inn(), same = inn ? p.flags & 8 && p.code === this.code() : !(p.flags & 8); const w = this.wild; for (const e of m.e.slice(0, 40)) { if (!Array.isArray(e)) continue; const k = e[0], a = e.slice(1); if (k === 'd' && ok(a, 7)) { this.play(() => this.smash(a)); continue; } if (!same) continue; this.play(() => {
      if (k === 'c') this.fall(p, a); else if (k === 'f' && Number.isInteger(a[0])) this.pole(a[0]); else if (k === 'e' && ok(a, 6)) this.foe(a); else if (k === 's' && a.length >= 7 && ok(a, a.length)) this.fire(p, a); else if (k === 'x' && ok(a, 4)) { w.explode(V(a[0], a[1], a[2]), clamp(a[3], 1, 12), null, true); if (Math.hypot(a[0] - w.r.com.x, a[1] - w.r.com.y, a[2] - w.r.com.z) < 14) w.boomT = performance.now(); } else if (k === 'z' && ok(a, 6)) { w.ars.z.add(V(...a.slice(0, 3)), V(...a.slice(3)), 1.1); w.snd.zap?.(.5 * this.vol(a)); } else if ((k === 'n' || k === 'k' || k === 'r') && ok(a, 6)) w.ars.ghost(k, V(...a.slice(0, 3)), V(...a.slice(3))); }); }
  }
  vol(a) { const c = this.wild.cam0?.position; return c ? clamp(1.1 - Math.hypot(a[0] - c.x, a[1] - c.y, a[2] - c.z) / 170, 0, 1) : .3; }
  // toisto ilman pisteitä, tehtäviä ja vahinkoa
  play(f, loud) { const w = this.wild, s = w.score, g = w.goal, sh = w.shake; this.mute = !loud; w.score = w.goal = () => 0; w.shake = k => sh.call(w, k * .4); try { f(); } finally { this.mute = false; delete w.score; delete w.goal; delete w.shake; if (w.score !== s) w.score = s; if (w.goal !== g) w.goal = g; if (w.shake !== sh) w.shake = sh; } }
  fire(p, a) { const w = this.wild, g = GUNS[a[0]], o = V(a[1], a[2], a[3]); if (!g) return; const n = (a.length - 4) / 3 | 0, v = this.vol(a.slice(1)); for (let i = 0; i < n; i++) { const e = V(a[4 + i * 3], a[5 + i * 3], a[6 + i * 3]), d = e.clone().sub(o), l = d.length() || 1; w.tr.add(o, e, g.pellets ? .014 : .024); d.divideScalar(l); if (!i) { w.fx.add(o, [d.x * 3, d.y * 3, d.z * 3], .34, .07, 0, 1, .6); w.fx.add(o, [d.x * 2, .6, d.z * 2], .2, .6, 1, .3, 3); } const h = w.cast(o, d, l + .6); if (h.n && h.kind !== 'air' && Math.abs(h.t - l) < .8) w.mark(o.clone().addScaledVector(d, h.t), h.n, h.kind, d, g); } if (v > .02 && g.snd) w.snd.shot(g.snd.map((x, i) => i === 3 ? x * v * v * .8 : x)); }
  find(x, d) { let b = null, m = 1.2; for (const o of W.obstacles) { const l = Math.hypot(o.x - x, o.d - d); if (l < m) { m = l; b = o; } } return b; }
  smash(a) { const o = this.find(a[0], a[1]); this.log.push([a[0], a[1]]); if (!o || this.inn()) { if (o) this.late = [...this.late || [], [a[0], a[1]]]; return; } this.wild.raze.smash(o, V(a[2], a[3], a[4]), V(a[5], 0, a[6]), true); }
  // myöhemmin tullut näkee paikat valmiiksi rikottuina, ilman räjähdystä
  gone(x, d) { if (!Number.isFinite(x) || !Number.isFinite(d)) return; const o = this.find(x, d); if (!o) return; this.log.push([x, d]); this.play(() => { const w = this.wild, S = w.snd, b = S.boom; S.boom = () => 0; try { w.raze.smash(o, V(o.x, o.y + 1, -o.d), V(0, 0, 0), true); } finally { S.boom = b; if (Object.hasOwn(S, 'boom')) delete S.boom; } }); }
  // --- joka ruutu ---
  step(dt) {
    if (!this.ready()) return; if (this.wait.length) for (const [p, m] of this.wait.splice(0)) if (this.net.peers.has(p.id)) this.recv(p, m);
    // huoneen ensimmäisen valoilla mennään: yksin ollut on tuloksissa edellä liittyjää
    if (this.net.on && !this.net.peers.size) { if ((this.lone += dt) > 8) this.at ||= 1; } else this.lone = 0; if (this.rata.size) this.course();
    if (this.late && !this.inn()) { const L = this.late; this.late = null; for (const e of L) this.gone(...e); }
    if (this.on) { if ((this.t -= dt) < 0 && this.buf.length) { this.t = .08; this.net.event({ m: W.MAP.id, e: this.buf.splice(0, 24) }); } if ((this.ct -= dt) < 0) { this.ct = .12; this.sendCops(); } } else this.buf.length = 0;
    for (const p of this.far.keys()) if (!this.net.peers.has(p.id) || p.map !== W.MAP.id || performance.now() - (p.copT || 0) > 1500) this.drop(p);
    const inn = this.inn();
    for (const [, L] of this.H) for (const k of L) if (k) { k.o.visible = !inn; k.o.userData.spin(dt); k.o.position.lerp(k.p, 1 - Math.exp(-7 * dt)); k.o.rotation.set(-.12, k.yaw += Math.atan2(Math.sin(k.y - k.yaw), Math.cos(k.y - k.yaw)) * (1 - Math.exp(-5 * dt)), 0); }
  }
  // poliisien asennot samassa muodossa kuin laskijoiden
  sendCops() { const w = this.wild, C = this.inn() ? [] : w.cops.filter(c => c.out && c.on && !c.gone).slice(0, MAXC), h = this.inn() ? [] : w.helis.filter(h => !h.dead).slice(0, 2); if (!C.length && !h.length) { if (!this.had) return; this.had = false; } else this.had = true; const b = new Uint8Array(HC + 16 * 2 + C.length * (SIZE + 4)), v = new DataView(b.buffer), now = performance.now(); v.setUint8(0, 7); v.setUint8(1, C.length); v.setUint8(2, h.length); h.forEach((k, i) => { [k.pos.x, k.pos.y, k.pos.z].forEach((x, j) => v.setFloat32(HC + i * 16 + j * 4, x)); v.setFloat32(HC + i * 16 + 12, k.yaw); if (k.army) v.setUint8(3 + i, 1); }); C.forEach((c, i) => { const q = HC + 32 + i * (SIZE + 4); v.setUint16(q, c.i & 65535); v.setUint8(q + 2, c.army ? 1 : 0); b.set(new Uint8Array(pack(c.out, now, c.flags | (c.gun << 5), 0, c.foot ? 1 : 0)), q + 4); }); this.net.stream(b); }
  cops(p, d) {
    if (p.map !== W.MAP.id) return; const b = d instanceof ArrayBuffer ? new Uint8Array(d) : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength) : null; if (!b || b[0] !== 7 || b[1] > MAXC || b[2] > 2 || b.length !== HC + 32 + b[1] * (SIZE + 4)) return; const v = new DataView(b.buffer, b.byteOffset, b.byteLength), now = performance.now(); p.copT = now; let L = this.far.get(p); if (!L) this.far.set(p, L = []); const seen = new Set();
    for (let i = 0; i < b[1]; i++) { const q = HC + 32 + i * (SIZE + 4), id = v.getUint16(q), u = unpack(b.slice(q + 4, q + 4 + SIZE).buffer); if (!u) continue; seen.add(id); let c = L.find(c => c.cid === id); if (!c) { const k = new Cop(id, !!b[q + 2]); c = new Peer(p.id + '#' + id); c.cid = id; c.look = k.look; c.army = k.army; c.gun = k.gun; c.map = p.map; c.far = p; c.r = {}; c.name = ''; L.push(c); this.crew.wear(c); } c.push(u, now); }
    for (let i = L.length - 1; i >= 0; i--) if (!seen.has(L[i].cid)) { this.crew.drop(L[i]); this.wild.letGo(L[i]); L.splice(i, 1); }
    let H = this.H.get(p); if (!H) this.H.set(p, H = [null, null]); for (let i = 0; i < 2; i++) { const q = HC + i * 16; if (i >= b[2]) { H[i]?.o.removeFromParent(); H[i] = null; continue; } const P = V(v.getFloat32(q), v.getFloat32(q + 4), v.getFloat32(q + 8)), y = v.getFloat32(q + 12); if (!isFinite(P.x + P.y + P.z + y)) continue; if (!H[i]) { const o = heliMesh(!!b[3 + i], 0); o.rotation.order = 'YXZ'; o.position.copy(P); this.wild.scene.add(o); H[i] = { o, p: P, y, yaw: y }; } H[i].p = P; H[i].y = y; }
  }
  // kaverin poliisiin osuu myös: vahinko lähtee sille, jota poliisi jahtaa
  targets(man) { for (const [p, L] of this.far) for (const c of L) if (c.on && c.out) man(c.out, (d, v, z) => { this.net.event({ m: W.MAP.id, c: c.cid, d: Math.min(1000, Math.round(d)), v: [r1(v.x), r1(v.y), r1(v.z)], z }, p.id); }); }
  copHit(m) { if (!Number.isFinite(m?.c) || !Number.isFinite(m.d) || !ok(m.v, 3)) return; const w = this.wild, c = w.cops.find(c => (c.i & 65535) === m.c && !c.gone); if (!c) return; c.hp -= clamp(m.d, 0, 1000); if (c.hp <= 0) this.play(() => w.killCop(c, V(...m.v), m.z === 5 ? 5 : 1), true); }
}
