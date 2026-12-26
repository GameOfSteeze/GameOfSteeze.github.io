// Kaulaketjut: lenkit asettuvat takin pinnalle. Muoto haetaan takin omasta muodosta säteitä pitkin, joten ketju ei uppoa kankaaseen.
import * as THREE from 'three';
import { std, canvasTex } from './shared.js';
import { mergeGeo, box } from './props.js';
import { LOGO } from './logo.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI;
const K = [{ r: .0058, t: .0017, y: 1.235 }, { r: .0085, t: .0026, y: 1.215 }, { r: .0075, t: .0023, y: 1.225 }, { r: .0135, t: .0048, y: 1.2 }, { r: .0115, t: .004, y: 1.195 }];
let MAT = null; const mats = () => MAT ||= { silver: std({ color: '#dfe5ea', metalness: 1, roughness: .2 }, { key: 'pl' }), gold: std({ color: '#f0b840', metalness: 1, roughness: .19, emissive: '#5a3500', emissiveIntensity: .25 }, { key: 'pl' }), ice: std({ color: '#eaf6ff', metalness: .55, roughness: .06, emissive: '#8fc4ff', emissiveIntensity: .22 }, { key: 'jewel', fEmis: '{ float s = fract(sin(dot(floor(vWP * 260.), vec3(12.9, 78.2, 37.7))) * 4375.5); float t = fract(s * 7. + dot(normalize(vWP - cameraPosition), vec3(3.1, 5.7, 4.3)) * 3.); totalEmissiveRadiance += vec3(.9, .96, 1.) * smoothstep(.93, 1., t) * 1.6; }' }) };
export function chainMesh(k, f, seg = 1) {
  const c = K[k], M = mats(), g = new THREE.Group(), pts = []; // f = takin muoto, null = suora riippuva ketju esittelyyn
  const th = c.t * 1.5 + .002, top = 1.478; for (let i = 0; i < 160; i++) { const a = i / 160 * 2 * PI, sg = Math.sin(a) < 0 ? -1 : 1, u = (i <= 80 ? i : 160 - i) / 80; let p;
    if (u < .62) { const k = u / .62; p = V(sg * .1 * Math.pow(k, .82), c.y + (top - c.y) * Math.pow(k, 1.12), -.36); if (f) { while (p.z < .02 && f(p.x, p.y, p.z) > th) p.z += .002; if (p.z >= .02) { p.z = -.02 + .03 * k; p.y = 1.62; while (p.y > 1.4 && f(p.x, p.y, p.z) > th) p.y -= .002; } } else p.z = -.06 * (1 - k); }
    else { const k = (u - .62) / .38, b = k * PI / 2, dx = sg * Math.cos(b), dz = Math.sin(b); p = V(dx * .1, 1.64, .005 + dz * .085); if (f) while (p.y > 1.42 && f(p.x, p.y, p.z) > th) p.y -= .002; else p.y = top + .02 * k; } pts.push(p); }
  // tasoitetaan taitteet
  for (let r = 0; r < 5; r++) { const q = pts.map(p => p.clone()); pts.forEach((p, i) => p.copy(q[i]).multiplyScalar(.5).addScaledVector(q[(i + 159) % 160], .25).addScaledVector(q[(i + 1) % 160], .25)); }
  const cu = new THREE.CatmullRomCurve3(pts, true), L = cu.getLength(), n = Math.round(L / (c.r * 1.72)), link = [], ring = new THREE.TorusGeometry(c.r, c.t, seg > 1 ? 10 : 6, seg > 1 ? 20 : 12).scale(1.28, 1, 1), up = V(), t = V(), nn = V(), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const u = i / n, p = cu.getPointAt(u); t.copy(cu.getTangentAt(u)); nn.set(p.x, 0, p.z).normalize(); nn.addScaledVector(t, -nn.dot(t)).normalize(); up.crossVectors(nn, t); m.makeBasis(t, up, nn).setPosition(p); link.push(ring.clone().rotateX(i % 2 ? .75 : -.75).applyMatrix4(m)); }
  const mt = k === 0 ? M.silver : k === 4 ? M.ice : M.gold, add = (o, x) => { const q = new THREE.Mesh(o, x); q.castShadow = true; g.add(q); return q; }; add(mergeGeo(link), mt);
  // riipus roikkuu alimmasta kohdasta
  const b = pts[0], pd = (geo, x) => add(geo.translate(b.x, b.y, b.z - .009), x); if (k === 2) { const h = .05, w = .098; pd(mergeGeo([box(w, h, .008, 0, -h / 2 - .012, 0), new THREE.TorusGeometry(.009, .0028, 8, 16).translate(0, -.006, 0)]), M.gold); const lo = LOGO().a; pd(new THREE.PlaneGeometry(w - .008, h - .008).rotateY(PI).translate(0, -h / 2 - .012, -.0052), std({ color: '#c80d15', roughness: .35 }, { key: 'pl' })); if (lo) pd(new THREE.PlaneGeometry(w - .016, (w - .016) / 4.34).rotateY(PI).translate(0, -h / 2 - .012, -.0058), std({ map: lo, transparent: true, roughness: .4 }, { key: 'lit' })); }
  if (k === 3) pd(mergeGeo([new THREE.CylinderGeometry(.036, .036, .009, 40).rotateX(PI / 2).translate(0, -.045, 0), new THREE.TorusGeometry(.036, .005, 10, 40).translate(0, -.045, 0), new THREE.TorusGeometry(.011, .004, 8, 16).translate(0, -.004, 0), box(.034, .007, .005, 0, -.045, -.006, 0), box(.007, .034, .005, 0, -.045, -.006)]), M.gold);
  if (k === 4) { const p = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI, bar = (l, w, x, r) => p.push(box(w, l, .008, 0, 0, 0).rotateZ(r).translate(x[0], x[1], 0).rotateZ(a)); bar(.05, .0085, [0, .026], 0); bar(.018, .006, [.0065, .037], -.8); bar(.018, .006, [-.0065, .037], .8); p.push(new THREE.OctahedronGeometry(.0068).translate(0, .053, 0).rotateZ(a)); } p.push(new THREE.OctahedronGeometry(.013)); pd(mergeGeo(p).translate(0, -.066, -.002), M.ice); }
  return g;
}
// keholle: seuraa rintakehän luuta (rintakehän lepopiste 0, 1.45, .01)
const CA = new Map(); export function wearChain(body, k, jk, f) {
  const key = k + ':' + jk; if (body.chainK === key) return; body.chainK = key; body.chain?.removeFromParent(); body.chain = null; if (!(k > 0) || !K[k - 1]) return; const src = CA.get(key) || CA.set(key, chainMesh(k - 1, f)).get(key), o = src.clone(); o.matrixAutoUpdate = false; const w = new THREE.Group(); w.matrixAutoUpdate = false; o.matrix.makeTranslation(0, -1.45, -.01); w.add(o); body.chain = w; body.group.add(w);
}
