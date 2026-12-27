// Seinät, joissa on oikea syvyys: pyöreät hirret, limittyvät laudat ja elementtien saumat geometriana.
// uv on metreinä kuten wallBoxissa (x + 90 tai z + 50, korkeus alhaalta), joten valokuvapinnat osuvat samoihin kohtiin.
import * as THREE from 'three';
import * as W from './world.js';
import { noise } from './util.js';
export const LOG = .21, BOARD = .16;
const F = [0, .06, .2, .5, .8, .94];
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(x, y, z, nx, ny, nz, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); return this.p.length / 3 - 1; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; }
}
// neljä sivua: s = pituus, o = etäisyys keskeltä. at(u, y, syvyys) antaa pisteen, nor(kulku, ylös, ulos) normaalin
const sides = (w, l) => [[l, 0, 1], [l, 0, -1], [w, 1, 1], [w, 1, -1]].map(([s, z, e]) => ({ s, z, at: (u, y, d) => z ? [u, y, e * (l / 2 - d)] : [e * (w / 2 - d), y, u], nor: (a, b, c) => z ? [a, b, e * c] : [e * c, b, a], uv: u => u + (z ? 90 : 50), flip: z ? e < 0 : e > 0 }));
const quad = (B, S, a, b, c, d) => S.flip ? B.i.push(a, c, b, b, c, d) : B.i.push(a, b, c, b, d, c);
// h alkaa nollasta. gable = päätykolmion korkeus z-päissä (0 = ei ole)
export function relief(kind, w, h, l, gable = 0) {
  const B = new Buf();
  for (const S of sides(w, l)) {
    const top = h + (S.z ? gable : 0), half = y => y <= h ? S.s / 2 : S.s / 2 * Math.max(0, 1 - (y - h) / gable);
    if (kind === 'timber') {
      const n = Math.ceil(top / LOG); let pr = null; for (let k = 0; k < n; k++) for (const f of F) { const y = Math.min(top, (k + f) * LOG), c = f * 2 - 1, r = Math.sqrt(Math.max(0, 1 - c * c)), d = .07 * (1 - r), H = half(y), N = S.nor(0, c * .8, Math.max(.25, r)), row = [-H, 0, H].map(u => B.v(...S.at(u, y, d + (u ? 0 : .006 * noise(k * 3.1, w))), ...N, S.uv(u), y)); if (pr) for (let j = 0; j < 2; j++) quad(B, S, pr[j], pr[j + 1], row[j], row[j + 1]); pr = row; }
    } else if (kind === 'plank') {
      const n = Math.round(S.s / BOARD); for (let i = 0; i < n; i++) { const a = -S.s / 2 + i * S.s / n, b = a + S.s / n, d = i % 2 ? .035 : .004 * noise(i * 1.7, l), ty = u => S.z && gable ? h + gable * (1 - Math.abs(u) / (S.s / 2)) : h, ua = S.uv(Math.round((a + S.s / 2) / BOARD) * BOARD + .003), ub = ua + BOARD - .006, N = S.nor(0, 0, 1); const m = [B.v(...S.at(a, 0, d), ...N, ua, 0), B.v(...S.at(b, 0, d), ...N, ub, 0), B.v(...S.at(a, ty(a), d), ...N, ua, ty(a)), B.v(...S.at(b, ty(b), d), ...N, ub, ty(b))]; quad(B, S, ...m);
        if (!(i % 2)) for (const e of [0, 1]) { const u = e ? b : a, M = S.nor(e ? 1 : -1, 0, 0), t = ty(u), U = e ? ub : ua, q = [B.v(...S.at(u, 0, d), ...M, U, 0), B.v(...S.at(u, 0, .04), ...M, U, 0), B.v(...S.at(u, t, d), ...M, U, t), B.v(...S.at(u, t, .04), ...M, U, t)]; if (e) quad(B, S, ...q); else quad(B, S, q[1], q[0], q[3], q[2]); } }
    } else {
      // betonielementit 3 x 2,9 m: viistetty reuna ja syvä sauma, uv pysyy samassa ruudukossa
      const PX = 3, PY = 2.9, g = .035, bv = .045, dp = .06, u0 = S.uv(-S.s / 2), u1 = S.uv(S.s / 2); for (let i = Math.floor(u0 / PX); i * PX < u1; i++) for (let j = 0; j * PY < top; j++) { const a = Math.max(u0, i * PX), b = Math.min(u1, (i + 1) * PX), y0 = j * PY, y1 = Math.min(top, y0 + PY); if (b - a < .15 || y1 - y0 < .15) { continue; } const R = [[a, b, y0, y1, dp], [a + g, b - g, y0 + g, y1 - g, dp], [a + g + bv, b - g - bv, y0 + g + bv, y1 - g - bv, 0]], ring = R.map(([p, q, r, t, d], k) => [[p, r, -1, -1], [q, r, 1, -1], [p, t, -1, 1], [q, t, 1, 1]].map(([u, y, su, sy]) => B.v(...S.at(u - S.uv(0), y, d), ...S.nor(k ? su * .35 : 0, k ? sy * .35 : 0, .9), u, y))); const e = [[0, 1], [1, 3], [3, 2], [2, 0]]; for (let k = 0; k < 2; k++) for (const [p, q] of e) quad(B, S, ring[k][p], ring[k][q], ring[k + 1][p], ring[k + 1][q]); const N = S.nor(0, 0, 1), c = [0, 1, 2, 3].map(k => { const [p, q, r, t] = R[2]; return B.v(...S.at((k % 2 ? q : p) - S.uv(0), k > 1 ? t : r, 0), ...N, k % 2 ? q : p, k > 1 ? t : r); }); quad(B, S, ...c); }
    }
  }
  return B.geo();
}
// ristinurkat: hirsien päät työntyvät vuorotellen ulos
export function logEnds(w, h, l) { const L = []; const n = Math.floor(h / LOG); for (let k = 0; k < n; k++) { const y = (k + .5) * LOG, x = k % 2; for (const a of [-1, 1]) for (const b of [-1, 1]) { const g = new THREE.CylinderGeometry(LOG * .5, LOG * .5, .3, 9, 1); if (x) g.rotateZ(Math.PI / 2).translate(a * (w / 2 + .1), y, b * (l / 2 - .1)); else g.rotateX(Math.PI / 2).translate(a * (w / 2 - .1), y, b * (l / 2 + .1)); const u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, 90 + p.getX(i) + p.getZ(i), p.getY(i)); L.push(g); } } return L; }
// lumikinos rakennuksen juurella: seuraa maata, korkeus ja leveys vaihtelevat. out = pohjan puolikkaat, round = pyöreä pohja
export function berm(x, d, hw, hl, ry = 0, H = .55, round = false, ins = -.12) {
  const c = Math.cos(ry), s = Math.sin(ry), P = [], I = [], U = [], per = round ? Math.PI * 2 * hw : 4 * (hw + hl), N = Math.max(16, Math.round(per / .55)), C = [ins, .1, .3, .55, .8, 1], m = C.length, seed = x * .37 + d * .11;
  for (let i = 0; i < N; i++) { let px, pz, nx, nz; const t = i / N; if (round) { const a = t * Math.PI * 2; nx = Math.cos(a); nz = Math.sin(a); px = nx * hw; pz = nz * hw; } else { let q = t * per; const E = [[-hw, -hl, 1, 0, 0, -1, 2 * hw], [hw, -hl, 0, 1, 1, 0, 2 * hl], [hw, hl, -1, 0, 0, 1, 2 * hw], [-hw, hl, 0, -1, -1, 0, 2 * hl]]; let k = 0; while (k < 3 && q > E[k][6]) q -= E[k++][6]; const e = E[k], L = e[6], f = 1.1; px = e[0] + e[2] * q; pz = e[1] + e[3] * q; nx = e[4]; nz = e[5]; const w0 = q < f ? .5 * (1 - q / f) : q > L - f ? -.5 * (1 - (L - q) / f) : 0; nx -= e[2] * w0 * 1.6; nz -= e[3] * w0 * 1.6; const l = Math.hypot(nx, nz); nx /= l; nz /= l; }
    const k = noise(seed + px * .45, seed + pz * .45), a = H * (.35 + 1.1 * k), wd = .7 + 1.5 * noise(seed + 7 + px * .3, pz * .3); for (const u of C) { const r = u * wd, X = px + nx * r, Z = pz + nz * r, wx = x + X * c + Z * s, wz = -d - X * s + Z * c, y = W.height(wx, -wz) + (u >= 1 ? -.12 : a * Math.pow(1 - Math.max(0, u), 1.7) + .05 * noise(wx * 2.3, wz * 2.3)); P.push(wx, y, wz); U.push(0, 0); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = ((i + 1) % N) * m + j; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(2) < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); } return g;
}
// jääpuikko: epätasainen, tyvestä paksu ja kärjestä terävä
export function icicle(ln, seed) { const g = new THREE.LatheGeometry([[.001, 0], [.12, .12], [.34, .4], [.5, .62], [.8, .86], [1.25, 1]].map(([r, y], i) => new THREE.Vector2(Math.max(.001, r * (.014 + ln * .045) * (1 + .3 * noise(seed, i * 3.1))), y * ln)), 7); return g.translate(0, -ln, 0); }
