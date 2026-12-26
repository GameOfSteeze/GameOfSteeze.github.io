// Helikopteri: poliisin ja armeijan malli sekä pelaajan lennettävä versio.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { Walker } from './rest.js';
import { uniform } from './uniform.js';
import { clamp, damp, smooth, wrapPi } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let HM; const geo = () => HM ||= (() => {
  // runko poikkileikkauksista: pyöreä nokka, matkustamo ja kapeneva pyrstö
  const S = [[-2.55, .02, .02, -.18], [-2.42, .34, .3, -.16], [-2.1, .66, .6, -.08], [-1.5, .95, .9, .06], [-.7, 1.08, 1.1, .16], [.3, 1.08, 1.14, .18], [1.1, .95, .98, .24], [1.8, .62, .62, .42], [2.5, .36, .38, .58], [4, .25, .27, .66], [5.6, .17, .2, .74], [6.05, .02, .02, .76]], n = 36, P = [], N = [], ix = [];
  const at = (i, a) => { const [z, rx, ry, cy] = S[i], c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6, -1 / 2.6); return [c * k * rx, cy + s * k * ry, z]; };
  const F = []; for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < 5; j++) F.push([i, j / 5]); F.push([S.length - 1, 0]); const pt = (q, a) => { const [i, u] = F[q], A = k => at(clamp(k, 0, S.length - 1), a), p = [A(i - 1), A(i), A(i + 1), A(i + 2)]; return [0, 1, 2].map(k => { const [a0, a1, a2, a3] = p.map(v => v[k]); return .5 * (2 * a1 + (a2 - a0) * u + (2 * a0 - 5 * a1 + 4 * a2 - a3) * u * u + (3 * a1 - a0 - 3 * a2 + a3) * u * u * u); }); };
  F.forEach((_, q) => { for (let j = 0; j <= n; j++) { P.push(...pt(q, j / n * Math.PI * 2)); if (q && j) { const a = (q - 1) * (n + 1) + j - 1, b = a + 1, c = a + n + 1, d = c + 1; ix.push(a, c, b, b, c, d); } } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2));
  const fin = (w, h, l, x, y, z, rx = 0) => new THREE.CapsuleGeometry(.5, 1, 6, 14).scale(w, h / 2, l).rotateX(rx).translate(x, y, z);
  const skid = s => { const c = new THREE.CatmullRomCurve3([V(s * 1.05, -1.42, -2.0), V(s * 1.05, -1.6, -1.7), V(s * 1.05, -1.62, -.8), V(s * 1.05, -1.62, .9), V(s * 1.05, -1.6, 1.4)]); return new THREE.TubeGeometry(c, 30, .055, 10); }, leg = (s, z) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(s * .55, -.8, z), V(s * .92, -1.12, z), V(s * 1.05, -1.6, z)]), 10, .045, 8);
  const blade = a => new THREE.BoxGeometry(4.7, .035, .24, 8, 1, 1).translate(2.5, 0, 0).rotateY(a);
  return { hull: g, fin: mergeGeo([fin(.09, 1.25, .5, 0, 1.4, 5.8, -.35), fin(.08, .5, .32, 0, .42, 5.85, .3), fin(1.5, .1, .34, 0, .74, 4.7), fin(.62, .52, 1.5, 0, 1.3, .55)]), dark: mergeGeo([skid(-1), skid(1), ...[-1, 1].flatMap(s => [leg(s, -.9), leg(s, .75)]), cyl(.1, .15, .6, 0, 1.7, .3, 16), cyl(.05, .05, .5, .16, 1.35, 5.9, 10).rotateZ(0), zc(.16, .16, .5, -.42, 1.22, 1.55), zc(.16, .16, .5, .42, 1.22, 1.55)]), gun: mergeGeo([-1, 1].flatMap(s => [box(.5, .07, .28, s * 1.15, -.42, -.2), zc(.12, .12, .8, s * 1.42, -.46, -.35), ...[0, 1, 2, 3].map(i => zc(.022, .022, .6, s * 1.42 + Math.cos(i * 1.57) * .055, -.46 + Math.sin(i * 1.57) * .055, -.95))])), rotor: mergeGeo([blade(0), blade(Math.PI / 2), blade(Math.PI), blade(-Math.PI / 2), cyl(.2, .2, .14, 0, 0, 0, 18)]), tail: mergeGeo([box(.03, 1.5, .13), box(.03, .13, 1.5), cyl(.07, .07, .12, 0, 0, 0, 12).rotateZ(Math.PI / 2)]) };
})();
function zc(a, b, h, x, y, z) { return new THREE.CylinderGeometry(a, b, h, 14).rotateX(Math.PI / 2).translate(x, y, z); }
export function heliMesh(army) {
  const g = geo(), o = new THREE.Group(), add = (x, m, sh = true) => { const k = new THREE.Mesh(x, m); k.castShadow = sh; k.receiveShadow = true; o.add(k); return k; }, vary = { vHead: 'varying vec3 vR;', vPos: 'vR = position;', fHead: 'varying vec3 vR;' };
  // ikkunat ovat osa runkoa: tumma heijastava lasi, ohuet karmit
  const win = 'float ww = smoothstep(.02, .0, vR.z + 1.0 - (vR.y + .15) * .9) * step(-.38, vR.y + (vR.z + 2.2) * .12) * step(.035, abs(vR.x)); float sd = step(-.72, vR.z) * step(vR.z, .95) * step(.12, vR.y) * step(vR.y, .82) * step(.5, abs(vR.x)) * step(.05, abs(vR.z - .12)); float gl = max(ww, sd);';
  const hull = std({ color: army ? '#3d4630' : '#f1f3f6', roughness: .34, metalness: .1, envMapIntensity: 1.1 }, { ...vary, key: army ? 'helA' : 'helP', fColor: `${win} ${army ? 'diffuseColor.rgb *= .62 + .75 * smoothstep(.4, .58, texture2D(uNoise, vR.yz * .3 + vR.x * .1).r);' : 'float st = smoothstep(.02, .0, abs(vR.y - .02 - vR.z * .06) - .2); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62, .012, .016), max(st, smoothstep(2.6, 2.65, vR.z) * smoothstep(3.6, 3.55, vR.z)));'} float pl = step(.985, fract(vR.z * 1.4)) + step(.985, fract(vR.y * 1.6 + .3)); diffuseColor.rgb *= 1. - .25 * min(pl, 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .02, .028), gl);`, fRough: 'roughnessFactor = mix(roughnessFactor, .05, gl);' }), dark = std({ color: '#14171a', roughness: .5, metalness: .4 }, { key: 'gun' });
  add(g.hull, hull); add(g.fin, hull); add(g.dark, dark); add(g.gun, dark); const rot = add(g.rotor, dark); rot.position.set(0, 2.05, .3); const tail = add(g.tail, dark); tail.position.set(.3, 1.35, 5.9);
  const t = uniform(army ? 'army' : 'cop'); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .34), std({ map: t, color: army ? '#0f120c' : '#a3090f', transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }, { key: 'sgn' })); m.position.set(s * 1.1, -.42, .15); m.rotation.y = s * Math.PI / 2; o.add(m); }
  const li = [['#1f4bff', -.2], [army ? '#1f4bff' : '#ff1f1f', .2]].map(([c, x]) => { const m = add(new THREE.SphereGeometry(.09, 12, 10), std({ color: '#111', emissive: c, emissiveIntensity: 0 }, { key: 'pl0' }), false); m.position.set(x, -.98, -.4); return m.material; });
  o.userData = { rot, tail, spin(dt, k = 1) { rot.rotation.y += 34 * dt * k; tail.rotation.x += 40 * dt * k; const f = Math.floor(performance.now() / 90) % 4; li[0].emissiveIntensity = f < 2 ? 8 : 0; li[1].emissiveIntensity = f > 1 ? 8 : 0; } }; o.traverse(k => { k.frustumCulled = false; }); return o;
}
// Pelaajan helikopteri
export class Pilot {
  constructor(scene) { this.scene = scene; this.o = null; this.on = false; this.pos = V(); this.v = V(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.rpm = 0; this.w = new Walker(); this.w.sit = this.w.sitT = 1; }
  // paikka lähtöalueen vieressä
  park() { if (!this.o) { this.o = heliMesh(false); } this.scene.add(this.o); let b = null; for (let d = 21; d < 75 && !b; d += 3) for (const x of [8, -8, 10, -10, 13, -13, 17, -17, 22, -22]) { const X = W.cx(d) + x, y = W.height(X, d); if ([[-3, 0], [3, 0], [0, 4], [0, -4]].every(([a, e]) => Math.abs(W.height(X + a, d + e) - y) < 1.5) && !W.obstacles.some(o => Math.hypot(o.x - X, o.d - d) < o.r + 5) && W.onFeature(X, d) < .05 && !W.rails.some(r => d > r.d - 6 && d < r.d1 + 6 && Math.abs(r.x - X) < 6) && Math.abs(X - W.LIFTX) > 9) { b = [X, y, d]; break; } } b ||= [W.cx(8) + 10, W.height(W.cx(8) + 10, 8), 8]; this.pos.set(b[0], b[1] + 1.66, -b[2]); this.v.set(0, 0, 0); this.yaw = 0; this.pitch = this.roll = 0; this.rpm = 0; this.on = this.lost = false; this.draw(0); }
  hide() { this.o?.removeFromParent(); this.on = this.lost = false; }
  // tyhjä kone putoaa kierien; palauttaa true, kun se osuu maahan
  fall(dt) { const p = this.pos; this.v.y -= 7 * dt; p.addScaledVector(this.v, dt); this.yaw += 3.4 * dt; this.pitch = damp(this.pitch, .5, 1, dt); this.roll = damp(this.roll, .7, .8, dt); this.draw(dt); return p.y < W.height(p.x, -p.z) + 1; }
  near(x, z) { return !!this.o?.parent && !this.on && !this.lost && Math.hypot(x - this.pos.x, z - this.pos.z) < 3.6; }
  get alt() { return this.pos.y - 1.66 - W.height(this.pos.x, -this.pos.z); }
  step(dt, x, y, up, down) {
    this.rpm = damp(this.rpm, 1, 1.4, dt); const k = smooth(.5, .9, this.rpm), low = this.alt < .15, fly = !low || up; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), f = -(this.v.x * s + this.v.z * c), side = this.v.x * c - this.v.z * s; if (fly) this.yaw -= x * dt * (1.5 - .5 * clamp(Math.abs(f) / 34)) * k;
    const nf = damp(f, fly ? y * (y > 0 ? 34 : 16) : 0, y ? .9 : .7, dt), ns = damp(side, 0, 1.2, dt), vy = damp(this.v.y, (up ? 10 : 0) - (down ? 11 : 0) - (low && !up ? 1 : 0), 2.4, dt) * k; this.v.set(-Math.sin(this.yaw) * nf + Math.cos(this.yaw) * ns, vy, -Math.cos(this.yaw) * nf - Math.sin(this.yaw) * ns);
    const p = this.pos; p.addScaledVector(this.v, dt); p.x = clamp(p.x, W.cx(-p.z) - 170, W.cx(-p.z) + 170); p.z = clamp(p.z, -W.LEN - 70, 70); for (let i = 0; i < 2; i++) { const o = W.pushOut(p.x, p.y - 1.2, -p.z, 1.9); if (!o) break; p.x = o.x; p.z = -o.d; this.v.multiplyScalar(.8); } const g = Math.max(W.height(p.x, -p.z), W.height(p.x - s * 1.6, -(p.z - c * 1.6)) - .2) + 1.66; if (p.y < g) { p.y = g; if (this.v.y < 0) this.v.y = 0; if (low) { this.v.x *= 1 - 3 * dt; this.v.z *= 1 - 3 * dt; } } p.y = Math.min(p.y, g + 150);
    this.pitch = damp(this.pitch, fly ? -clamp((y * 34 - f) * .012 + f * .006, -.35, .38) : 0, 3, dt); this.roll = damp(this.roll, fly ? -x * clamp(.1 + Math.abs(f) * .014, 0, .5) : 0, 3, dt); this.t = (this.t || 0) + dt; this.draw(dt);
  }
  draw(dt) { const o = this.o; if (!o) return; o.position.copy(this.pos); o.position.y += this.on ? .04 * Math.sin((this.t || 0) * 2.1) : 0; o.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); o.userData.spin(dt, this.rpm); }
  pose() { const w = this.w; w.x = this.pos.x; w.y = this.pos.y - .95; w.z = this.pos.z; w.yaw = this.yaw; w.v = 0; return w.pose(.016); }
}
