// Laskijan malli: vartalo ja vaatteet muotoillaan etäisyyskentistä, verkotetaan ja sidotaan luihin.
import * as THREE from 'three';
import { clamp, lerp, smooth, noise, rng } from './util.js';
import { std, canvasTex, U, isBare } from './shared.js';
import { mergeGeo } from './props.js';
import { torsoF, shortsF, hoodF, packF, mittF } from './outfit.js';
import { shape, braids, BB as BRB, hairMat, WHO } from './figure.js';
import { ART2, needImg } from './skiart.js';
import { lataa, valmis, syvKoodi } from './kangas.js';

const S = (y, x = 0, z = 0) => new THREE.Vector3(x, y, z);
export const REST = { pelvis: S(.95), neck: S(1.45, 0, .01), head: S(1.6, 0, -.01), sh: S(1.405, .185, .01), el: S(1.207, .383, .01), wr: S(1.023, .567, .01), ht: S(.952, .638, .01), hip: S(.92, .095), kn: S(.49, .125, -.012), an: S(.1, .14, .012) };
export const mir = (v, s) => new THREE.Vector3(v.x * s, v.y, v.z);
export const LEN = { ua: REST.sh.distanceTo(REST.el), fa: REST.el.distanceTo(REST.wr), th: REST.hip.distanceTo(REST.kn), sh: REST.kn.distanceTo(REST.an) };
// luut: 0 lantio, 1 rinta, 2 pää, 3-4 olkavarret, 5-6 kyynärvarret, 7-8 kädet, 9-10 reidet, 11-12 sääret, 13-14 jalat (vasen, oikea)
const seg = [[S(.98), S(.9)], [S(1.12), S(1.42)], [S(1.52), S(1.72)]];
for (const [a, b] of [['sh', 'el'], ['el', 'wr'], ['wr', 'ht'], ['hip', 'kn'], ['kn', 'an']]) for (const s of [-1, 1]) seg.push([mir(REST[a], s), mir(REST[b], s)]);
for (const s of [-1, 1]) seg.push([mir(REST.an, s), new THREE.Vector3(.14 * s, .04, -.1)]);
export const NB = seg.length;

function segD(x, y, z, a, b) { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z; const t = clamp(((x - a.x) * bx + (y - a.y) * by + (z - a.z) * bz) / (bx * bx + by * by + bz * bz)); x -= a.x + bx * t; y -= a.y + by * t; z -= a.z + bz * t; return [Math.sqrt(x * x + y * y + z * z), t]; }
const cone = (x, y, z, a, b, ra, rb) => { const bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z; x -= a.x; y -= a.y; z -= a.z; let t = (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t; x -= bx * t; y -= by * t; z -= bz * t; return Math.sqrt(x * x + y * y + z * z) - ra - (rb - ra) * t; };
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const ell = (x, y, z, rx, ry, rz) => { x /= rx; y /= ry; z /= rz; const k = Math.sqrt(x * x + y * y + z * z); x /= rx; y /= ry; z /= rz; return k * (k - 1) / (Math.sqrt(x * x + y * y + z * z) || 1); };

// Surface nets
function mesh(fn, min, max, h, fast) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / h) + 1), [nx, ny, nz] = n, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i, pos = [], idx = [];
  if (fast) { const b = 4, r = h * b * .87 * 1.7 + .006; for (let k = 0; k < nz; k += b) for (let j = 0; j < ny; j += b) for (let i = 0; i < nx; i += b) { const c = fn(min[0] + (i + 1.5) * h, min[1] + (j + 1.5) * h, min[2] + (k + 1.5) * h), near = Math.abs(c) < r; for (let q = k; q < Math.min(nz, k + b); q++) for (let p = j; p < Math.min(ny, j + b); p++) for (let o = i; o < Math.min(nx, i + b); o++) F[at(o, p, q)] = near ? fn(min[0] + o * h, min[1] + p * h, min[2] + q * h) : c; } }
  else for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = fn(min[0] + i * h, min[1] + j * h, min[2] + k * h);
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o0 = at(i, j, k), sg = F[o0] < 0, sz = nx * ny; if (sg === F[o0 + 1] < 0 && sg === F[o0 + nx] < 0 && sg === F[o0 + nx + 1] < 0 && sg === F[o0 + sz] < 0 && sg === F[o0 + sz + 1] < 0 && sg === F[o0 + sz + nx] < 0 && sg === F[o0 + sz + nx + 1] < 0) continue;
    const c = []; let m = 0; for (let q = 0; q < 8; q++) { const v = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; c.push(v); if (v < 0) m++; }
    if (!m || m === 8) continue; let x = 0, y = 0, z = 0, w = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; w++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(min[0] + (i + x / w) * h, min[1] + (j + y / w) * h, min[2] + (k + z / w) * h);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  const N = pos.length / 3, nor = new Float32Array(N * 3), e = h * .6;
  if (fast) for (let i = 0; i < N; i++) { // normaali suoraan ruudukon arvoista: monta kertaa nopeampi
    const X = (pos[i * 3] - min[0]) / h, Y = (pos[i * 3 + 1] - min[1]) / h, Z = (pos[i * 3 + 2] - min[2]) / h, a = X | 0, b = Y | 0, c = Z | 0, u = X - a, v = Y - b, w = Z - c, q = at(a, b, c), A = F[q], B = F[q + 1], C = F[q + nx], D = F[q + nx + 1], s = nx * ny, P = F[q + s], Q = F[q + s + 1], R0 = F[q + s + nx], T = F[q + s + nx + 1];
    const gx = lerp(lerp(B - A, D - C, v), lerp(Q - P, T - R0, v), w), gy = lerp(lerp(C - A, D - B, u), lerp(R0 - P, T - Q, u), w), gz = lerp(lerp(P - A, Q - B, u), lerp(R0 - C, T - D, u), v), l = Math.hypot(gx, gy, gz) || 1; nor[i * 3] = gx / l; nor[i * 3 + 1] = gy / l; nor[i * 3 + 2] = gz / l;
  } else for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let a = fn(x + e, y, z) - fn(x - e, y, z), b = fn(x, y + e, z) - fn(x, y - e, z), c = fn(x, y, z + e) - fn(x, y, z - e); const l = Math.hypot(a, b, c) || 1; nor[i * 3] = a / l; nor[i * 3 + 1] = b / l; nor[i * 3 + 2] = c / l; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
export const surf = (f, a, b, h) => mesh(f, a, b, h, true);
export { segD, cone, smin, ell, crease };
export function skin(g, bones, pw = 5) {
  const p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const w = bones.map(b => { const right = b > 2 ? ((b - 3) % 2 ? 1 : -1) : 0; let d = segD(x, y, z, ...seg[b])[0]; if (right && x * right < -.03) d += .3; if (b > 8 && x * right < 0) d += .4 * smooth(.88, .76, y); if (b < 2) d *= .72; if (b > 8 && bones.length === 9) d = d * 1.3 + .03; return [b, 1 / Math.pow(d + .018, pw)]; }).sort((a, b) => b[1] - a[1]).slice(0, 4);
    // helma: molemmat reidet kantavat sitä tasaisesti, muuten pitkä takki venyy kärjeksi keskeltä
    if (bones.length === 9 && y < .95 && Math.abs(x) < .3) { const o = w.filter(q => q[0] < 3), t = o.reduce((s, q) => s + q[1], 0) || 1, k = smooth(.98, .79, y) * .8, r = smooth(-.13, .13, x), m = new Map(o.map(([b, v]) => [b, v / t * (1 - k)])); for (const [b, v] of [[9, k * (1 - r)], [10, k * r]]) m.set(b, (m.get(b) || 0) + v); w.splice(0, 9, ...[...m].sort((a, b) => b[1] - a[1]).slice(0, 4)); }
    const t = w.reduce((s, q) => s + q[1], 0); w.forEach(([b, v], k) => { si[i * 4 + k] = b; sw[i * 4 + k] = v / t; });
  }
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g;
}
const R = REST;
// Takit: 0 kuoritakki, 1 pitkä huppari, 2 untuvatakki. Housut: 0 kapea, 1 baggy, 2 superbaggy
// 6 pitkä huppari, 7 untuvaliivi hupparin päällä. Housut: 3 leveä suora, 4 cargo
const HEM = [.87, .865, .885, .8, .915, 0, .785, .89], PW = [[.088, .077, .086], [.102, .114, .126], [.12, .138, .148], [.118, .124, .146], [.118, .126, .148]];
const crease = v => .5 - Math.abs(Math.sin(v));      // terävä laskos: pyöreä harja, kapea pohja
export const jacketF = t => t === 5 ? torsoF : (x, y, z) => shell(x, y, z, t);
// 0 kuoritakki, 1 huppari, 2 untuva, 3 pitkä väljä kuori, 4 lyhyt untuva: [leveys, helman pussitus, hihan väljyys, laskosten syvyys]
const CUT = [[.004, .012, 0, 1], [.012, .014, .004, .75], [.02, .012, .01, 0], [.02, .012, .011, 1.15], [.026, .02, .014, .25], null, [.018, .022, .012, 1.05], [.022, .014, -.004, .6]];
function shell(x, y, z, t) {
  const ax = Math.abs(x), hem = HEM[t], [w, bl, sl, fo] = CUT[t], up = y - hem, zz = (z - .012 * smooth(1.15, .95, y)) * (1.3 - .06 * smooth(1.1, .92, y)), nz = noise(x * 5 + 7, z * 5 + y * 2), vest = t === 7, down = t === 2 || t === 4 || vest;
  // vartalo: suora, laatikkomainen takki. Hartia laskeutuu loivasti hihaksi, ei erillistä palloa
  let d = cone(x, y, zz, S(.74), S(1.06), .2, .192); d = smin(d, cone(x, y, zz, S(1.08), S(1.3), .188, .186), .08);
  d = smin(d, cone(ax, y, z * 1.12, S(1.44, .04, .014), S(1.388, .168, .012), .066, .068), .1);
  d = smin(d, ell(ax - .07, y - 1.25, z + .062, .1, .12, .07), .09);
  d -= w * smooth(.0, .09, up) * smooth(1.52, 1.36, y) + bl * smooth(.03, .075, up) * smooth(.22, .09, up);
  if (down) { const v = (y - 1.4) / (t === 4 ? .105 : .078); d -= .017 * (Math.pow(Math.abs(Math.sin(v * Math.PI)), .5) - .55) * smooth(.045, .06, up) * smooth(1.5, 1.43, y); }
  // vetolaskokset kainalosta, vyötärön poikki ja selässä
  if (fo) d += fo * (.011 * crease(y * 22 + ax * 9 * (z < 0 ? 1 : -.6) + 3 * nz) * smooth(1.2, 1.02, y) * smooth(.03, .08, up) + .01 * crease((y - ax * 1.15) * 21 + 2.4 * noise(x * 6 + 2, z * 7)) * smooth(.05, .13, ax) * smooth(1.1, 1.18, y) * smooth(1.42, 1.32, y));
  // hihat
  const along = (ax - .185) * .707 - (y - 1.405) * .707;
  let a = cone(ax, y, z, S(1.376, .186, .01), R.el, .07, .07); a = smin(a, cone(ax, y, z, R.el, R.wr, .071, .055), .05); a -= w * .55 + sl;
  if (down && !vest) a -= .013 * (Math.pow(Math.abs(Math.sin(along * Math.PI / (t === 4 ? .1 : .074))), .5) - .55) * smooth(.06, .12, along) * smooth(.46, .43, along);
  a += Math.max(fo, .3) * .013 * crease(along * 27 + z * 11 + 2.4 * noise(x * 9, z * 9 + y * 4)) * (smooth(.1, .22, along) * smooth(.36, .3, along) + smooth(.33, .4, along) * 1.1);
  a += (.01 + w * .3 + sl * .8) * smooth(.455, .475, along) - .004 * smooth(.474, .48, along); a = Math.max(a, along - .507); if (vest) { d = Math.max(d, ax - .222); d = Math.min(d, Math.max(a, -(ax - .16))); } else d = smin(d, a, .075);
  // hupun kasa selässä ja pystykaulus
  if (t !== 4) { let q = ell(x, y - 1.448, z - .105, .118, .072, .078); q = smin(q, ell(ax - .07, y - 1.47, z - .05, .05, .05, .06), .05); d = smin(d, Math.max(q, -ell(x, y - 1.51, z - .075, .078, .06, .052)), .035); }
  const col = cone(x, y, z, S(1.45, 0, .012), S(1.525, 0, -.002), .094, .083); d = smin(d, Math.max(col, y - 1.535), .035);
  d += .006 * noise(x * 7 + 3, y * 8 + z * 6) * (down ? .5 : 1) + .003 * noise(x * 19, y * 21 + z * 16) * fo;
  if (t === 1 || t === 6 || down) d += (.002 + w * .3 + bl * .3) * smooth(.05, .034, up) - .0016 * Math.sin(Math.atan2(x, z) * 58) * smooth(.045, .035, up); else d += .004 * smooth(.028, .022, up);
  return Math.max(d, -up);
}
const pantsF = f => f === 5 ? shortsF : (x, y, z) => {
  const ax = Math.abs(x), [a, b, c] = PW[f], W = f > 2, g = W ? 1.5 : f, bag = g * .5, out = f === 2 ? .016 : W ? .012 : 0;
  let d = cone(x, y, z * 1.32, S(1.02), S(.92), .13, .146 + .004 * f); d = smin(d, ell(ax - .07, y - .885, z - .046, .096, .1, .092 + bag * .012), .06);
  if (f) d = smin(d, cone(x, y, z * 1.1, S(.86), S(.86 - .06 * g), .1, .08), .07);
  const kx = ax - out * smooth(.9, .55, y) - .012 * smooth(.3, .1, y) * (f ? 1 : 0); let l = cone(kx, y, z, R.hip, R.kn, a, b); l = smin(l, cone(kx, y, z, R.kn, S(f === 2 ? .15 : W ? .146 : .12, .142, W ? -.004 : .012), b, c), .08);
  const h = noise(ax * 5 + 3, z * 5 + y * 3), h2 = noise(ax * 9, z * 9 + y * 2 + 5), l0 = l;
  // 2 = pallomainen lahje, joka kuroutuu kuminauhalla kengän päälle; 1 = suora leveä lahje
  if (f === 2) { l += (.052 * smooth(.15, .095, y) - .012 * smooth(.088, .07, y)); l -= .012 * smooth(.3, .18, y); l += .003 * Math.sin(Math.atan2(z - .012, ax - .14) * 26) * smooth(.17, .11, y); }
  if (W) { l += .012 * crease(y * 34 + 2.2 * h + z * 9) * smooth(.3, .2, y) * smooth(.05, .1, y) - .01 * smooth(.16, .07, y); if (f === 4) l = Math.min(l, Math.max(l - .017, Math.abs(y - .6) - .088, Math.abs(z - .005) - .074, .17 - ax), Math.max(l - .024, Math.abs(y - .668) - .024, Math.abs(z - .005) - .078, .17 - ax)); }
  const e = 1 + .35 * g; l += e * .011 * crease(y * 17 + z * 7 + ax * 6 + 3 * h) * smooth(.46, .26, y) * smooth(.06, .14, y);
  l += e * .01 * crease(y * 24 - z * 13 + 2.4 * h) * smooth(.17, .03, Math.abs(y - .52)) * smooth(-.09, .03, z);
  l += .012 * crease((y + ax * 1.1) * 19 + 2.6 * h2) * smooth(.66, .8, y) * smooth(.03, -.05, z) + .009 * noise(x * 7 + 2, y * 5 + z * 7) * e;
  l = lerp(l0, l, smooth(.01, .06, ax)); if (f) l = Math.max(l, .005 - ax);
  d = smin(d, l, .05); d -= .004 * smooth(.965, .972, y); return Math.max(d, .066 - y - (f === 2 ? .012 : g * .018), y - 1.0);
};
// Laskumono: kuori, varsi, solki joka kohdassa, varren remmi ja pohja
export const SOL = [.105, .155, .215, .262];
function bootsF(x, y, z) {
  const ax = Math.abs(x) - .14; let d = cone(ax, y, z, S(.3, 0, -.012), S(.13, 0, .022), .05, .053); d = smin(d, ell(ax, y - .088, z + .03, .053, .056, .135), .035); d = smin(d, ell(ax, y - .075, z + .11, .05, .04, .06), .02);
  const sole = Math.hypot(Math.max(Math.abs(ax) - .034, 0), Math.max(Math.abs(y - .028) - .014, 0), Math.max(Math.abs(z + .035) - .145, 0)) - .012; d = Math.min(d, sole); d = Math.max(d, y - .325 + z * .25); d += .003 * Math.exp(-Math.pow((y - .175 - z * .2) / .006, 2));
  for (const yy of SOL) { const s = yy < .13 ? .35 : .25, yb = Math.abs(y - yy - (z + .04) * s); d = Math.min(d, Math.max(yb - .0055, Math.abs(z + (yy < .13 ? .07 : .035)) - .024, ax > 0 ? ax - .0555 : -ax - .052, .02 - Math.abs(ax))); }
  return d;
}
function gloveF(x, y, z) {
  const ax = Math.abs(x), px = ax - R.wr.x, py = y - R.wr.y, u = (px - py) * .707, v = (px + py) * .707, w = z - .01; // u = kyynärvarren suunta, v = ulospäin
  const P = (a, b, c) => new THREE.Vector3(a, b, c);
  let d = cone(u, v, w, P(-.055, 0, 0), P(.012, 0, 0), .037, .036);                                   // varsi
  d = smin(d, Math.hypot(Math.max(Math.abs(u - .05) - .026, 0), Math.max(Math.abs(v - .006) - .006, 0), Math.max(Math.abs(w) - .024, 0)) - .017, .022);   // kämmen
  for (let i = 0; i < 4; i++) { const f = (i - 1.5) * .0205, r = i === 3 ? .0105 : .012; let q = cone(u, v, w, P(.078, .008, f), P(.112, -.004, f), r + .001, r); q = Math.min(q, cone(u, v, w, P(.112, -.004, f), P(.112, -.034, f), r, r)); q = Math.min(q, cone(u, v, w, P(.112, -.034, f), P(.08, -.047, f), r, r - .0015)); d = smin(d, q, .007); }   // sormet sauvan ympäri
  return smin(d, Math.min(cone(u, v, w, P(.032, -.006, -.034), P(.066, -.03, -.046), .0155, .0135), cone(u, v, w, P(.066, -.03, -.046), P(.096, -.05, -.03), .0135, .0115)), .01);
}
const HC = 1.655;
function faceF(x, y, z) { let d = ell(x, y - 1.628, z + .008, .076, .108, .094); d = smin(d, cone(x, y, z, S(1.45, 0, .015), S(1.56, 0, .01), .056, .054), .04); d = smin(d, cone(x, y, z, S(1.632, 0, -.098), S(1.612, 0, -.104), .008, .011), .018); return d; }
function buffF(x, y, z) { let d = ell(x, y - 1.592, z + .012, .083, .09, .106); d = smin(d, cone(x, y, z, S(1.46, 0, .012), S(1.54, 0, .005), .073, .066), .04); d += .0035 * Math.sin(y * 170 + 4 * noise(x * 20, z * 20)); return Math.max(d, y - 1.622 - smooth(-.02, .05, z) * .05); }
// Skeittityylinen kovakuorikypärä: pyöreä kupu, lyhyt otsalista, pienet ilma-aukot ja erilliset korvapehmusteet
const HR = [.119, .122, .141];
const VENT = [[-.034, -.082], [.034, -.082], [-.062, -.03], [.062, -.03], [0, -.05], [-.036, .075], [.036, .075], [0, .098]];
const rimY = z => 1.7 - .034 * smooth(-.05, .02, z) - .032 * smooth(.02, .11, z);
function helmetF(x, y, z) {
  let d = ell(x, y - HC - .02, z - .008, ...HR); const rim = rimY(z);
  d = smin(d, Math.max(ell(x, y - HC - .02, z - .008, HR[0] + .0045, HR[1] + .0045, HR[2] + .0045), Math.abs(y - rim - .005) - .006), .006); d = Math.max(d, rim - y);
  for (const [vx, vz] of VENT) if (y > 1.7) { const q = Math.hypot(Math.max(Math.abs(x - vx) - .013, 0), z - vz) - .0055; d = Math.max(d, -Math.max(q, 1.7 - y)); }
  return d;
}
function earsF(x, y, z) { const ax = Math.abs(x); let d = Math.hypot((ax - .098) * 1.5, (y - 1.645) * .82, (z - .022) * .95) - .05; d = Math.max(d, .078 - ax); const band = Math.max(ell(x, y - HC - .02, z - .006, .1165, .119, .138), Math.abs(y - 1.662) - .05, -(z + .03)); return Math.min(d, band); }
function beanieF(x, y, z) { let d = ell(x, y - HC - .03, z - .006, .1, .118, .119); const r = Math.sin(Math.atan2(x, z) * 34) * .0016; d += r; const cuff = Math.max(ell(x, y - HC - .03, z - .006, .108, .126, .127) + r, Math.abs(y - 1.697 + z * .45) - .034); d = Math.min(Math.max(d, 1.7 - z * .45 - y), cuff); return d; }
function bucketF(x, y, z) { const q = y - 1.712 + z * .08, rr = Math.hypot(x, z * .93 - .006), cr = Math.max(ell(x, y - HC - .045, z - .006, .117, .125, .126), -q, q - .108), br = Math.max(Math.abs(rr - .126 - (.016 - q) * .5) - .0055, Math.abs(q + .02) - .036); return smin(cr, br, .03) + .0005 * Math.sin(q * 520) * (q < .03 ? 1 : 0) + .002 * noise(x * 12, z * 12); }
function balaF(x, y, z) { let d = ell(x, y - 1.645, z - .002, .097, .135, .116); d = smin(d, cone(x, y, z, S(1.45, 0, .012), S(1.56, 0, .008), .078, .07), .05); return d + .0022 * Math.sin(y * 150 + 3 * noise(x * 20, z * 20)); }
// Lasit: kehyksetön iso linssi, joka kaartuu kasvojen ympäri, ohut kehys takana ja leveä kuminauha
const GY = 1.652, gog = (x, y, z, r, h) => { const d = Math.hypot(x, (z - .012) * .86) - r + .055 * Math.pow(Math.abs(y - GY) / .06, 2) * .16, ax = Math.abs(x), nose = .021 * smooth(.034, .006, ax) * (y < GY ? 1 : 0); return Math.max(d, Math.abs(y - GY + (nose ? -nose * .5 : 0)) - h + nose * .5 + .013 * smooth(.055, .1, ax)); };
function goggleF(x, y, z) { return Math.max(gog(x, y, z, .112, .049), z + .026, -(Math.hypot(x, (z - .012) * .86) - .088)) - .003; }
function lensF(x, y, z) { return Math.max(gog(x, y, z, .1175, .044), z + .036, -(Math.hypot(x, (z - .012) * .86) - .1)) - .0025; }
function strapF(x, y, z) { return Math.max(ell(x, y - HC - .02, z - .008, HR[0] + .006, HR[1] + .006, HR[2] + .006), Math.abs(y - 1.68 - z * .1) - .021, -z - .03); }
function strap2F(x, y, z) { return Math.max(ell(x, y - HC - .03, z - .006, .1125, .1305, .1315), Math.abs(y - 1.664 + z * .12) - .02, -z - .03); }

export const SKN = `uniform vec3 uSkin; vec3 skn(vec2 p){ float n = texture2D(uNoise, p * 1.1).r, m = texture2D(uNoise, p * 7.).g; vec3 c = uSkin * (.88 + .2 * n + .1 * m); return mix(c, c * vec3(1.06, .82, .78), smoothstep(.5, .7, n) * .5); }`;
export const pat = `uniform float uKg; uniform vec3 cA, cB, cC; uniform float uPat, uLg; float gS = 0.; uniform sampler2D uLogo; varying vec3 vR;
float hsh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
vec2 ln2(vec2 d){ return smoothstep(.022, .008, abs(d)); }
float ln(float d, float w){ return smoothstep(w + .0018, w, abs(d)); }
float crs(){ vec2 q = vec2(vR.x * 1.1 + vR.z * 1.7, vR.y * 1.9 + abs(vR.x) * .5) * 1.15; return smoothstep(.05, .0, abs(texture2D(uNoise, q).r - .5)); }
// vetoketju, taskut ja hupparin etutasku uusiin takkeihin
void zp(inout vec3 c, vec3 b){ float X = abs(vR.x), fr = step(vR.z, 0.); if (uLg < -.5 || X > .3) return; float d = X - .088 - (vR.y - 1.15) * .14, v = step(abs(vR.y - 1.13), .085); c = mix(c, b, max(step(X, .0045), step(abs(d), .003) * v) * fr); gS += (ln(X - .017, .001) + ln(d - .011, .001) * v) * fr; }
void kp(inout vec3 c){ float X = abs(vR.x), fr = step(vR.z, 0.), y = vR.y, w = .145 - .42 * max(0., y - .955); if (uLg < -.5) return; float e = max(max(X - w, y - 1.055), .895 - y), s = ln(e, .0014) * fr; c *= 1. - .45 * s; gS += s; float t = ln(X - .034 - .01 * sin(y * 30.), .0028) * step(1.24, y) * step(y, 1.42) * fr; c = mix(c, c * 1.5 + .12, t * (1. - uKg)); }
vec3 cloth(vec3 a, vec3 b, float side){ vec3 c = a; float X = abs(vR.x), al = (X - .185) * .707 - (vR.y - 1.405) * .707; vec2 cq0 = vec2(vR.x + vR.z * .8, vR.y);
  if (uPat > 21.5) { float s = max(step(.2235, X), step(1.395, vR.y) * step(.035, vR.z)); c = mix(a, b, s); c = mix(c, cC, step(X, .0045) * step(vR.z, 0.) * step(vR.y, 1.5)); }
  else if (uPat > 20.5) { float n = texture2D(uNoise, cq0 * 9.).g, m = texture2D(uNoise, cq0 * 23.).r; c = a * (.72 + .3 * n + .3 * m); gS += (n + m) * 1.6; float P = max(abs(vR.x - .085) - .05, abs(vR.y - 1.25) - .052); if (vR.z < 0.) { c = mix(c, b, step(P, 0.)); gS += ln(P, .0015); c = mix(c, b, step(X, .013) * step(1.2, vR.y)); c = mix(c, cC, step(X, .004) * step(1.2, vR.y)); } }
  else if (uPat > 19.5) { vec2 q = vec2(vR.x + vR.z * .55, vR.y) * 6.2, f = fract(q), g = abs(f - .5); vec2 w = smoothstep(.2, .23, g), t = ln2(g - .09) + ln2(g - .34) * .6; float tw = .5 + .5 * sin((q.x + q.y) * 210.); c = mix(mix(a, b, .62), a, (w.x + w.y) * .5); c = mix(c, cC, clamp(t.x + t.y, 0., 1.) * .55); c *= .94 + .1 * tw; float z = step(X, .015) * step(vR.z, 0.); c *= 1. - .25 * ln(X - .015, .0014) * step(vR.z, 0.); gS += ln(X - .015, .001) * step(vR.z, 0.); c = mix(c, cC * .6, step(length(vec2(X, fract(vR.y * 11.) / 11. - .045)), .0055) * step(vR.z, 0.)); }
  else if (uPat > 18.5) kp(c);
  else if (uPat > 17.5) { float s = (step(abs(al - .235), .016) + step(abs(al - .285), .016)) * step(.25, X); if (uLg < -.5) s = step(abs(vR.z), .02) * step(.14, X); c = mix(a, b, s); if (uLg > -.5) { c = mix(c, cC, step(1.44, vR.y)); c = mix(c, b, step(abs(vR.y - .885), .008) + step(abs(vR.y - .915), .008)); float sd = step(.135, X) * step(abs(vR.z + .01), .05) * step(vR.y, 1.24) * step(al, .12); c = mix(c, cC, sd); gS += ln(vR.y - 1.44, .001); } }
  else if (uPat > 16.5) { float n = texture2D(uNoise, cq0 * .6).r, m = texture2D(uNoise, cq0 * 9.).g, k = smoothstep(.25, .8, n) * .4 + (m - .5) * .3 + .08; if (uLg < -.5) { k += .5 * exp(-pow((X - .115) / .05, 2.) - pow((vR.y - .6) / .16, 2.)) * step(vR.z, 0.) - .1; float se = ln(abs(vR.z + .005) - .012, .001) * step(.15, X); c = mix(a, b, clamp(k, 0., 1.)); c = mix(c, cC, se); gS += se; } else { k += .35 * smoothstep(.02, .0, abs(al - .02)); c = mix(a, b, clamp(k, 0., 1.)); kp(c); } }
  else if (uPat > 15.5) { float ed = vR.y - 1.215 - X * .06; c = mix(a, b, step(0., ed)); gS += ln(ed, .001); c *= 1. - .4 * ln(ed, .0012); zp(c, cC); }
  else if (uPat > 14.5) { vec2 w = (texture2D(uNoise, cq0 * 1.1).rg - .5) * .1, q = cq0 * vec2(1.3, .85) + w; float n = texture2D(uNoise, q * .42).r, m = texture2D(uNoise, q * .55 + .37).r, k = texture2D(uNoise, q * .8 + .71).r; c = mix(a, b, smoothstep(.505, .515, n)); c = mix(c, cC, smoothstep(.545, .555, m)); c = mix(c, cC * .28, smoothstep(.6, .61, k)); zp(c, cC * .25); }
  else if (uPat > 13.5) { c = mix(a, b, step(abs(vR.z + .01), .013) * step(.12, X)); c = mix(c, a, step(abs(vR.z + .01), .004)); }
  else if (uPat > 12.5) { float z = step(X, .0045) * step(vR.z, 0.); c = mix(a, b, z); gS += ln(X - .02, .001) * step(vR.z, 0.); }
  else if (uPat > 11.5) { vec2 q = vec2(vR.y < .84 ? atan(vR.z, X - .11) * .115 + step(0., vR.x) * 1.7 : atan(vR.x, -vR.z) * .15, vR.y) * 9., id = floor(q); vec2 f = fract(q) - .5 + (vec2(hsh(id), hsh(id + 7.)) - .5) * .3; float an = atan(f.y, f.x) + hsh(id + 3.) * 6., r = length(f), pt = .3 + .1 * cos(an * 5.); c = mix(a, hsh(id + 11.) > .5 ? b : cC, smoothstep(pt, pt - .03, r)); c = mix(c, vec3(.95, .72, .1), smoothstep(.09, .07, r)); c = mix(c, a * 1.9, smoothstep(.02, .0, abs(f.x * .5 + f.y) - .012) * step(pt + .02, r) * step(r, .44)); }
  else if (uPat > 10.5) { float fr = step(vR.z, 0.); if (vR.y > .8 && X < .3) { float d = X - .088 - (vR.y - 1.15) * .14, v = step(abs(vR.y - 1.13), .1); c = mix(a, b, max(step(X, .0045), step(abs(d), .0035) * v) * fr); gS += (ln(X - .017, .001) + ln(d - .011, .001) * v) * fr; } if (vR.y < 1. && X < .3 && uLg < -.5) { float d = vR.z + .004; c = mix(a, b, step(abs(d), .0028) * step(.13, X)); vec2 t = vec2(vR.x + .115, vR.y - .73); c = mix(c, cC, step(abs(t.x), .011 - t.y * .5) * step(0., t.y) * step(t.y, .022) * fr); } }
  else if (uPat > 9.5) { float n = texture2D(uNoise, vR.xy * .7).r - .5, w = vR.y + .16 * sin(vR.x * 7. + vR.z * 5. + n * 5.) + n * .3; c = mix(a, b, smoothstep(.95, 1.12, w)); c = mix(c, cC, smoothstep(.09, .0, abs(w - 1.22)) * .85); c = mix(c, a, smoothstep(1.34, 1.5, w)); }                        // revontuli
  else if (uPat > 8.5) { vec2 q = vec2(vR.x + .05, vR.y - 1.12); float r = length(q * vec2(1., .9)), t = atan(q.y, q.x), n = texture2D(uNoise, vR.xy * 1.7 + vR.z).r; float k = sin((r * 26. + t * 1.9 + n * 3.2)); c = mix(a, b, smoothstep(-.35, .35, k)); c = mix(c, cC, smoothstep(.55, .95, sin(r * 13. - t * 1.9 + n * 4.)) * .8); }      // batiikki
  else if (uPat > 7.5) { float n = texture2D(uNoise, vec2(vR.x + vR.z * .7, vR.y) * .55).r * 13.; float e = abs(fract(n) - .5), f = fwidth(n); c = mix(b, a, smoothstep(f * .6, f * 1.5 + .05, e)); }                                  // korkeuskäyrät
  else if (uPat > 6.5) { float y = vR.y - X * .42; c = mix(a, b, step(1.13, y)); c = mix(c, cC, step(1.075, y) * step(y, 1.13)); c = mix(c, vec3(.9), ln(y - 1.06, .006)); if (vR.y < .8) c = mix(a, b, step(.0, vR.z * .6 + vR.y - .42)); }        // retrolohkot
  else if (uPat > 5.5) { float al = (X - .185) * .707 - (vR.y - 1.405) * .707, fr = step(vR.z, 0.); c = mix(a, b, max(step(1.3 + X * .1, vR.y) * step(al, .2), step(.16, X) * step(vR.y, 1.12) * step(al, .16) * step(.8, vR.y)));
    float s = ln(vR.y - 1.3 - X * .1, .0025) * step(al, .2) + ln(X - .1 - (vR.y - 1.1) * .12, .0035) * fr * step(1.05, vR.y) * step(vR.y, 1.24) + ln(al - .2, .003) + ln(vR.y - .9 + X * .5, .003) * fr * step(.05, X) * step(X, .16); if (vR.y < .8) s = ln(vR.z + .02, .004) * step(.17, X) + ln(vR.y - .56 + vR.z * .3, .0035) * step(.12, X); c = mix(c, cC, clamp(s, 0., 1.)); }                       // kuoritakin saumat ja vetoketjut
  else if (uPat > 4.5) { float y = vR.y + vR.x * .35; c = mix(a, b, smoothstep(.0, .003, y - 1.16) * step(y, 1.27)); }
  else if (uPat > 3.5) { float y = vR.y; c = mix(b, a, smoothstep(.75, 1.3, y + (texture2D(uNoise, vR.xy * 1.3).r - .5) * .25)); }
  else if (uPat > 2.5) { vec2 q = vec2(vR.x + vR.z * .8, vR.y); float n = texture2D(uNoise, q * .9).r, m = texture2D(uNoise, q * 1.5 + .4).r; c = mix(a, b, smoothstep(.5, .515, n)); c = mix(c, a * .32, smoothstep(.57, .585, m)); }
  else if (uPat > 1.5) { vec2 q = vec2(atan(vR.x, vR.z) * .16 + vR.x * .4, vR.y) * 14.; vec2 s = step(.5, fract(q)); c = mix(a, b, abs(s.x - s.y)); }
  else if (uPat > .5) { vec2 q = vec2(vR.x + vR.z * .5, vR.y) * 11.; vec2 l = smoothstep(.28, .32, abs(fract(q) - .5)); c = mix(b, a, (l.x + l.y) * .5); }
  return c; }`;
// from = valmis laskija, jonka muodot jaetaan (muut pelaajat)
const OSA = { vHead: 'attribute vec4 syv; varying vec4 vOs; varying vec3 vR;', vPos: 'vR = position; vOs = syv;', fHead: 'varying vec4 vOs; varying vec3 vR;' };
export function makeBody(q, from) {
  const g = new THREE.Group(), h = q.body, skinned = [];
  const cols = { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, uPat: { value: 0 }, uLg: { value: 0 }, uLogo: { value: null }, uHem: { value: .8 }, uRib: { value: 1 }, uZip: { value: 0 } }, pc = { cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, uPat: { value: 0 }, uSh: { value: 0 }, uLg: { value: -1 }, uCut: { value: 9 } };
  // kankaan pinta: vetolaskokset, pienet rypyt, kudos sekä saumojen ja vetoketjujen syvyys (gS)
  const sis = { value: 0 }, kang = { value: 0 }, kang2 = { value: 0 }, KH = 'varying float vSy; ', KN = f => f.replace('* .13)', '* (.13 - .09 * uKg))').replace('* 1.35)', '* 1.35 * (1. - uKg))');
  const fabric = `{ vec3 fn2 = texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 9.).gba - .5; normal = normalize(normal + (viewMatrix * vec4(fn2.x, 0., fn2.y, 0.)).xyz * .13);
      vec2 cq = vec2(vR.x * 1.1 + vR.z * 1.7, vR.y * 1.9 + abs(vR.x) * .5) * 1.15; float ce = .01; float c0 = abs(texture2D(uNoise, cq).r - .5), c1 = abs(texture2D(uNoise, cq + vec2(ce, 0.)).r - .5), c2 = abs(texture2D(uNoise, cq + vec2(0., ce)).r - .5); normal = normalize(normal + (viewMatrix * vec4(c0 - c1, c0 - c2, (c0 - c1) * .6, 0.)).xyz * 1.35);
      vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1), hs = -gS * .0016; vec3 gr = sign(dt) * (dFdx(hs) * r1 + dFdy(hs) * r2); float al2 = length(vViewPosition); normal = normalize(max(abs(dt), 1e-9) * normal - gr * clamp(1.6 - al2 * .16, 0., 1.)); }`, vP = { vHead: 'varying vec3 vR;', vPos: 'vR = position;' }, vK = top => ({ vHead: (top ? '' : 'uniform float uSis; ') + 'attribute vec3 ruu; attribute vec4 syv; varying vec3 vR; varying float vSy;', vPos: 'vR = dot(ruu, ruu) > .01 ? ruu : position;' + syvKoodi(top) + (top ? '' : 'if (dot(ruu, ruu) > .01) { transformed.y += mix(.09, .168, smoothstep(.07, -.07, ruu.z)) * smoothstep(.5, .08, ruu.y); transformed += objectNormal * .022 * smoothstep(.52, .36, ruu.y); } transformed -= objectNormal * uSis * smoothstep(.76, .85, ruu.y + (uSis > .037 ? .055 : 0.)); if (uSis > .037) transformed.z -= .035 * smoothstep(.71, .78, ruu.y) * smoothstep(.0, .04, ruu.z) * smoothstep(.15, .05, abs(ruu.x));') });
  const lit = `totalEmissiveRadiance += diffuseColor.rgb * uShade * .06 * (1. - uNight);
    if (distance(uAmbA, vec3(1.)) > .002) { vec3 rV = normalize(vViewPosition), rS = normalize((viewMatrix * vec4(uSun, 0.)).xyz); float rB = smoothstep(.15, -.85, dot(rV, rS)), rN = 1. - clamp(dot(normal, rV), 0., 1.), rL = smoothstep(-.35, .55, dot(normal, rS)), rK = max(uFogSun.r, max(uFogSun.g, uFogSun.b)); vec3 rC = uFogSun / max(rK, .001) * min(rK, 1.1);
      totalEmissiveRadiance += rB * rC * (pow(rN, 2.3) * (.35 + .65 * rL) * (.13 + 1.6 * diffuseColor.rgb) * 1.9 + diffuseColor.rgb * (.2 + .1 * rN)) * (1. - .55 * uNight); }`;
  const jm = std({ roughness: .82 }, { ...vK(1), key: 'jk', uniforms: { ...cols, uKg: kang }, fHead: pat + KH + 'uniform float uHem, uRib;', fNormal: KN(fabric), fEmis: lit, fColor: `{ vec3 c = cloth(cA, cB, 0.); float ax = abs(vR.x), front = step(vR.z, 0.);
      float along = (ax - .185) * .707 - (vR.y - 1.405) * .707, ho = uPat > 16.5 ? 0. : 1.; float yoke = smoothstep(0., .004, vR.y - 1.27 - ax * .32) * step(along, .2);
      if (uPat < .5) c = mix(c, cB, yoke); c = mix(c, cC, step(.455, along) * step(.36, ax) * step(uPat, 10.5)); c = mix(c, cC, step(vR.y, uHem + .04) * step(uPat, 10.5)); if (uLg > .5) { vec2 lp = vec2(vR.x / .3, (vR.y - 1.17) / .3) ; if (vR.z > 0.) { vec2 lu = vec2(lp.x + .5, lp.y * 4.34 + .5); if (lu.x > 0. && lu.x < 1. && lu.y > 0. && lu.y < 1. && ax < .16) c = mix(c, uLg > 1.5 ? vec3(.62, .004, .007) : vec3(.93), texture2D(uLogo, lu).a); } else { vec2 lu = vec2((-vR.x + .02) / .15 + .5, (vR.y - 1.24) / .15 * 4.34 + .5); if (lu.x > 0. && lu.x < 1. && lu.y > 0. && lu.y < 1.) c = mix(c, uLg > 1.5 ? vec3(.62, .004, .007) : vec3(.93), texture2D(uLogo, lu).a); } }
      float sm = ho * smoothstep(.005, .002, abs(vR.y - 1.27 - ax * .32)) * step(along, .2) + smoothstep(.0045, .002, ax) * front * step(vR.y, 1.53) * step(uPat, 10.5);
      float pk = ho * smoothstep(.004, .0015, abs(vR.y - 1.02 - ax * .5)) * front * step(.05, ax) * step(ax, .15); c *= 1. - .55 * clamp(sm + pk, 0., 1.);
      c = mix(c, cC, step(abs(vR.x - .085), .026) * step(abs(vR.y - 1.235), .012) * front * step(uLg, .5) * step(uPat, 10.5)); gS += sm + pk; gS += ln(vR.y - uHem - .03, .0012) * .7 + ln(along - .0 - .02 * abs(vR.z), .0012) * .8 * step(1.2, vR.y); c *= 1. - .07 * crs(); diffuseColor.rgb = c * (.86 + .28 * texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 2.).r); if (uKg > .5) { float al3 = (abs(vR.x) - .185) * .707 - (vR.y - 1.405) * .707, hi = step(-.12, (abs(vR.x) - .185) * .707 + (vR.y - 1.405) * .707), mh = smoothstep(uHem + .062, uHem + .056, vR.y) * (1. - hi), mc = smoothstep(.438, .444, al3) * hi, an = mix(atan(vR.x, vR.z * 1.25) * 74., atan(vR.z - .01, ((abs(vR.x) + vR.y) - 1.59) * .707) * 30., mc), rb = .5 + .5 * sin(an), kr = (mh + mc) * uRib; gS += rb * kr * 1.5; diffuseColor.rgb *= 1. - kr * .3 * (1. - rb); gS += (ln(vR.y - uHem - .06, .001) * (1. - hi) + ln(al3 - .441, .001) * hi) * uRib; } if (uKg > .5) diffuseColor.rgb *= 1. - .62 * smoothstep(.0, .06, vR.z) * smoothstep(uHem + .17, uHem + .06, vR.y) * step(vR.z, 1.) * step(abs(vR.x), .27); if (vR.z > 1.) diffuseColor.rgb = dot(cA, vec3(.3, .6, .1)) > .35 ? vec3(.06) : vec3(.62, .6, .56); if (uKg > .5) { vec3 dc = diffuseColor.rgb; float mx = max(dc.r, max(dc.g, dc.b)); dc = mix(dc, vec3(mx), .055); diffuseColor.rgb = dc * mix(1., .5, smoothstep(.12, .5, mx - min(dc.r, min(dc.g, dc.b)))); } diffuseColor.rgb *= mix(1., .92 * (1. + .22 * max(vSy, 0.)) * (1. - .62 * smoothstep(.0, 1., -vSy)), uKg); }` });
  const pm = std({ roughness: .88 }, { ...vK(0), key: 'pn', uniforms: { ...pc, uKg: kang2, uSis: sis }, fHead: pat + SKN + KH + 'uniform float uSh, uCut;', fNormal: KN(fabric), fEmis: lit, fColor: `if (vR.y > uCut - (uCut > .914 && uCut < .916 ? .11 * smoothstep(.0, .03, vR.z) * smoothstep(.2, .12, abs(vR.x)) : 0.)) discard; { vec3 c = cloth(cA, cB, 0.); float ax = abs(vR.x); if (uSh > .5) { c = mix(c, c * .55, ln(vR.y - .625, .0012)); diffuseColor.rgb = vR.y < .6035 ? skn(vec2(vR.x + vR.z, vR.y)) : c * (.84 + .3 * texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 2.).r); } else { float sm = smoothstep(.004, .0015, abs(vR.z + .005)) * step(.16, ax); float pk = smoothstep(.004, .0015, abs(abs(vR.y - .64) - .07)) * step(.17, ax) + smoothstep(.003, .001, abs(vR.y - .1));
      c *= 1. - .45 * clamp(sm + pk, 0., 1.); c = mix(c, cC, step(.17, ax) * step(abs(vR.y - .44), .015) * step(abs(vR.z), .04) * step(uPat, 10.5)); gS += sm + pk + ln(vR.y - .5 - vR.z * .3, .0012) * step(vR.z, 0.); c *= 1. - .07 * crs(); diffuseColor.rgb = c * (.84 + .3 * texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 2.).r); } if (uSh < .5) if (vR.z > 1.) diffuseColor.rgb = dot(cA, vec3(.3, .6, .1)) > .35 ? vec3(.06) : vec3(.62, .6, .56); if (uKg > .5) { vec3 dc = diffuseColor.rgb; float mx = max(dc.r, max(dc.g, dc.b)); dc = mix(dc, vec3(mx), .055); diffuseColor.rgb = dc * mix(1., .5, smoothstep(.12, .5, mx - min(dc.r, min(dc.g, dc.b)))); } diffuseColor.rgb *= mix(1., .92 * (1. + .22 * max(vSy, 0.)) * (1. - .62 * smoothstep(.0, 1., -vSy)), uKg); }` });
  const gl = { gA: { value: new THREE.Color('#ff7a1c') }, gB: { value: new THREE.Color('#c2187a') } };
  const plain = (c, r = .7, m = 0) => std({ color: c, roughness: r, metalness: m }, { key: 'pl', fEmis: lit });
  // mallinnetut varusteet (vaate/mono, hanska, side): syv.x = osan numero, syv.y = hämy; vanhassa muodossa syv puuttuu ja w = 1
  const M = { ears: plain('#141517', .95), strap2: plain('#d8b13a', .8), jacket: jm, pants: pm, boot: plain('#1d1f22', .45), glove: std({ color: '#17191b', roughness: .74 }, { key: 'hn', fEmis: lit, ...OSA, fColor: `if (vOs.w < .5) { int k = int(vOs.x * 6.35 + .5); vec3 c = diffuseColor.rgb; float n = texture2D(uNoise, vR.xy * 5.).r, m = texture2D(uNoise, vR.zy * 21.).g; c *= .82 + .34 * n; if (k == 1) c = c * .45 + .006; if (k == 2) c = mix(c * .4, vec3(.02), .5); if (k == 0) c *= .9 + .22 * m; diffuseColor.rgb = c * mix(.28, 1.08, smoothstep(.05, .95, vOs.y)); }`, fRough: 'if (vOs.w < .5) { int k = int(vOs.x * 6.35 + .5); roughnessFactor = k == 1 ? .42 : k == 2 ? .9 : .56 + .3 * texture2D(uNoise, vR.xy * 9.).r; }', fNormal: 'if (vOs.w < .5) { vec2 g = texture2D(uNoise, vR.xy * 26. + vR.z * 19.).gb - .5; normal = normalize(normal + vec3(g, 0.) * .22); }' }), skin: plain('#c98f6e', .6), buff: plain('#22303a', .95), helmet: plain('#e9e4d8', .38), beanie: plain('#c8452c', .95), bucket: plain('#c80d15', .95), bala: plain('#17181a', .95), frame: plain('#121314', .5), strap: plain('#d8b13a', .8), lens: std({ color: '#201018', roughness: .1, metalness: .85, envMapIntensity: 1.7 }, { key: 'lens', uniforms: gl, vHead: 'varying vec3 vR;', vPos: 'vR = position;', fHead: 'uniform vec3 gA, gB; varying vec3 vR;', fColor: 'float gk = clamp((vR.y - 1.612) / .085 + vR.x * 1.6 + .12 * sin(vR.x * 40.), 0., 1.); diffuseColor.rgb = mix(gB, gA, gk); diffuseColor.rgb += .35 * smoothstep(.06, .0, abs(gk - .55)) * (gA + gB) * .5;' }) };
  const sk0 = { value: new THREE.Color('#c98f6e') }, topU = { value: 0 }; pc.uSkin = sk0; const bA = { bA: { value: new THREE.Color('#1d1f22') }, bB: { value: new THREE.Color('#8b9096') }, bC: { value: new THREE.Color('#1d1f22') } };
  M.bare = std({ roughness: .52 }, { ...vP, key: 'bare', uniforms: { uSkin: sk0, uTop: topU }, fHead: 'varying vec3 vR; uniform float uTop;' + SKN, fEmis: 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.075, .045, .035);', fColor: `{ vec3 c = skn(vec2(vR.x + vR.z, vR.y)); float ax = abs(vR.x), fr = step(vR.z, 0.); float r = length(vec2(ax - .098, vR.y - 1.288)); c = mix(c, uSkin * vec3(.62, .4, .36), smoothstep(.0135, .0105, r) * fr); c = mix(c, c * .55, smoothstep(.007, .003, length(vec2(vR.x, vR.y - 1.03))) * fr); c = mix(c, c * vec3(.86, .78, .76), smoothstep(.007, .0, ax) * fr * smoothstep(1.0, 1.06, vR.y) * smoothstep(1.35, 1.3, vR.y) * .6);
      float t = step(1.2, vR.y) * step(vR.y, 1.34 - (1. - step(.1, ax)) * .02) * step(ax, .19) + step(abs(ax - .1), .016) * step(1.3, vR.y) * step(vR.y, 1.5); c = mix(c, vec3(.02, .022, .028), clamp(t, 0., 1.) * uTop); diffuseColor.rgb = c; }` });
  M.boot = std({ color: '#ffffff', roughness: .38 }, { ...OSA, key: 'bt', uniforms: bA, fEmis: lit, fHead: OSA.fHead + 'uniform vec3 bA, bB, bC;',
    fRough: 'if (vOs.w < .5) { int k = int(vOs.x * 6.35 + .5); float n = texture2D(uNoise, vR.zy * 7.).r; roughnessFactor = k == 4 ? .28 + .2 * n : k == 0 || k == 2 ? .26 + .24 * n : .86; }',
    fNormal: `if (vOs.w < .5) {
#ifdef STANDARD
      metalnessFactor = int(vOs.x * 6.35 + .5) == 4 ? .85 : 0.;
#endif
      vec2 g = texture2D(uNoise, vR.zy * 9. + vR.x * 5.).gb - .5; normal = normalize(normal + vec3(g, 0.) * (int(vOs.x * 6.35 + .5) == 3 ? .3 : .045)); }`,
    fColor: `if (vOs.w < .5) { int k = int(vOs.x * 6.35 + .5); float n = texture2D(uNoise, vR.zy * 6.).r, u = texture2D(uNoise, vec2(vR.z * 3., vR.y * 38.)).g; vec3 c = k == 0 ? bA : k == 2 ? bC : k == 4 ? mix(bB, vec3(.6), .35) : k == 1 ? vec3(.018) : vec3(.013); if (k == 0 || k == 2) c = c * (.88 + .22 * n) + .05 * smoothstep(.72, .8, u) * smoothstep(.12, .04, vR.y); if (k == 0) c = mix(c, vec3(.02), smoothstep(.0008, -.0008, vR.y - .043) * .9); diffuseColor.rgb = c * mix(.25, 1.05, smoothstep(.05, .95, vOs.y)); } else { vec3 c = mix(bA, bC, step(.178, vR.y - vR.z * .2)); c = mix(c, vec3(.02), step(vR.y, .032)); float s = abs(vR.x) - .14; for (int i = 0; i < 4; i++) { float yy = i == 0 ? ${SOL[0]} : i == 1 ? ${SOL[1]} : i == 2 ? ${SOL[2]} : ${SOL[3]}, k = i == 0 ? .35 : .25, z0 = i == 0 ? .075 : .045; c = mix(c, bB, step(abs(vR.y - yy - (vR.z + .04) * k), .0085) * step(abs(vR.z + z0), .023) * step(.018, abs(s))); } c = mix(c, vec3(.03), step(.29, vR.y - vR.z * .2) * step(vR.z, .06)); diffuseColor.rgb = c * (.9 + .2 * texture2D(uNoise, vR.xy * 3.).r); }` });
  const hoodC = { cA: { value: new THREE.Color('#17181b') } }, packC = { pA: { value: new THREE.Color('#17181b') } }, one3 = 'varying vec3 vR; float gS = 0.; ';
  M.hood = std({ roughness: .8, side: THREE.DoubleSide }, { ...vP, key: 'hd', uniforms: hoodC, fEmis: lit, fNormal: fabric, fHead: one3 + 'uniform vec3 cA;', fColor: `{ float s = smoothstep(.003, .001, abs(vR.x)) * step(.0, vR.z + .02); gS += s; diffuseColor.rgb = cA * (1. - .4 * s) * (.84 + .3 * texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 2.).r) * (gl_FrontFacing ? 1. : .35); }` });
  M.pack = std({ roughness: .78 }, { ...vP, key: 'pk', uniforms: packC, fEmis: lit, fNormal: fabric, fHead: one3 + 'uniform vec3 pA;', fColor: `{ vec3 c = vR.z > .125 ? pA : vec3(.018, .018, .02); float ax = abs(vR.x), z = smoothstep(.003, .0012, abs(vR.y - 1.3)) * step(ax, .12) + smoothstep(.003, .0012, abs(vR.y - 1.155)) * step(.28, vR.z) * step(ax, .085); c = mix(c, vec3(.02), clamp(z, 0., 1.) * step(.125, vR.z)); gS += z; if (vR.z < 0. && abs(vR.x) < .019 && abs(vR.y - 1.285) < .015) c = vec3(.05); diffuseColor.rgb = c * (.85 + .3 * texture2D(uNoise, vec2(vR.x + vR.z, vR.y) * 3.).r); }` });
  const parts = [
    ['jacket', jacketF(1), [-.7, .735, -.3], [.7, 1.62, .32], h, [0, 1, 2, 3, 4, 5, 6, 9, 10]], ['pants', pantsF(1), [-.4, .015, -.24], [.4, 1.05, .25], h, [0, 9, 10, 11, 12]],
    ['boot', bootsF, [-.23, -.01, -.21], [.23, .35, .13], h * .5, [11, 12, 13, 14]], ['glove', gloveF, [-.7, .89, -.08], [.7, 1.08, .09], h * .55, [5, 6, 7, 8]],
    ['skin', faceF, [-.1, 1.42, -.15], [.1, 1.76, .12], h * .6, [2]], ['buff', buffF, [-.11, 1.4, -.14], [.11, 1.64, .12], h * .6, [1, 2]],
    ['helmet', helmetF, [-.14, 1.64, -.16], [.14, 1.83, .18], h * .38, [2]], ['ears', earsF, [-.14, 1.56, -.08], [.14, 1.73, .17], h * .45, [2]], ['strap2', strap2F, [-.13, 1.62, -.06], [.13, 1.71, .16], h * .45, [2]], ['beanie', beanieF, [-.13, 1.55, -.15], [.13, 1.83, .15], h * .45, [2]],
    ['bucket', bucketF, [-.2, 1.62, -.2], [.2, 1.83, .22], h * .45, [2]], ['bala', balaF, [-.12, 1.4, -.14], [.12, 1.8, .14], h * .5, [1, 2]],
    ['frame', goggleF, [-.13, 1.59, -.15], [.13, 1.72, .0], h * .32, [2]], ['lens', lensF, [-.13, 1.59, -.155], [.13, 1.72, .0], h * .3, [2]], ['strap', strapF, [-.14, 1.62, -.06], [.14, 1.75, .17], h * .42, [2]]];
  const bones = [...Array(NB)].map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; });
  const inv = seg.map((s, i) => new THREE.Matrix4().makeTranslation(...boneOrg(i).toArray()).invert());
  const sk = new THREE.Skeleton(bones, inv), mesh_ = {};
  for (const [n, f, a, b, hh, bs] of parts) { if (n === 'jacket' || n === 'pants') M[n].shadowSide = THREE.DoubleSide; const m = new THREE.SkinnedMesh(from ? from.mesh[n].geometry : skin(mesh(f, a, b, hh), bs), M[n]); m.bindMode = 'detached'; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; g.add(m); mesh_[n] = m; }
  const hairC = { value: new THREE.Color('#5a3a20') }; M.braid = hairMat(std, hairC); for (const n of ['hood', 'pack', 'braid']) { const m = new THREE.SkinnedMesh(NONE, M[n]); m.bindMode = 'detached'; m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.visible = false; g.add(m); mesh_[n] = m; }
  const G = from ? from.shapes : { jacket: { 1: mesh_.jacket.geometry }, pants: { 1: mesh_.pants.geometry }, glove: { 0: mesh_.glove.geometry }, hood: {}, pack: {}, braid: {} }, get = (n, f, k) => G[n][k] ||= (([, , a, b, hh, bs]) => skin(mesh(f(k), a, b, hh), bs))(parts.find(p => p[0] === n)); let jk = 1, pk = 1, who = 0;
  const fem = (n, k, g) => who ? G[n][k + 'w'] ||= shape(g, n) : g, kan = (n, kind, w) => { const g = valmis(n); return g && (w ? G[kind][n + 'w'] ||= shape(g, kind) : g); },
    // kangassimuloitu vaate vaihtuu tilalle heti, kun se on latautunut
    kangas = () => { cols.uRib.value = jk === 1 || jk === 6 || jk === 4 ? 1 : 0; kang.value = kang2.value = 0; pc.uCut.value = 9; sis.value = 0; if (q.bare) return; for (const [n, kind, k] of [[KJ[jk], 'jacket', jk], [KP[pk], 'pants', pk]]) if (n) { const put = () => { if ((kind === 'jacket' ? jk : pk) !== k) return; const g = kan(n, kind, who); if (g && mesh_[kind].geometry !== g) { mesh_[kind].geometry = g; mesh_[kind].updateMorphTargets(); } if (g) { (kind === 'jacket' ? kang : kang2).value = 1; if (kang.value && kang2.value) { pc.uCut.value = jk === 3 ? .915 : HEM[jk] + .11; sis.value = jk === 3 ? .038 : HEM[jk] < .88 ? .034 : .012; } } }; (kind === 'jacket' ? kang : kang2).value = 0; if (valmis(n)) put(); else lataa(n).then(put, () => 0); } },
    fit = (j, p, w = 0) => { jk = j; pk = p; who = w; topU.value = w ? 1 : 0; mesh_.jacket.geometry = fem('jacket', j, j === 5 ? G.jacket[5] ||= skin(mesh(torsoF, [-.68, .85, -.24], [.68, 1.6, .24], h * .8), [0, 1, 2, 3, 4, 5, 6]) : get('jacket', jacketF, j)); mesh_.jacket.material = j === 5 ? M.bare : jm; mesh_.pants.geometry = fem('pants', p, get('pants', pantsF, p)); cols.uHem.value = HEM[j]; pc.uSh.value = p === 5 ? 1 : 0; kangas(); };
  if (!q.bare) { const go = mesh_.glove.geometry, vaihda = (n, f) => valmis(n) ? f(valmis(n)) : lataa(n).then(f, () => 0); vaihda('mono', b => { mesh_.boot.geometry = b; }); vaihda('hanska', b => { G.glove[0] = b; if (mesh_.glove.geometry === go) mesh_.glove.geometry = b; }); }
  // huppu, reppu, monot ja hanskat: e = { hood: väri tai null, pack: väri tai null, boot: [kuori, soljet, varsi], glove, mitt }
  const extra = e => { mesh_.hood.visible = !!e.hood; if (e.hood) { mesh_.hood.geometry = G.hood[0] ||= skin(mesh(hoodF, [-.17, 1.41, -.19], [.17, 1.85, .21], h * .55), [1, 2]); hoodC.cA.value.set(e.hood); } mesh_.pack.visible = !!e.pack; if (e.pack) { mesh_.pack.geometry = G.pack[jk] ||= skin(mesh(packF(jacketF(jk), jk === 2 || jk === 4 || jk === 7 ? .015 : .007), [-.19, .96, -.24], [.19, 1.58, .35], h * .6), [1, 1]); packC.pA.value.set(e.pack); } mesh_.braid.visible = !!who; if (who) { const f = e.pack ? 1 : 0, b = BRB(f); mesh_.braid.geometry = G.braid[jk + '' + f] ||= skin(mesh(braids(jacketF(jk), !!f), b[0], b[1], h * (h > .02 ? .4 : .45), true), [1, 2]); hairC.value.set(WHO[who].hair); } const B = e.boot || ['#1d1f22', '#8b9096', '#1d1f22']; ['bA', 'bB', 'bC'].forEach((k, i) => bA[k].value.set(B[i])); M.glove.color.set(e.glove || '#17191b');
    const gl2 = e.mitt ? G.glove[1] ||= skin(mesh(mittF, [-.72, .87, -.1], [.72, 1.12, .1], h * .55), [5, 6, 7, 8]) : G.glove[0], o = [...Object.values(G.glove)]; if (o.includes(mesh_.glove.geometry)) mesh_.glove.geometry = gl2; };
  return { fit, extra, shapes: G, group: g, bones, skeleton: sk, mesh: mesh_, M, cols, pc, gl, skin: sk0, top: topU };
}
const KJ = { 0: 't0', 1: 't1', 2: 't2', 3: 't3', 4: 't4', 6: 't6', 7: 't7' }, KP = { 0: 'p0', 1: 'p1', 2: 'p2', 3: 'p3', 4: 'p4' };
const NONE = new THREE.BufferGeometry(); NONE.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); NONE.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(12), 4)); NONE.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(12), 4));
export function boneOrg(i) { return i === 0 ? R.pelvis : i === 1 ? R.neck : i === 2 ? R.head : seg[i][0]; }

// --- Sukset ja sauvat ---
// Pintakuviot ovat omia: iso piirros jatkuu vasemmasta suksesta oikeaan. st = [pohja, väri 2, väri 3, teksti, kuvio]
const ART = {
  revontuli(c, W2, h, [a, b, d], r) { for (let k = 0; k < 5; k++) { const y0 = h * (.06 + k * .19), g = c.createLinearGradient(0, y0 - h * .1, 0, y0 + h * .13); g.addColorStop(0, d + '00'); g.addColorStop(.5, k % 2 ? b : d); g.addColorStop(.62, b + 'cc'); g.addColorStop(1, b + '00'); c.fillStyle = g; c.beginPath(); for (let x = 0; x <= W2; x += 4) c.lineTo(x, y0 - h * .1 + Math.sin(x / 60 + k * 2) * h * .05 + Math.sin(x / 23 + k) * h * .012); for (let x = W2; x >= 0; x -= 4) c.lineTo(x, y0 + h * .13 + Math.sin(x / 50 + k * 2.4) * h * .04); c.fill(); } for (let i = 0; i < 130; i++) { c.fillStyle = `rgba(255,255,255,${r() * .9})`; const s = r() * 2.4; c.fillRect(r() * W2, r() * h, s, s); } c.fillStyle = '#05070a'; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(0, h * (k ? 1 : .53)); for (let x = 0; x <= W2; x += 6) { const t = Math.abs((x % 36) - 18) / 18; c.lineTo(x, h * (k ? .985 : .515) - (1 - t) * (24 + 40 * Math.abs(Math.sin(x * 1.7)))); } c.lineTo(W2, h * (k ? 1 : .53)); c.fill(); } },
  sarvet(c, W2, h, [a, b, d]) { c.lineCap = 'round'; const br = (x, y, an, l, w, n) => { const X = x + Math.cos(an) * l, Y = y + Math.sin(an) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(an - .5) * l * .5, y + Math.sin(an - .5) * l * .5, X, Y); c.stroke(); if (n) { br(X, Y, an - .16, l * .84, w * .8, n - 1); br(X, Y, an + (n % 2 ? .95 : -.95), l * .55, w * .66, n > 2 ? 1 : 0); } }; for (const [y, s, col] of [[.5, -1, b], [.5, 1, b]]) { c.strokeStyle = col; br(W2 * .5 - 12, h * y + s * 30, s * 1.75, 118, 26, 5); br(W2 * .5 + 12, h * y + s * 30, s * 1.39, 118, 26, 5); } c.fillStyle = d; c.beginPath(); c.arc(W2 / 2, h * .5, 58, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(W2 / 2, h * .5, 38, 0, 7); c.fill(); },
  liekki(c, W2, h, [a, b, d]) { for (const [col, k, o] of [[b, 1, 0], [d, .72, 9], ['#fff3c4', .4, 18]]) for (const dir of [0, 1]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, dir ? h : 0); const n = 7; for (let i = 0; i < n; i++) { const x0 = i * W2 / n, x1 = (i + 1) * W2 / n, L = h * k * (.16 + .2 * Math.abs(Math.sin(i * 2.3 + 1 + dir))), y = v => dir ? h - v : v; c.bezierCurveTo(x0 + 2, y(L * .5), x0 + W2 / n * .2 - 14, y(L * .8), x0 + W2 / n * .55, y(L)); c.bezierCurveTo(x0 + W2 / n * .42, y(L * .7), x1 + 8, y(L * .55), x1, y(L * .16)); } c.lineTo(W2, dir ? h : 0); c.fill(); } },
  topo(c, W2, h, [a, b, d]) { const n = noise; const im = c.getImageData(0, 0, W2, h), D = im.data, hex = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), B = hex(b), E = hex(d); for (let y = 0; y < h; y++) for (let x = 0; x < W2; x++) { const v = (n(x / 150, y / 210) + .45 * n(x / 60 + 4, y / 90) + 1.2) * 7, f = v - Math.floor(v), big = Math.floor(v) % 4 === 0, w = big ? .16 : .08; const i = (y * W2 + x) * 4; if (v > 10.6) for (let k = 0; k < 3; k++) D[i + k] = E[k]; if (f < w) for (let k = 0; k < 3; k++) D[i + k] = B[k]; } c.putImageData(im, 0, 0); },
  sana(c, W2, h, [a, b, d, t]) { c.save(); c.translate(W2 / 2, h / 2); c.rotate(-Math.PI / 2); c.font = '900 330px "Archivo Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const m = c.measureText(t).width; c.scale(h * .97 / m, 1); c.fillStyle = b; c.fillText(t, 0, 14); c.restore(); for (let y = 0; y < h * .3; y += 13) for (let x = 0; x < W2; x += 13) { const s = 5.6 * (1 - y / (h * .3)); c.fillStyle = d; c.beginPath(); c.arc(x + (y / 13 % 2) * 6.5, y, s, 0, 7); c.fill(); c.beginPath(); c.arc(x + (y / 13 % 2) * 6.5, h - y, s, 0, 7); c.fill(); } },
  raidat(c, W2, h, [a, b, d, t]) { for (const [y, w, col] of [[.05, .1, b], [.165, .03, d], [.21, .012, b], [.79, .012, b], [.81, .03, d], [.86, .1, b]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, h * y); c.lineTo(W2, h * (y - .05)); c.lineTo(W2, h * (y - .05 + w)); c.lineTo(0, h * (y + w)); c.fill(); } },
  aalto(c, W2, h, [a, b]) { c.fillStyle = b; const n = 26, m = 6, P = (i, j) => { const u = i / m, v = j / n; return [W2 * (u + .13 * Math.sin(v * 13) + .04 * Math.sin(v * 31)), h * (v + .012 * Math.sin(u * 9 + v * 20))]; }; for (let i = -2; i < m + 2; i++) for (let j = 0; j < n; j++) if ((i + j) & 1) { c.beginPath(); for (let k = 0; k <= 6; k++) c.lineTo(...P(i, j + k / 6)); for (let k = 6; k >= 0; k--) c.lineTo(...P(i + 1, j + k / 6)); c.fill(); } },
  kukat(c, W2, h, [a, b, d], r) { for (let i = 0; i < 46; i++) { const x = r() * W2, y = (i + r()) / 46 * h, R = 26 + r() * 42, n = 5 + (r() * 3 | 0), o = r() * 6; c.fillStyle = ['#ffffff', b, d][i % 3]; for (let k = 0; k < n; k++) { c.beginPath(); c.ellipse(x + Math.cos(o + k / n * 6.283) * R * .55, y + Math.sin(o + k / n * 6.283) * R * .55, R * .46, R * .34, o + k / n * 6.283, 0, 7); c.fill(); } c.fillStyle = i % 3 ? '#ffd23a' : a; c.beginPath(); c.arc(x, y, R * .26, 0, 7); c.fill(); } },
  tarrat(c, W2, h, [a, b, d], r) { const W3 = ['HANKI', 'FLOW', 'LOOJIS', '270', 'KAAMOS', 'JIB', 'LUMI', '−25°', 'STEEZE', '358']; const C = [b, d, '#f4f1e8', '#1b62c9', '#f2b90f', '#17181a', '#e65aa0', '#1c9c74']; for (let i = 0; i < 44; i++) { c.save(); c.translate(r() * W2, (i + .5) / 44 * h); c.rotate((r() - .5) * 1.5 + (i % 3 ? 0 : 1.57)); const k = i % 4, q = C[(r() * 8) | 0], q2 = C[(r() * 8) | 0]; c.fillStyle = '#fff'; if (k === 0) { c.beginPath(); c.arc(0, 0, 47, 0, 7); c.fill(); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 41, 0, 7); c.fill(); } else { c.fillRect(-76, -31, 152, 62); c.fillStyle = q; c.fillRect(-71, -26, 142, 52); } c.fillStyle = q === q2 ? '#fff' : q2; c.font = `900 ${k ? 36 : 28}px "Archivo Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(W3[(r() * 10) | 0], 0, 2, k ? 128 : 70); c.restore(); } },
  puu(c, W2, h, [a, b, d], r) { for (let x = 0; x < W2; x += 2) { c.strokeStyle = `rgba(70,36,12,${.08 + .3 * Math.abs(noise(x / 9, 3))})`; c.lineWidth = 1 + r() * 1.6; c.beginPath(); for (let y = 0; y <= h; y += 24) c.lineTo(x + 26 * noise(x / 90, y / 330) + 5 * noise(x / 20, y / 80), y); c.stroke(); } c.fillStyle = b; c.fillRect(0, h * .3, W2, h * .055); c.fillStyle = d; c.fillRect(0, h * .362, W2, h * .014); c.fillStyle = b; c.fillRect(0, h * .66, W2, h * .014); },
};
Object.assign(ART, ART2);
export function drawSki(ctx, w, h, st, side = 0) {
  const half = w / 2, cv = document.createElement('canvas'), c = cv.getContext('2d', { willReadFrequently: true }), r = rng(st[4].length * 97 + 5); cv.width = half * 2; cv.height = h; c.fillStyle = st[0]; c.fillRect(0, 0, w, h); ART[st[4]](c, half * 2, h, st, r);
  ctx.drawImage(cv, side * half, 0, half, h, 0, 0, half, h);
  // sivuvalli ja teräskantti: ohut tumma reuna
  ctx.fillStyle = 'rgba(12,13,15,.85)'; ctx.fillRect(0, 0, 3, h); ctx.fillRect(half - 3, 0, 3, h);
  if (st[4] === 'virta' || st[4] === 'hautaus' || st[4] === 'marmori') { ctx.drawImage(cv, (1 - side) * half, 0, half, h, half, 0, half, h); return; }
  const word = (x, y, s, col, a = Math.PI / 2, t = st[3]) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = col; ctx.font = `900 ${s}px "Archivo Black", Impact, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, 0, 0); ctx.restore(); };
  if (st[4] === 'raidat') word(half / 2, h * .33, half * .5, st[1], -Math.PI / 2);
  // pohja: yksi väri ja iso teksti, joka näkyy grabeissa
  ctx.fillStyle = st[1]; ctx.fillRect(half, 0, half, h); ctx.save(); ctx.beginPath(); ctx.rect(half, 0, half, h); ctx.clip(); ctx.fillStyle = st[2]; ctx.fillRect(half, h * .42, half, h * .16); word(half * 1.5, h * .24, half * .92, st[2] === st[1] ? st[0] : st[2], -Math.PI / 2); word(half * 1.5, h * .76, half * .92, st[2] === st[1] ? st[0] : st[2], -Math.PI / 2); ctx.restore();
  for (let i = 0; i < 60; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * .1})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1, Math.random() * 60); }
}
// Side: kärkiosa siipineen, kantaosa harmaine levyineen, jarrut ja kiskot
let BI; const binding = () => { if (BI) return BI; const B = (w, h, l, x, y, z, rx = 0, t = 1) => { const g = new THREE.BoxGeometry(w, h, l, 1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * t); p.setZ(i, p.getZ(i) * (.4 + .6 * t)); } g.computeVertexNormals(); return g.rotateX(rx).translate(x, y, z); }, all = L => { const pos = [], nor = [], q = L.map(g => g.toNonIndexed()); for (const g of q) { pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
  const blk = std({ color: '#141517', roughness: .42, metalness: .15 }, { key: 'pl2' }), gry = std({ color: '#8f969c', roughness: .3, metalness: .55 }, { key: 'pl2' }), st = std({ color: '#c9ced2', roughness: .25, metalness: .9 }, { key: 'pl2' });
  return BI = [[all([B(.074, .01, .1, 0, .005, -.2), B(.05, .036, .075, 0, .026, -.222, .08, .82), B(.018, .024, .03, -.036, .03, -.182, 0, .8), B(.018, .024, .03, .036, .03, -.182, 0, .8), B(.066, .012, .05, 0, .008, -.12), B(.058, .01, .17, 0, .005, .2), B(.052, .05, .095, 0, .03, .19, -.12, .72), B(.04, .022, .06, 0, .05, .245, -.55, .8), B(.07, .012, .035, 0, .012, .13), ...[-1, 1].map(s => B(.008, .012, .05, s * .058, .002, .155, .3))]), blk],
    [all([B(.026, .004, .045, 0, .0465, -.222, .08), B(.03, .004, .07, 0, .0562, .19, -.12), B(.054, .004, .03, 0, .016, -.12)]), gry], [all([-1, 1].map(s => B(.004, .004, .09, s * .052, .008, .12, .12))), st]]; };
let SM; const sideMat = () => SM ||= std({ color: '#ffffff', roughness: .45 }, { key: 'sd', ...OSA, fColor: `{ int k = int(vOs.x * 6.35 + .5); float n = texture2D(uNoise, vR.zx * 7.).r; vec3 c = k == 0 ? vec3(.016, .017, .019) : k == 1 ? vec3(.028) : k == 2 ? vec3(.36, .37, .39) : k == 3 ? vec3(.05) : k == 4 ? vec3(.62, .64, .67) : vec3(.78); diffuseColor.rgb = c * (.86 + .28 * n) * mix(.25, 1.05, smoothstep(.05, .95, vOs.y)); }`, fRough: '{ int k = int(vOs.x * 6.35 + .5); roughnessFactor = (k == 4 ? .24 : k == 2 ? .38 : .48) + .2 * texture2D(uNoise, vR.zx * 11.).r; }', fNormal: `
#ifdef STANDARD
  { int k = int(vOs.x * 6.35 + .5); metalnessFactor = k == 4 ? .9 : k == 2 ? .45 : 0.; }
#endif
` });
// side paikalleen: mallinnettu side, kevyessä tilassa ja latauksen ajan vanha
const sido = o => { const uusi = g => { const m = new THREE.Mesh(g, sideMat()); m.position.y = .0165; m.castShadow = m.receiveShadow = true; o.add(m); }; if (!isBare() && valmis('side')) return uusi(valmis('side')); const v = binding().map(([g, mt]) => { const b = new THREE.Mesh(g, mt); b.position.y = .013; b.castShadow = true; o.add(b); return b; }); if (!isBare()) lataa('side').then(g => { o.remove(...v); uusi(g); }, () => 0); };
const skiTex = new Map(), SK = f => ({ key: 'ski', uniforms: { uFlex: f }, vHead: 'uniform vec2 uFlex; attribute float osa; varying float vOsa; varying vec3 vR;', fHead: 'varying float vOsa; varying vec3 vR;', fColor: '{ float n = texture2D(uNoise, vR.xz * vec2(9., 1.6)).r, m = texture2D(uNoise, vR.zy * vec2(2., 30.)).g; if (vOsa > 1.5) diffuseColor.rgb = vec3(.022, .023, .026) * (.8 + .5 * m); else if (vOsa > .5) diffuseColor.rgb = vec3(.56, .58, .61) * (.75 + .4 * m); else diffuseColor.rgb *= .9 + .18 * n; }', fRough: '{ float m = texture2D(uNoise, vR.xz * vec2(16., 1.1)).g; roughnessFactor = vOsa > 1.5 ? .5 : vOsa > .5 ? .26 : .2 + .28 * m; }', fNormal: `\n#ifdef STANDARD\n metalnessFactor = vOsa > .5 && vOsa < 1.5 ? .9 : 0.;\n#endif\n`, vPos: 'vOsa = osa; vR = position; float zz = max(abs(position.z) - .14, 0.); transformed.y += zz * zz * (position.z < 0. ? uFlex.x : uFlex.y);' });
export function makeSkis(st, shared) {
  if (shared) { // muilla laskijoilla sama geometria ja kuvat, vain taipuminen on oma
    const get = s => { const k = JSON.stringify(s); let v = skiTex.get(k); if (!v) { const cv = [0, 1].map(i => { const c = document.createElement('canvas'); c.width = 160; c.height = 960; const x = c.getContext('2d'); x.scale(.5, .5); drawSki(x, 320, 1920, s, i); const t = new THREE.CanvasTexture(c); if (s[4] === 'hautaus') needImg(() => { drawSki(x, 320, 1920, s, i); t.needsUpdate = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }); skiTex.set(k, v = cv); } return v; };
    const base = makeSkis.base ||= makeSkis(st), flex = [{ value: new THREE.Vector2() }, { value: new THREE.Vector2() }], T = get(st); const skis = base.skis.map((s, i) => { const o = new THREE.Group(); const m = new THREE.Mesh(s.children[0].geometry, std({ map: T[i], roughness: .3, side: THREE.DoubleSide }, SK(flex[i]))); m.castShadow = true; o.add(m); sido(o); return o; });
    return { skis, poles: base.poles.map(p => p.clone()), flex, shared: true, paint: s => { get(s).forEach((t, i) => { skis[i].children[0].material.map = t; }); } };
  }
  // poikkileikkaus: pohja, teräskantti, sivuseinä, viistetty yläreuna ja pinta, jokainen omana kaistanaan
  const L = .89, N = 96, pos = [], uv = [], osa = [], idx = []; const flex = [{ value: new THREE.Vector2() }, { value: new THREE.Vector2() }];
  for (let i = 0; i <= N; i++) {
    const t = i / N * 2 - 1, a = Math.abs(t), z = t * L; let w = .059 + .019 * a * a; if (a > .87) w *= Math.sqrt(Math.max(0, 1 - Math.pow((a - .87) / .13, 2.2))) * .985 + .015;
    const y = Math.pow(Math.max(0, a - .72) / .28, 2) * .125 + .006 * (1 - Math.min(1, a / .7)), th = .0145 - .0085 * Math.min(1, a / .8), e = Math.min(.0021, w * .3), hw = Math.max(0, w - .0035), v = 1 - i / N;
    const kaista = (x0, y0, x1, y1, u0, u1, o) => { pos.push(x0, y0, z, x1, y1, z); uv.push(u0, v, u1, v); osa.push(o, o); };
    kaista(w - e, y, e - w, y, .5, 1, 0); for (const s of [1, -1]) { const A = [s * (w - e), y, s * w, y], B = [s * w, y, s * w, y + .0021], C = [s * w, y + .0021, s * (w - .0008), y + th * .62], D = [s * (w - .0008), y + th * .62, s * hw, y + th], u = s > 0 ? .492 : .008; for (const [q, o] of [[A, 1], [B, 1], [C, 2], [D, 0]]) s > 0 ? kaista(...q, u, u, o) : kaista(q[2], q[3], q[0], q[1], u, u, o); }
    kaista(-hw, y + th, hw, y + th, .5 * (.5 - hw / w / 2), .5 * (.5 + hw / w / 2), 0);
    if (i < N) for (let k = 0; k < 10; k++) { const p = i * 20 + k * 2, s = p + 20; idx.push(p, s, p + 1, p + 1, s, s + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('osa', new THREE.Float32BufferAttribute(osa, 1)); g.setIndex(idx); g.computeVertexNormals();
  const cvs = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 1920; return c; }), texs = cvs.map(c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  let cur; const paint = s => { cur = s; if (s[4] === 'hautaus') needImg(() => { if (cur === s) paint(s); }); cvs.forEach((c, k) => { drawSki(c.getContext('2d'), 320, 1920, s, k); texs[k].needsUpdate = true; }); }; paint(st);
  const dark = std({ color: '#191b1e', roughness: .4, metalness: .3 }, { key: 'pl2' }), out = [];
  for (let k = 0; k < 2; k++) {
    const o = new THREE.Group(), m = new THREE.Mesh(g, std({ map: texs[k], roughness: .3, side: THREE.DoubleSide }, SK(flex[k]))); m.castShadow = true; o.add(m);
    sido(o);
    out.push(o);
  }
  const pole = new THREE.Group(), al = std({ color: '#9aa0a6', roughness: .3, metalness: .8 }, { key: 'pl2' });
  // sauva: kapeneva putki, muotoiltu kahva sormiurineen, remmi, sompa pinnoineen ja kovametallikärki
  const V2 = (x, y) => new THREE.Vector2(x, y), sorvi = (p, n = 14) => new THREE.LatheGeometry(p.map(([r, y]) => V2(r, y)), n), kahva = [[0, .078], [.012, .077], [.0185, .071], [.02, .064], [.0165, .056]]; for (let i = 0; i <= 24; i++) { const u = i / 24; kahva.push([.0142 - .0016 * u + .0011 * Math.cos(u * 25), .05 - .125 * u]); } kahva.push([.0155, -.08], [.0155, -.086], [.0085, -.092]);
  const kr = new THREE.CatmullRomCurve3([[0, .058, .012], [0, .05, .032], [.012, .0, .046], [.016, -.07, .044], [0, -.105, .034], [-.016, -.07, .042], [-.012, .0, .042], [0, .046, .03], [0, .054, .012]].map(p => new THREE.Vector3(...p)), false), remmi = new THREE.TubeGeometry(kr, 40, .0045, 6), rp = remmi.attributes.position, rn = remmi.attributes.normal; { const c = new THREE.Vector3(); for (let i = 0; i <= 40; i++) { kr.getPointAt(i / 40, c); for (let k = 0; k <= 6; k++) { const j = i * 7 + k; rp.setX(j, c.x + (rp.getX(j) - c.x) * 1.9); rp.setZ(j, c.z + (rp.getZ(j) - c.z) * .42); rn.setZ(j, rn.getZ(j) * 2); } } }
  const pinna = [...Array(6)].map((_, i) => new THREE.BoxGeometry(.026, .0045, .0085).translate(.02, -.931, 0).rotateY(i * Math.PI / 3)), sompa = [sorvi([[.0078, -.905], [.0125, -.912], [.0125, -.936], [.0078, -.942]]), new THREE.TorusGeometry(.034, .0046, 6, 26).rotateX(Math.PI / 2).translate(0, -.932, 0), ...pinna];
  const sh = new THREE.Mesh(mergeGeo([sorvi([[.0085, -.08], [.0082, -.45], [.0062, -.93]], 12), sorvi([[.0062, -.93], [.0058, -.965], [.0036, -.972], [.003, -.988], [.0014, -.993], [0, -.993]], 10)]), al), gr = new THREE.Mesh(mergeGeo([sorvi(kahva, 18), remmi, ...sompa]), dark), ba = new THREE.Mesh(mergeGeo([sorvi([[.0083, -.2], [.0091, -.2], [.0089, -.36], [.008, -.36]], 12), sorvi([[.0075, -.6], [.0085, -.6], [.0084, -.625], [.0072, -.625]], 12)]), std({ color: '#c3131b', roughness: .35 }, { key: 'pl2' })); pole.add(sh, gr, ba); pole.children.forEach(c => { c.castShadow = true; });
  const p2 = pole.clone(); return { skis: out, poles: [pole, p2], flex, paint };
}
