// Elävä metsä: korppiparvi istuu latvoissa, lähtee lentoon laskijan tullessa ja asettuu alemmas rinteeseen. Lumi putoaa oksilta omia aikojaan ja ohi laskiessa.
import * as THREE from 'three';
import { std } from './shared.js';
import * as W from './world.js';
import { damp, clamp } from './util.js';
const KARTAT = ['kaira', 'neulat', 'betoni'], N = 9;
// korppi: vartalo pyörähdyskappaleena, viuhkapyrstö ja siivet, joiden kärjessä on erilliset sulat. +z on nokka, siiven kärkiväli 1,25 m
function korppi() {
  const P = [], I = [], S = []; const v = (x, y, z, s = 0) => { P.push(x, y, z); S.push(s); return P.length / 3 - 1; };
  const K = [[-.3, .015, .05], [-.2, .05, .05], [-.06, .085, .02], [.08, .08, .02], [.19, .056, .045], [.26, .056, .062], [.315, .036, .06], [.35, .017, .052], [.42, .003, .035]], n = 9;
  K.forEach(([z, r, y]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; v(Math.cos(a) * r, y - .04 + Math.sin(a) * r * .92, z); } });
  for (let j = 0; j < K.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; I.push(a, a + n, b, b, a + n, b + n); }
  { const c = v(0, .012, -.24); let e = -1; for (let i = 0; i <= 8; i++) { const a = (i / 8 - .5) * 1.05, r = .29 - .05 * Math.abs(i / 8 - .5) * 2 - (i % 2) * .018, k = v(Math.sin(a) * r, .008, -.24 - Math.cos(a) * r); if (e >= 0) I.push(c, e, k); e = k; } }
  for (const s of [-1, 1]) {
    const R = [[.04, .13, -.15], [.16, .17, -.17], [.27, .19, -.15], [.36, .175, -.13]], a = []; for (const [x, f, b] of R) { a.push([v(s * x, .02, f, s), v(s * x, .034, (f + b) * .5 + .05, s), v(s * x, .008, b, s)]); }
    for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) I.push(a[j][k], a[j + 1][k], a[j][k + 1], a[j][k + 1], a[j + 1][k], a[j + 1][k + 1]);
    for (let f = 0; f < 6; f++) { const t = f / 5, x0 = .36 - t * .03, z0 = .165 - t * .29, an = -.12 + t * .95, L = .3 - .05 * Math.abs(t - .35) - t * .07, dx = Math.cos(an), dz = -Math.sin(an), w = .03; const q = [v(s * x0, .02, z0 + w, s), v(s * x0, .02, z0 - w * 1.1, s), v(s * (x0 + dx * L * .6 + dz * -w * .7), .024, z0 + dz * L * .6 + w * .9, s), v(s * (x0 + dx * L * .6 + dz * w * .7), .02, z0 + dz * L * .6 - w * .9, s), v(s * (x0 + dx * L), .03, z0 + dz * L, s)]; I.push(q[0], q[2], q[1], q[1], q[2], q[3], q[2], q[4], q[3]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export class Elo {
  constructor(scene, q) {
    this.q = q; this.on = false; this.key = null; this.sT = 2; this.pT = 0; if (q.bare) return;
    const g = korppi(); this.f = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2); this.f.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aF', this.f);
    const m = std({ color: '#12141b', roughness: .5, metalness: .1, side: THREE.DoubleSide }, { key: 'korppi', vHead: 'attribute float aS; attribute vec2 aF;',
      vPos: 'if (aS != 0.) { float l = max(abs(transformed.x) - .04, 0.), a = aF.x, b = aF.x * .75 + aF.y * .55, l1 = min(l, .23), l2 = l - l1; vec3 au = transformed; au.x = aS * (.04 + l1 * cos(a) + l2 * cos(b)); au.y += l1 * sin(a) + l2 * sin(b); float k = step(8., aF.x); vec3 is = vec3(aS * (.07 + .012 * sin(l * 30.)), .035 - l * .05, transformed.z * .55 - l * .52); transformed = mix(au, is, k); }' });
    this.m = new THREE.InstancedMesh(g, m, N); this.m.name = 'korpit'; this.m.frustumCulled = false; this.m.castShadow = false; this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.m);
    this.b = Array.from({ length: N }, (_, i) => ({ p: new THREE.Vector3(0, -999, 0), v: new THREE.Vector3(0, 0, 8), t: null, s: 0, w: i * .7, d: 0, ph: i * 1.7, yaw: i, bank: 0, k: 1.15 + (i * .37 % 1) * .35 }));
    this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.c = new THREE.Vector3(); this.g = new THREE.Vector3(); this.a = new THREE.Vector3();
  }
  latvat(props, d0, d1) { const L = props.latvat ? props.latvat(d0, d1) : []; return L.filter(t => !W.MAP.luola || t.d < W.MAP.luola[0] - 20 || t.d > W.MAP.luola[1] + 20); }
  // parvi istumaan lähekkäisiin latvoihin
  istuta(props, d, heti) {
    const L = this.latvat(props, d - 22, d + 22).filter(t => Math.abs(t.x - W.cx(t.d)) < 34 && t.H > 5); if (L.length < 3) return false; const a = L[Math.floor(Math.random() * L.length)]; L.sort((p, r) => Math.hypot(p.x - a.x, p.d - a.d) - Math.hypot(r.x - a.x, r.d - a.d));
    this.pd = a.d; this.b.forEach((b, i) => { const t = L[Math.min(i % Math.min(L.length, N), L.length - 1)], n = Math.floor(i / L.length); b.t = { x: t.x + n * .3, y: t.y + .1, z: -t.d }; b.d = .1 + Math.random() * 1.3; if (heti) { b.p.set(b.t.x, b.t.y, b.t.z); b.s = 0; b.yaw = Math.random() * 6.28; } else b.s = 2; }); return true;
  }
  update(dt, t, r, cam, props, spray, snd) {
    const on = KARTAT.includes(W.MAP.id); if (this.m) this.m.visible = on; if (!on || !(dt > 0)) return; const d = r.d, sp = Math.hypot(r.vel.x, r.vel.z);
    // lumi oksilta
    this.sT -= dt; this.pT -= dt; const n = this.q.bare ? 5 : this.q.low ? 9 : 20;
    if (this.sT <= 0) { this.sT = 1.1 + Math.random() * 2.6; const L = this.latvat(props, d + 6, d + 60).filter(q => Math.abs(q.x - W.cx(q.d)) < 45); if (L.length) this.putoa(L[Math.floor(Math.random() * L.length)], n, spray, 0, 0); }
    if (sp > 7 && this.pT <= 0) { this.pT = .16; const L = this.latvat(props, d - 2, d + 3).filter(q => Math.hypot(q.x - r.pos.x, q.d - d) < 3.4 + q.R); if (L.length) { this.pT = .8; this.putoa(L[0], n * 1.4 | 0, spray, r.vel.x * .22, r.vel.z * .22, .55); } }
    if (!this.m) return; const M = this.key !== props; if (M) { this.key = props; this.istuta(props, d + 95, true) || this.b.forEach(b => b.p.y = -999); this.tila = 0; }
    // lähtö, kaartelu ja uusi istumapaikka
    if (this.tila === 0) { if (Math.abs(d - this.pd) < 34 && r.pos.y > -1e4) { this.tila = 1; this.T = 0; this.b.forEach(b => { b.s = 1; }); snd.sfx('birds', .5, .55, 0, 2500); } else if (d > this.pd + 60 || d < this.pd - 330) { if (this.istuta(props, Math.min(d + 190 + Math.random() * 60, W.LEN - 30), true)) this.tila = 0; } }
    else { this.T += dt; if (this.tila === 1 && this.T > 13) { if (this.istuta(props, Math.min(d + 150, W.LEN - 30), false)) { this.tila = 2; this.T = 0; } else this.T = 9; } if (this.tila === 2 && (this.b.every(b => b.s === 0) || this.T > 26)) { if (this.T > 26) this.istuta(props, Math.min(d + 190, W.LEN - 30), true); this.tila = 0; } }
    const F = this.f.array, D = Math.min(d + 42 + 14 * Math.sin(t * .21), W.LEN), lu = W.MAP.luola && D > W.MAP.luola[0] - 45 && D < W.MAP.luola[1] + 30; this.c.set(W.cx(D), W.height(W.cx(D), D) + (lu ? 95 : 17), -D);
    this.b.forEach((b, i) => {
      let flap = 9, fold = 0; if (b.s === 0) flap = 0; else if (b.d > 0) { b.d -= dt; flap = 0; if (b.d <= 0) { b.v.set((Math.random() - .5) * 5, 5.5, -4 - Math.random() * 4); for (let k = 0; k < 7; k++) spray.emit(b.p.x, b.p.y - .2, b.p.z, (Math.random() - .5) * 1.4, -.4, (Math.random() - .5) * 1.4, .1 + Math.random() * .14, .8, .4); } }
      else {
        const g = this.g; if (b.s === 2) { g.set(b.t.x, b.t.y, b.t.z); const e = g.distanceTo(b.p); if (e < .7) { b.s = 0; b.p.copy(g); b.v.set(0, 0, 0); return this.aseta(b, i, 9, 0); } g.y += Math.min(9, e * .22); } else { const a = t * (.42 + i * .013) + i * 2.4, R = 15 + (i * 5 % 13); g.set(this.c.x + Math.cos(a) * R, this.c.y + 3.2 * Math.sin(t * .6 + i * 2.1) + i * .7, this.c.z + Math.sin(a) * R); }
        const a = this.a.subVectors(g, b.p), L = a.length(), hid = b.s === 2 ? clamp(L * .9, 3, 17) : clamp(L * .55, 9, 24); a.multiplyScalar(hid / Math.max(L, .01)).sub(b.v).clampLength(0, b.s === 2 && L < 8 ? 24 : 13); b.v.addScaledVector(a, dt); b.p.addScaledVector(b.v, dt); const h = W.height(b.p.x, -b.p.z) + 2.5; if (b.p.y < h) { b.p.y = h; b.v.y = Math.max(b.v.y, 1.5); }
        const yw = Math.atan2(b.v.x, b.v.z), dy = Math.atan2(Math.sin(yw - b.yaw), Math.cos(yw - b.yaw)); b.yaw += dy * Math.min(1, dt * 7); b.bank = damp(b.bank, clamp(-dy * 3.2, -1, 1), 4, dt); fold = clamp(.5 + b.v.y * .28 + .55 * Math.sin(t * .8 + i * 1.9) + (b.s === 2 && L < 9 ? 1 : 0), .06, 1);
      }
      b.w += dt * flap * (1.7 + .3 * Math.sin(i)); this.aseta(b, i, flap ? .12 + Math.sin(b.w) * .75 * fold : 9, flap ? Math.sin(b.w - 1.1) * .8 * fold : 0);
    });
    this.m.instanceMatrix.needsUpdate = true; this.f.needsUpdate = true;
  }
  aseta(b, i, a, c) { const o = this.o, ist = a > 8; o.position.copy(b.p); if (ist) o.position.y += .12; o.rotation.set(ist ? -.55 : clamp(-b.v.y * .06, -.5, .5), b.yaw + (ist ? .5 * Math.sin(b.ph + performance.now() * .0004) : 0), ist ? 0 : b.bank); o.scale.setScalar(b.k); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.f.array[i * 2] = a; this.f.array[i * 2 + 1] = c; }
  putoa(q, n, spray, vx, vz, al = .42) { const a = Math.random() * 6.28, s = .35 + Math.random() * .4; for (let k = 0; k < n; k++) { const h = s + Math.random() * .3, R = q.R * (1 - h) * (.55 + Math.random() * .5), e = a + (Math.random() - .5) * 1.1; spray.emit(q.x + Math.cos(e) * R, q.y0 + q.H * h, -q.d + Math.sin(e) * R, vx + (Math.random() - .5) * .7, -.5 - Math.random() * 1.6, vz + (Math.random() - .5) * .7, .1 + Math.random() * .24, .9 + Math.random() * 1.2, al, 2, 1.1); } }
}
