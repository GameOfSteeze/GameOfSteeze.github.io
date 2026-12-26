// Aseet ja tehosteet: aseiden mallit, valojuovat, räjähdykset ja savu.
import * as THREE from 'three';
import { U } from './shared.js';
import { mergeGeo } from './props.js';
import { GEO, mats } from './gunmodels.js';

export const GUNS = [null,
  { id: 'pistooli', eur: 500, fi: 'Pistooli', en: 'Pistol', dfi: 'Kevyt ja tarkka', den: 'Light and accurate', rate: .17, dmg: 34, head: 90, fall: .85, kick: .012, spread: .004, muz: .2, snd: [420, 90, .13, .5, 2600] },
  { id: 'rynkky', eur: 5000, fi: 'Rynnäkkökivääri', en: 'Assault rifle', dfi: 'Sarjatuli, pidä nappi pohjassa', den: 'Full auto, hold the button', rate: .1, auto: 1, dmg: 36, fall: .98, kick: .011, spread: .012, two: .34, muz: .62, snd: [300, 60, .12, .5, 3200] },
  { id: 'haulikko', eur: 3000, fi: 'Haulikko', en: 'Shotgun', dfi: 'Kaataa läheltä koko porukan', den: 'Clears a crowd up close', rate: .8, dmg: 26, fall: .7, kick: .045, pellets: 9, spread: .055, range: 70, two: .36, muz: .74, snd: [170, 38, .3, .9, 1900] },
  { id: 'minigun', eur: 20000, fi: 'Minigun', en: 'Minigun', dfi: 'Lumi pöllyää, kukaan ei jää pystyyn', den: 'Snow flies, nobody stands', rate: .05, auto: 1, dmg: 32, fall: .97, kick: .0075, spread: .02, two: .2, low: 1, muz: .86, snd: [240, 70, .07, .4, 3600] },
  { id: 'tarkkuus', eur: 10000, fi: 'Tarkkuuskivääri', en: 'Sniper rifle', dfi: 'Osuu rinteen toiseen päähän', den: 'Reaches the other end of the slope', rate: 1.3, dmg: 1000, fall: 1, kick: .07, spread: 0, two: .4, muz: 1.0, snd: [220, 30, .42, .95, 4200] },
  { id: 'sinko', eur: 30000, fi: 'Sinko', en: 'Bazooka', dfi: 'Raketti ja iso räjähdys', den: 'A rocket and a big bang', rate: 1.0, rocket: 1, dmg: 1000, kick: .16, spread: 0, two: .3, up: .13, muz: .7, snd: [130, 34, .5, .8, 1500] },
  { id: 'lieska', eur: 12000, fi: 'Liekinheitin', en: 'Flamethrower', dfi: 'Lyhyt kantama, kaikki syttyy ja maa jää palamaan', den: 'Short reach, sets everything and the ground on fire', rate: .05, auto: 1, flame: 1, dmg: 13, bar: .7, range: 17, kick: .0012, spread: .05, two: .22, low: 1, hy: .165, muz: .82 },
  { id: 'torvi', eur: 15000, fi: 'Porotorvi', en: 'Reindeer horn', dfi: 'Puhalla, niin porolauma jyrää kaikki alleen', den: 'Blow it and a reindeer herd flattens everyone', rate: 1.2, horn: 1, dmg: 1000, kick: 0, spread: 0, muz: .5 },
];
const cache = {}; export function gunMesh(i) { const id = GUNS[i].id, L = cache[id] ||= Object.entries(GEO[id]()).map(([m, g]) => [m, mergeGeo(g)]), o = new THREE.Group(); for (const [m, g] of L) { const x = new THREE.Mesh(g, mats()[m]); x.castShadow = true; o.add(x); } o.userData.gun = i; return o; }

// --- Tuli, savu ja kipinät yhdessä piirrossa ---
export class Blasts {
  constructor(n = 260) {
    this.n = n; this.i = 0; this.L = Array.from({ length: n }, () => ({ l: 0 })); const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ uniforms: { uNoise: U.uNoise, uShade: U.uShade, uNight: U.uNight }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 a, b; varying vec2 u; varying vec4 vb; void main(){ u = position.xy; vb = b; vec4 p = viewMatrix * vec4(a.xyz, 1.); float r = b.z * 6.28, c = cos(r), s = sin(r); p.xy += mat2(c, -s, s, c) * position.xy * a.w; gl_Position = projectionMatrix * p; if (a.w <= 0.) gl_Position = vec4(2., 2., 2., 1.); }',
      fragmentShader: 'varying vec2 u; varying vec4 vb; uniform sampler2D uNoise; uniform vec3 uShade; uniform float uNight; void main(){ float r = length(u) * 2., n = texture2D(uNoise, u * .45 + vb.z).r, f = vb.x; float e = smoothstep(1., .25, r + (n - .5) * 1.5) * (1. - f) ; if (vb.y < .5) { float h = clamp(1.25 - f * 1.4 - r * .5 + (n - .5), 0., 1.); vec3 c = mix(vec3(1., .12, .01), vec3(1., .75, .3), h) * (1. + 7. * h * h); gl_FragColor = vec4(c * e * vb.w, e * .4 * vb.w); } else { vec3 c = (vec3(.1) + .25 * n) * (uNight > .5 ? .35 : 1.) + uShade * .06; if (vb.y > 1.5) c = vec3(.86, .9, .96) * (uNight > .5 ? .3 : 1.); if (vb.y > 2.5) c = mix(vec3(.3, .006, .008), vec3(.12, .002, .004), n) * (uNight > .5 ? .5 : 1.); e *= (vb.y > 2.5 ? 1. : .75) * vb.w; gl_FragColor = vec4(c * e, e); } }' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  // t: 0 tuli, 1 savu, 2 lumi
  add(p, v, size, life, t = 0, al = 1, grow = 1.5, drag = 2, up = 0) { const o = this.L[this.i]; this.i = (this.i + 1) % this.n; o.x = p.x; o.y = p.y; o.z = p.z; o.vx = v[0]; o.vy = v[1]; o.vz = v[2]; o.s = size; o.l = o.m = life; o.t = t; o.a = al; o.g = grow; o.d = drag; o.u = up; o.r = Math.random(); }
  update(dt) { const A = this.a.array, B = this.b.array; let any = false; this.L.forEach((o, i) => { if (o.l <= 0) { A[i * 4 + 3] = 0; return; } any = true; o.l -= dt; const k = Math.exp(-o.d * dt), f = 1 - Math.max(0, o.l) / o.m; o.vx *= k; o.vy = o.vy * k + o.u * dt; o.vz *= k; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; A[i * 4] = o.x; A[i * 4 + 1] = o.y; A[i * 4 + 2] = o.z; A[i * 4 + 3] = o.s * (1 + f * o.g); B[i * 4] = f; B[i * 4 + 1] = o.t; B[i * 4 + 2] = o.r; B[i * 4 + 3] = o.a; }); this.mesh.visible = any; this.a.needsUpdate = this.b.needsUpdate = true; }
  boom(p, k = 1) { const R = () => Math.random() - .5;
    // hyvällä koneella tuli on tilavuutta, ja pilvien tilalla on vain välähdys, matala lumipöly ja jälkisavu
    if (this.vol) { this.vol.boom(p, k, this.inn?.()); this.add(p, [0, 0, 0], 13 * k, .13, 0, 1, .4); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + R() * .2, v = (13 + Math.random() * 9) * k; this.add({ x: p.x + Math.cos(a) * k, y: p.y, z: p.z + Math.sin(a) * k }, [Math.cos(a) * v, 1 + Math.random() * 2.5, Math.sin(a) * v], (.7 + Math.random() * .8) * k, .8 + Math.random() * .7, 2, .6, 2.4, 2.6, -1); } for (let i = 0; i < 12; i++) this.add(p, [R() * 17 * k, 5 + Math.random() * 11 * k, R() * 17 * k], (.35 + Math.random() * .8) * k, .8 + Math.random() * .7, 2, .85, 1.7, 1.5, -10); return; } for (let i = 0; i < 22; i++) this.add(p, [R() * 15 * k, 2 + Math.random() * 8 * k, R() * 15 * k], (1 + Math.random() * 2) * k, .35 + Math.random() * .45, 0, 1, 1.4, 4); for (let i = 0; i < 18; i++) this.add(p, [R() * 9 * k, 1 + Math.random() * 6 * k, R() * 9 * k], (1.4 + Math.random() * 2) * k, 1.4 + Math.random() * 1.6, 1, .8, 2.2, 1.8, 1.2); for (let i = 0; i < 20; i++) this.add(p, [R() * 20 * k, 4 + Math.random() * 11 * k, R() * 20 * k], (.6 + Math.random() * 1.2) * k, .7 + Math.random() * .8, 2, .9, 2, 1.6, -9); }
}
// Valojuovat
export class Tracers {
  constructor(n = 70) { this.n = n; this.i = 0; this.L = Array.from({ length: n }, () => ({ l: 0 })); const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, .5); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46a').multiplyScalar(4), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), n); this.mesh.frustumCulled = false; this.o = new THREE.Object3D(); }
  add(a, b, w = .025) { const o = this.L[this.i]; this.i = (this.i + 1) % this.n; o.a = a.clone(); o.b = b.clone(); o.l = o.m = .09; o.w = w; }
  update(dt) { let any = false; this.L.forEach((o, i) => { const O = this.o; if (o.l > 0) { any = true; o.l -= dt; const f = 1 - Math.max(0, o.l) / o.m, L = o.a.distanceTo(o.b), len = Math.min(L < 24 ? L * .4 : L, 14), s = Math.min(L - len, f * L); O.position.copy(o.a).lerp(o.b, L ? s / L : 0); O.scale.set(o.w, o.w, len); O.lookAt(o.b); } else O.scale.setScalar(0); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix); }); this.mesh.visible = any; this.mesh.instanceMatrix.needsUpdate = true; }
}
