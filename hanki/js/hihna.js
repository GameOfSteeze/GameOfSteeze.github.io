// Suksien kantohihnat: olkahihnat kulkevat takin pintaa pitkin, selässä pehmustettu levy ja kaksi remmiä suksien ympäri.
import * as THREE from 'three';
import { std } from './shared.js';
import { mergeGeo, cyl } from './props.js';
import { boneOrg } from './body.js';
import { valmis, lataa } from './kangas.js';
import { haeR } from './elava.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), BACK = .046, TILT = -.74;
export const SKI = { z: .212, y: -.33, x: .064, tilt: TILT, nk: .07 };      // suksien keskikohta rintakehän luusta
let M; const mats = () => M ||= { web: std({ color: '#17181b', roughness: .85 }, { key: 'hihna', vHead: 'varying vec2 vS;', vPos: 'vS = uv;', fHead: 'varying vec2 vS;', fColor: 'diffuseColor.rgb *= .78 + .3 * step(.5, fract(vS.x * 160.)) * step(.12, vS.y) * step(vS.y, .88) + .25 * smoothstep(.03, .0, abs(abs(vS.y - .5) - .4));' }), pad: std({ color: '#222428', roughness: .9 }, { key: 'pl' }), clip: std({ color: '#0c0d0e', roughness: .35 }, { key: 'pl' }) };
// takin pinta: pisin matka säteen suunnassa niistä pisteistä, jotka kuuluvat vartaloon
function skin(g) { const P = g.attributes.position, I = g.attributes.skinIndex, S = g.attributes.skinWeight, L = []; for (let i = 0; i < P.count; i++) { let w = 0; for (let k = 0; k < 4; k++) { const b = I.array[i * 4 + k]; if (b < 2) w += S.getComponent(i, k); } if (w > .55 && P.getY(i) > 1) L.push(P.getX(i), P.getY(i), P.getZ(i)); } return L; }
function hit(L, o, d) { let m = 0; for (let i = 0; i < L.length; i += 3) { const x = L[i] - o.x, y = L[i + 1] - o.y, z = L[i + 2] - o.z, t = x * d.x + y * d.y + z * d.z; if (t > m && x * x + y * y + z * z - t * t < 9e-4) m = t; } return m; }
function ribbon(pts, nor, w) { const n = pts.length, P = [], U = [], I = []; for (let i = 0; i < n; i++) { const t = pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), s = V().crossVectors(t, nor[i]).normalize().multiplyScalar(w / 2), N = nor[i]; for (const [a, h, u] of [[-1, 0, 0], [-1, .005, .06], [1, .005, .94], [1, 0, 1]]) { const p = pts[i].clone().addScaledVector(s, a).addScaledVector(N, h); P.push(p.x, p.y, p.z); U.push(i / n, u); } if (i) for (let k = 0; k < 3; k++) { const a = (i - 1) * 4 + k, b = i * 4 + k; I.push(a, a + 1, b, b, a + 1, b + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
function make(geo) {
  const m = mats(), g = new THREE.Group(), O = boneOrg(1), L = skin(geo), W = [], C = [], add = (q, x) => { const o = new THREE.Mesh(q, x); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (const s of [-1, 1]) { const D = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * (.12 + .80 * i / 16); D.push([V(s * (.13 + .006 * i / 16), 1.29, .0), V(0, Math.sin(a), Math.cos(a))]); }     // selästä olan yli rinnalle
    for (let i = 1; i <= 14; i++) { const u = i / 14, a = .82 + 1.75 * u; D.push([V(0, 1.225 - .085 * Math.sin(u * 2.2), 0), V(s * Math.sin(a), 0, -Math.cos(a))]); }     // rinnalta kainalon ali selkään
    let R = D.map(([o, d]) => hit(L, o, d)); R = R.map((r, i) => r || R[i - 1] || .14); for (let k = 0; k < 1; k++) R = R.map((r, i) => Math.max(r, ((R[i - 1] ?? r) + r + (R[i + 1] ?? r)) / 3)); const p = D.map(([o, d], i) => o.clone().addScaledVector(d, R[i] + (i < 6 ? .006 : i < 9 ? .002 : i < 23 ? -.008 : -.008 - .012 * (i - 22)))), c = new THREE.CatmullRomCurve3(p), Q = c.getSpacedPoints(70), T = Q.map((_, i) => c.getTangentAt(i / 70)), N = Q.map((q, i) => { let b = 0, h = 9; p.forEach((e, k) => { const l = e.distanceToSquared(q); if (l < h) { h = l; b = k; } }); const n = D[b][1].clone(); return n.addScaledVector(T[i], -n.dot(T[i])).normalize(); }); for (let k = 0; k < 4; k++) for (let i = 1; i < 70; i++) N[i].add(N[i - 1]).add(N[i + 1]).normalize(); W.push(ribbon(Q, N, .036)); const e = Q[34], b = new THREE.BoxGeometry(.044, .026, .010), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(T[34], N[34]).normalize(), T[34], N[34])); C.push(b.applyQuaternion(q).translate(e.x + N[34].x * .006, e.y + N[34].y * .006, e.z + N[34].z * .006)); }
  const zb = Math.max(.1, hit(L, V(0, 1.27, 0), V(0, 0, 1))), z = zb + BACK / 2; g.userData.z = zb + BACK - O.z; add(mergeGeo(W), m.web); add(mergeGeo(C), m.clip);
  const pad = new THREE.Shape(), w = .1, h = .17, r = .035; pad.moveTo(-w + r, -h); pad.lineTo(w - r, -h); pad.quadraticCurveTo(w, -h, w, -h + r); pad.lineTo(w, h - r); pad.quadraticCurveTo(w, h, w - r, h); pad.lineTo(-w + r, h); pad.quadraticCurveTo(-w, h, -w, h - r); pad.lineTo(-w, -h + r); pad.quadraticCurveTo(-w, -h, -w + r, -h); add(new THREE.ExtrudeGeometry(pad, { depth: BACK + .02, bevelSize: .008, bevelThickness: .008, bevelSegments: 3 }).translate(0, 1.27, zb - .03), m.pad);
  const B = [], K = []; for (const y of [1.155, 1.085]) { const X = .135, d = .031, f = zb + BACK - .004, l = [V(-X, 0, f), V(-X, 0, f + d), V(X, 0, f + d), V(X, 0, f)]; const P = [], N = []; for (let i = 0; i < 3; i++) for (let k = 0; k <= 8; k++) { P.push(l[i].clone().lerp(l[i + 1], k / 8)); N.push(i === 0 ? V(-1, 0, .3).normalize() : i === 1 ? V(0, 0, 1) : V(1, 0, .3).normalize()); } B.push(ribbon(P, N, .03).rotateZ(TILT).translate(-(y - 1.27) * TILT * 0, y, 0)); K.push(new THREE.BoxGeometry(.05, .036, .012).rotateZ(TILT).translate(.0, y, f + d + .005)); } add(mergeGeo(B), m.web); add(mergeGeo(K), m.clip);
  for (const o of g.children) o.geometry.translate(-O.x, -O.y, -O.z); g.matrixAutoUpdate = false; return g;
}
const C = new WeakMap();
// Oikea reppu: hihnat (vaate/r1.bin) on leikattu takin omasta pinnasta ja liikkuvat sen mukana, laukku (vaate/reppu.bin) lepää selkää vasten.
const PY = 1.088, SYV = .101; let LM;
const laukku = () => LM ||= std({ color: '#ffffff', roughness: .8 }, { key: 'rep', vHead: 'attribute vec4 syv; varying vec4 vOs; varying vec3 vR;', vPos: 'vR = position; vOs = syv;', fHead: 'varying vec4 vOs; varying vec3 vR;',
  fColor: `{ int k = int(vOs.x * 6.35 + .5); float n = texture2D(uNoise, vR.xy * 5. + vR.z).r, r = step(.92, fract(vR.x * 160.)) + step(.92, fract(vR.y * 160.)); vec3 c = k == 0 ? vec3(.034, .040, .050) : k == 1 ? vec3(.016, .017, .019) : k == 2 ? vec3(.30, .030, .030) : k == 3 ? vec3(.020, .021, .024) : vec3(.013);
    if (k == 0 || k == 2) c *= (.82 + .36 * n) * (1. + .16 * min(r, 1.)); if (k == 1) c *= .7 + .6 * step(.5, fract((vR.x + vR.y) * 190.)) * step(.5, fract((vR.x - vR.y) * 190.)) + .2; if (k == 3) c *= .75 + .5 * step(.5, fract((vR.x + vR.y + vR.z) * 330.)); diffuseColor.rgb = c * mix(.3, 1.05, smoothstep(.05, .95, vOs.y)); }`, fRough: 'if (int(vOs.x * 6.35 + .5) == 4) roughnessFactor = .36;' });
const S = new WeakMap(), pitka = L => { let a = 0, n = 0; for (const y of [1.0, 1.07, 1.14, 1.21]) for (const x of [-.06, .06]) { const h = hit(L, V(x, y, 0), V(0, 0, 1)); if (h) { a += h; n++; } } return n ? a / n : .13; };
function sidos(j) {   // laukku ja suksien kiristysremmit tälle takille
  let g = S.get(j); if (g) return g; const m = mats(), O = boneOrg(1), zb = Math.max(.1, pitka(skin(j))) - .004, B = [], K = [], X = .134; g = { z: zb + SYV - O.z, L: V(-O.x, PY - O.y, zb - O.z) };
  for (const y of [.062, -.016]) { const f = SYV - .004, d = .032, l = [V(-X + .008, 0, .035), V(-X, 0, f + d * .6), V(-X + .012, 0, f + d), V(X - .012, 0, f + d), V(X, 0, f + d * .6), V(X - .008, 0, .035)], P = [], N = [], nn = [V(-1, 0, 0), V(-1, 0, .5).normalize(), V(0, 0, 1), V(1, 0, .5).normalize(), V(1, 0, 0)]; for (let i = 0; i < 5; i++) for (let k = 0; k <= 6; k++) { P.push(l[i].clone().lerp(l[i + 1], k / 6)); N.push(nn[i]); } B.push(ribbon(P, N, .026).translate(0, y - .023, 0).rotateZ(TILT).translate(0, .023, 0)); K.push(new THREE.BoxGeometry(.044, .032, .010).translate(0, y - .023, f + d + .005).rotateZ(TILT).translate(0, .023, 0)); }
  g.B = mergeGeo(B); g.K = mergeGeo(K); S.set(j, g); return g;
}
// hihnat päälle tai pois; palauttaa suksien etäisyyden selästä
export function strap(body, on) {
  const h = body.mesh.valjas; if (!on) { if (h && body.elavana) { const n = body.mesh.jacket.geometry.userData.nimi; if (n && /^t\d/.test(n) && body.hihnaE !== n) { body.hihnaE = n; lataa('reppu').catch(() => 0); lataa('r' + n.slice(1)).then(g => haeR(n).then(D => { if (!g.attributes.eTri) for (const k in D.att) g.setAttribute(k, D.att[k]); })).catch(() => 0); } } if (body.hihna) body.hihna.visible = false; if (h) h.visible = false; return SKI.z; }
  const J = body.mesh.jacket, j = J.geometry, n = j.userData.nimi, r = h && n && /^t\d/.test(n) ? 'r' + n.slice(1) : null, G0 = r && valmis(r), R = r && valmis('reppu'), ela = body.elava?.jacket.uEl.value > .5; if (G0 && ela && !G0.attributes.eTri) haeR(n).then(D => { for (const k in D.att) G0.setAttribute(k, D.att[k]); }, () => 0); const G = G0 && (!ela || G0.attributes.eTri) ? G0 : null;      // reppu ja hihnat ilmestyvät yhtä aikaa
  if (r && !(G && R)) { lataa(r).catch(() => 0); lataa('reppu').catch(() => 0); }
  if (G && R) {
    if (h.geometry !== G) h.geometry = G; h.morphTargetInfluences = J.morphTargetInfluences; h.morphTargetDictionary = J.morphTargetDictionary; h.visible = true;
  } else if (h) h.visible = false;
  const uusi = r ? (G && R ? 1 : 0) : 2; if (!uusi) { if (body.hihna) body.hihna.visible = false; return SKI.z; }
  if (body.hihnaG !== j || body.hihnaU !== uusi) {
    body.hihna?.removeFromParent(); body.hihna = new THREE.Group(); body.hihna.matrixAutoUpdate = false;
    if (uusi === 1) { const s = sidos(j), m = mats(); body.hihna.userData.z = s.z; for (const [g, x] of [[R, laukku()], [s.B, m.web], [s.K, m.clip]]) { const o = new THREE.Mesh(g, x); o.position.copy(s.L); body.hihna.add(o); } }
    else { let g = C.get(j); if (!g) C.set(j, g = make(j)); body.hihna.userData.z = g.userData.z; for (const o of g.children) body.hihna.add(new THREE.Mesh(o.geometry, o.material)); }
    for (const o of body.hihna.children) o.castShadow = o.receiveShadow = true; body.group.add(body.hihna); body.hihnaG = j; body.hihnaU = uusi;
  }
  body.hihna.visible = true; body.hihna.matrix.copy(body.bones[1].matrixWorld); body.hihna.matrixWorldNeedsUpdate = true; return body.hihna.userData.z;
}
