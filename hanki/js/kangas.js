// Vaatteet kangassimulaatiosta: neljä valmiiksi laskettua asentoa (seis, kädet ylhäällä, lasku, kyykky).
// Lahkeet, hihat ja miehusta vaihtavat laskoksiaan erikseen sen mukaan, miten raajat ovat koukussa.
import * as THREE from 'three';
import { clamp, smooth } from './util.js';
import { REST as R, mir } from './body.js';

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
  const g = new THREE.BufferGeometry(), nor = norm(pos, ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('ruu', new THREE.BufferAttribute(ruu, 3)); g.setAttribute('syv', new THREE.BufferAttribute(sy, 4, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); g.setIndex(ix);
  if (!H.k) { g.computeBoundingSphere(); return g; }     // varusteet: ei laskoksia, syv = [osan numero, hämy, 0, 0]
  // alueet: housuissa vasen ja oikea lahje, takissa miehusta ja hihat
  const top = name[0] === 't', reg = top ? 3 : 2, M = [...Array(reg)].map(() => new Float32Array(n)); for (let i = 0; i < n; i++) { const x = ruu[i * 3], ax = Math.abs(x); if (top) { const Y = ruu[i * 3 + 1] - 1.405, a = smooth(-.01, .11, (ax - .185) * .707 - Y * .707) * smooth(-.15, -.1, (ax - .185) * .707 + Y * .707); M[0][i] = 1 - a; M[x < 0 ? 1 : 2][i] = a; } else { const a = smooth(-.035, .035, x); M[0][i] = 1 - a; M[1][i] = a; } }
  const P = [], N = []; for (const d of D) { const q = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) q[i] = pos[i] + d[i]; const m = norm(q, ix); for (const w of M) { const a = new Float32Array(n * 3), c = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = w[i / 3 | 0]; a[i] = d[i] * k; c[i] = (m[i] - nor[i]) * k; } P.push(new THREE.BufferAttribute(a, 3)); N.push(new THREE.BufferAttribute(c, 3)); } }
  g.morphAttributes.position = P; g.morphAttributes.normal = N; g.morphTargetsRelative = true; g.userData.kangas = reg; g.computeBoundingSphere(); return g;
}
// --- painot luiden asennosta
// varjostin: laskosten pohjat tummuvat asennon mukaan (syv = syvyys neljässä asennossa)
export const syvKoodi = top => `vSy = 0.; if (dot(ruu, ruu) > .01) { vSy = syv.x;
#ifdef USE_MORPHTARGETS
  { vec3 dy = syv.yzw - syv.x; ${top ? `vec2 ha = vec2(abs(ruu.x) - .185, ruu.y - 1.405) * .707; float a = smoothstep(-.01, .11, ha.x - ha.y) * smoothstep(-.15, -.1, ha.x + ha.y); int k = ruu.x < 0. ? 1 : 2; for (int i = 0; i < 3; i++) vSy += dy[i] * mix(morphTargetInfluences[i * 3], morphTargetInfluences[i * 3 + k], a);` : 'float a = smoothstep(-.035, .035, ruu.x); for (int i = 0; i < 3; i++) vSy += dy[i] * mix(morphTargetInfluences[i * 2], morphTargetInfluences[i * 2 + 1], a);'} }
#endif
}`;
const V = (x, y, z) => new THREE.Vector3(x, y, z), dir = (a, b, s) => mir(b, s).sub(mir(a, s)).normalize();
const UA = [-1, 1].map(s => dir(R.sh, R.el, s)), TH = [-1, 1].map(s => dir(R.hip, R.kn, s)), SH = [-1, 1].map(s => dir(R.kn, R.an, s)), a = V(), b = V(), im = new THREE.Matrix4(), DOWN = V(0, -1, 0);
const n3 = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }, ang = (p, q) => Math.acos(clamp(p[0] * q[0] + p[1] * q[1] + p[2] * q[2], -1, 1)), A0 = n3(1, -1, 0);
// samat asennot kuin simulaatiossa (keho.py POSE): [olkavarsi, kyynärpään kulma, lonkan kulma]
const KEY = [[[.42, -.9, .05], [.62, -.72, -.3], .12], [[.93, .2, -.3], [.8, 0, -.6], .44], [[.47, -.82, -.12], [.15, -.45, -.88], .96], [[.42, -.72, -.55], [.55, -.7, -.42], 1.71]].map(([u, f, h]) => [n3(...u), ang(n3(...f), A0), h]), KNEE = [.15, .61, 1.08, 1.88];
const w4 = [0, 0, 0, 0], mix = f => { let t = 0; for (let k = 0; k < 4; k++) t += w4[k] = Math.exp(-f(k) * 5) + 1e-6; for (let k = 0; k < 4; k++) w4[k] /= t; return w4; };
export function taivuta(body) {
  const J = body.mesh.jacket, P = body.mesh.pants, B = body.bones, jk = J.geometry.userData.kangas, pk = P.geometry.userData.kangas; if (!jk && !pk) return;
  if (pk) for (let s = 0; s < 2; s++) { a.copy(TH[s]).transformDirection(B[9 + s].matrixWorld); b.copy(SH[s]).transformDirection(B[11 + s].matrixWorld); const k = Math.acos(clamp(a.dot(b), -1, 1)); for (let i = 1; i < 4; i++) { const l = clamp((k - KNEE[i - 1]) / (KNEE[i] - KNEE[i - 1])), r = i < 3 ? clamp((k - KNEE[i]) / (KNEE[i + 1] - KNEE[i])) : 0; P.morphTargetInfluences[(i - 1) * 2 + s] = l - r; } }
  if (jk) { im.copy(B[1].matrixWorld).invert(); let hip = 0, up = 0; const I = J.morphTargetInfluences;
    for (let s = 0; s < 2; s++) { const m = s ? 1 : -1; a.copy(UA[s]).transformDirection(B[3 + s].matrixWorld); b.copy(UA[s]).transformDirection(B[5 + s].matrixWorld); const el = Math.acos(clamp(a.dot(b), -1, 1)); a.transformDirection(im); up += a.y / 2; const ux = a.x * m, uy = a.y, uz = a.z; const w = mix(k => { const u = KEY[k][0], e = el - KEY[k][1]; return (ux - u[0]) ** 2 + (uy - u[1]) ** 2 + (uz - u[2]) ** 2 + e * e * .6; }); for (let i = 1; i < 4; i++) I[(i - 1) * 3 + 1 + s] = w[i];
      a.copy(TH[s]).transformDirection(B[9 + s].matrixWorld); b.copy(DOWN).transformDirection(B[0].matrixWorld); hip += Math.acos(clamp(a.dot(b), -1, 1)) / 2; }
    const w = mix(k => (hip - KEY[k][2]) ** 2 + (up - KEY[k][0][1]) ** 2 * 1.2); for (let i = 1; i < 4; i++) I[(i - 1) * 3] = w[i]; }
}
