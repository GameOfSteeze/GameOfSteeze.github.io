// Loojis Parkin vuoret: Teton-vuoriston mitattu korkeusdata (USGS 3DEP, vapaa käyttö), sommiteltu rinteen ympärille.
// Verkko 1025 × 1025, väli 15 m, x -7680..7680 ja d -3840..11520. Korkeus 0,25 m portain erotuksina rivin suunnassa.
export const VN = 1025, VS = 15, VX = -7680, VD = -3840;
let H = null;
try {
  const u = new URL('../maps/tetonit.bin', import.meta.url), node = globalThis.process?.versions?.node;
  const raw = node ? new Uint8Array((await import('node:' + 'fs')).readFileSync(u)) : new Uint8Array(await (await fetch(u)).arrayBuffer());
  const b = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = VN * VN, B = new Uint8Array(b); H = new Float32Array(n);
  for (let j = 0, k = 0; j < VN; j++) { let v = j ? H[(j - 1) * VN] * 4 : 0; for (let i = 0; i < VN; i++, k++) { v += ((B[k] | B[k + n] << 8) << 16) >> 16; H[k] = v / 4; } }
} catch (e) { console.warn('vuoret', e); }
const H0 = H; let laji = '';
// Sama mitattu data toisen mapin vuorina: peilattu itä-länsi ja jyrkempi. k = [peili, korkeuskerroin tason -250 yläpuolella]
export const VUOP = -250;
export function asetaVuoret(k) {
  const l = k ? k.join() : ''; if (l === laji || !H0) return; laji = l; if (!k) { H = H0; return; }
  H = new Float32Array(H0.length); for (let j = 0, q = 0; j < VN; j++) for (let i = 0; i < VN; i++, q++) { const h = H0[k[0] ? j * VN + VN - 1 - i : q]; H[q] = h > VUOP ? VUOP + (h - VUOP) * k[1] : h; }
}
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
// Korkein kohta lähellä pistettä: [x, d, korkeus]
export function huippu(x, d, r) { let b = [x, d, -1e9]; if (H) for (let j = -r; j <= r; j += VS) for (let i = -r; i <= r; i += VS) { const h = luku(x + i, d + j); if (h > b[2]) b = [x + i, d + j, h]; } return b; }
// Pienoisvuori: oikean huipun muoto pienemmässä koossa rinteen viereisiin kallioihin. k = koko, tulos 0..n metriä
export function pikkuvuori(x, d, X, D, x0, d0, k, pohja) { return H ? Math.max(0, luku(X + (x - x0) / k, D - (d - d0) / k) - pohja) * k : 0; }
export function vuoret(x, d, h, m) {
  if (globalThis.VDUMP) { globalThis.VDUMP.m = m; return h; }
  return H ? luku(x, d) : h;
}
function luku(x, d) {
  const u = Math.min(VN - 3.001, Math.max(1, (x - VX) / VS)), v = Math.min(VN - 3.001, Math.max(1, (d - VD) / VS)), i = u | 0, j = v | 0, s = u - i, t = v - j;
  const r = k => { const o = k * VN + i; return cr(H[o - 1], H[o], H[o + 1], H[o + 2], s); };
  return cr(r(j - 1), r(j), r(j + 1), r(j + 2), t);
}
export const vuoriH = () => H;
// Verkko, jossa kolmioita on siellä missä harjanteita: oikea alue jaetaan kahtia, kunnes virhe ruudulla on pieni (RTIN).
// raja = sallittu virhe metreinä 700 metrin päässä, B = lähiverkon alue, jonka ympäri jaetaan aina hienoksi
export function vuoriverkko(raja, B, ohita) {
  const T = VN - 1, nT = T * T * 2 - 2, nP = nT - T * T, E = new Float32Array(VN * VN);
  const near = (x, d) => Math.max(Math.abs(x) - 0, 0) ** 2 + Math.max(-d, d - 1500, 0) ** 2;
  for (let q = nT - 1; q >= 0; q--) {
    let id = q + 2, ax = 0, ay = 0, bx = 0, by = 0, cx = 0, cy = 0; if (id & 1) bx = by = cx = T; else ax = ay = cy = T;
    while ((id >>= 1) > 1) { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (id & 1) { bx = ax; by = ay; ax = cx; ay = cy; } else { ax = bx; ay = by; bx = cx; by = cy; } cx = mx; cy = my; }
    const mx = (ax + bx) >> 1, my = (ay + by) >> 1, k = my * VN + mx; let e = E[k];
    if (!e) { const x = VX + mx * VS, d = VD + my * VS; e = Math.abs((H[ay * VN + ax] + H[by * VN + bx]) / 2 - H[k]) / Math.max(1, Math.sqrt(near(x, d)) / 700) + 1e-6; if (x > B[0] - 60 && x < B[1] + 60 && d > B[2] - 60 && d < B[3] + 60) { const u = Math.min(x - B[0], B[1] - x, d - B[2], B[3] - d); e = u < 110 ? 1e6 : 0; } }
    if (q < nP) { const l = ((ay + cy) >> 1) * VN + ((ax + cx) >> 1), r = ((by + cy) >> 1) * VN + ((bx + cx) >> 1); e = Math.max(e, E[l], E[r]); } if (e > E[k]) E[k] = e;
  }
  const id = new Int32Array(VN * VN).fill(-1), P = [], I = []; const v = (i, j) => { const k = j * VN + i; if (id[k] < 0) { id[k] = P.length; P.push(k); } return id[k]; };
  const go = (ax, ay, bx, by, cx, cy) => { const mx = (ax + bx) >> 1, my = (ay + by) >> 1; if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1 && E[my * VN + mx] > raja) { go(cx, cy, ax, ay, mx, my); go(bx, by, cx, cy, mx, my); } else if (!ohita(VX + VS * (ax + bx + cx) / 3, VD + VS * (ay + by + cy) / 3)) I.push(v(ax, ay), v(cx, cy), v(bx, by)); };
  go(0, 0, T, T, T, 0); go(T, T, 0, 0, 0, T);
  const n = P.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), aux = new Float32Array(n * 4);
  P.forEach((k, q) => { const i = k % VN, j = (k - i) / VN, a = Math.max(i - 1, 0), b = Math.min(i + 1, T), c = Math.max(j - 1, 0), e = Math.min(j + 1, T), gx = (H[j * VN + b] - H[j * VN + a]) / ((b - a) * VS), gd = (H[e * VN + i] - H[c * VN + i]) / ((e - c) * VS), l = 1 / Math.hypot(gx, 1, gd); pos[q * 3] = VX + i * VS; pos[q * 3 + 1] = H[k]; pos[q * 3 + 2] = -(VD + j * VS); nor[q * 3] = -gx * l; nor[q * 3 + 1] = l; nor[q * 3 + 2] = gd * l; aux[q * 4 + 3] = pos[q * 3]; });
  return { pos, nor, aux, idx: I };
}
// Vuorten isot varjot auringon suunnasta: kuljetaan ruudukko kerran läpi auringosta poispäin ja kannetaan harjan varjoa mukana
export function vuorivarjo(sx, sy, sd, out) {
  const t = sy / Math.max(1e-4, Math.hypot(sx, sd)), X = Math.abs(sx) > Math.abs(sd), f = X ? sd / Math.abs(sx) : sx / Math.abs(sd), up = (X ? sx : sd) > 0, L = VS * Math.hypot(1, f) * t; let A = new Float32Array(VN).fill(-1e9), C = new Float32Array(VN);
  for (let a = 0; a < VN; a++) { const u = up ? VN - 1 - a : a; for (let w = 0; w < VN; w++) { const p = Math.min(VN - 1, Math.max(0, w + f)), i = p | 0, r = p - i, e = A[i] * (1 - r) + A[Math.min(VN - 1, i + 1)] * r - L, k = X ? w * VN + u : u * VN + w, h = H[k]; const s = (e - h) / 34 + .5; out[k] = 255 * (1 - Math.min(1, Math.max(0, s))); C[w] = e > h ? e : h; } [A, C] = [C, A]; }
  return out;
}
