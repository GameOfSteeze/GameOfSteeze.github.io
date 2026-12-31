// Kuuset kasvatetaan: runko -> oksat -> sivuoksat -> oikeat havunoksat (skannatut kuvat) + lumi muotona
import * as T from 'three'; import { rng } from './util.js';
const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
class Geo { constructor(laji) { this.laji = laji; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; } v(p, n, u, w, a) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, w); this.c.push(a, this.laji); return this.p.length / 3 - 1; }
  get tris() { return this.i.length / 3; } }
// yksi oksa: palauttaa selkärangan pisteet ja sivuoksat. dir = vaakasuunta, el = nousukulma juuressa, taipuma lumen painosta
function bough(G, S, r, o) { // o: root, az, len, el, droop, ao, C(kruunun keskipiste) , det
  const { root, az, len, el, droop } = o, N = 7, pts = []; let p = root.clone(), e = el; const h = V(Math.cos(az), 0, Math.sin(az)), side = V(-h.z, 0, h.x); let sw = (r() - .5) * .5;
  for (let i = 0; i <= N; i++) { pts.push(p.clone()); const t = i / N; e = el - droop * Math.sin(Math.min(1, t * 1.25) * 1.57) + .5 * droop * Math.max(0, t - .7) / .3; const d = h.clone().addScaledVector(side, sw * t).normalize().multiplyScalar(Math.cos(e)).addScaledVector(UP, Math.sin(e)); p.addScaledVector(d, len / N); }
  const C = new T.CatmullRomCurve3(pts), at = t => C.getPoint(t), tan = t => C.getTangent(t);
  const nrm = q => o.C ? q.clone().sub(o.C).multiply(V(1, .45, 1)).normalize().addScaledVector(UP, .55).normalize() : UP;
  const twig = (q, d, s, roll, ao) => { // havukortti: juuri q, suunta d
    const k = r() * 4 | 0, u0 = (k % 2) * .5, v0 = k < 2 ? .5 : 0, w = V().crossVectors(d, UP).normalize(), nn = V().crossVectors(w, d).normalize(); w.applyAxisAngle(d, roll); nn.applyAxisAngle(d, roll); if (r() < .5) w.negate();
    const n = nrm(q).lerp(nn.y < 0 ? nn.negate() : nn, .35).normalize(), b = [], dr = V(0, -s * .14, 0);
    const sg = o.yksi ? 1 : 2; for (let y = 0; y <= sg; y++) for (const x of [-.5, .5]) { const j = y * 2 / sg; b.push(G.v(q.clone().addScaledVector(d, s * j / 2).addScaledVector(w, x * s).addScaledVector(dr, (j / 2) ** 2), n, u0 + (x + .5) * .5, v0 + j * .25, ao * (.78 + .22 * j / 2))); }
    for (let j = 0; j < sg; j++) G.i.push(b[j * 2], b[j * 2 + 1], b[j * 2 + 2], b[j * 2 + 1], b[j * 2 + 3], b[j * 2 + 2]); };
  const pad = (P, D, w0, h0, n) => { // lumityyny käyrää pitkin
    const M = o.pm || 4, rows = []; const ph = r() * 9; for (let i = 0; i <= n; i++) { const t = i / n, q = P(t), d = D(t), s = V().crossVectors(d, UP).normalize(), f = Math.sqrt(Math.max(0, 1 - Math.abs(2 * t - 1) ** 6)) * (1 + .2 * Math.sin(ph + i * 1.7)), row = [];
      for (let j = 0; j <= M; j++) { const a = Math.PI * (j / M) , c = -Math.cos(a), y = Math.sin(a), rag = 1 + .22 * Math.sin(ph * 3 + i * 2.1 + j * 1.7); const x = c * w0 * f * (j === 0 || j === M ? rag : 1), hy = Math.pow(y, .7) * h0 * f * (.85 + .3 * Math.sin(ph + i * 1.3 + j * .9)); const pp = q.clone().addScaledVector(s, x).addScaledVector(UP, hy - Math.abs(x) * .45 + .015); row.push(S.v(pp, V(0, 0, 0), j / M, i / n, (j === 0 || j === M) ? .8 : 1)); } rows.push(row); }
    for (let i = 0; i < n; i++) for (let j = 0; j < M; j++) S.i.push(rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]); };
  const step = .13 / (o.det || 1), wid = Math.min(.95, len * .5), tw = .36 * (o.ts || 1);
  for (let x = .16 * len; x < len * .97; x += step * (.8 + r() * .4)) { const t = x / len, q = at(t), d0 = tan(t), prof = Math.min(1, t * 3.2) * (1 - t) ** .75 * 1.45;
    for (const sg of [-1, 1]) { const L = wid * prof * (.75 + .5 * r()), s = V().crossVectors(d0, UP).normalize().multiplyScalar(sg), d = d0.clone().multiplyScalar(.62).addScaledVector(s, .85).addScaledVector(UP, -.12 - .3 * r()).normalize(), n = Math.max(1, Math.round(L / (tw * .62))); const ao = o.ao * (.55 + .45 * t);
      for (let j = 0; j < n; j++) { const f = j / n, qq = q.clone().addScaledVector(d, L * f).addScaledVector(UP, -.16 * L * f * f); twig(qq, d.clone().addScaledVector(UP, -.25 * f - .15 * r()).addScaledVector(d0, .25 * (r() - .3)).normalize(), tw * (.8 + .4 * r()), (r() - .5) * 1.1, ao * (.72 + .28 * (j + 1) / n)); }
      if (r() < .5) twig(q.clone().addScaledVector(d, L * .3), d.clone().addScaledVector(UP, -1.1).normalize(), tw * .9, r() * 3, ao * .6);
      if (S && !o.vain && L > .2 && r() < (o.lumi ?? .75)) pad(f => q.clone().addScaledVector(d, L * (.05 + 1.0 * f)).addScaledVector(UP, -.16 * L * f * f + .01), () => d, (.075 + L * .09) * (o.lk || 1), .05 + .045 * r(), o.pn || 3);
    } }
  for (const a of [-.25, 0, .25]) twig(at(.93), tan(1).applyAxisAngle(UP, a).normalize(), tw * 1.05, a, o.ao);
  if (S && len > .35) pad(t => at(.1 + .9 * t), t => tan(.1 + .9 * t), (.07 + len * .055) * (o.lk || 1), .06 + .05 * Math.min(1.5, len), Math.max(3, len * (o.sn || 5) | 0));
  return C; }
export function kuusi(seed, H, o = {}) { const up = o.up || 0, r = rng(seed), G = new Geo(0), S = new Geo(1), B = new Geo(2), R = H * (o.R || .19), C = V(0, H * .36, 0), oksat = [];
  const bx = (r() - .5) * .25, bz = (r() - .5) * .25, axis = y => V(Math.sin(y / H * 2.6) * bx, y, Math.sin(y / H * 2.1) * bz);
  for (let y = .45; y < H - .25; y += (.27 + .1 * r()) * (o.vali || 1)) { const t = y / H, n = t > .85 ? 4 : (o.n || 5) + (r() * 2 | 0), a0 = r() * 6.28; for (let i = 0; i < n; i++) { const yy = y + (r() - .5) * .22, tt = yy / H, len = (R * Math.pow(1 - tt, .95) * 1.12 * (tt < .1 ? .82 : 1) + .06) * (.74 + .45 * r()), el = T.MathUtils.lerp(-.15, .75, tt ** 1.6) + (r() - .5) * .22, droop = T.MathUtils.lerp(.55, .3, tt) * (.8 + .5 * r()); oksat.push({ root: axis(yy), az: a0 + i / n * 6.28 + (r() - .5) * .5, len, el, droop, ao: .8 + .2 * tt, C, lumi: o.lumi, det: o.det, ts: (o.ts || 1) * (tt > .82 ? 1 - (tt - .82) * 2.6 : 1), pm: o.pm, pn: o.pn, sn: o.sn, lk: o.lk, yksi: o.yksi, vain: o.vain, s: r() * 1e6 | 0 }); } }
  oksat.forEach((b, i) => { if (o.harva && i % o.harva) return; bough(G, S, rng(b.s), b); });
  // latva
  const top = axis(H - .3); for (let k = 0; k < 2; k++) bough(G, null, r, { root: axis(H - .5), az: k * 1.6, len: .62, el: 1.5, droop: .04, ao: 1, C, ts: .5, det: .8 });
  const M = 10; for (let i = 0; i <= 12; i++) { const y = i / 12 * (H - .1) - (i ? 0 : up + .3), q = axis(y), rr = .02 + H * .0155 * (1 - i / 12) * (i ? 1 : 1.35); for (let j = 0; j <= M; j++) { const a = j / M * 6.2832; B.v(q.clone().add(V(Math.cos(a) * rr, 0, Math.sin(a) * rr)), V(Math.cos(a), 0, Math.sin(a)), j / M, y * .6, .7); } } for (let i = 0; i < 12; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j; B.i.push(a, a + M + 1, a + 1, a + 1, a + M + 1, a + M + 2); }
  return yhteen([G, S, B], up, o.taso || 0); }
// kolme osaa yhdeksi verkoksi: yksi piirtokutsu puulajia ja tarkkuutta kohti
function yhteen(L, up, taso) {
  const P = [], N = [], U = [], C = [], I = []; for (const g of L) { const b = P.length / 3; if (g.laji === 1) { g.n.fill(0); const a = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), p = g.p; for (let i = 0; i < g.i.length; i += 3) { const [x, y, z] = [g.i[i] * 3, g.i[i + 1] * 3, g.i[i + 2] * 3]; a.set(p[y] - p[x], p[y + 1] - p[x + 1], p[y + 2] - p[x + 2]); c.set(p[z] - p[x], p[z + 1] - p[x + 1], p[z + 2] - p[x + 2]); d.crossVectors(a, c); for (const q of [x, y, z]) { g.n[q] += d.x; g.n[q + 1] += d.y; g.n[q + 2] += d.z; } } }
    for (const v of g.p) P.push(v); for (const v of g.n) N.push(v); for (const v of g.u) U.push(v); for (let i = 0; i < g.c.length; i += 2) C.push(g.c[i], g.c[i + 1] + taso * 10); for (const v of g.i) I.push(v + b); }
  for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; P[i + 1] += up; }
  const n8 = new Int8Array(N.length / 3 * 4); for (let i = 0, j = 0; i < N.length; i += 3, j += 4) for (let k = 0; k < 3; k++) n8[j + k] = Math.round(N[i + k] * 127);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(n8, 4, true)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('laji', new T.Float32BufferAttribute(C, 2)); g.setIndex(I); g.osat = L.map(x => x.tris); return g;
}
// tarkkuudet lähimmästä kauimmaiseen: sama luuranko, vähemmän ja isompia havuja
// Jokaisella tasolla on samat oksat ja lumityynyt, vain karkeampina: muuten puu näyttäisi saavan lumen vasta lähellä.
export const TASOT = [{ pm: 3 }, { det: .42, ts: 1.6, pm: 2, pn: 1, sn: 4, yksi: 1 }, { det: .25, ts: 2.2, pm: 2, pn: 1, sn: 2.4, lk: 1.05, yksi: 1 }, { det: .15, ts: 3.1, pm: 2, pn: 1, sn: 1.2, harva: 2, lk: 1.4, yksi: 1 }];
