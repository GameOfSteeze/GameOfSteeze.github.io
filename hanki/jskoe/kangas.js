// Vaatteet kangassimulaatiosta: neljä valmiiksi laskettua asentoa (seis, kädet ylhäällä, lasku, kyykky).
// Lahkeet, hihat ja miehusta vaihtavat laskoksiaan erikseen sen mukaan, miten raajat ovat koukussa.
import * as THREE from 'three';
import { clamp, smooth } from './util.js';
import { U } from './shared.js';
import { REST as R, mir, olka, lahje, levea, leuka } from './body.js';
import { elavoita } from './elava.js';

const memo = new Map(), done = new Map();
export const valmis = n => done.get(n);
export function lataa(n) {
  let p = memo.get(n); if (!p) { p = fetch(new URL(`../vaate/${n}.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error('vaate ' + r.status); return r.arrayBuffer(); }).then(b => { const g = rakenna(b, n); done.set(n, g); return g; }); p.catch(() => memo.delete(n)); memo.set(n, p); }
  return p;
}
const norm = (p, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.attributes.normal.array; };
function rakenna(b, name) {
  const hl = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), n = H.n; let o = 4 + hl;
  const vec = s => { const a = new Int16Array(b, o, n * 3), f = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) f[i] = a[i] * 2 / 32767 / s; o += n * 6; return f; };
  const ruu = vec(1), pos = vec(1), D = []; for (let k = 0; k < H.k; k++) D.push(vec(8));
  const si = new Uint8Array(b, o, n * 4); o += n * 4; const sw = new Uint8Array(b, o, n * 4); o += n * 4; const S4 = new Int8Array(b, o, n * 4), sy = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) sy[i * 4 + k] = S4[k * n + i]; o += n * 4; o += (4 - o % 4) % 4; const ix = new THREE.BufferAttribute(new Uint16Array(b, o, H.t * 3), 1);
  if (name === 'kommando' || name === 'tuubi') for (let i = 0; i < n * 3; i += 3) { const k = 1 - (.2 + .22 * smooth(.01, -.05, pos[i + 2])) * smooth(1.51, 1.455, pos[i + 1]); pos[i] *= k; pos[i + 2] = .01 + (pos[i + 2] - .01) * k;  { const x = pos[i], z = pos[i + 2] - .01, r = Math.hypot(x, z) || 1, u = .0075 * smooth(-.02, .03, z) * smooth(1.46, 1.49, pos[i + 1]) * smooth(1.74, 1.67, pos[i + 1]); pos[i] += x / r * u; pos[i + 2] += z / r * u; } }   // helma pysyy hupun ja kauluksen sisällä
  if (name === 'kommando' || name === 'tuubi' || name === 'korvat') for (let i = 0; i < n * 3; i += 3) { const [k, s] = leuka(pos[i + 1], pos[i + 2]); pos[i] *= k; pos[i + 2] += s; }
  levea(name, pos); if (name[0] === 'p' && name.length === 2) for (let i = 0; i < n * 3; i += 3) pos[i] += lahje(name, pos[i], pos[i + 1]);
  // hartiat alas: rintakehää seuraava osa kankaasta laskee samaan linjaan olkaluun kanssa
  const hu = /^[tr]\dh$/.test(name), hk = hu ? 2 : 3;   // t1h = takki, jossa huppu on samaa kangasta ja päässä: huppu seuraa päätä
  if (name !== 'huppu' && name !== 'reppu') for (let i = 0; i < n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] < hk) w += sw[i * 4 + k] / 255; if (w > 0) pos[i * 3 + 1] += w * olka(pos[i * 3], pos[i * 3 + 1]); }
  const g = new THREE.BufferGeometry(), nor = norm(pos, ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('ruu', new THREE.BufferAttribute(ruu, 3)); g.setAttribute('syv', new THREE.BufferAttribute(sy, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(ix); g.userData.nimi = name;
  if (!H.k) { g.computeBoundingSphere(); return g; }     // varusteet: ei laskoksia, syv = [osan numero, hämy, 0, 0]
  // alueet: housuissa vasen ja oikea lahje, takissa miehusta ja hihat
  const top = name[0] === 't' || name[0] === 'r', reg = top ? 3 : 2, M = [...Array(reg)].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) { const x = ruu[i * 3], ax = Math.abs(x); if (top) { const Y = ruu[i * 3 + 1] - 1.405, a = smooth(-.01, .11, (ax - .215) * .707 - Y * .707) * smooth(-.15, -.1, (ax - .215) * .707 + Y * .707); M[0][i] = 1 - a; M[x < 0 ? 1 : 2][i] = a; } else { const a = smooth(-.035, .035, x); M[0][i] = 1 - a; M[1][i] = a; } }
  // kohotetun käden asennossa hiha oli valunut 17 cm ranteesta kyynärpäähän: pidetään se hihan pituussuunnassa paikallaan, laskokset jäävät
  if (top) for (const d of D) for (let i = 0; i < n * 3; i += 3) { const m = ruu[i] < 0 ? -.7071 : .7071, w = smooth(.24, .36, Math.abs(ruu[i])), x = (d[i] * m - d[i + 1] * .7071) * .92 * w; if (x < 0) { d[i] -= x * m; d[i + 1] += x * .7071; } }
  // huppu pysyy muodossaan: vartalon laskokset eivät väännä sitä
  if (top) for (let i = 0; i < n; i++) { const k = 1 - (hu ? .85 * smooth(1.47, 1.55, ruu[i * 3 + 1]) : smooth(.2, .14, Math.abs(ruu[i * 3])) * smooth(1.36, 1.43, ruu[i * 3 + 1]) * smooth(-.02, .05, ruu[i * 3 + 2])); if (k < 1) for (const d of D) for (let j = 0; j < 3; j++) d[i * 3 + j] *= k; }
  const P = [], N = []; for (const d of D) { const q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) q[i] = pos[i] + d[i]; const m = norm(q, ix); for (const w of M) { const a = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = w[i / 3 | 0]; a[i] = d[i] * k; c[i] = (m[i] - nor[i]) * k; } P.push(new THREE.BufferAttribute(a, 3)); N.push(new THREE.BufferAttribute(c, 3)); } }
  g.morphAttributes.position = P; g.morphAttributes.normal = N; g.morphTargetsRelative = true; g.userData.kangas = reg; g.computeBoundingSphere(); return g;
}
// --- painot luiden asennosta
// varjostin: laskosten pohjat tummuvat asennon mukaan (syv = syvyys neljässä asennossa)
export const syvKoodi = top => `vSy = 0.; if (dot(ruu, ruu) > .01) { vSy = syv.x;
#ifdef USE_MORPHTARGETS
  { vec3 dy = syv.yzw - syv.x; ${top ? `vec2 ha = vec2(abs(ruu.x) - .215, ruu.y - 1.405) * .707; float a = smoothstep(-.01, .11, ha.x - ha.y) * smoothstep(-.15, -.1, ha.x + ha.y); int k = ruu.x < 0. ? 1 : 2; for (int i = 0; i < 3; i++) vSy += dy[i] * mix(morphTargetInfluences[i * 3], morphTargetInfluences[i * 3 + k], a);` : 'float a = smoothstep(-.035, .035, ruu.x); for (int i = 0; i < 3; i++) vSy += dy[i] * mix(morphTargetInfluences[i * 2], morphTargetInfluences[i * 2 + 1], a);'} }
#endif
}`;
// ilmavirta: kangas pullistuu suojan puolelle ja aaltoilee helmaa kohti; heilahdus tulee hidastuvuudesta ja iskuista
export const lepatus = top => `
#ifdef USE_SKINNING
if (dot(ruu, ruu) > .01 && uTu.w + dot(uHe, uHe) > .00001) { mat3 sM = mat3(skinMatrix); vec3 tw = uTu.xyz * sM, hw = uHe * sM; float lee = smoothstep(-.65, .7, dot(normal, tw));
  ${top ? 'float al = ((abs(ruu.x) - .215) - (ruu.y - 1.405)) * .707, ar = smoothstep(.02, .12, ((abs(ruu.x) - .215) - (ruu.y - 1.405)) * .707) * step(.2, abs(ruu.x) + .25 * (ruu.y - 1.)); float mh = smoothstep(1.24, 1.0, ruu.y) * (1. - ar), ms = ar * smoothstep(.06, .24, al) * smoothstep(.56, .46, al), m = max(mh, ms * .9), q = mix(ruu.y, -al, ar); vec3 ax = mix(vec3(0., 1., 0.), normalize(vec3(-sign(ruu.x), 1., 0.)), ar);' : 'float m = smoothstep(.86, .34, ruu.y), q = ruu.y; vec3 ax = vec3(0., 1., 0.);'}
  float pu = (ruu.x > 0. ? 1.9 : 0.) + ruu.x * 17. + ruu.z * 11., a1 = q * 30. + uTime * 31. + pu, a2 = q * 53. + uTime * 47. - pu * 1.7 + 2.1 * sin(uTime * 2.3), gu = .7 + .3 * sin(uTime * 3.1 + pu * .2), k = m * uTu.w * lee * gu;
  transformed += normal * (k * (.017 + .0165 * sin(a1) + .008 * sin(a2)) - m * uTu.w * .003 * (1. - lee) + m * m * max(0., dot(normal, hw)));
  vNormal = normalize(vNormal - normalize((viewMatrix * vec4(sM * ax, 0.)).xyz) * k * (.59 * cos(a1) + .48 * cos(a2)) * .85); }
#endif
`;
const V = (x, y, z) => new THREE.Vector3(x, y, z), dir = (a, b, s) => mir(b, s).sub(mir(a, s)).normalize();
const UA = [-1, 1].map(s => dir(R.sh, R.el, s)), TH = [-1, 1].map(s => dir(R.hip, R.kn, s)), SH = [-1, 1].map(s => dir(R.kn, R.an, s)), a = V(), b = V(), im = new THREE.Matrix4(), DOWN = V(0, -1, 0);
const n3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, ang = (p, q) => Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)), A0 = n3(1, -1, 0);
// samat asennot kuin simulaatiossa (keho.py POSE): [olkavarsi, kyynärpään kulma, lonkan kulma]
const KEY = [[[.42, -.9, .05], [.62, -.72, -.3], .12], [[.93, .2, -.3], [.8, 0, -.6], .44], [[.47, -.82, -.12], [.15, -.45, -.88], .96], [[.42, -.72, -.55], [.55, -.7, -.42], 1.71]].map(([u, f, h]) => [n3(...u), ang(n3(...f), A0), h]), KNEE = [.15, .61, 1.08, 1.88];
const w4 = [0, 0, 0, 0], mix = f => { let t = 0; for (let k = 0; k < 4; k++) t += w4[k] = Math.exp(-f(k) * 5) + 1e-6; for (let k = 0; k < 4; k++) w4[k] /= t; return w4; };
const p0 = new THREE.Vector3(), v0 = new THREE.Vector3();
// ilmavirta ja heilahdus luiden liikkeestä: sama kaikille hahmoille
function tuule(b) {
  const w = b.tuuli; if (!w) return; const t = U.uTime.value, h = b.vi ||= { t, p: new THREE.Vector3(), v: new THREE.Vector3(), x: new THREE.Vector3(), u: new THREE.Vector3(), n: 0 }, dt = t - h.t; if (dt <= 0 && h.n) return; h.t = t; p0.setFromMatrixPosition(b.bones[1].matrixWorld); v0.subVectors(p0, h.p).divideScalar(dt || 1); h.p.copy(p0);
  if (!h.n || dt > .12 || v0.lengthSq() > 5000) { h.n = 1; h.v.set(0, 0, 0); h.x.set(0, 0, 0); h.u.set(0, 0, 0); w.w = 0; b.heil.set(0, 0, 0); return; }
  const k = 1 - Math.exp(-14 * dt); p0.copy(h.v); h.v.lerp(v0, k); p0.sub(h.v).divideScalar(dt).clampLength(0, 45); if (h.n < 8) { h.n++; h.v.copy(v0); p0.set(0, 0, 0); }
  const N = Math.ceil(dt / .012), s = dt / N; for (let i = 0; i < N; i++) { h.u.addScaledVector(p0, .32 * s).addScaledVector(h.x, -230 * s).multiplyScalar(Math.max(0, 1 - 8 * s)); h.x.addScaledVector(h.u, s); }
  b.heil.copy(h.x).clampLength(0, .032); const sp = h.v.length(); w.set(-h.v.x / (sp || 1), -h.v.y / (sp || 1), -h.v.z / (sp || 1), smooth(3, 21, sp));
}
export function taivuta(body) {
  tuule(body);
  const J = body.mesh.jacket, P = body.mesh.pants, B = body.bones, jk = J.geometry.userData.kangas, pk = P.geometry.userData.kangas; if (!jk && !pk) { elavoita(body); return; }
  if (pk) for (let s = 0; s < 2; s++) { a.copy(TH[s]).transformDirection(B[9 + s].matrixWorld); b.copy(SH[s]).transformDirection(B[11 + s].matrixWorld); const k = Math.acos(clamp(a.dot(b), -1, 1)); for (let i = 1; i < 4; i++) { const l = clamp((k - KNEE[i - 1]) / (KNEE[i] - KNEE[i - 1])), r = i < 3 ? clamp((k - KNEE[i]) / (KNEE[i + 1] - KNEE[i])) : 0; P.morphTargetInfluences[(i - 1) * 2 + s] = l - r; } }
  if (jk) { im.copy(B[1].matrixWorld).invert(); let hip = 0, up = 0; const I = J.morphTargetInfluences;
    for (let s = 0; s < 2; s++) { const m = s ? 1 : -1; a.copy(UA[s]).transformDirection(B[3 + s].matrixWorld); b.copy(UA[s]).transformDirection(B[5 + s].matrixWorld); const el = Math.acos(clamp(a.dot(b), -1, 1)); a.transformDirection(im); up += a.y / 2; const ux = a.x * m, uy = a.y, uz = a.z; const w = mix(k => { const u = KEY[k][0], e = el - KEY[k][1]; return (ux - u[0]) ** 2 + (uy - u[1]) ** 2 + (uz - u[2]) ** 2 + e * e * .6; }); for (let i = 1; i < 4; i++) I[(i - 1) * 3 + 1 + s] = w[i];
      a.copy(TH[s]).transformDirection(B[9 + s].matrixWorld); b.copy(DOWN).transformDirection(B[0].matrixWorld); hip += Math.acos(clamp(a.dot(b), -1, 1)) / 2; }
    const w = mix(k => (hip - KEY[k][2]) ** 2 + (up - KEY[k][0][1]) ** 2 * 1.2); for (let i = 1; i < 4; i++) I[(i - 1) * 3] = w[i]; }
  elavoita(body);
}
