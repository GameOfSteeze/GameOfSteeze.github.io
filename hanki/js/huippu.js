// Loojis Parkin huippupätkä (ensimmäiset 170 m): valokuvaskannatut kalliot, lyhdyt puupylväissä.
import * as THREE from 'three';
import * as W from './world.js';
import { U, std } from './shared.js';
import { Placed } from './models.js';
import { berm } from './relief.js';
import { noise } from './util.js';
const paalla = () => W.MAP.id === 'kaira' || W.MAP.id === 'neulat', V = (x, y, z) => new THREE.Vector3(x, y, z);
// [malli, puoli, etäisyys rinteen reunasta, d, kierto, koko, upotus, säde puiden raivaukseen]
const KALLIOT = { neulat: [], kaira: [
  ['namaqualand_cliff_02', -1, 9.5, 74, 1.02, 1.15, 1.1, 9], ['mountainside', -1, 17, 92, .95, 1.15, 2.2, 7],
  ['namaqualand_cliff_02', 1, 9, 128, -.92, 1, 1.2, 8.5], ['mountainside', 1, 16, 142, -1.05, 1, 2.4, 6.5], ['rock_face_02', -1, 5, 40, .8, 1.9, .9, 3], ['rock_face_02', 1, 5.5, 100, -.7, 1.7, .8, 2.6],
] }, KALLIO = () => KALLIOT[W.MAP.id] || [];
const paikka = k => { const x = W.cx(k[3]) + k[1] * (W.hw(k[3]) + k[2]); return { x, d: k[3], r: k[7] }; };
export const varattu = (x, d, m = 0) => paalla() && KALLIO().some(k => { const p = paikka(k); return (x - p.x) ** 2 + (d - p.d) ** 2 < (p.r + m) ** 2; });
// Lyhtyjen paikat vuorotellen rinteen reunoilla, 14 metrin välein. Lumen varjostin laskee valon näistä (terrain.js lyhty).
const VALI = 14, LKM = () => Math.min(128, Math.floor((W.LEN - 40) / VALI)), luolassa = d => W.MAP.luola && d > W.MAP.luola[0] - 8 && d < W.MAP.luola[1] + 8 || W.MAP.lyhtyohi && d > W.MAP.lyhtyohi[0] && d < W.MAP.lyhtyohi[1];
// jäärännissä pylväs seisoo aivan seinän juuressa rinteen puolella
const sivu = d => W.hw(d) + (W.MAP.ranni && d > W.MAP.ranni[0] - 6 && d < W.MAP.ranni[1] + 8 ? .1 : 1.3);
export const lyhtyVieressa = (x, d, m) => { if (!paalla()) return false; const i = Math.round((d - 12) / VALI); if (i < 0 || i >= LKM()) return false; const e = 12 + i * VALI, l = W.cx(e) + (i % 2 ? 1 : -1) * sivu(e); return Math.hypot(x - l, d - e) < m; };
export function lyhdyt() { const L = []; for (let i = 0; i < LKM(); i++) { const d = 12 + i * VALI, s = i % 2 ? 1 : -1, x = W.cx(d) + s * sivu(d), k = luolassa(d) || W.haarassa(x, d) || varattu(x, d, -1) || W.railLane(x, d, .6) || W.lamps.some(l => Math.hypot(l.x - x, l.d - d) < 3) || W.offNear(x, d, 1); L.push(k ? null : { x, d, s, y: W.height(x, d) }); } return L; }
export function huippu({ group, mesh, mergeGeo, snowCap, upd, nightE, shade, q }) {
  { const a = U.uLyT.value.image.data; for (let i = 0; i < a.length; i += 4) a[i + 1] = -1e4; U.uLyT.value.needsUpdate = true; } if (!paalla() || q.bare) return; const P = new Placed(group, q.low), em = nightE + shade, by = {}, B = [];
  for (const k of KALLIO()) { const { x, d } = paikka(k), s = k[5], R = k[7] * .8, ys = [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([a, b]) => W.height(x + a, d + b)), y = Math.min(...ys) - k[6]; (by[k[0]] ||= []).push({ x, y, z: -d, ry: k[4], s });
    const c = Math.cos(k[4]), n = Math.sin(k[4]), L = k[0] === 'namaqualand_cliff_02' ? 9 * s : k[0] === 'mountainside' ? 4.4 * s : 1 * s, wd = k[0] === 'rock_face_02' ? .9 * s : 2.3 * s; B.push(berm(x, d, L, wd, k[4], .34 + .1 * s, false, -.9)); for (let a = -L; a <= L; a += 3) { const X = x + a * c, D = d + a * n; W.addObstacle({ x: X, d: D, y: W.height(X, D), r: wd + .4, h: 6 }); } }
  for (const n in by) P.add(n, by[n], { snow: 1, em, harmaa: 1, r: 3 });
  // lyhtypylväät: karkea tolppa, vinotuki ja oksantynkä, josta lyhty roikkuu
  const pol = [], cap = [], lyh = [], liek = [], hehku = []; lyhdyt().forEach((l, i) => { if (!l) return; const { x, d, s, y } = l, H = 4.1, t = (g, o) => { const p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k), b = p.getY(k), c = p.getZ(k), n = 1 + .22 * (noise(b * 2.1 + o, Math.atan2(c, a) * 1.2 + o) - .5); p.setXYZ(k, a * n, b, c * n); } g.computeVertexNormals(); return g; };
    const L = [t(new THREE.CylinderGeometry(.13, .18, H + .7, 14, 14).translate(0, (H + .7) / 2 - .7, 0), i), new THREE.CylinderGeometry(.06, .08, 1.15, 8, 1).rotateZ(Math.PI / 2 - .12).translate(-s * .47, H - .3, 0), new THREE.CylinderGeometry(.045, .055, .78, 7, 1).rotateZ(s * .8).translate(-s * .27, H - .65, 0)], M = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((noise(i, 3) - .5) * .12, (noise(i, 9) - .5) * .5, (noise(i, 5) - .5) * .12)).setPosition(x, y, -d); for (const g of L) pol.push(g.applyMatrix4(M));
    cap.push(new THREE.SphereGeometry(.23, 14, 8, 0, 6.2832, 0, Math.PI / 2).scale(1, 1.05, 1).translate(0, H - .01, 0).applyMatrix4(M)); cap.push(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, 0, Math.PI / 2).scale(.38, .08, .09).translate(-s * .5, H - .22, 0).applyMatrix4(M)); B.push(berm(x, d, .2, .2, 0, .4, true, -.05));
    const v = V(-s * .9, H - 1.13, 0).applyMatrix4(M); lyh.push({ x: v.x, y: v.y, z: v.z, ry: i * .7, s: 1.52 }); const f = V(0, .28, 0).add(v); liek.push(f); U.uLyT.value.image.data.set([f.x, f.y + .15, f.z, 1], i * 4); W.addObstacle({ x, d, y, r: .24, h: 4.1 }); });
  const M0 = mesh(mergeGeo(pol), std({ color: '#ffffff', roughness: .92 }, { key: 'lypol', ph: { t: 'kuori', k: 1, c: .7, n: 1, s: 1.4 }, fColor: 'diffuseColor.rgb *= vec3(.34, .25, .19) * (.7 + .6 * texture2D(uNoise, vec2((vWP.x + vWP.z) * 2., vWP.y * .4)).r);', fEmis: em })); M0.name = 'lyhtypylvaat'; mesh(mergeGeo(cap), snowCap); mesh(mergeGeo(B), snowCap, false);
  P.add('wooden_lantern_01', lyh, { snow: .8, em, r: 6, lasi: { 1: em + 'totalEmissiveRadiance += vec3(3.4, 1.35, .3) * (.3 + uLyK) * (.65 + .5 * texture2D(uNoise, vWP.xy * 3. + vWP.z).r);' } });
  // liekki ja sen hehku lasissa ja ilmassa
  const g = new THREE.LatheGeometry([[0, 0], [.02, .012], [.027, .035], [.022, .06], [.01, .088], [0, .11]].map(p => new THREE.Vector2(...p)), 10), fl = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.3), fog: false }), liek.length), D = new THREE.Object3D(); fl.frustumCulled = false; liek.forEach((v, i) => { D.position.copy(v); D.scale.setScalar(3.2); D.updateMatrix(); fl.setMatrixAt(i, D.matrix); }); group.add(fl);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(liek.flatMap(v => [v.x, v.y + .08, v.z]), 3)); const pm = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uLyK: U.uLyK, uSc: { value: 900 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'uniform float uSc, uTime; varying float a; void main(){ vec4 v = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_Position.z -= .0006 * gl_Position.w; gl_PointSize = min(uSc * 2.9 / -v.z, 520.); a = (1. + .08 * sin(uTime * 9. + position.x * 3.)) * smoothstep(.5, 3., -v.z) * smoothstep(260., 90., -v.z); }', fragmentShader: 'varying float a; uniform float uLyK; void main(){ float r = length(gl_PointCoord - .5) * 2.; float g = max(0., 1. - r); gl_FragColor = vec4(vec3(1., .5, .16) * (g * g * g * .34 + pow(g, 12.) * 1.6) * a * (.35 + .8 * uLyK), 1.); }' }), pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 5; group.add(pts);
  upd.push((t, dt, p) => { if (p) P.update(p); pm.uniforms.uSc.value = innerHeight * Math.min(devicePixelRatio, 2); });
}
