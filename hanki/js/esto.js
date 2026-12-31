// Oikeiden kivien ja jään pinta karkeana ruudukkona: laskija ei pääse niiden läpi eikä kamera niiden sisään.
// Sarake = 25 cm x 25 cm, bitti = 40 cm viipale maanpinnasta ylöspäin. K = kaikille kova, S = vain kamera väistää (seinät ja rakenteet).
import * as THREE from 'three'; import * as W from './world.js';
const C = .25, V = .4, PU = 46, N = Math.round(PU * 2 / C); let K = null, S = null, L = 0, D0 = -20;
const KOVA = /^(rock|satukivi|jaatikko2?[~{]|jaatikko2?$|cavI|kirkko|porttikivi|jaaputous|mals|louhos|railoJ)/, SEINA = /^(wall-|satuhirsi|louhirsi|conc|si~|porttihirsi|plank|kaide)/;
const avain = m => m.customProgramCacheKey ? m.customProgramCacheKey() : '';
let ajo = 0, seur = null; export const seuraa = () => { seur = {}; return (x, d) => { const j = Math.floor((d - D0) / C), i = Math.floor((x - W.cx(D0 + (j + .5) * C) + PU) / C); return Object.keys(seur[j * N + i] || {}).join(); }; };
 export function tyhjenna() { ajo++; K = S = null; W.kivet(null); }
/** Rakennetaan paloina latauksen aikana, jotta kuva ei pysähdy. tauko() palauttaa lupauksen. */
export async function rakenna(scene, tauko, pala = 24) {
  tyhjenna(); const nyt = ajo; L = Math.ceil((W.LEN + 100) / C); const k = new Uint32Array(N * L), s = new Uint32Array(N * L), list = [], sp = new THREE.Sphere(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), cxT = new Float32Array(L), hT = new Float32Array(N * L).fill(NaN);
  for (let j = 0; j < L; j++) cxT[j] = W.cx(D0 + (j + .5) * C); scene.updateMatrixWorld(true);
  (function kay(o) { if (!o.visible && !o.userData.lod || o.userData.eiEsto) return; if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position) { const m = [].concat(o.material)[0], a = avain(m); if (!m.transparent && !m.isShaderMaterial) { const t = KOVA.test(a) ? k : SEINA.test(a) ? s : null; if (t) list.push([o, t, a.slice(0, 14)]); } } for (const c of o.children) kay(c); })(scene);
  let T = null, nyk = ''; const merk = (x, y, z) => { const j = Math.floor((-z - D0) / C); if (j < 0 || j >= L) return; const i = Math.floor((x - cxT[j] + PU) / C); if (i < 0 || i >= N) return; const q = j * N + i; let h = hT[q]; if (h !== h) h = hT[q] = W.height(x, -z); const b = Math.floor((y - h) / V); if (b >= 0 && b < 31) { T[q] |= 1 << b; if (seur && T === k && b > 0 && b < 4) (seur[q] ||= {})[nyk] = 1; } };
  let t0 = performance.now(); const VN = {};
  for (const [o, t, nimi] of list) { const g = o.geometry, p = g.attributes.position, P = p.array, st = p.isInterleavedBufferAttribute ? 0 : p.itemSize, ix = g.index?.array; if (!st || p.normalized) continue; g.boundingSphere || g.computeBoundingSphere(); for (let n = 0; n < (o.isInstancedMesh ? o.count : 1); n++) {
    if (o.isInstancedMesh) { o.getMatrixAt(n, I); M.multiplyMatrices(o.matrixWorld, I); } else M.copy(o.matrixWorld); sp.copy(g.boundingSphere).applyMatrix4(M); const d = -sp.center.z; if (d + sp.radius < D0 || d - sp.radius > W.LEN + 80 || sp.radius < .35 || sp.radius < 40 && Math.abs(sp.center.x - W.cx(d)) - sp.radius > PU) continue;
    const cnt = ix ? ix.length : p.count, e = M.elements, X = i => e[0] * P[i] + e[4] * P[i + 1] + e[8] * P[i + 2] + e[12], Y = i => e[1] * P[i] + e[5] * P[i + 1] + e[9] * P[i + 2] + e[13], Z = i => e[2] * P[i] + e[6] * P[i + 1] + e[10] * P[i + 2] + e[14]; T = t; if (seur) nyk = nimi;
    for (let a = 0; a < cnt; a += 3) {
      if (!(a % 24000) && performance.now() - t0 > pala) { await tauko(); if (nyt !== ajo) return; t0 = performance.now(); }
      const i0 = (ix ? ix[a] : a) * st, az = Z(i0), j = (-az - D0) / C; if (j < -40 || j > L + 40) continue; const jj = j < 0 ? 0 : j >= L ? L - 1 : j | 0, ax = X(i0); if (Math.abs(ax - cxT[jj]) > PU + 10) continue;
      const i1 = (ix ? ix[a + 1] : a + 1) * st, i2 = (ix ? ix[a + 2] : a + 2) * st, ay = Y(i0), bx = X(i1), by = Y(i1), bz = Z(i1), cx = X(i2), cy = Y(i2), cz = Z(i2), q = Math.max((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, (cx - bx) ** 2 + (cy - by) ** 2 + (cz - bz) ** 2, (ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2), m = Math.min(60, Math.ceil(Math.sqrt(q) / (C * 1.2)));
      if (m <= 1) { merk((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3); continue; }
      for (let u = 0; u <= m; u++) for (let w = 0; w <= m - u; w++) { const f = u / m, h = w / m, r = 1 - f - h; merk(ax * r + bx * f + cx * h, ay * r + by * f + cy * h, az * r + bz * f + cz * h); } } } }
  K = k; S = s; W.kivet(ulos);
}
// Pisteen (x, d) ympäriltä säteellä R: viipaleet korkeuksilta a..b. Palauttaa suunnan ulos ja siirtymän.
const O = { o: { r: 1, h: 2, y: 0, kivi: 1 } }; function haku(t, u, x, d, R, a, b) {
  const h = W.height(x, d), b0 = Math.floor((a - h) / V), b1 = Math.floor((b - h) / V); if (b1 < 0 || b0 > 30) return null; const lo = Math.max(0, b0), hi = Math.min(30, b1), m = (2 ** (hi - lo + 1) - 1) * 2 ** lo >>> 0, r = Math.ceil(R / C), j0 = Math.floor((d - D0) / C); let sx = 0, sd = 0, n = 0, min = 9;
  for (let j = j0 - r; j <= j0 + r; j++) { if (j < 0 || j >= L) continue; const dc = D0 + (j + .5) * C, cx = W.cx(dc), i0 = Math.floor((x - cx + PU) / C); for (let i = i0 - r; i <= i0 + r; i++) { if (i < 0 || i >= N) continue; const q = j * N + i; if (!((t[q] | (u ? u[q] : 0)) & m)) continue; const dx = x - (cx - PU + (i + .5) * C), dd = d - dc, l = Math.hypot(dx, dd); if (l > R) continue; const w = 1 - l / (R + .01); sx += dx / (l || 1) * w; sd += dd / (l || 1) * w; n++; if (l < min) min = l; } }
  if (!n) return null; const l = Math.hypot(sx, sd); if (l < 1e-4) { O.nx = 0; O.nd = -1; } else { O.nx = sx / l; O.nd = sd / l; } O.o.y = h; O.x = x + O.nx * (R - min); O.d = d + O.nd * (R - min); return O;
}
const ulos = (x, y, d, rad) => K && haku(K, null, x, d, Math.min(rad, .4) + .15, y + .5, y + 1.5);
/** Onko kameran tiellä kiveä, jäätä tai seinää pisteessä (x, y, d)? */
export const tiella = (x, y, d) => !!K && !!haku(K, S, x, d, .36, y - .3, y + .3);
export const tilasto = () => { if (!K) return null; let a = 0, b = 0; for (let i = 0; i < K.length; i++) { if (K[i]) a++; if (S[i]) b++; } return [a, b, K.length]; };
