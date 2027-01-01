// Yleisö: oikeita laskijan vartaloita (people/yleiso.bin), joiden asennot liukuvat kahden kuvan välillä. Lähellä tarkka malli, kaukana kevyt.
import * as THREE from 'three';
import { haivyta } from './haive.js';
import { std } from './shared.js';
const V = new THREE.Vector3(), O = new THREE.Object3D();
// asu, asento, osuus porukasta, liike: tahti, terävyys
const MIX = [[0, 'stand', .2, .5, 1], [1, 'clap', .17, 4.4, 1], [2, 'wave', .13, 3.4, 1], [0, 'cheer', .17, 3.1, 1], [1, 'cheer', .1, 2.7, 1], [2, 'clap', .13, 4.9, 1], [0, 'film', .1, .6, 1]];
const PAL = { uJ: ['#a5161c', '#1b3a73', '#c98f1c', '#1f4c36', '#1f2125', '#cfcabd', '#6c2a60', '#23758a', '#b8501a', '#3f434c', '#7f9a3a', '#d6d8da'], uP: ['#141518', '#20242b', '#2c2824', '#1a2233', '#4a4238', '#5b2024'], uS: ['#d3a083', '#bd8263', '#e0b59a', '#7f5238', '#543424'], uH: ['#a5161c', '#17181b', '#c98f1c', '#d6d0c2', '#23758a', '#7a2f6b', '#2f4a35', '#c75a1e'] };
let file = null; const load = () => file ||= fetch(new URL('../people/yleiso.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('yleisö ' + r.status); return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n; return { h, at, b }; });
function geo({ h, at, b }, kit, pose, lod) {
  const L = h.kits[kit][lod], nv = L.nv, g = new THREE.BufferGeometry(), P = o => Float32Array.from(new Int16Array(b, at + o, nv * 3), v => v / 1e4), N = o => { const s = new Int8Array(b, at + o, nv * 4), d = new Float32Array(nv * 3); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = s[i * 4 + k] / 127; return d; }, A = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k)), [p0, p1] = L.poses[pose];
  A('position', P(p0[0]), 3); A('normal', N(p0[1]), 3); A('pos2', P(p1[0]), 3); A('rest', P(L.r), 3); A('part', Float32Array.from(new Uint8Array(b, at + L.p, nv)), 1); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, at + L.i, L.ni), 1)); return g;
}
const vec = L => ({ value: L.map(c => new THREE.Color(c)) });
function material(rate, near, pose) {
  const N = k => PAL[k].length, pick = (u, s) => `${u}[int(fract(sd * ${s}) * ${N(u)}.)]`;
  return std({ color: '#ffffff', roughness: .82 }, { key: 'yleiso' + pose + near, uniforms: { ...Object.fromEntries(Object.entries(PAL).map(([k, L]) => [k, vec(L)])), uRt: { value: rate } }, ...(near ? { ph: { t: 'farkku', k: .5, c: 0, n: .5, pos: 'vR', nor: 'normalize(cross(dFdx(vR), dFdy(vR)))' } } : {}),
    vHead: `uniform float uTime, uRt; uniform vec3 uJ[${N('uJ')}], uP[${N('uP')}], uS[${N('uS')}], uH[${N('uH')}]; attribute vec3 pos2, rest; attribute float part, seed; varying vec3 vR, vA, vB; varying vec2 vK;`,
    vPos: `{ float sd = seed, t = uTime * uRt * (.8 + .4 * fract(sd * 7.7)) + sd * 60.; float on = smoothstep(-.35, .25, sin(uTime * .31 + sd * 40.)); float k = .5 - .5 * cos(t * 2.); ${pose === 'clap' ? 'k = pow(k, 1.6);' : ''} transformed = mix(position, pos2, k${pose === 'stand' || pose === 'film' ? '' : ' * mix(.25, 1., on)'});
      transformed.y += ${pose === 'cheer' || pose === 'wave' ? 'abs(sin(t)) * .085 * on' : '0.'}; float w = clamp(position.y, 0., 1.7); transformed.x += sin(uTime * .9 + sd * 30.) * .02 * w; transformed.z += sin(uTime * .7 + sd * 50.) * .014 * w;
      vR = rest; vK = vec2(part, sd); vA = part < .5 ? ${pick('uJ', '17.')} : part < 1.5 ? ${pick('uP', '29.')} : part < 2.5 ? ${pick('uS', '41.')} : part < 3.5 ? ${pick('uH', '53.')} : part < 4.5 ? vec3(.012) : part < 5.5 ? vec3(.02, .021, .024) : vec3(.05, .03, .02); vB = ${pick('uJ', '71.')}; }`,
    fHead: 'varying vec3 vR, vA, vB; varying vec2 vK;',
    fColor: (near ? 'vec3 phC = diffuseColor.rgb;' : 'vec3 phC = vec3(1.);') + `{ vec3 c = vA; float s = vK.y, a = abs(vR.x), al = (a - .215) * .707 - (vR.y - 1.405) * .707;
      if (vK.x < .5) { float st = fract(s * 13.); if (st < .3) c = mix(c, vB, step(1.27 + a * .32, vR.y) * step(al, .2)); else if (st < .5) c = mix(c, vB, step(.3, al)); else if (st < .62) c = mix(c, vB, step(abs(vR.y - 1.16), .05) * step(al, .12)); c *= 1. - .6 * smoothstep(.006, .002, a) * step(vR.z, 0.); c *= 1. - .45 * smoothstep(.006, .002, abs(vR.y - 1.02 - a * .5)) * step(vR.z, 0.) * step(.05, a) * step(a, .15); if (fract(s * 23.) < .35) { float q = fract(al > .1 ? al * 14. : vR.y * 14.); c *= .62 + .5 * smoothstep(0., .3, q) * smoothstep(1., .75, q); } }
      else if (vK.x > 2.5 && vK.x < 3.5) { if (fract(s * 19.) < .45) c = mix(c, vB, step(.5, fract(vR.y * 22.))); c *= .8 + .25 * step(.5, fract((vR.x + vR.z) * 60.)); }
      else if (vK.x > 1.5 && vK.x < 2.5) { float e = length(vec2(a - .032, (vR.y - 1.632) * 1.5)); c *= 1. - .75 * smoothstep(.014, .008, e) * step(vR.z, -.04); c = mix(c, vec3(.35, .1, .08), .6 * smoothstep(.006, .003, abs(vR.y - 1.565)) * step(a, .024) * step(vR.z, -.06)); phC = vec3(1.); }
      diffuseColor.rgb = c * (.55 + .45 * phC); }`, fNormal: near ? '{ vec2 q = vec2(vR.x * 1.1 + vR.z * 1.7 + vK.y * 3., vR.y * 1.9) * 1.2; float a = abs(texture2D(uNoise, q).r - .5), b = abs(texture2D(uNoise, q + vec2(.01, 0.)).r - .5), c = abs(texture2D(uNoise, q + vec2(0., .01)).r - .5); if (vK.x < 1.5) normal = normalize(normal + (viewMatrix * vec4(a - b, a - c, (a - b) * .6, 0.)).xyz * 1.9); }' : '', fRough: 'if (vK.x > 5.5) roughnessFactor = .12; else if (vK.x > 1.5 && vK.x < 2.5) roughnessFactor = .5;', fEmis: 'totalEmissiveRadiance += diffuseColor.rgb * (uShade * .1 * (1. - uNight) + uNight * vec3(.16, .13, .1));' });
}
// L = [{ x, y, z, yaw, r }], r = satunnaisluku 0..1
export class Crowd {
  constructor(group, L, q) {
    this.near = q.bare ? 0 : q.low ? 9 : q.px >= 1 ? 34 : 20; this.t = 0; this.c = new THREE.Vector3(1e9); if (!L.length) return;
    load().then(D => {
      const sets = MIX.map(m => ({ m, L: [] })); for (const p of L) { let k = 0, u = p.r; while (k < MIX.length - 1 && (u -= MIX[k][2]) > 0) k++; O.position.set(p.x, p.y, p.z); O.rotation.set(0, p.yaw, 0); O.scale.setScalar(.93 + (p.r * 91 % 1) * .13); O.updateMatrix(); sets[k].L.push({ ...p, M: O.matrix.clone(), s: (p.r * 377.7) % 1 }); }
      this.S = sets.filter(s => s.L.length).map(({ m, L }) => ({ L, O: (this.near ? [0, 1] : [1]).map(l => { const g = geo(D, m[0], m[1], l), s = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1); g.setAttribute('seed', s); const m0 = material(m[3], l ? 0 : 1, m[1]), N = this.near, o = new THREE.InstancedMesh(g, q.bare ? m0 : haivyta(m0, new THREE.Vector4(...(l && N ? [N * .83, N * 1.17] : [0, 0]), ...(l ? [230, 300] : [N * .83, N * 1.17])), new THREE.Vector4(1, 0, 0, 0)), L.length); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = !q.low; this.kova = !!q.bare; o.userData.l = l; o.count = 0; group.add(o); return o; }) })); this.c.set(1e9, 0, 0);
    }).catch(e => console.warn(e));
  }
  update(dt, cam) {
    if (!this.S || (this.t -= dt) > 0) return; this.t = .06; if (this.c.distanceToSquared(cam) < 4) return; this.c.copy(cam); const N = this.near, m = this.kova ? 0 : 5.5, cz = this.kova ? 0 : 8, put = (o, n, k, p) => { o.setMatrixAt(n[k], p.M); o.geometry.attributes.seed.array[n[k]++] = p.s; };
    for (const { L, O } of this.S) { const n = O.map(() => 0); for (const p of L) { const d = Math.hypot(p.x - cam.x, p.z - cam.z + cz); if (d > 300 + m) continue; if (O.length < 2) { put(O[0], n, 0, p); continue; } const a = this.kova ? N : N * 1.17, b = this.kova ? N : N * .83; if (d <= a + m) put(O[0], n, 0, p); if (d > b - m) put(O[1], n, 1, p); } O.forEach((o, i) => { o.count = n[i]; o.visible = n[i] > 0; o.instanceMatrix.needsUpdate = true; o.geometry.attributes.seed.needsUpdate = true; }); }
  }
}
