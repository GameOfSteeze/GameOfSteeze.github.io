// Elävä kangas: oman laskijan takki ja housut simuloidaan joka ruudulla (XPBD, noin 1500 pistettä vaatetta kohti).
// Harva verkko liikkuu ja törmää vartaloon, tiheä verkko (vaate/<n>.bin) seuraa sitä varjostimessa. Pienet laskokset tulevat valmiista asennoista.
import * as THREE from 'three';
import { clamp, smooth } from './util.js';
import { U } from './shared.js';
import { REST as R, boneOrg, olka, OLKA, lahje, levea } from './body.js';

const memo = new Map();
export const hae = n => { let p = memo.get(n); if (!p) { p = fetch(new URL(`../vaate/${n}.k.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error('kangas ' + r.status); return r.arrayBuffer(); }).then(b => pura(b, n)); p.catch(() => 0); memo.set(n, p); } return p; };
// repun hihnat (r1.k.bin): sama harva verkko kuin takissa t1, vain sidonta on oma
const memoR = new Map();
export const haeR = n => { let p = memoR.get(n); if (!p) { p = hae(n).then(D => fetch(new URL(`../vaate/r${n.slice(1)}.k.bin`, import.meta.url)).then(r => { if (!r.ok) throw new Error('hihnat ' + r.status); return r.arrayBuffer(); }).then(b => pura(b, n, D))); p.catch(() => 0); memoR.set(n, p); } return p; };
function pura(b, nimi, emo) {
  const hl = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))), o = 4 + hl, D = { n: H.n, t: H.t, c: H.c, h: H.h }, F = { pos: Float32Array, ruu: Float32Array, kl: Float32Array, md: Float32Array, pin: Float32Array, tri: Uint16Array, ka: Uint16Array, hbar: Int16Array, htri: Uint16Array, si: Uint8Array, sw: Uint8Array, kt: Uint8Array, d0: Int8Array, d1: Int8Array, d2: Int8Array, d3: Int8Array };
  for (const [k, a, n] of H.o) D[k] = new F[k](b, o + a, n);
  if (emo) D.ruu = emo.ruu;
  // varjostimen määreet
  // haaran kohdalla lahkeet haarautuvat: tiheä verkko seuraa siinä luita, ettei saumaan nouse piikkejä
  if (D.ruu[1] !== undefined && Math.max(...D.ruu.filter((_, i) => i % 3 === 1)) < 1.3) for (let i = 0; i < H.h; i++) { const a = D.htri[i * 3] * 3, b = D.htri[i * 3 + 1] * 3, c = D.htri[i * 3 + 2] * 3, u = D.hbar[i * 3] / 16383, w = D.hbar[i * 3 + 1] / 16383, v = 1 - u - w, X = Math.abs(D.ruu[a] * v + D.ruu[b] * u + D.ruu[c] * w), Y = D.ruu[a + 1] * v + D.ruu[b + 1] * u + D.ruu[c + 1] * w, k = .92 * smooth(.085, .035, X) * smooth(.56, .66, Y) * smooth(.88, .8, Y); D.hbar[i * 3 + 2] = Math.max(D.hbar[i * 3 + 2], k * 16383); }
  // huppu niskassa seuraa selkää luiden mukana: harva kangas litistyisi kumarassa repaleiksi
  else for (let i = 0; i < H.h; i++) { const a = D.htri[i * 3] * 3, b = D.htri[i * 3 + 1] * 3, c = D.htri[i * 3 + 2] * 3, u = D.hbar[i * 3] / 16383, w = D.hbar[i * 3 + 1] / 16383, v = 1 - u - w, X = Math.abs(D.ruu[a] * v + D.ruu[b] * u + D.ruu[c] * w), Y = D.ruu[a + 1] * v + D.ruu[b + 1] * u + D.ruu[c + 1] * w, Z = D.ruu[a + 2] * v + D.ruu[b + 2] * u + D.ruu[c + 2] * w, al = (X - .215) * .707 - (Y - 1.405) * .707, k = Math.max(/h$/.test(nimi) ? 0 : smooth(.2, .14, X) * smooth(1.33, 1.42, Y) * smooth(-.02, .05, Z), X > .24 ? .85 * smooth(.08, .2, al) * smooth(.42, .32, al) : 0); D.hbar[i * 3 + 2] = Math.max(D.hbar[i * 3 + 2], k * 16383); }
  if (!emo) { const P = D.pos = D.pos.slice(), P0 = D.pos.slice(); levea(nimi, P); if (nimi === 'p2' || nimi === 'p6') { const L = D.kl = D.kl.slice(), l = (Q, a, b) => Math.hypot(Q[a * 3] - Q[b * 3], Q[a * 3 + 1] - Q[b * 3 + 1], Q[a * 3 + 2] - Q[b * 3 + 2]); for (let i = 0; i < D.c; i++) { const a = D.ka[i * 2], b = D.ka[i * 2 + 1], o = l(P0, a, b); if (o > 1e-4) L[i] *= l(P, a, b) / o; } } for (let i = 0; i < H.n; i++) { let w = 0; for (let k = 0; k < 4; k++) if (D.si[i * 4 + k] < (/h$/.test(nimi) ? 2 : 3)) w += D.sw[i * 4 + k] / 255; if (w > 0) P[i * 3 + 1] += w * olka(P[i * 3], P[i * 3 + 1]); if (nimi[0] === 'p') P[i * 3] += lahje(nimi, P[i * 3], P[i * 3 + 1]); } }
  const tr = new Float32Array(H.h * 3); for (let i = 0; i < tr.length; i++) tr[i] = D.htri[i]; D.att = { eTri: new THREE.BufferAttribute(tr, 3), eBar: new THREE.BufferAttribute(D.hbar, 3) }; for (let k = 0; k < 4; k++) D.att['eD' + k] = new THREE.BufferAttribute(D['d' + k], 4, true); return D;
}
// --- varjostin
export const elHead = 'attribute vec3 eTri; attribute vec3 eBar; attribute vec4 eD0, eD1, eD2, eD3; uniform sampler2D uElT; uniform float uEl; uniform mat4 uElM; uniform vec4 uElW[3];\n';
export const elPos = (top, nor = true) => `if (uEl > .5) { ivec3 ti = ivec3(eTri + .5); vec2 br = eBar.xy / 16383.; float ek = eBar.z / 16383.; vec3 vanha = transformed; vec3 bb = vec3(1. - br.x - br.y, br.x, br.y);
  vec3 pa = texelFetch(uElT, ivec2(ti.x, 0), 0).xyz, pb = texelFetch(uElT, ivec2(ti.y, 0), 0).xyz, pc = texelFetch(uElT, ivec2(ti.z, 0), 0).xyz; vec3 en = normalize(bb.x * texelFetch(uElT, ivec2(ti.x, 1), 0).xyz + bb.y * texelFetch(uElT, ivec2(ti.y, 1), 0).xyz + bb.z * texelFetch(uElT, ivec2(ti.z, 1), 0).xyz);
  ${top ? 'vec2 eh = vec2(abs(ruu.x) - .215, ruu.y - 1.405) * .707; float ea = smoothstep(-.01, .11, eh.x - eh.y) * smoothstep(-.15, -.1, eh.x + eh.y); vec4 ew = mix(uElW[0], ruu.x < 0. ? uElW[1] : uElW[2], ea);' : 'vec4 ew = mix(uElW[0], uElW[1], smoothstep(-.035, .035, ruu.x));'}
  vec4 ed = eD0 * ew.x + eD1 * ew.y + eD2 * ew.z + eD3 * ew.w; vec3 e1 = pb - pa, et = normalize(e1 - en * dot(e1, en) + vec3(1e-6)), eb = cross(en, et);
  transformed = (uElM * vec4(bb.x * pa + bb.y * pb + bb.z * pc + en * ed.w * .1, 1.)).xyz; transformed = mix(transformed, vanha, ek); mvPosition = viewMatrix * vec4(transformed, 1.); gl_Position = projectionMatrix * mvPosition;
  ${nor ? 'vec3 eN = mat3(uElM) * (et * ed.x + eb * ed.y + en * ed.z); vNormal = normalize(mix(normalize((viewMatrix * vec4(eN, 0.)).xyz), normalize(vNormal), ek)); vWP = transformed; vWN = normalize((vec4(vNormal, 0.) * viewMatrix).xyz);' : ''} }\n`;
export const elUni = () => ({ uEl: { value: 0 }, uElT: { value: null }, uElM: { value: new THREE.Matrix4() }, uElW: { value: [new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(1, 0, 0, 0), new THREE.Vector4(1, 0, 0, 0)] } });
export function varjo(uni, top) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 ruu;\n' + elHead).replace('#include <project_vertex>', '#include <project_vertex>\n' + elPos(top, false)); }; m.customProgramCacheKey = () => 'elv' + top; return m;
}
// --- vartalon muodot lepoasennossa: [luu, a, b, säde a, säde b, syvyyskerroin z, painoraja]
const v3 = (x, y, z = 0) => [x, y, z], S2 = f => [-1, 1].flatMap(f), hp = s => v3(R.hip.x * s, R.hip.y, 0), kn = s => v3(R.kn.x * s, R.kn.y, R.kn.z), el = s => v3(R.el.x * s, R.el.y, R.el.z), wr = s => v3(R.wr.x * s, R.wr.y, R.wr.z);
const HOUSU = { p0: [.108, .098, .096, .004], p1: [.124, .12, .116, .012], p2: [.156, .156, .152, .032], p3: [.13, .132, .134, .016], p4: [.134, .132, .126, .016], p6: [.156, .156, .152, .032] };
function muodot(n) {
  if (n[0] === 'p') { const [a, b, c, u] = HOUSU[n]; return [[0, v3(0, .9, -.004), v3(0, 1.06, -.004), .15, .143, 1.38], ...S2(s => [[0, v3(.066 * s, .925, .045), v3(.07 * s, .86, .05), .09, .082, 1]]), ...S2(s => [[9 + (s > 0), [R.hip.x * s + u * .5 * s, .9, 0], [R.kn.x * s + u * s, R.kn.y, R.kn.z], Math.max(.09, a * .62), Math.max(.066, b * .6), 1.22]]), ...S2(s => [[11 + (s > 0), [R.kn.x * s + u * s, R.kn.y, R.kn.z], v3(.143 * s, .13, .01), Math.max(.066, b * .6), Math.max(.082, c * .7), 1.18]])]; }
  const w = { t0: .004, t1: .008, t2: .02, t3: .012, t4: .022, t6: .012, t7: .01 }[n.slice(0, 2)] || .008;
  return [[0, v3(0, .88, -.004), v3(0, 1.08, -.004), .165, .157, 1.3], ...S2(s => [[0, v3(.066 * s, .93, .05), v3(.07 * s, .86, .055), .1, .09, 1]]), [1, v3(0, 1.06, -.004), v3(0, 1.28, -.004), .148 + w, .17 + w, 1.34], ...S2(s => [[1, v3(.03 * s, 1.45, .016), v3(.19 * s, 1.392 - OLKA, .01), .056, .058, 1.05]]), ...S2(s => [[1, v3(.07 * s, 1.33, -.055), v3(.075 * s, 1.24, -.05), .075, .07, 1]]), ...S2(s => [[3 + (s > 0), v3(R.sh.x * s, R.sh.y, R.sh.z), el(s), .06, .05 + w * .5, 1]]), ...S2(s => [[5 + (s > 0), el(s), wr(s), .05 + w * .5, .042, 1]]), ...S2(s => [[9 + (s > 0), hp(s), kn(s), .115, .1, 1.15]])];
}
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), a3 = new THREE.Vector3(), one = new THREE.Vector3();
class Vaate {
  constructor(n, D, top, uni) {
    this.n = n; this.D = D; this.top = top; this.uni = uni; const N = D.n; this.x = new Float32Array(N * 3); this.p = new Float32Array(N * 3); this.v = new Float32Array(N * 3); this.tg = new Float32Array(N * 3); this.t0 = new Float32Array(N * 3); this.nor = new Float32Array(N * 3); this.w = new Float32Array(N); for (let i = 0; i < N; i++) this.w[i] = D.pin[i] > .99 ? 0 : 1;
    this.tex = new THREE.DataTexture(new Float32Array(N * 8), N, 2, THREE.RGBAFormat, THREE.FloatType); this.tex.minFilter = this.tex.magFilter = THREE.NearestFilter; this.root = top ? 1 : 0; this.bs = new Float32Array(N); for (let i = 0; i < N; i++) this.bs[i] = top ? .026 : .03 + .025 * smooth(.8, .4, D.ruu[i * 3 + 1]); this.B = new Float32Array(15 * 12); this.sh = muodot(n); this.fresh = 2; if (!top && !D.md2) { D.md2 = 1; for (let i = 0; i < N; i++) D.md[i] = Math.min(D.md[i], .145 - .095 * smooth(.5, .2, D.ruu[i * 3 + 1])); } if (top && !D.md2) { D.md2 = 1; for (let i = 0; i < N; i++) if (Math.abs(D.ruu[i * 3]) < .3 - .2 * smooth(1.2, 1.4, D.ruu[i * 3 + 1])) D.md[i] = Math.min(D.md[i], .075); for (let i = 0; i < N; i++) { const X = Math.abs(D.ruu[i * 3]), Y = D.ruu[i * 3 + 1], k = D.ruu[i * 3 + 2] > -.02 ? smooth(1.24, 1.34, Y) * smooth(.27, .19, X) : 0; D.md[i] *= 1 - .8 * k; } }  this.pq = new THREE.Quaternion(); this.pp = new THREE.Vector3(); this.pv = new THREE.Vector3(); this.g = new THREE.Vector3(); this.ac = new THREE.Vector3();
    // mitkä muodot voivat osua mihinkin pisteeseen: lepoasennon etäisyys ja oma puoli
    const L = [], O = [0]; for (let i = 0; i < N; i++) { const X = D.ruu[i * 3], Y = D.ruu[i * 3 + 1], Z = D.ruu[i * 3 + 2], arm = top && (Math.abs(X) - .215) - (Y - 1.405) > .12 && Math.abs(X) + Y > 1.44; this.sh.forEach((s, k) => { const b = s[0], sd = b > 2 ? (b % 2 ? -1 : 1) : 0; let ok; if (top) ok = b < 3 ? (!arm || Math.abs(X) < .36) && !(b === 0 && Y > 1.16) && !(b === 1 && Y < .9) : b < 7 ? X * sd > .12 && Y > .0 && (arm || Y > 1.25) : !arm && Y < 1.12 && X * sd > -.09; else ok = b === 0 ? Y > .72 : b < 11 ? Y > .3 && X * sd > (Y > .7 ? -.09 : 0) : Y < .66 && X * sd > 0; if (ok) L.push(k); }); O.push(L.length); } this.cl = Uint8Array.from(L); this.co = Uint32Array.from(O);
    this.S0 = new Float32Array(this.sh.length * 24); this.S1 = new Float32Array(this.sh.length * 24); this.cn = new Float32Array(this.sh.length * 24);
  }
  // luut juuren kehyksessä: 3x4-matriisit ilman lepoasennon siirtoa
  luut(body) {
    const Bn = body.bones, B = this.B; m1.copy(Bn[this.root].matrixWorld); this.M = m1.clone(); m1.invert(); for (let k = 0; k < 15; k++) { const o = boneOrg(k); m2.multiplyMatrices(m1, Bn[k].matrixWorld); const e = m2.elements, j = k * 12; for (let r = 0; r < 3; r++) { B[j + r * 4] = e[r]; B[j + r * 4 + 1] = e[4 + r]; B[j + r * 4 + 2] = e[8 + r]; B[j + r * 4 + 3] = e[12 + r] - e[r] * o.x - e[4 + r] * o.y - e[8 + r] * o.z; } }
    // tavoitepisteet: tavallinen luiden mukaan taivutus
    const D = this.D, tg = this.tg, P = D.pos; this.t0.set(tg); for (let i = 0, N = D.n; i < N; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let X = 0, Y = 0, Z = 0; for (let c = 0; c < 4; c++) { const w = D.sw[i * 4 + c] / 255; if (!w) continue; const j = D.si[i * 4 + c] * 12; X += w * (B[j] * x + B[j + 1] * y + B[j + 2] * z + B[j + 3]); Y += w * (B[j + 4] * x + B[j + 5] * y + B[j + 6] * z + B[j + 7]); Z += w * (B[j + 8] * x + B[j + 9] * y + B[j + 10] * z + B[j + 11]); } tg[i * 3] = X; tg[i * 3 + 1] = Y; tg[i * 3 + 2] = Z; }
    if (this.root === 0) this.lonkka();
    this.S0.set(this.S1); this.sh.forEach((s, k) => { const j = s[0] * 12, o = k * 24, T = this.S1; for (let c = 0; c < 2; c++) { const q = s[1 + c]; for (let r = 0; r < 3; r++) T[o + c * 3 + r] = B[j + r * 4] * q[0] + B[j + r * 4 + 1] * q[1] + B[j + r * 4 + 2] * q[2] + B[j + r * 4 + 3]; } for (let r = 0; r < 3; r++) T[o + 6 + r] = B[j + r * 4 + 2]; });
  }
  // syvässä koukussa luiden mukainen tavoite taittuu lonkassa korvakkeeksi: tasoitetaan se naapureiden mukaan
  lonkka() {
    const D = this.D, tg = this.tg, B = this.B, f = [smooth(.72, .15, B[9 * 12 + 5]), smooth(.72, .15, B[10 * 12 + 5])]; if (f[0] + f[1] < .02) { this.lm?.fill(1); return; } const N = D.n, lm = this.lm ||= new Float32Array(N).fill(1);
    const lp = this.lp ||= (() => { const I = []; for (let i = 0; i < N; i++) { const y = D.ruu[i * 3 + 1], k = smooth(.60, .74, y) * smooth(1.02, .93, y); if (k > .02 && this.w[i]) I.push([i, k, D.ruu[i * 3], []]); } const m = new Map(I.map(q => [q[0], q])); for (let c = 0; c < D.c; c++) if (D.kt[c] === 0) { const a = D.ka[c * 2], b = D.ka[c * 2 + 1]; m.get(a)?.[3].push(b); m.get(b)?.[3].push(a); } return I; })(), ap = this.ap ||= new Float32Array(N * 3); for (const [i, k, X] of lp) lm[i] = 1 - .8 * k * ((X > 0) === (boneOrg(9).x > 0) ? f[0] : f[1]);
    for (let r = 0; r < 6; r++) { for (const [i, k, X, L] of lp) { const g = Math.min(.85, k * ((X > 0) === (boneOrg(9).x > 0) ? f[0] : f[1])), n = L.length; let a = 0, b = 0, c = 0; for (const q of L) { a += tg[q * 3]; b += tg[q * 3 + 1]; c += tg[q * 3 + 2]; } const j = i * 3; if (!n || g < .01) { ap[j] = tg[j]; ap[j + 1] = tg[j + 1]; ap[j + 2] = tg[j + 2]; continue; } ap[j] = tg[j] + (a / n - tg[j]) * g; ap[j + 1] = tg[j + 1] + (b / n - tg[j + 1]) * g; ap[j + 2] = tg[j + 2] + (c / n - tg[j + 2]) * g; } for (const [i] of lp) { const j = i * 3; tg[j] = ap[j]; tg[j + 1] = ap[j + 1]; tg[j + 2] = ap[j + 2]; } }
  }
  // tavoiteverkon normaalit: kangas ei saa painua niitä vastaan kehon sisään
  suunnat() { const T = this.D.tri, x = this.tg, n = this.tn ||= new Float32Array(x.length); n.fill(0); for (let q = 0; q < T.length; q += 3) { const a = T[q] * 3, b = T[q + 1] * 3, c = T[q + 2] * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; n[a] += X; n[a + 1] += Y; n[a + 2] += Z; n[b] += X; n[b + 1] += Y; n[b + 2] += Z; n[c] += X; n[c + 1] += Y; n[c + 2] += Z; } for (let j = 0; j < n.length; j += 3) { const l = 1 / (Math.hypot(n[j], n[j + 1], n[j + 2]) || 1); n[j] *= l; n[j + 1] *= l; n[j + 2] *= l; } }
  nollaa() { this.x.set(this.tg); this.t0.set(this.tg); this.S0.set(this.S1); this.v.fill(0); this.pv.set(0, 0, 0); this.ac.set(0, 0, 0); }
  askel(body, dt, tuuli) {
    this.luut(body); this.suunnat(); const D = this.D, N = D.n, x = this.x, p = this.p, v = this.v, tg = this.tg, t0 = this.t0, w = this.w, e = this.M; q1.setFromRotationMatrix(e); a1.setFromMatrixPosition(e);
    const hyppy = a1.distanceTo(this.pp) > 2.5 + dt * 90; if (this.fresh > 0 || dt > .2 || hyppy) { this.nollaa(); this.fresh--; this.pp.copy(a1); this.pq.copy(q1); this.ulos(); if (this.fresh > 0) return; dt = 1 / 60; for (let k = 0; k < 14; k++) this.sim(dt, a2.set(0, 0, 0), a3.set(0, 0, 0), true, 0); this.ulos(); return; }
    // hitausvoimat juuren kehyksessä: osa kiihtyvyydestä ja pyörimisestä tuntuu kankaassa
    a2.copy(a1).sub(this.pp).divideScalar(dt); if (this.pv.lengthSq() === 0) this.pv.copy(a2); a3.copy(a2).sub(this.pv).divideScalar(dt).clampLength(0, 60); this.ac.lerp(a3, 1 - Math.exp(-30 * dt)); this.pv.copy(a2); this.pp.copy(a1);
    q2.copy(this.pq).invert().multiply(q1); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); a3.set(q2.x, q2.y, q2.z).multiplyScalar(2 / dt).clampLength(0, 9); this.pq.copy(q1); this.om = (this.om || new THREE.Vector3()).copy(a3);
    const inv = q2.copy(q1).invert(); a2.multiplyScalar(-1).clampLength(0, 26).applyQuaternion(inv); a3.copy(this.ac).multiplyScalar(-.55).add(one.set(0, -9.81, 0)).applyQuaternion(inv); this.sim(dt, a2, a3, false, tuuli); this.ulos();
  }
  sim(dt, wind, acc, still, tuuli) {
    const D = this.D, N = D.n, x = this.x, p = this.p, v = this.v, tg = this.tg, t0 = this.t0, w = this.w, nor = this.nor, ka = D.ka, kl = D.kl, kt = D.kt, md = D.md, pin = D.pin, C = D.c, tn = this.tn, bs = this.bs, n = clamp(Math.round(dt / .0034), 2, 7), h = dt / n, gx = still ? 0 : acc.x, gy = still ? -4 : acc.y, gz = still ? 0 : acc.z, om = this.om, lm = this.lm, S = this.sh.length, S0 = this.S0, S1 = this.S1, cn = this.cn, t = U.uTime.value, dmp = Math.exp(-(still ? 12 : 2.2) * h), ox = om ? om.x * .3 : 0, oy = om ? om.y * .3 : 0, oz = om ? om.z * .3 : 0;
    const wx = wind.x, wy = wind.y, wz = wind.z, ws = Math.hypot(wx, wy, wz), ad = still ? 0 : .11, KT = [.015, .55, 4.5];
    for (let s = 0; s < n; s++) {
      const u = (s + 1) / n, gust = 1 + .35 * Math.sin(t * 23 + s * .4) + .25 * Math.sin(t * 41 + 1.7);
      for (let i = 0, j = 0; i < N; i++, j += 3) { if (!w[i]) { p[j] = x[j]; p[j + 1] = x[j + 1]; p[j + 2] = x[j + 2]; continue; }
        let ax = gx, ay = gy, az = gz; const X = x[j], Y = x[j + 1], Z = x[j + 2];
        if (ad && ws > 1) { const rx = wx - v[j], ry = wy - v[j + 1], rz = wz - v[j + 2], nx = nor[j], ny = nor[j + 1], nz = nor[j + 2], d = rx * nx + ry * ny + rz * nz, fl = 1 + .55 * Math.sin(t * 37 + X * 31 + Y * 24 + Z * 19) * gust; let k = clamp(d * ws * ad * fl * (d < 0 ? .55 : 1), -70, 70); ax += nx * k; ay += ny * k; az += nz * k; }
        // pyöriminen: kangas jää jälkeen
        const ex = -(oy * Z - oz * Y), ey = -(oz * X - ox * Z), ez = -(ox * Y - oy * X);
        v[j] = (v[j] + ax * h) * dmp; v[j + 1] = (v[j + 1] + ay * h) * dmp; v[j + 2] = (v[j + 2] + az * h) * dmp; p[j] = X; p[j + 1] = Y; p[j + 2] = Z; x[j] = X + (v[j] + ex) * h; x[j + 1] = Y + (v[j + 1] + ey) * h; x[j + 2] = Z + (v[j + 2] + ez) * h; }
      for (let c = 0; c < C; c++) { const a = ka[c * 2], b = ka[c * 2 + 1], wa = w[a], wb = w[b], W = wa + wb; if (!W) continue; const A = a * 3, B = b * 3, dx = x[A] - x[B], dy = x[A + 1] - x[B + 1], dz = x[A + 2] - x[B + 2], L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (L < 1e-6) continue; const er = L - kl[c], T = kt[c]; if (T === 2 && er > 0) continue; const k = -er / ((W + (T === 0 && er < 0 ? .5 : KT[T])) * L); x[A] += dx * k * wa; x[A + 1] += dy * k * wa; x[A + 2] += dz * k * wa; x[B] -= dx * k * wb; x[B + 1] -= dy * k * wb; x[B + 2] -= dz * k * wb; }
      // kiinnitys ja enimmäisetäisyys
      for (let i = 0, j = 0; i < N; i++, j += 3) { const X = t0[j] + (tg[j] - t0[j]) * u, Y = t0[j + 1] + (tg[j + 1] - t0[j + 1]) * u, Z = t0[j + 2] + (tg[j + 2] - t0[j + 2]) * u; if (!w[i]) { x[j] = X; x[j + 1] = Y; x[j + 2] = Z; continue; } let dx = x[j] - X, dy = x[j + 1] - Y, dz = x[j + 2] - Z; const dn = dx * tn[j] + dy * tn[j + 1] + dz * tn[j + 2] + bs[i]; if (dn < 0) { dx -= tn[j] * dn; dy -= tn[j + 1] * dn; dz -= tn[j + 2] * dn; x[j] = X + dx; x[j + 1] = Y + dy; x[j + 2] = Z + dz; } const d = Math.sqrt(dx * dx + dy * dy + dz * dz), m = md[i] * (1 - pin[i]) * (lm ? lm[i] : 1) + .002; if (d > m) { const k = 1 - (m + (d - m) * .08) / d; x[j] -= dx * k; x[j + 1] -= dy * k; x[j + 2] -= dz * k; } }
      if (s & 1 || s === n - 1) { // törmäys vartaloon: kartio, jota litistetään syvyyssuunnassa
        for (let k = 0; k < S; k++) { const o = k * 24, z = this.sh[k][5]; for (let q = 0; q < 9; q++) cn[o + q] = S0[o + q] + (S1[o + q] - S0[o + q]) * u; const ex = cn[o + 3] - cn[o], ey = cn[o + 4] - cn[o + 1], ez = cn[o + 5] - cn[o + 2]; let zx = cn[o + 6], zy = cn[o + 7], zz = cn[o + 8]; const l = 1 / Math.hypot(zx, zy, zz); zx *= l; zy *= l; zz *= l; const ed = ex * zx + ey * zy + ez * zz, f = z - 1; cn[o + 6] = zx; cn[o + 7] = zy; cn[o + 8] = zz; cn[o + 9] = ex + zx * ed * f; cn[o + 10] = ey + zy * ed * f; cn[o + 11] = ez + zz * ed * f; cn[o + 12] = 1 / (cn[o + 9] ** 2 + cn[o + 10] ** 2 + cn[o + 11] ** 2); cn[o + 13] = f; cn[o + 14] = 1 / z - 1; cn[o + 15] = this.sh[k][3]; cn[o + 16] = this.sh[k][4]; }
        const co = this.co, cl = this.cl; for (let i = 0, j = 0; i < N; i++, j += 3) { if (!w[i]) continue; for (let q = co[i]; q < co[i + 1]; q++) { const o = cl[q] * 24; let dx = x[j] - cn[o], dy = x[j + 1] - cn[o + 1], dz = x[j + 2] - cn[o + 2]; const zx = cn[o + 6], zy = cn[o + 7], zz = cn[o + 8], g = (dx * zx + dy * zy + dz * zz) * cn[o + 13]; dx += zx * g; dy += zy * g; dz += zz * g; let a = (dx * cn[o + 9] + dy * cn[o + 10] + dz * cn[o + 11]) * cn[o + 12]; a = a < 0 ? 0 : a > 1 ? 1 : a; dx -= cn[o + 9] * a; dy -= cn[o + 10] * a; dz -= cn[o + 11] * a; const L2 = dx * dx + dy * dy + dz * dz, r = cn[o + 15] + (cn[o + 16] - cn[o + 15]) * a + .005; if (L2 >= r * r || L2 < 1e-8) continue; const L = Math.sqrt(L2), k = (r - L) / L; dx *= k; dy *= k; dz *= k; const b = (dx * zx + dy * zy + dz * zz) * cn[o + 14]; x[j] += dx + zx * b; x[j + 1] += dy + zy * b; x[j + 2] += dz + zz * b;
          // kitka
          const fr = .22; x[j] -= (x[j] - p[j]) * fr; x[j + 1] -= (x[j + 1] - p[j + 1]) * fr; x[j + 2] -= (x[j + 2] - p[j + 2]) * fr; } } }
      const ih = 1 / h; for (let j = 0; j < N * 3; j++) { let q = (x[j] - p[j]) * ih; v[j] = q > 7 ? 7 : q < -7 ? -7 : q; }
    }
  }
  ulos() {
    const D = this.D, N = D.n, x = this.x, n = this.nor, T = D.tri, d = this.tex.image.data; n.fill(0); for (let q = 0; q < T.length; q += 3) { const a = T[q] * 3, b = T[q + 1] * 3, c = T[q + 2] * 3, ux = x[b] - x[a], uy = x[b + 1] - x[a + 1], uz = x[b + 2] - x[a + 2], vx = x[c] - x[a], vy = x[c + 1] - x[a + 1], vz = x[c + 2] - x[a + 2], X = uy * vz - uz * vy, Y = uz * vx - ux * vz, Z = ux * vy - uy * vx; n[a] += X; n[a + 1] += Y; n[a + 2] += Z; n[b] += X; n[b + 1] += Y; n[b + 2] += Z; n[c] += X; n[c + 1] += Y; n[c + 2] += Z; }
    for (let i = 0, j = 0, k = 0; i < N; i++, j += 3, k += 4) { const l = 1 / (Math.hypot(n[j], n[j + 1], n[j + 2]) || 1); n[j] *= l; n[j + 1] *= l; n[j + 2] *= l; d[k] = x[j]; d[k + 1] = x[j + 1]; d[k + 2] = x[j + 2]; const o = k + N * 4; d[o] = n[j]; d[o + 1] = n[j + 1]; d[o + 2] = n[j + 2]; }
    this.tex.needsUpdate = true; this.uni.uElM.value.copy(this.M);
  }
}
// kutsutaan taivuta():n jälkeen; body.elava = { jacket: uniformit, pants: uniformit }
export function elavoita(body) {
  const E = body.elava; if (!E || body.elOhi) return; const t = U.uTime.value, dt = t - (body.elT ?? t - 1 / 60); body.elT = t; let any = 0; const p0 = performance.now();
  for (const kind of ['jacket', 'pants']) {
    const m = body.mesh[kind], g = m.geometry, n = g.userData.nimi, u = E[kind]; if (!n || n.startsWith('t7') || !body.elavana || !m.visible) { u.uEl.value = 0; continue; }
    let c = body['el_' + kind]; if (!c || c.n !== n) { u.uEl.value = 0; if (body['elH_' + kind] !== n) { body['elH_' + kind] = n; hae(n).then(D => { if (body['elH_' + kind] === n) { body['el_' + kind] = new Vaate(n, D, kind === 'jacket', u); u.uElT.value = body['el_' + kind].tex; } }, () => 0); } continue; }
    body['elH_' + kind] = n; if (g.attributes.position.count !== c.D.h) { u.uEl.value = 0; continue; } if (!g.attributes.eTri) for (const k in c.D.att) g.setAttribute(k, c.D.att[k]);
    // laskosten painot: samat kuin valmiilla asennoilla
    const I = m.morphTargetInfluences, W = u.uElW.value, r = g.userData.kangas; for (let k = 0; k < r; k++) { const a = I[k] || 0, b = I[r + k] || 0, d = I[r * 2 + k] || 0; W[k].set(Math.max(0, 1 - a - b - d), a, b, d); }
    if (dt > 0 || c.fresh > 0) c.askel(body, Math.min(Math.max(dt, .001), .5), 1); else u.uElM.value.copy(body.bones[c.root].matrixWorld); u.uEl.value = 1; any = 1;
  }
  // hidas prosessori: jos kangas vie liikaa aikaa pitkään, palataan valmiisiin laskoksiin
  if (any) { body.elMs = (body.elMs ?? 2) * .985 + (performance.now() - p0) * .015; if (body.elMs > 6.5 && !new URLSearchParams(globalThis.location?.search || '').has('dev')) { if ((body.elHid = (body.elHid || 0) + 1) > 240) { body.elavana = false; body.el0 = false; } } else body.elHid = 0; }
  if (any && body.tuuli) { body.tuuli.w = 0; body.heil.set(0, 0, 0); }
}
export const elNollaa = body => { for (const k of ['el_jacket', 'el_pants']) if (body[k]) body[k].fresh = 1; };
