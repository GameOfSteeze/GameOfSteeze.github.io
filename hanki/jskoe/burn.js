// Liekinheitin: liekkisuihku, palava maa ja palavat ruumiit.
import * as THREE from 'three';
import { Blasts } from './guns.js';
import { SOOT } from './impact.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (k = 1) => (Math.random() - .5) * 2 * k;
const REACH = 17;
export class Burn {
  constructor(w) { this.w = w; this.b = new Blasts(w.q.low ? 150 : 380); this.dir = { value: V(0, 0, -1) }; const m = this.b.mesh.material; m.uniforms.uDir = this.dir; m.vertexShader = m.vertexShader.replace('void main(){', 'uniform vec3 uDir; void main(){').replace('p.xy += mat2(c, -s, s, c) * position.xy * a.w;', 'if (b.y > .1 && b.y < .5) { vec2 k = (viewMatrix * vec4(uDir, 0.)).xy; float l = length(k); k = l > .001 ? k / l : vec2(1., 0.); vec2 q = position.xy * (b.z > .5 ? 1. : -1.); p.xy += a.w * (k * q.x * (1. + 1.5 * l) + vec2(-k.y, k.x) * q.y * .85); } else p.xy += mat2(c, -s, s, c) * position.xy * a.w;'); m.fragmentShader = m.fragmentShader.replace('(1. + 7. * h * h)', '(1. + 3.2 * h * h)').replace('vec3(1., .75, .3), h)', 'vec3(1., .58, .14), h)'); w.root.add(this.b.mesh); this.pits = []; this.pyres = []; this.on = 0; this.vT = 0; }
  // suihkun yksi pyrähdys kohdasta o suuntaan d; max = matka esteeseen
  jet(o, d, max, vel, dt) {
    this.dir.value.copy(d); this.acc = Math.min(.05, (this.acc || 0) + dt) * (this.w.q.low ? 90 : 210); const n = this.acc | 0, inn = this.w.inn(), sp = inn ? 15 : 25, k = inn ? .62 : 1; this.acc = (this.acc - n) / (this.w.q.low ? 90 : 210); for (let i = 0; i < n; i++) { const f = (i + Math.random()) / n * dt, L = Math.min(.62 * Math.max(1, max / REACH), max / sp + .06), e = .055; this.b.add(o.clone().addScaledVector(d, f * sp), [d.x * sp + rnd(sp * e) + vel.x, d.y * sp + rnd(sp * e) + vel.y, d.z * sp + rnd(sp * e) + vel.z], (.15 + Math.random() * .1) * k, L * (.75 + Math.random() * .45), .25, .42, 8, .9, 1.8); }
    if (Math.random() < dt * 7) this.b.add(o.clone().addScaledVector(d, Math.min(max, REACH) * .75), [d.x * 5 + vel.x, 2.2, d.z * 5 + vel.z], .8 * k, 1.3, 1, inn ? .35 : .6, 2, 1.4, 1.2); this.b.add(o, [vel.x + d.x * 3, vel.y + d.y * 3, vel.z + d.z * 3], .13, .07, 0, 1, .5);
  }
  fire(o, d, dt) {
    const w = this.w, lv = w.lv(7), REACH = (w.silbon && !w.inn() ? 25 : 17) * (1 + .1 * lv + (lv > 2 ? .2 : 0)), pw = w.pw(7), c = w.cast(o, d, REACH), max = c.t, vel = w.inn() ? V() : V(w.r.vel.x, w.r.vel.y, w.r.vel.z).multiplyScalar(.85); this.now = { o: o.clone(), d: d.clone(), max, vel }; this.on = .12; if (w.inn()) w.rest.scare();
    const L0 = this.live(); let any = 0; for (const t of w.L) { if (t.sub) continue; const a = t.p.clone().sub(o), l = a.length(); if (l > max + t.r + (t.boss ? 2 : .4) || l > REACH + t.r) continue; const off = a.angleTo(d); if (l > 1.2 && Math.tan(Math.min(1.4, off)) * l > .45 + l * .1 + t.r) continue; any = 1; for (let i = 0; i < 2; i++) this.b.add(t.p.clone().add(V(rnd(.25), rnd(.5), rnd(.25))), [vel.x * .6, 1.6, vel.z * .6], .3 * (t.boss ? 3 : 1), .4, 0, 1, 1.4, 2, 2); t.hit((t.boss ? 11 : 13) * pw * (l > 9 ? .7 : 1), d.clone().multiplyScalar(.45), 1); }
    if (any && (this.vT -= dt) < 0) { this.vT = .45; w.snd.voice(.7, Math.random() < .5 ? 1.55 : 1); } this.mark(L0); if (c.kind !== 'air' && c.n && Math.random() < .3) this.pit(o.clone().addScaledVector(d, c.t - .02), c.n);
  }
  // juuri kaatuneet jäävät palamaan
live() { const w = this.w, R = w.rest; return w.inn() ? [...R.all, ...R.pals, ...R.raid.L].filter(g => !g.dead) : w.dead.slice(); }
  mark(L0) { const w = this.w; if (w.inn()) { for (const g of L0) if (g.dead && g.rag) this.pyres.push({ an: g.rag, inn: true, fire: 7 }); } else for (const c of w.dead) if (!L0.includes(c) && !c.fire) { c.fire = 1; this.pyres.push({ an: c.an, inn: false, fire: 6 + Math.random() * 2 }); } }
  pit(p, n) { const near = this.pits.find(q => q.p.distanceTo(p) < .8); if (near) { near.t = Math.max(near.t, 3.2); return; } const w = this.w, inn = w.inn(); (inn ? w.mkI : w.mkO).add(p, n, inn ? .8 + Math.random() * .4 : 1.2 + Math.random() * .8, SOOT); if (n.y < .4) return; this.pits.push({ p: p.clone(), t: 3.2, h: 0, inn }); if (this.pits.length > (w.q.low ? 7 : 16)) this.pits.shift(); if (!inn) for (let i = 0; i < 3; i++) w.fx.add(p, [rnd(1), 2, rnd(1)], .5, 1.1, 2, .5, 2.4, 1.5, .8); }
  clear() { this.pits.length = this.pyres.length = 0; }
  step(dt, play) {
    const w = this.w; this.b.update(play ? dt : 0); if (play && this.on > 0 && this.now) { const n = this.now, h = w.held.get('me'); if (h?.id === 7) this.jet(h.o.localToWorld(V(0, .05, -.82)), n.d, n.max, n.vel, dt); } this.on = Math.max(0, this.on - dt); w.snd.flame(play && this.on > 0 ? 1 : 0); if (!play) return; const inn = w.inn(), low = w.q.low ? .5 : 1; let T = null;
    for (let i = this.pits.length - 1; i >= 0; i--) { const q = this.pits[i]; if ((q.t -= dt) <= 0 || q.inn !== inn) { this.pits.splice(i, 1); continue; } const k = Math.min(1, q.t); if (Math.random() < dt * 20 * low) this.b.add(q.p.clone().add(V(rnd(.45), .08, rnd(.45))), [rnd(.2), 1.3 + Math.random(), rnd(.2)], (.24 + Math.random() * .3) * k, .55, 0, .9, .7, 1.4, 1.4); if (Math.random() < dt * 2) this.b.add(q.p, [0, 1.4, 0], .5, 1.6, 1, .35, 2, 1, .6);
      if ((q.h -= dt) < 0) { q.h = .3; T ||= w.targets(); const L0 = this.live(); for (const t of T) if (t.F && !t.sub && Math.hypot(t.p.x - q.p.x, t.p.z - q.p.z) < 1 && Math.abs(t.p.y - q.p.y) < 2) t.hit(18, V(0, .3, 0), 1); this.mark(L0); } }
    this.pyres = this.pyres.filter(c => c.fire > 0 && c.inn === inn); for (const c of this.pyres) { c.fire -= dt; const P = c.an.rag?.p; if (!P) continue; if (Math.random() < dt * 34 * low) { const p = P[Math.random() * P.length | 0]; this.b.add(V(p.x + rnd(.1), p.y + .05, p.z + rnd(.1)), [rnd(.25), 1.3 + Math.random() * .8, rnd(.25)], (.2 + Math.random() * .24) * Math.min(1, c.fire), .5, 0, .95, .9, 1.4, 1.6); } if (Math.random() < dt * 5) this.b.add(V(P[0].x, P[0].y + .5, P[0].z), [rnd(.3), 1.6, rnd(.3)], .4, 1.8, 1, .4, 2.6, 1, .7); }
  }
}
