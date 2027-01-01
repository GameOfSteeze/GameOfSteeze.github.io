// Rinteen muoto ja suorituspaikat. d = matka alamäkeen (d = -z), x = oikealle.
import { pikkuvuori, huippu, asetaVuoret } from './vuoret.js';
import { clamp, lerp, smooth, noise, ridged } from './util.js';
import { MAPS } from './maps.js';

export let LEN = 1480;              // rinteen pituus metreinä
export const HALF = 24;             // tampatun alueen puolikas
export let TAKA = 0;                 // rinteen takaraja: tästä eteenpäin vauhti hiipuu
export let LODGE = null, SHOP = null, STORE = null;
export let LIFTBOT = 0, LIFTGATE = 0;   // ala-aseman paikka ja portti, josta hissi ottaa kyytiin
export let LIFTX = HALF + 19;        // tuolihissin linja rinteen vieressä
export const LAMP_GAP = 72;         // valopylväiden väli
export let MAP = MAPS[0], SEA = -1e4;

const P0 = -400, PN = 5200, prof = new Float64Array(PN + 1);
const base = d => { const S = MAP.sl; for (let i = 1; i < S.length; i++) if (d < S[i][0]) { const a = S[i - 1], b = S[i]; return lerp(a[1], b[1], clamp((d - a[0]) / (b[0] - a[0]))); } return 0; };
// Vuoren reuna: jyrkänne, jonka alla kaareva alastulo. b = [matka, pudotus, jyrkänteen pituus, alastulon pituus]
export let BIG = null; export const slopeOf = d => slopeAt(d); const slopeAt = d => { let s = base(d); if (BIG) { const t = d - BIG.d; if (t > -60 && t < 0) s *= 1 - .55 * smooth(-60, -20, t); else if (t >= 0 && t < BIG.a) s = lerp(BIG.k, BIG.k * .9, t / BIG.a) * smooth(0, 1.5, t) + s * (1 - smooth(0, 1.5, t)); else if (t >= BIG.a && t < BIG.a + BIG.L) { const u = (t - BIG.a) / BIG.L; s = lerp(BIG.k * .9, s, 1 - (1 - u) * (1 - u) * (1 + .6 * u)); } } return s; };
const profile = d => { const t = clamp(d - P0, 0, PN - 1.001), i = Math.floor(t); return lerp(prof[i], prof[i + 1], t - i); };
// --- Rinteen kulku: keskilinja mutkittelee, leveys vaihtelee ja kaarteet kallistuvat ---
const LN = 1800, CX = new Float32Array(LN), CK = new Float32Array(LN), HW = new Float32Array(LN), GU = new Float32Array(LN);
const tab = (T, d) => { const t = clamp(d, 0, LN - 1.001), i = Math.floor(t); return lerp(T[i], T[i + 1], t - i); };
export const cx = d => tab(CX, d), hw = d => tab(HW, d);
// Rinne voi haarautua: haarat = [{ a, b, x: [[d, x]...], w: [[d, puolileveys]...] }], x maailmassa. Haara alkaa ja päättyy päärinteen sisään.
const HB = []; export const haaraNyt = (d, m = 0) => HB.findIndex(h => d > h.a - m && d < h.b + m), hx = (i, d) => tab(HB[i].X, d), hhw = (i, d) => tab(HB[i].W, d), haarat = HB;
const ulos = (x, d) => { let e = 1e9; for (const h of HB) if (d > h.a && d < h.b) e = Math.min(e, Math.abs(x - tab(h.X, d)) - tab(h.W, d)); return e; };   // metriä haaran reunan ulkopuolella
export const haarassa = (x, d) => ulos(x, d) < 0 && Math.abs(x - cx(d)) > hw(d);
export const lat = (x, d) => Math.min(Math.abs(x - tab(CX, d)) - tab(HW, d), HB.length ? ulos(x, d) : 1e9) + HALF;                    // etäisyys keskeltä niin, että reuna on aina HALF
// --- Viimeinen juna (Takapiha): rata kulkee asemalta rinteen vasenta reunaa, ylittää rinteen kivisiltaa pitkin ja painuu oikealla tunneliin.
// rata = { a, b: ylitys, nousu: tästä alkaen rata laskee loivemmin kuin rinne, g: radan lasku, loppu: tunnelin suu, d0, d1 }
export let RATA = null; export const KATTO = 3.92, JUNAL = 74;      // katon korkeus kiskoista ja junan pituus
const rTab = (T, d) => { const t = clamp(d - RATA.d0, 0, RATA.n - 1.001), i = Math.floor(t); return lerp(T[i], T[i + 1], t - i); };
export const rataX = d => rTab(RATA.X, d), rataY = d => rTab(RATA.Y, d), rataS = d => rTab(RATA.S, d);
// kohta radalla matkan s päässä: x, y, d ja suunta
export function rataAt(s, o = {}) { const R = RATA, S = R.S; let a = 0, b = R.n - 1; s = clamp(s, 0, S[b] - .01); while (b - a > 1) { const m = (a + b) >> 1; if (S[m] <= s) a = m; else b = m; } const t = (s - S[a]) / (S[b] - S[a]), l = S[b] - S[a]; o.x = lerp(R.X[a], R.X[b], t); o.y = lerp(R.Y[a], R.Y[b], t); o.d = R.d0 + a + t; o.tx = (R.X[b] - R.X[a]) / l; o.ty = (R.Y[b] - R.Y[a]) / l; o.td = 1 / l; return o; }
function makeRata() {
  const c = MAP.rata; RATA = null; if (!c) return; const n = c.d1 - c.d0 + 1, R = RATA = { ...c, n, X: new Float32Array(n), Y: new Float32Array(n), S: new Float32Array(n), t: { s: 0, v: 0, k: 0, on: 0 } };
  for (let i = 0; i < n; i++) { const d = c.d0 + i; R.X[i] = cx(d) + lerp(-hw(d) - c.o, c.sivu ? lerp(hw(d) + c.o2, c.sivu, smooth(c.loppu + 8, c.ulos, d)) : hw(d) + c.o2, smooth(c.a, c.b, d)); R.Y[i] = d <= c.nousu ? profile(d) + .5 : R.Y[i - 1] - lerp(slopeAt(d), c.g, smooth(c.nousu, c.nousu + 26, d)); } if (c.ulos) { const a = c.loppu - c.d0 + 4, b = c.ulos - c.d0, ya = R.Y[a], yb = profile(c.ulos) + .5; for (let i = a; i < n; i++) R.Y[i] = i < b ? lerp(ya, yb, lerp((i - a) / (b - a), smooth(a, b, i), .5)) : profile(c.d0 + i) + .5; }
  for (let k = 0; k < 3; k++) for (const T of [R.X, R.Y]) { const o = T.slice(); for (let i = 4; i < n - 4; i++) { let q = 0; for (let j = -4; j <= 4; j++) q += o[i + j]; T[i] = q / 9; } }
  for (let i = 1; i < n; i++) R.S[i] = R.S[i - 1] + Math.hypot(R.X[i] - R.X[i - 1], R.Y[i] - R.Y[i - 1], 1);
  const pts = [], s = [0]; for (let d = c.k0; d <= c.k1; d += 2) pts.push({ x: rataX(d), y: rataY(d) + KATTO, z: -d }); for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; s.push(s[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
  R.katto = { kind: 'box', juna: 1, free: 1, half: 1.1, name: 'Viimeinen juna', col: 0, x: rataX(c.k0), d: c.k0, d1: c.k1, pts, s, len: s.at(-1) }; R.K = [R.katto];
}
// Juna: seuraa laskijaa niin, että katto on hypättävissä. alku = asemalla, kulku, poissa
export const junaS = s => rataAt(s), junaPaikka = () => RATA.t.s;      // t.s = veturin keula radalla
export function junaStep(dt, d, v, katolla) {
  const R = RATA, T = R.t; if (d < 6) { T.on = 0; T.k = 0; T.v = 0; T.pe = 0; T.s = rataS(R.lahto); return ''; } if (T.k === 2) return ''; let e = '';
  if (!T.on) { T.on = 1; T.s = rataS(R.lahto); e = 'lahto'; } T.k = 1;
  const me = rataS(clamp(d, R.d0 + 1, R.d1 - 1)), goal = me + (katolla ? 34 : 38), want = clamp(v + (goal - T.s) * .55, 5, 27); T.v += clamp(want - T.v, -7 * dt, 5.5 * dt); T.s += T.v * dt;
  if (R.seis) { const j = rataS(R.seis) - T.s; if (j < 90) { const vm = Math.sqrt(Math.max(0, 2 * 2.6 * j)); if (T.v > vm) { T.v = vm; if (j < .15 && !T.pe) { T.pe = 1; e = 'perilla'; } } T.s = Math.min(T.s, rataS(R.seis)); } if (d > 640) { T.k = 2; e = 'poissa'; } return e; }
  if (T.s - JUNAL > rataS(R.loppu) + 6) { T.k = 2; e = 'poissa'; } return e;
}
export const junaKohdalla = (s, m = 0) => { const T = RATA?.t; return !!T && T.k < 2 && s < T.s - 13.5 + m && s > T.s - JUNAL + .6 - m; };      // vaunujen katto, ei veturi
// Junan kylki: laskija ei mene läpi. Palauttaa saman muodon kuin pushOut
const JP = {}, JA = {}; export function junaOsuma(x, y, d) {
  const R = RATA; if (!R || R.t.k === 2 || d < R.d0 + 2 || d > R.loppu && !(R.ulos && d > R.ulos && d < R.d1 - 2)) return null; const X = rataX(d), Y0 = rataY(d); if (Math.abs(x - X) > 2.6 || y > Y0 + KATTO - .35 || y < Y0 - 1.6) return null; const s = rataS(d); if (s > R.t.s || s < R.t.s - JUNAL) return null;
  rataAt(s, JA); const l = Math.hypot(JA.tx, JA.td), nx = JA.td / l, nd = -JA.tx / l, off = (x - X) * nx, k = off < 0 ? -1 : 1, a = 1.75 - Math.abs(off); if (a <= 0) return null; JP.nx = nx * k; JP.nd = nd * k; JP.x = x + JP.nx * a; JP.d = d + JP.nd * a; JP.o = R.t; return JP;
}
export const wx = (x, d) => tab(CX, d) + x + Math.sign(x) * (tab(HW, d) - HALF) * smooth(HALF - 14, HALF - 2, Math.abs(x));   // kaistan paikka -> maailman x
export const clampX = (x, d, m = 2) => { const k = haaraNyt(d); if (k >= 0 && Math.abs(x - hx(k, d)) - hhw(k, d) < Math.abs(x - cx(d)) - hw(d)) return clamp(x, hx(k, d) - hhw(k, d) + m, hx(k, d) + hhw(k, d) - m); return clampM(x, d, m); };
const clampM = (x, d, m) => clamp(x, cx(d) - hw(d) + m, cx(d) + hw(d) - m);
export const yawAt = d => -Math.atan(tab(CX, d + 2) - tab(CX, d + 1));
const along = (P, d) => { let i = 1; while (i < P.length - 1 && d > P[i][0]) i++; const a = P[i - 1], b = P[i], t = clamp((d - a[0]) / (b[0] - a[0])); return lerp(a[1], b[1], t * t * (3 - 2 * t)); };
function lane() {
  for (let d = 0; d < LN; d++) { let c = 0, w = MAP.wid ? along(MAP.wid, d) : MAP.hw || HALF, g = 0; for (const z of MAP.zones) { const u = clamp((d - z.d0 - 3) / (z.L - 17)), v = clamp((d - z.d0) / z.L), b = Math.sin(Math.PI * v) ** 2; c += z.X * u * u * (3 - 2 * u); if (z.type === 'gully') { w -= 6 * b; g = Math.max(g, smooth(0, .22, v) * smooth(1, .78, v)); } else if (z.type === 'vuori') w += 6 * b; else if (z.type !== 'mutka') w += (z.type === 'split' ? 13 : 9) * b; } if (MAP.loppu) { const u = clamp((d - LEN - MAP.loppu.d0) / MAP.loppu.L); c += MAP.loppu.X * u * u * (3 - 2 * u); } CX[d] = c; HW[d] = w; GU[d] = g; }
  HB.length = 0; for (const h of MAP.haarat || []) { const X = new Float32Array(LN), W = new Float32Array(LN), K = new Float32Array(LN); for (let d = 0; d < LN; d++) { X[d] = along(h.x, d) + (h.suht ? CX[d] : 0); W[d] = along(h.w, d); } for (let d = 6; d < LN - 6; d++) K[d] = (X[d + 5] - 2 * X[d] + X[d - 5]) / 25; HB.push({ ...h, X, W, K }); }
  for (let d = 0; d < LN; d++) { let s = 0; for (let i = -5; i <= 5; i++) { const e = clamp(d + i, 1, LN - 2); s += CX[e + 1] - 2 * CX[e] + CX[e - 1]; } CK[d] = s / 11; }
}
// --- Luolamapit: seinien paikat, katon korkeus ja lumivalli seinän juurella. Hissi, mökki ja kaupat mahtuvat sisään. ---
export const caveL = d => cx(d) - hw(d) - 27 - 6 * noise(d / 47, 3.1) - 24 * smooth(LEN - 50, LEN, d), caveR = d => LIFTX + 18 + 5 * noise(d / 53, 9.2), CE = [-46, 84];
export const caveH = d => { const k = clamp((d - CE[0]) / 60), e = clamp((LEN + CE[1] - d) / 60), q = v => Math.sqrt(1 - (1 - v) * (1 - v)); return (40 + 9 * noise(d / 83, 5.5) + 6 * noise(d / 37, 1.7)) * q(k) * q(e); };
export const floorY = d => profile(d);
export const roof = (x, d) => { if (!MAP.look.cave) return 1e9; const l = caveL(d), r = caveR(d), u = Math.min(1, Math.abs(x - (l + r) / 2) / ((r - l) / 2)); return profile(d) + caveH(d) * Math.pow(1 - Math.pow(u, 2.8), .36); };
const caveWall = (x, d) => { const e = Math.max(caveL(d) + 3 - x, x - caveR(d) + 3, CE[0] + 14 - d, d - LEN - CE[1] + 12); return e <= -6 ? 0 : 2.4 * smooth(-6, 3, e) + 90 * smooth(1, 30, e); };
export function macroRaw(x, d, oct = 8) {
  const u = x - tab(CX, d), w = tab(HW, d), au = Math.abs(u), sg = u < 0 ? -1 : 1; const ub = HB.length ? ulos(x, d) : 1e9, eu = Math.min(au - w, ub); let h = MAP.land(sg * Math.max(0, eu + HALF), d, oct, profile(d), SEA, LIFTX - tab(CX, d) - w + HALF, x);
  const k = tab(CK, d), g = tab(GU, d); if (au < w + 60 && (Math.abs(k) > .0005 || g > 0)) { const f = (1 - smooth(w + 8, w + 58, au)) * (1 - smooth(5, -4, ub) * smooth(w - 7, w + 5, au)), uc = clamp(u, -w - 4, w + 4), out = -sg * Math.sign(k);
    const kk = MAP.kanaali ? 1 - .72 * smooth(480, 500, d) * smooth(1410, 1390, d) : 1; h += f * (-uc * k * 5 * kk + (out > 0 ? (MAP.kanaali ? 3.4 * kk - .8 : 2.6) * smooth(w - 11, w + 3, au) * smooth(0, .02, Math.abs(k)) : 0) + g * 5.5 * smooth(5, w + 5, au)); }
  if (ub < 60 && au > w - 8) for (const q of HB) if (d > q.a && d < q.b) { // haaran kallistus kaarteissa ja metsäselänne reittien välissä
    const X = tab(q.X, d), v = x - X, b = tab(q.W, d), on = smooth(w - 7, w + 7, au); h += on * -clamp(v, -b - 3, b + 3) * tab(q.K, d) * 4.2 * (1 - smooth(b + 4, b + 16, Math.abs(v)));
    if (Math.sign(x - cx(d)) === Math.sign(X - cx(d)) && au < Math.abs(X - cx(d))) h += 5.5 * smooth(0, 13, eu) * (.75 + .5 * noise(x / 13, d / 17)); }
  if (RATA && d > RATA.d0 && d < RATA.vuori[1]) { const R = RATA, X = rataX(d), a = Math.abs(x - X), y = rataY(d), v = R.vuori;
    if (u > 0 && d > v[0]) { const k = smooth(v[0], R.loppu - 10, d) * smooth(v[1], v[1] - (R.ulos ? 5 : 26), d), t = eu - 1.5 - 2.5 * noise(d / 9, 3.3), hy = y + 6 + 8 * smooth(4, 30, t) + 3 * (noise(d / 14, x / 17) - .4); if (t > 0) h = lerp(h, Math.max(h, hy), k * smooth(0, 5, t)); }
    if (d < R.loppu + 11 || R.ulos && d > R.ulos - 1) { h = lerp(h, Math.min(h, y - .5), smooth(7.5, 4.4, a)); h = lerp(h, y - .5, smooth(4.6, 2.5, a) * smooth(3.4, 1.4, Math.abs(h - y))); } }
  const t = onTrack(x, d); if (t) h = lerp(h, profile(d) + track.c, t); if (MAP.look.cave) h += caveWall(x, d); if (MAP.loppu && d > LEN - 60 && d < LEN + 240) h = LODGE.jarvi ? jarvi(x, d, h) : LODGE.tori ? tori(x, d, h) : d > LEN - 6 ? vuorenseina(x, d, pihatie(x, d, h)) : pihatie(x, d, h);
  return h;
}

// Jäätynyt järvi rinteen päässä: 0 = ranta, alle 0 = jäällä. Jää on tasainen, rannalla matala penkka.
export const jarvenK = (x, d) => { const [ox, m, A, B] = MAP.loppu.jarvi, a = (x - LODGE.x0 - ox) / A, b = (d - LEN - m) / B, an = Math.atan2(b, a); return Math.hypot(a, b) - 1 - .16 * (noise(Math.cos(an) * 1.7 + 5, Math.sin(an) * 1.7 + 3) - .5) * 2; };
const jarvi = (x, d, h) => { const k = jarvenK(x, d), y = profile(d); return k < .3 ? lerp(y + 1.6 * smooth(.02, .14, k) * (.6 + .8 * noise(x / 9, d / 9)) * smooth(HALF - 2, HALF + 8, Math.max(lat(x, d), d > LEN + 66 ? 99 : 0)), h, smooth(.06, .3, k)) : h; };
// Kellotori: tasainen aukio, jonka perällä ravintola seisoo
const tori = (x, d, h) => { const L = LODGE, a = d - LEN, u = Math.max(Math.abs(x - (L.x0 + 4)) - 40, 0) / 14, k = smooth(18, 46, a) * smooth(1, 0, u) * smooth(200, 130, a) * smooth(HALF - 6, HALF + 6, Math.max(lat(x, d), a > 60 ? 99 : 0)); return lerp(h, L.y0, k); };
// Loiva reitti radalta suoraan ravintolan ovelle: valli madaltuu, ettei nuolta seuraava jää sen taakse
const pihatie = (x, d, h) => { const L = LODGE, a = LEN - 44, b = L.d - 10, t = clamp((d - a) / (b - a)), X = lerp(cx(a), L.x + L.fx * 9, t), k = smooth(24, 9, Math.abs(x - X)) * smooth(0, .16, t) * smooth(1, .92, t); return k > 0 ? lerp(h, lerp(profile(a) - .2, L.y0 + .1, t), k) : h; };
// Vuoren sisään rakennetun ravintolan kallio: tasainen piha edessä, jyrkkä seinä takana. a = seinän suuntaan, b = ulospäin
const HUIP = huippu(-2050, 3100, 260);
const vuorenseina = (x, d, h) => { const L = LODGE, dx = x - L.x, dd = d - L.d, b = dx * L.fx + dd * L.fd, a = dx * -L.fd + dd * L.fx, A = Math.abs(a), y0 = L.y0, s = L.w / 2 - 2.6 - b - Math.max(0, a - 19) * .8 + Math.max(0, -a - 22) * .15, p = smooth(-8, 4, b) * smooth(34, 14, b) * smooth(26, 15, A); h = lerp(h, y0, p);
  if (s > 0) { const w = smooth(MAP.tetonit ? 104 : 74, 34, A) * smooth(MAP.tetonit ? 190 : 130, 50, s), n = noise(x / 23 + 4, d / 23); const T = MAP.tetonit, pv = T ? pikkuvuori(x, d, HUIP[0], HUIP[1], L.x - L.fx * 44, L.d - L.fd * 44,   .062, HUIP[2] - 640) * smooth(78, 0, A) * smooth(150, 40, s) + (11 * ridged(x / 24 + 3, d / 24, 3) - 4) * smooth(70, 30, A) : 14 + 18 * n; h = Math.max(h, lerp(h, y0 + (T ? 27 * smooth(96, 20, A) + 3 : 34) * smooth(0, T ? 13 + A * .35 : 13, s) + pv * smooth(T ? 3 : 8, T ? 30 : 46, s) + 5 * (noise(x / 6, d / 6) - .5) * smooth(3, 14, s), w)); } return h; };

// Tiheä välimuisti fysiikkaa ja lähimaastoa varten, interpolointi pehmeällä käyrällä
const GS = 4, X0 = -220, D0 = -140, NX = 111, ND = 451;
const grid = new Float32Array(NX * ND);
const cr = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
export function macro(x, d) {
  const u = (x - X0) / GS, v = (d - D0) / GS, i = Math.floor(u), j = Math.floor(v);
  if (i < 1 || j < 1 || i > NX - 3 || j > ND - 3) return macroRaw(x, d);
  const s = u - i, t = v - j, row = k => { const o = k * NX + i; return cr(grid[o - 1], grid[o], grid[o + 1], grid[o + 2], s); };
  return cr(row(j - 1), row(j), row(j + 1), row(j + 2), t);
}

// --- Hyppyrit ---
export const features = [], rails = [];
const half = v => Math.round(v * 2) / 2;
// Hyppyrityypit: kertoimet nokan pituudelle (L), jyrkkyydelle (k), pöydälle (T), alastulon korkeudelle (D) ja pituudelle (A)
export const STYLE = {
  perus: { L: 1, k: 1, T: 1, D: 1, A: 1.2 },
  iso: { L: 1.22, k: 1.05, T: 1.15, D: 1, A: 1.32 },                 // iso pöytähyppyri
  kuilu: { L: 1.12, k: 1.05, T: 1.2, D: 1.02, A: 1.25, dip: .62 },   // pöydän tilalla oikea kuilu
  pudotus: { L: 1.05, k: .8, T: .5, D: 1.3, A: 1.5 },                // step-down: loiva nokka ja korkea alastulo alas
  nousu: { L: .95, k: 1.16, T: 1.05, D: 1.32, A: 1.15 },             // step-up: alastulo nokkaa korkeammalla
  tyrkky: { L: .72, k: 1.5, T: .72, D: .82, A: 1.1, w: .55 },        // lyhyt, kapea ja jyrkkä
  hip: { L: 1, k: 1.12, T: .8, D: 1, A: 1.25, tilt: 1 },             // alastulo kaatuu sivulle
  kaksois: { L: 1, k: 1, T: 1.05, D: 1, A: 1.25, w: 1.35, two: 1 },  // vierekkäin matala ja korkea nokka
};
const pakka = t => t > 8 ? 8 + (t - 8) * .6 : t;      // rauhallisempi vauhti: isot pöydät lyhenevät eniten
function kicker(x, d, table, deg, name, w = 11, style = 'perus') {
  // Ponnistuksen jyrkkyys vaakatasoon nähden + rinteen kaltevuus = lumirakenteen jyrkkyys
  const S = STYLE[style]; w = Math.min(w, 13.5) * (S.w || 1); deg *= .84; table = pakka(table) * .62; const k = (Math.tan(deg * Math.PI / 180) + slopeAt(d)) * S.k, Lk = half((8 + table * .62) * S.L), Hk = .5 * k * Lk;
  const f = { type: 'kicker', style, x, d0: half(d) - Lk, Lk, k, Hk, T: half(table * .86 * S.T), Hd: Math.max(.6, (Hk - .2) * S.D), Ll: half((25 + table * 2.1) * S.A), w, name, dip: S.dip || 0, two: S.two || 0, tilt: S.tilt ? (x > cx(d) ? 1 : -1) : 0 };
  f.lip = f.d0 + Lk; f.end = f.lip + f.T + f.Ll; f.r = w / 2 + 7; features.push(f); return f;
}
// Jättihyppyri: mitat annetaan metreinä sellaisenaan. T = tyhjä väli, Lk = nokan pituus, Ll = alastulo. Vauhtimäki on pitkä, joten kiihdytys tuntuu omalta.
function mega(x, d, T, deg, name, w = 9, Lk = 19, Ll = 64, dip = .5) { T = half(T * .72); Ll = half(Ll * .88);
  const k = Math.tan(deg * Math.PI / 180) + slopeAt(d), Hk = .5 * k * Lk, f = { type: 'kicker', style: 'mega', mega: 1, x, d0: half(d) - Lk, Lk, k, Hk, T, Hd: Hk * .96, Ll, w, name, dip, two: 0, tilt: 0, run: 78 }; f.lip = f.d0 + Lk; f.end = f.lip + T + Ll; f.r = w / 2 + 12; features.push(f); return f;
}
// Vauhti, jolla ponnistettu hyppy kantaa alastulon paraskohtaan. Fysiikka auttaa laskijan tähän vauhtiin ylämäessä.
export const AIRG = 1.02;
export function flight(f, v, pop = 3) { const m = f.k - slopeAt(f.lip), c = 1 / Math.hypot(1, m), s = m * c; let x = 0, vx = v * c - pop * s, vy = v * s + pop * c, y = height(f.x, f.lip - .05), t = 0; for (; t < 8; t += 1 / 60) { vy -= 9.81 * AIRG / 60; x += vx / 60; y += vy / 60; if (y < height(f.x, f.lip + x)) break; } return { x, t }; }
// --- Hissin vaijeri: sama muoto kuin lift.js piirtää. Laskija pääsee sen päälle omasta hyppyristään. ---
export const ilmaX = d => wx(HALF + 3.2, d) + (MAP.rata ? 17 * smooth(MAP.rata.a - 50, MAP.rata.a + 40, d) * smooth(MAP.rata.vuori[1] + 70, MAP.rata.vuori[1] - 4, d) : 0) + (MAP.katot ? 15.5 * smooth(MAP.katot[0] - 34, MAP.katot[0] + 8, d) * smooth(MAP.katot[1] + 34, MAP.katot[1] - 8, d) - 1.2 * smooth(MAP.neon[0] - 20, MAP.neon[0], d) * smooth(MAP.katot[0] - 14, MAP.katot[0] - 34, d) : 0);      // ilmarata väistää tunnelin suun
export const cables = [], cableNow = { side: 0, d: 0 };      // cableNow: missä pelaaja liukuu, tuolit väistävät siitä
export const LIFTS = { kaira: 'tuoli', neulat: 'gondoli', betoni: 'ilmarata', kirsikka: 'tuoli', vuono: 'koysirata', jatti: 'ankkuri', jaaluola: 'tuoli', kristalli: 'gondoli', metsa: 'ankkuri' };
export const ropeOf = () => { const kind = LIFTS[MAP.id] || 'tuoli', big = kind === 'koysirata', T = kind === 'ankkuri', top = 14, bot = LIFTBOT; return { kind, big, T, top, bot, H: big ? 15 : kind === 'gondoli' ? 11 : T ? 5.4 : 9.5, n: Math.max(4, Math.round((bot - top) / (big ? 190 : T || MAP.uusi ? 62 : 88))), side: T ? 2.9 * .55 : 2.9 }; };
let track = null; const onTrack = (x, d) => track && d > track.a - 25 && d < track.b + 25 ? (1 - smooth(6, 15, Math.abs(x - track.x))) * smooth(track.a - 25, track.a, d) * (1 - smooth(track.b, track.b + 25, d)) : 0; export const groomed = onTrack;
function cableSpot() { // hyppyrin paikka ja sen sileä vauhtilinja hissin vieressä
  const o = ropeOf(), mono = o.kind === 'ilmarata'; track = null; const L = o.bot - o.top, seg = L / o.n; let best = null, bs = 1e9;
  for (let d = MAP.rata ? MAP.vaijeriAlku || MAP.rata.vuori[1] + 60 : 130; d < LEN * .6; d += 2) { let e = mono ? Math.abs(cx(d + 45) - cx(d - 25)) * 3 + d * .01 : LIFTX - cx(d) - hw(d) + d * .012 + ([...Array(o.n + 1)].some((_, i) => { const p = o.top + i * seg; return p > d - 41 && p < d + 14; }) ? 9 : 0); if (mono) { const x = wx(HALF - 1.5, d), near = (X, w, a, b) => Math.abs(X - x) < w + 5 && b > d - 45 && a < d + 60; for (const f of features) if (near(f.x, (f.w || 4) / 2, f.d0, f.end)) e += 20; for (const r of rails) if (near(r.x + r.raw.at(-1)[2] / 2, 1, r.d, r.d + r.raw.at(-1)[0])) e += 20; } if (e < bs) { bs = e; best = d; } }
  const x = mono ? wx(HALF - 1.5, best) : LIFTX + (o.T ? 1 : -1) * o.side, f = { type: 'kicker', style: 'iso', cable: 1, x, d0: best - 17, Lk: 17, T: 12, Ll: 34, w: 5.5, name: 'Vaijerihyppyri', dip: 0, two: 0, tilt: 0, run: 60 };
  f.lip = f.d0 + f.Lk; f.end = f.lip + f.T + f.Ll; f.r = f.w / 2 + 6; shape(f, mono ? 22 : [5.4, 9.5, 11, 15].indexOf(o.H) * 5 + 17);
  if (!mono) { let c = 0, n = 0; const a = f.lip - 95, b = f.end + 8; for (let d = a; d <= b; d += 4) { c += macroRaw(x, d) - profile(d); n++; } track = { x, a, b, c: c / n + .3 }; }
  return f;
}
const shape = (f, deg) => { f.k = Math.tan(deg * Math.PI / 180) + slopeAt(f.lip); f.Hk = .5 * f.k * f.Lk; f.Hd = f.Hk * .8; };
function buildCables() {
  if (LIFTS[MAP.id] === 'ilmarata') return;      // Takapihan ilmaradan päällä ei liu'uta (Lauri 1.1.2027)
  const o = ropeOf(), add = (pts, name, x) => { const r = { kind: 'tube', cable: 1, x, col: 0, half: .035, name, pts, s: [0] }; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; r.s.push(r.s[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); } r.len = r.s.at(-1); r.d = -pts[0].z; r.d1 = -pts.at(-1).z; cables.push(r); return r; };
  if (o.kind === 'ilmarata') { const N = 300, lx = ilmaX, D = i => lerp(o.bot, o.top, i / N), raw = [...Array(N + 1)].map((_, i) => height(lx(D(i)), D(i)));
    for (const e of [-.75, .75]) { const p = []; for (let i = N - 10; i > 24; i--) { let y = 0; for (let k = -6; k <= 6; k++) y += raw[clamp(i + k, 0, N)]; p.push({ x: lx(D(i)) + e, y: y / 13 + 5.6, z: -D(i) }); } add(p, 'Ilmarata', p[0].x); }
  } else { const L = o.bot - o.top, Y = [...Array(o.n + 1)].map((_, i) => height(LIFTX, o.top + L * i / o.n)), sag = Math.min(2.6, L / o.n * .028);
    for (const e of [-1, 1]) { const p = []; for (let s = 12; s < L - 92; s += 3) { const i = clamp(Math.floor(s / L * o.n), 0, o.n - 1), u = s / L * o.n - i; p.push({ x: LIFTX + e * o.side, y: lerp(Y[i], Y[i + 1], u) + o.H + .67 - sag * 4 * u * (1 - u), z: -(o.top + s) }); } add(p, 'Hissivaijeri', LIFTX + e * o.side); } }
  // vauhti, jolla hyppyristä noustaan vaijerin yläpuolelle
  const f = features.find(f => f.cable), r = cables[0], q = {}; let v = 13; const over = v => { const m = f.k - slopeAt(f.lip), c = 1 / Math.hypot(1, m), s = m * c; let d = f.lip, vx = v * c - 3 * s, vy = v * s + 3 * c, y = height(f.x, f.lip - .05), b = -99; for (let t = 0; t < 2.1; t += 1 / 60) { vy -= 9.81 * AIRG / 60; d += vx / 60; y += vy / 60; railAt(r, r.len * clamp((d - r.d) / (r.d1 - r.d)), q); b = Math.max(b, y - q.y); } return b; };
  while (v < 27 && over(v) < .5) v += .25; f.v0 = v;
}
function lipSpeeds() { for (const f of features) if (f.type === 'kicker' && !f.cable) { const goal = f.T + f.Ll * .44; let v = 13; while (v < (f.mega ? 36 : 22) && flight(f, v).x < goal) v += .25; f.v0 = v; } }
// Alastulo saa jatkua vain seuraavaan paikkaan asti
function trimLandings() {
  for (const f of features) if (f.type === 'kicker') { let e = f.end; const near = (x, w, d0) => Math.abs(x - f.x) < f.w / 2 + w + 1.5 && d0 > f.lip + f.T + 8 && d0 < e + 3;
    for (const g of features) if (g !== f && near(g.x, (g.w || 6) / 2, g.d0)) e = Math.min(e, g.d0 - 3); for (const r of rails) if (near(r.x, 1.5, r.d - 6)) e = Math.min(e, r.d - 9);
    f.Ll = Math.max(17, e - f.lip - f.T); f.end = f.lip + f.T + f.Ll; }
}
function ramp(x, d, H, w = 2) { const Lk = 7; const f = { type: 'ramp', x, d0: half(d) - Lk, Lk, k: 2 * H / Lk, Hk: H, w, r: w / 2 + 2 }; f.lip = f.d0 + Lk; f.end = f.lip + .5; features.push(f); }
function roller(x, d, H, L, w) { features.push({ type: 'roller', x, d0: d, L, H, w, end: d + L, r: w / 2 + 6 }); }
function quarter(x, d, L, H, dir) { features.push({ type: 'quarter', x, d0: d, L, H, dir, end: d + L, r: 11 }); }

function featH(f, x, d) {
  const t = d - f.d0, ax = Math.abs(x - fx(f, d));
  if (t < 0 || d > f.end || ax > f.r) return 0;
  if (f.type === 'kicker') {
    const sd = Math.max(2.6, f.Hk * .8);                 // ison hyppyrin kylki loivenee, ettei siihen törmää kuin seinään
    const lane = f.two ? lerp(.62, 1, smooth(-2.6, -1, x - f.x)) : 1;                        // kaksoisnokka: vasen matala, oikea korkea
    if (t <= f.Lk) return lane * .5 * f.k / f.Lk * t * t * (1 - smooth(f.w / 2, f.w / 2 + sd, ax));
    const s = t - f.Lk, up = lane * f.Hk * (1 - smooth(f.w / 2, f.w / 2 + sd, ax)); let deck, wide = f.w / 2 + 1.5;
    if (s < f.T) { deck = f.Hd; if (f.dip) deck *= 1 - f.dip * smooth(0, f.T * .3, s) * smooth(f.T, f.T * .45, s); else if (f.Hd > f.Hk) deck = lerp(f.Hk - .3, f.Hd, smooth(0, f.T, s)); }
    else { const u = (s - f.T) / f.Ll, kn = .05; deck = f.Hd * (u < kn ? 1 - 1.75 * u * u / (2 * kn) : Math.pow(1 - (u - kn / 2) / (1 - kn / 2), 1.75) ); if (u > .97) deck *= smooth(1, .97, u); }      // pyöreä knuckle, jyrkkä alastulo ja loiveneva ulosajo
    deck *= lane; if (f.tilt) deck *= 1 - .42 * smooth(-f.w / 2, f.w / 2, (x - f.x) * -f.tilt) * smooth(0, f.T + 4, s);
    deck *= (1 - smooth(wide, wide + 5.5, ax)) * lerp(1, smooth(0, 10, s), smooth(f.w / 2 + .4, f.w / 2 + sd, ax));   // olka nousee loivasti, ei seinää sivulta tulijalle
    return s < .5 ? lerp(up, deck, s * 2) : deck;
  }
  if (f.type === 'ramp') { const m = 1 - smooth(f.w / 2, f.w / 2 + 1.5, ax); return m * (t <= f.Lk ? f.Hk * smooth(0, f.Lk, t) : f.Hk * (1 - (t - f.Lk) * 2)); }
  if (f.type === 'stairs') { const m = 1 - smooth(f.w / 2, f.w / 2 + 3, ax), e = f.up + f.flat; return m * f.H * (t < f.up ? smooth(0, f.up, t) : t < e ? 1 : 1 - (t - e) / f.run); }
  if (f.type === 'cliff') { const q = t + 1.5 * noise(x / 2.6, 3.3) + .6 * noise(x / .9, 8.1), m = 1 - smooth(f.w / 2, f.w / 2 + 3.4, ax + .7 * noise(d / 2.3, 6)), e = f.up + f.flat, tail = .56 * f.H, c = clamp((q - e - f.run) / f.L); if (q < e) return m * f.H * smooth(0, f.up, q);
    const m2 = 1 - smooth(f.w / 2, f.w / 2 + 3 + 4 * c, ax); return q < e + f.run ? lerp(m * f.H, m2 * tail, (q - e) / f.run) : m2 * tail * (1 - c * c * (3 - 2 * c)); }
  if (f.type === 'lip') { const m = 1 - smooth(f.w / 2, f.w / 2 + 2.5, ax); return m * f.Hk * (f.railo && t <= f.Lk ? (t < f.Lk / 2 ? (t / f.Lk) ** 2 : t / f.Lk - .25) / .75 : t <= f.Lk ? (t / f.Lk) ** 2 : 1 - (t - f.Lk) / 1.5); }
  if (f.type === 'katto') { const k = t / f.L, y = lerp(f.ya, f.yb, k) + (f.side ? 0 : .5 * smooth(.62, 1, k) ** 2); return Math.max(0, y - macro(x, d)) * (1 - smooth(f.w / 2, f.w / 2 + (f.side || .3), ax)); }   // talon lumikatto: korkeus on vakio, ei rinteen mukaan
  if (f.type === 'hill') { const m = 1 - smooth(f.w / 2, f.w / 2 + 7, ax); return m * f.H * (t < f.rise ? smooth(0, f.rise, t) : 1 - smooth(0, 1, (t - f.rise) / f.L)); }
  if (f.type === 'roller') { const s = Math.sin(Math.PI * t / f.L); return f.H * s * s * (1 - smooth(f.w / 2, f.w / 2 + 6, ax)); }
  if (f.type === 'vulkaani') { const r = Math.hypot(x - f.x, (d - f.dc) * .82); return f.H * smooth(f.R, f.R * .3, r) - .55 * f.H * smooth(f.R * .3, 0, r); }   // tulivuori: joka suunnasta nokka, kraateri huipulla
  if (f.type === 'selka') { const c = f.x + f.a * Math.sin((t / f.L) * Math.PI * 2 * f.n) + (cx(d) - cx(f.d0)), k = Math.max(0, 1 - Math.abs(x - c) / 4.2); return f.H * k * k * (3 - 2 * k) * smooth(0, 11, t) * smooth(0, 9, f.L - t); }   // lumiselkäranka: mutkitteleva harja, jolta voi hypätä kummallekin puolelle
  if (f.type === 'quarter') { const u = clamp(((x - f.x) * f.dir + 7) / 11); return f.H * u * u * smooth(0, 12, t) * smooth(0, 12, f.L - t) * (1 - smooth(.965, 1, u) * .9); }
  return 0;
}

// --- Reilit ja boksit. pts: [matka alusta, korkeus lumesta, sivusiirtymä] ---
function rail(kind, x, d, pts, name, col = 0) {
  pts = pts.map(([a, h, o]) => [a * (kind === 'box' ? 2.6 : 2), h * 1.3, o * 1.25]);       // isot reilit: pituus ja korkeus kasvavat yhdessä vauhdin kanssa
  const start = pts[0][1];
  ramp(x, d - .3, start + .06, kind === 'box' ? 3.2 : 2.6);
  rails.push({ kind, x, d, raw: pts, name, col, half: kind === 'box' ? .45 : .085 });
}
// --- Tykkireilit: putki kaartuu ylös ja heittää laskijan ilmaan. Isoimmilla on oma alastulokumpu. ---
function cannon(x, d, L, H, kick, name, col, hill) {
  H *= .72; kick *= .7; hill = hill && [hill[0] * .7, hill[1] * .75, hill[2] * .72];
  ramp(x, d - .3, .66, 3);
  rails.push({ kind: 'tube', x, d, raw: [...Array(13)].map((_, i) => { const u = i / 12; return [L * u, .6 + H * u * u, 0]; }), name, col, half: .15, kick, run: 24 });
  if (hill) features.push({ type: 'hill', x, d0: d + L + 3, rise: hill[1], H: hill[0], L: hill[2], end: d + L + 3 + hill[1] + hill[2], w: 9, r: 11.5 });
}
// --- Hyppy reilille: jyrkkä nokka, aukko ja korkealla kulkeva reili ---
function gapRail(kind, x, d, H, Lk, gap, L, h0, h1, name, col) {
  L *= .72; gap *= .72; H *= .85; h0 *= .82; h1 *= .82;
  features.push({ type: 'lip', x, d0: d - gap - Lk, Lk, Hk: H, w: 6, r: 5.5, lip: d - gap, end: d - gap + 1.5 });
  rails.push({ kind, x, d, raw: [...Array(9)].map((_, i) => [L * i / 8, lerp(h0, h1, i / 8), 0]), name, col, half: kind === 'box' ? .5 : .11, run: gap + Lk + 14 });
}
// --- Pitkät erikoisreilit rinteen poikki: sateenkaari, aalto, putkilinja, lohikäärme ja laituri ---
const LONG = {
  kaari: { h: u => 1.5 + 1.15 * Math.sin(Math.PI * u) - .55 * u, half: .17, col: 2 },
  aalto: { h: u => 1.45 - .5 * u + .3 * Math.sin(u * Math.PI * 5) * Math.min(1, u * 6) * Math.min(1, (1 - u) * 6), half: .55, col: 1, box: 1 },
  putki: { h: u => 1.5 - .5 * u, half: .24, col: 3, flange: 1 },
  mato: { h: u => 1.5 - .45 * u + .42 * Math.sin(u * Math.PI * 4) * Math.min(1, u * 7) * Math.min(1, (1 - u) * 7), half: .15, col: 4, side: u => 2.1 * Math.sin(u * Math.PI * 3) * Math.min(1, (1 - u) * 5) * Math.min(1, u * 5) },
  laituri: { h: u => 1.45 - .5 * u, half: .8, col: 0, box: 1 },
};
function long(x, d, L, X, name, type) {
  L *= .74; X *= .85; const o = LONG[type], gap = 4.2, Lk = 10, H = 1.3; features.push({ type: 'lip', x, d0: d - gap - Lk, Lk, Hk: H, w: 6, r: 5.5, lip: d - gap, end: d - gap + 1.5 });
  rails.push({ kind: o.box ? 'box' : 'tube', x, d, raw: [...Array(41)].map((_, i) => { const u = i / 40, s = u * u * (3 - 2 * u); return [L * u, o.h(u), X * s + (o.side ? o.side(u) : 0)]; }), name, col: o.col, half: o.half, long: 1, flange: o.flange, run: gap + Lk + 14 });
}
// Jättireili: sama kuin pitkä erikoisreili, mutta metrit sellaisenaan ja kaari niin korkea kuin halutaan
function giga(x, d, L, X, name, type, A = 0) {
  const o = LONG[type], gap = 5, Lk = 12, H = 1.35; features.push({ type: 'lip', x, d0: d - gap - Lk, Lk, Hk: H, w: 6, r: 5.5, lip: d - gap, end: d - gap + 1.5 });
  rails.push({ kind: o.box ? 'box' : 'tube', x, d, raw: [...Array(61)].map((_, i) => { const u = i / 60, s = u * u * (3 - 2 * u), a = Math.sin(Math.PI * u); return [L * u, o.h(u) + A * a * a, X * s + (o.side ? o.side(u) : 0)]; }), name, col: o.col, half: o.half * 1.25, long: 1, giga: 1, flange: o.flange, run: gap + Lk + 26 });
}
// --- Portaat tai kallionkieleke: tasanne ja jyrkkä pudotus, kaiteet kulkevat askelmien yli ---
// portaat ja kaiteet kääntyvät radan suuntaan
function stairs(x, d, H, run, up, name, xs, cols, w = 26) {
  const flat = 5; up *= .8; const Le = flat + run + 11, vi = u => cx(d + 1 + u) - cx(d + 1), sk = (cx(d + 13) - cx(d + 1)) / 12, f = { type: 'stairs', x: x + sk * flat, sk: Math.abs(sk) > .02 ? sk : 0, x0: x, d0: d - up, up, flat, run, H, w, r: w / 2 + 3, lip: d + flat, name, steps: xs.length > 0 }; f.end = d + flat + run; features.push(f);
  xs.forEach((o, i) => rails.push({ kind: 'tube', x: x + o, d: d + 1, raw: f.sk ? [[0, H + .28], [flat, H + .75], [flat + run, .85], ...[3, 5, 7, 9, 11].map(k => [flat + run + k, .85 - .15 * k / 11])].map(([a, h]) => [a, h, vi(a)]) : [[0, H + .28, 0], [flat, H + .75, 0], [flat + run, .85, 0], [Le, .7, 0]], name: name + ' ' + 'ABC'[i], col: cols[i], half: .07, run: 30 }));
}
// --- Loojis Parkin erikoiset. Mitat metreinä, reilin korkeus lumesta ja o = siirtymä kaistalla (reili seuraa rinteen mutkia). ---
const free = (kind, x, d, L, f, name, col, o = {}) => { const N = Math.max(12, Math.round(L / 1.2)); const r = { kind, x, d, raw: [...Array(N + 1)].map((_, i) => { const u = i / N, [h, w = 0] = f(u, L * u); return [L * u, h, w + cx(d + L * u) - cx(d)]; }), name, col, half: kind === 'box' ? .5 : .1, free: 1, ...o }; rails.push(r); return r; };
const reili = (x, d, L, f, name, col, o = {}) => { if (!o.alla) ramp(x, d - .3, f(0, 0)[0] + .05, o.kind === 'box' ? 3.2 : 2.6); return free(o.kind || 'tube', x, d, L, f, name, col, o); };
const katto = (x, d, L, ya, yb, w, side = 0, name = '', sk = 0) => features.push({ type: 'katto', x, sk, d0: d, L, ya, yb, w, side, r: w / 2 + (side || .3) + .1, end: d + L, lip: d + L, name }), kattorinne = katto;
const hillAt = (x, d, H, up, L) => features.push({ type: 'hill', x, d0: d, rise: up, H, L, end: d + up + L, w: 9, r: 11.5 });
// lumikumpareen päältä alas laskeva reili, jonka loppu kaartuu tykiksi
function ryoppy(x, d, H, L, name, col, hill = 1) { features.push({ type: 'stairs', x, d0: d, up: 17, flat: 4, run: 13, H, w: 5.5, r: 6, lip: d + 21, end: d + 34, name: '', steps: false });
  free('tube', x, d + 18.5, L, u => [lerp(H + .3, .75, smooth(.04, .62, u)) + 2.7 * Math.pow(clamp((u - .66) / .34), 2)], name, col, { half: .14, kick: 2.3, run: 26 }); if (hill) hillAt(cx(d + 21 + L) - cx(d) + x, d + 22 + L, 2.6, 13, 30); }
// pystytolppa: reili nousee suoraan lumesta ja loppuu ilmaan
const tolppa = (x, d, L, H, name, col) => free('tube', x, d, L, u => [.12 + H * Math.pow(u, 1.35)], name, col, { half: .12, kick: .8, run: 20 });
// kolme reiliä portaittain, jokainen edellistä alempana ja sivummalla: siirtymä hypätään
function siirtymat(x, d, s, name, col) { ramp(x, d - .3, 1.95, 2.6); [[0, 1.9], [2.6, 1.3], [5.2, .75]].forEach(([o, h], i) => free('tube', x + s * o, d + i * 15, 13, u => [h + .1 * Math.sin(Math.PI * u)], name + ' ' + 'ABC'[i], (col + i) % 3, { run: 16 })); }
// yksi putki, joka kiemurtelee ja aaltoilee kuin punos
function punos(x, d, L, name) { ramp(x, d - .3, .75, 2.6); free('tube', x, d, L, u => { const a = Math.PI * 3 * u, k = smooth(0, .12, u); return [.7 + .55 * u + .3 * (1 - Math.cos(a * 2)), 1.25 * k * smooth(1, .62, u) * Math.sin(a)]; }, name, 2, { half: .12 }); }
// tulivuori ja kaarireili sen yli
function vulkaani(x, d, R, H, name, over) { features.push({ type: 'vulkaani', x, dc: d, d0: d - R * 1.22, end: d + R * 1.22, R, H, w: R * 1.3, r: R, lip: d, name }); if (over) free('tube', x + R + 1.4, d - 11, 24, u => [.7 + (H + .3) * Math.sin(Math.PI * u), -(R + 1.4) * Math.sin(Math.PI * u) ** 2 * .55], over, 2, { half: .12 }), ramp(x + R + 1.4, d - 11.3, .72, 2.6); }
const selka = (x, d, L, H, a, n, name) => features.push({ type: 'selka', x, d0: d, L, H, a, n, w: 6 + a, r: 5.5 + a + 22, lip: d + 14, end: d + L, name });
// reili jyrkänteen yli: suora linja nokalta alas, ylhäällä ilmassa kuin silta, lopussa tykki
function silta(o, d, L, name, col) { const y0 = profile(d) + 1, P = d1 => profile(d1) + .9, N = 60, D = i => d + L * i / N, H = [[0, y0]]; for (let i = 1; i <= N; i++) { H.push([i, P(D(i)) + (i / N > .84 ? 3 * ((i / N - .84) / .16) ** 2 : 0)]); while (H.length > 2) { const [a, b, c] = H.slice(-3); if ((b[1] - a[1]) * (c[0] - a[0]) <= (c[1] - a[1]) * (b[0] - a[0])) H.splice(-2, 1); else break; } }
  const at = i => { let k = 1; while (k < H.length - 1 && i > H[k][0]) k++; const a = H[k - 1], b = H[k]; return lerp(a[1], b[1], (i - a[0]) / (b[0] - a[0])); }, sm = i => { let s = 0; for (let j = -4; j <= 4; j++) s += at(clamp(i + j, 0, N)); return Math.max(s / 9, P(D(i)) - .1); };
  const x = cx(d) + o; ramp(x, d - .3, 1.02, 3.2); const r = free('tube', x, d, L, () => [0], name, col, { half: .17, kick: 2, run: 30, flange: 1 }); r.abs = r.raw.map((_, i) => sm(i / (r.raw.length - 1) * N)); }
// --- Kontit ja rekat: leveä taso, jolle noustaan lumiluiskaa ---
function ledge(x, d, L, h, name, col) { L *= .76; features.push({ type: 'ramp', x, d0: d - 14, Lk: 13.6, Hk: h + .04, w: 3.4, r: 3.7, lip: d - .4, end: d + .1 }); rails.push({ kind: 'box', x, d, raw: [...Array(9)].map((_, i) => [L * i / 8, h, 0]), name, col, half: 1.25, run: 34, crate: 1 }); }
// --- Kalliodroppi: lumi vie kallion päälle, reunalta pudotaan jyrkkään alastuloon. Ohi pääsee molemmilta puolilta. ---
export const fx = (f, d) => f.sk ? f.x + f.sk * (clamp(d, f.d0, f.end) - f.lip) : f.x;   // droppi kulkee vinossa rinteen suuntaan
function cliff(x, d, w, H, up, k) { const run = 1.7, L = 28; H *= .8; features.push({ type: 'cliff', sk: k, x, d0: d - up, up, flat: 3.5, run, L, H, w, r: w / 2 + 8, lip: d + 3.5, end: d + 3.5 + run + L + 2, name: 'Kalliodroppi' }); }
function bends() {
  if (MAP.uusi) for (const z of MAP.zones) if (z.type === 'gully') z.quiet = 1;
  for (const z of MAP.zones) {
    if (z.type === 'mutka' || z.type === 'vuori') continue;
    if (z.quiet) continue; if (z.type === 'gully') { for (let i = 0; i < 3; i++) { const d = z.d0 + z.L * (.2 + i * .2); features.push({ type: 'roller', x: cx(d + 6), d0: d, L: 15, H: 1.1, w: 9, end: d + 15, r: 10.5 }); } continue; }
    const d = Math.round(z.d0 + z.L * .47), x = Math.round(z.c0 + z.X * z.o), k = z.X * 1.5 / (z.L - 17) * (z.type === 'split' ? .8 : .45); cliff(x, d, z.w, z.H, 28, k); const cf = features[features.length - 1];
    // ohitusreili etsii paikan, josta pääsee jatkamaan: ei törmää rinteen reunaan, ylämäkeen eikä muihin paikkoihin
    const s = Math.sign(z.X);
    if (z.type === 'split') for (let i = 0; i < 3; i++) { const e = z.d0 + z.L * (.34 + i * .16); pillow(fx(cf, e) + s * (z.w / 2 + 9 + (i % 2) * 3.5), e); };
    bypass(z);
  }
}
// Reilin lopun jälkeinen linja: nouseeko lumi tai karkaako linja rinteen reunalle? Palauttaa haitan, 0 = puhdas.
function runout(x, d, k, n = 30) {
  let lo = 1e9, bad = 0; for (let a = 0; a <= n; a += 1.5) { const X = x + k * a, D = d + a; let h = macro(X, D); for (const f of features) if (f.type !== 'ramp') h += featH(f, X, D); lo = Math.min(lo, h); bad = Math.max(bad, h - lo, lat(X, D) - HALF + 4); }
  return bad;
}
// Reili, jonka loppu osoittaisi ylämäkeen tai reunaan, peilataan tai siirretään sivuun ponnistuspaikkoineen
function tidyRails() {
  for (const r of rails) {
    if (r.kick || r.crate || r.free) continue; const R = r.raw, [L, , oL] = R.at(-1), [a0, , o0] = R.at(-2), k0 = (oL - o0) / (L - a0), test = (dx, m) => runout(r.x + dx + m * oL, r.d + L, m * k0, 27); if (test(0, 1) < .45) continue;
    let best = null, bs = test(0, 1) - .3; for (const m of [1, -1]) for (let dx = -7; dx <= 7; dx += .5) { const x = r.x + dx; if (rails.some(q => q !== r && Math.abs(q.x - x) < 5.5 && q.d < r.d + L + 26 && r.d < q.d + q.raw.at(-1)[0] + 26)) continue; if (Math.abs(x - cx(r.d)) > HALF - 3) continue; if (features.some(f => f.type !== 'ramp' && f.type !== 'lip' && f.d0 < r.d + L && f.end > r.d - 14 && Math.abs(f.x - x) < (f.w || 6) / 2 + 3)) continue; const q = Math.max(0, test(dx, m) - .1) + Math.abs(dx) * .03 + (m < 0 ? .05 : 0); if (q < bs) { bs = q; best = [dx, m]; } }
    if (!best) continue; const [dx, m] = best, f = features.find(f => (f.type === 'ramp' || f.type === 'lip') && Math.abs(f.x - r.x) < .1 && f.lip <= r.d + .5 && f.lip > r.d - 14); r.x += dx; if (f) f.x += dx; if (m < 0) r.raw = R.map(([a, h, o]) => [a, h, -o]);
  }
}
function bypass(z) {
  let best = null, bs = 1e9; const L = 27; for (let d = z.d0 + 4; d < z.d0 + z.L + 46; d += 3) for (let o = -HALF + 5; o <= HALF - 5; o += 1.5) {
    const X = u => cx(d + L * u) + o, x = X(0), k = (X(1) - X(.9)) / (L * .1); let q = Math.max(0, d - z.d0 - z.L) * .02 + Math.abs(o) * .01;
    for (const f of features) if (d + L + 12 > f.d0 && d - 16 < f.end) for (let u = -.5; u <= 1.4; u += .1) if (Math.abs(X(u) - fx(f, d + L * u)) < (f.w || 6) / 2 + 3.5 && d + L * u > f.d0 - 2 && d + L * u < f.end + 2) { q += 9; break; }
    for (const f of features) for (let a = -13; a < L + 4; a += 1.5) q += 4 * featH(f, X(a / L), d + a); for (const [, off, a, l, w] of MAP.tun || []) for (let u = -.3; u < 2; u += .1) { const D = d + L * u; if (D > a - 2 && D < a + l + 2 && Math.abs(Math.abs((u < 1 ? X(u) : X(1) + k * L * (u - 1)) - cx(a + l / 2) - off) - w / 2) < 2.4) { q += 9; break; } }
    for (const r of rails) { const e = r.d + r.raw.at(-1)[0]; if (d < e + 24 && d + L + 26 > r.d && Math.abs(r.x - x) < 7) q += 9; } if (q >= bs) continue;
    q += 3 * Math.max(0, runout(X(1), d + L, k) - .1); if (q < bs) { bs = q; best = [d, X]; } }
  if (!best || bs > 2) return; const [d, X] = best, x = X(0); if (RAILO && d + L > RAILO.d0 - 20 && d < RAILO.d1) return; ramp(x, d - .3, .68, 2.6);
  rails.push({ kind: 'tube', x, d, raw: [...Array(25)].map((_, i) => { const u = i / 24; return [L * u, .75 + .5 * Math.sin(Math.PI * u), X(u) - x]; }), name: 'Ohituskaide', col: 0, half: .085, run: 20 });
}
function pillow(x, d) { features.push({ type: 'roller', x, d0: d, L: 12, H: 1.15, w: 2.4, end: d + 12, r: 8.4 }); }

// --- Hyppyrimäki: tornin vauhtimäki on oma pintansa maaston yläpuolella. Laskija on sillä vain noustuaan torniin (Rider.deck). ---
export let TOWER = null;
function tower() {
  TOWER = null; if (!MAP.hyppyrimaki) return; const [ox, d] = MAP.hyppyrimaki, x = cx(d) + ox, L = 94, H = 50, w = 1.7;
  features.push({ type: 'hill', x, d0: d + L + 64, rise: 28, H: 10, L: 60, end: d + L + 152, w: 13, r: 14 });      // alastulomäki, joka johtaa takaisin rinteeseen
  TOWER = { x, d, L, H, w, d1: d + L, lip: d + L, mega: 1, v0: 34 };
}
function towerShape() { if (!TOWER) return; const T = TOWER, g0 = T.g0 = height(T.x, T.d), yT = T.yT = g0 + T.H, drop = yT - height(T.x, T.d1) - 6.5; T.u = u => yT - drop * u * (1.5 + u * (.56 - 1.06 * u)); T.f = d => T.u((d - T.d) / T.L);
  // portaikko tornin takana: kahdeksan lentoa vuorosuuntiin ja käytävä lähtöpuomille. [x, y, z] tornista katsoen
  const P = []; for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, z = i % 2 ? 11.4 : 10; P.push([s * 4, i * 6.25, z], [-s * 4, (i + 1) * 6.25, z]); } P.push([-4, 50, 12.2], [0, 50, 12.2], [0, 50, -.9]); T.path = P; const S = T.ps = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(...P[i].map((v, k) => v - P[i - 1][k])));
  T.len = S.at(-1); T.s0 = 0; while (T.s0 < 20 && towerAt(T.s0).y < height(towerAt(T.s0).x, -towerAt(T.s0).z) + .05) T.s0 += .1; }
// pinta, jonka päällä kohdassa y oleva suksi tai jalka on: vauhtimäki tai lumi
export const surf = (x, d, y) => { const T = TOWER; if (T && d > T.d - .5 && d < T.d1 && Math.abs(x - T.x) < 3) { const f = T.f(d); if (y > f - 1.6) return f; } const h = height(x, d); return RAILO?.g > 0 && y < h - 1.3 && d > RAILO.d0 - 2 && d < RAILO.d1 && Math.abs(x - cx(d)) < railoL(d) + .5 ? pohja(x, d) : h; };
export function towerAt(s) { const T = TOWER, P = T.path, S = T.ps; let i = 1; while (i < P.length - 1 && s > S[i]) i++; const a = P[i - 1], b = P[i], t = clamp((s - S[i - 1]) / (S[i] - S[i - 1])); return { x: T.x + lerp(a[0], b[0], t), y: T.g0 + lerp(a[1], b[1], t), z: -T.d + lerp(a[2], b[2], t), yaw: Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) }; }

const BIN = 20, bins = new Map();
const binAll = () => features.forEach(f => { for (let b = Math.floor(f.d0 / BIN); b <= Math.floor(f.end / BIN); b++) (bins.get(b) || bins.set(b, []).get(b)).push(f); });

// --- Metsä: polut ja paikkojen linjat auki, muualla puita. GL = etäisyys lähimmän aukean reunasta (alle 0 = aukealla) ---
const GW = 60, GL = new Float32Array(GW * 1100); let wild = false;
export const grove = [], paths = [];
export const pathX = (k, d) => { const P = MAP.paths[k]; let i = 1; while (i < P.length - 1 && d > P[i][0]) i++; const a = P[i - 1], b = P[i], t = clamp((d - a[0]) / (b[0] - a[0])), u = t * t * (3 - 2 * t); return [cx(d) + lerp(a[1], b[1], u), lerp(a[2], b[2], t)]; };
export function glade(x, d) { if (!wild) return -9; const u = clamp(x - cx(d) + GW / 2, 0, GW - 1.01), v = clamp(d, 0, 1098), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j, o = j * GW + i; return lerp(lerp(GL[o], GL[o + 1], s), lerp(GL[o + GW], GL[o + GW + 1], s), t); }
function clearings() {
  wild = !!MAP.paths; grove.length = 0; if (!wild) return;
  const hall = (x, w, a, b, X, d) => Math.max(Math.abs(X - x) - w, (a - d) * .5, (d - b) * .5);
  for (let j = 0; j < 1100; j++) { const c = cx(j), P = MAP.paths.flatMap((p, k) => j >= p[0][0] && j <= p.at(-1)[0] ? [pathX(k, j)] : []);
    for (let i = 0; i < GW; i++) { const x = c + i - GW / 2; let g = 9; for (const [px, w] of P) g = Math.min(g, Math.abs(x - px) - w);
      for (const f of features) { if (j < f.d0 - 20 || j > f.end + 20) continue; g = Math.min(g, f.type === 'kicker' ? hall(f.x, Math.max(4.6, f.w / 2 + 1.6), f.d0 - 8, f.end + 10, x, j) : hall(f.x, f.w / 2 + .7, f.d0 - 2, f.end + 2, x, j)); }
      for (const r of rails) { const L = r.raw.at(-1)[0]; if (j < r.d - 40 || j > r.d + L + 40) continue; let o = 0; for (const q of r.raw) if (q[0] <= j - r.d) o = q[2]; const q = r.raw.at(-2), a = Math.max(0, j - r.d - L); if (a) o += a * (r.raw.at(-1)[2] - q[2]) / (L - q[0]); g = Math.min(g, hall(r.x + o, 2 + .05 * Math.min(a, 36), r.d - 20, r.d + L + 36, x, j)); }
      for (const [d, o, r] of MAP.open || []) g = Math.min(g, Math.hypot(x - cx(d) - o, j - d) - r);
      if (j < 16 || j > LEN - 34) g = Math.min(g, -1); GL[j * GW + i] = g; } }
}
// Puut: satunnaiset mutta aina samat paikat, vähintään kolme metriä väliä, tihentymiä ja aukkoja
function grow() {
  if (!wild) return; let seed = 4711; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, cell = new Map(), key = (a, b) => a * 1000 + b;
  const put = (x, d, s, k) => { const a = Math.floor(x / 3), b = Math.floor(d / 3); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const t of cell.get(key(a + i, b + j)) || []) if (Math.hypot(t.x - x, t.d - d) < 2.5) return; const t = { x, d, s, k }; (cell.get(key(a, b)) || cell.set(key(a, b), []).get(key(a, b))).push(t); grove.push(t); };
  // reunapuut aivan hyppyreiden ja polkujen vierellä, sitten täyttö
  for (const f of features) if (f.type === 'kicker') for (let d = f.d0 - 5; d < f.end; d += 5 + R() * 3) for (const s of [-1, 1]) for (let o = f.w / 2 + 2; o < 13; o += .4) { const x = f.x + s * o, g = glade(x, d); if (g > .6 && g < 1.7) { put(x, d, .95 + R() * .5, 3); break; } if (g < -1.4) break; }
  for (let i = 0; i < 15000; i++) { const d = 14 + R() * (LEN - 26), x = cx(d) + (R() - .5) * 2 * (hw(d) + 7), g = glade(x, d); if (g < .6) continue; const dens = .3 + .7 * smooth(-.25, .25, noise(x / 13, d / 17) + (g < 2.4 ? .25 : 0)); if (R() < dens) put(x, d, .7 + R() * R() * .85, R() < .68 ? 3 : (R() * 3) | 0); }
  for (const t of grove) addObstacle({ x: t.x, d: t.d, y: height(t.x, t.d), r: .16 + .07 * t.s, h: 8 * t.s, tree: 1 });
}

// --- Vapaalasku: kumpareet, pudotukset, tuulilipat ja luonnonhyppyrit rinteen reunojen ulkopuolella ---
// Omassa listassaan, joten botit, tehtävät ja kyltit eivät sekoitu niihin. avoid = maamerkit ja rakennukset [{x, d, w, a, b}]
export const offs = []; const offB = new Map(), offH = (x, d) => { const b = offB.get(Math.floor(d / BIN)); let v = 0; if (b) for (const q of b) v = Math.max(v, featH(q, x, d)); return v; };
export const offNear = (x, d, m = 0) => offs.some(l => d > l.a - 12 && d < l.b + 14 && Math.abs(x - l.x - l.k * (d - l.a)) < l.w / 2 + 2.5 + m);
const OFF = {
  kumpareet: (x, d, R) => { for (let i = 0; i < 4; i++) roll(x + (i % 2 ? 1.2 : -1.2), d + i * 11, 1.15 + R() * .5, 9.5, 4.5); return [44, 11]; },
  lippa: (x, d, R) => { const H = 1.5 + R() * .9; push({ type: 'lip', x, d0: d, Lk: 11, Hk: H, w: 7, end: d + 12.5, lip: d + 11, r: 6 }); return [38, 10]; },
  pudotus: (x, d, R) => { const H = 2.8 + R() * 1.9; push({ type: 'cliff', x, d0: d, H, up: 11, flat: 3, run: 1.3, L: 24, w: 9, end: d + 40, lip: d + 14, r: 13 }); return [44, 15]; },
  nokka: (x, d, R) => { const T = 5 + R() * 5, deg = 17 + R() * 5, k = Math.tan(deg * Math.PI / 180) + slopeAt(d), Lk = 9, Hk = .5 * k * Lk; push({ type: 'kicker', style: 'perus', x, d0: d, Lk, k, Hk, T, Hd: Hk - .2, Ll: 22 + T * 2, w: 5, end: d + Lk + T + 22 + T * 2, lip: d + Lk, r: 11, name: '' }); return [32 + T * 3, 13]; },
  portaat: (x, d, R) => { for (let i = 0; i < 3; i++) push({ type: 'lip', x: x + (i - 1) * 1.4, d0: d + i * 15, Lk: 9.5, Hk: .9 + i * .35, w: 6.5, end: d + i * 15 + 11, lip: d + i * 15 + 9.5, r: 6 }); return [56, 12]; },
  seina: (x, d, R, s) => { push({ type: 'quarter', x: x + s * 1, d0: d, L: 38, H: 2.6 + R(), dir: s, w: 14, end: d + 38, r: 9 }); return [40, 14]; },
};
const push = f => { offs.at(-1).f.push(f); for (let b = Math.floor(f.d0 / BIN); b <= Math.floor(f.end / BIN); b++) (offB.get(b) || offB.set(b, []).get(b)).push(f); }, roll = (x, d, H, L, w) => push({ type: 'roller', x, d0: d, L, H, w, end: d + L, r: w / 2 + 6 });
export function offroad(avoid = []) {
  offs.length = 0; offB.clear(); if (MAP.id === 'betoni') return; let seed = 3121 + LEN; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, K = ['pudotus', 'kumpareet', 'nokka', 'portaat', 'lippa', 'seina'], hit = (x, d, L, w) => avoid.some(o => Math.abs(x - o.x) < o.w + w / 2 + 3 && d + L + 12 > o.d - o.a && d - 14 < o.d + o.b)
    || [LODGE, SHOP, STORE].some(o => o && Math.abs(x - o.x) < 15 + w / 2 && Math.abs(d + L / 2 - o.d) < 22 + L / 2) || (Math.abs(x - LIFTX) < 7 + w / 2) || (TOWER && Math.abs(x - TOWER.x) < 20 && d + L > TOWER.d - 25 && d < TOWER.d1 + 100) || features.some(f => f.d0 != null && d + L > f.d0 - 8 && d < f.end + 10 && Math.abs(x - f.x) < (f.r || 8) + w / 2 + 2) || rails.some(r => d + L > r.d - 8 && d < r.d1 + 14 && Math.abs(x - r.x) < 9 + w / 2) || tunnels.some(t => d + L > t.d - 14 && d < t.d + t.L + 14 && Math.abs(x - t.x) < t.w + 10) || obstacles.some(o => d + L > o.d - o.r && d - 8 < o.d + o.r && Math.abs(x - o.x) < o.r + w / 2);
  for (const s of [-1, 1]) { let i = s > 0 ? 3 : 0; for (let d = 46 + R() * 20; d < LEN - 95;) { const kind = K[i % K.length], L = 50, w = 13; let best = null; for (let t = 0; t < 26; t++) { const D = d + R() * 26, x = cx(D) + s * (hw(D) + 12 + w / 2 + R() * 24); if (hit(x, D, L, w)) continue; let e = 0; for (let a = -12; a <= L + 16; a += 7) { const g = height(x, D + a - 3) - height(x, D + a + 3), side = Math.abs(height(x + 4, D + a) - height(x - 4, D + a)) / 8, gr = g / 6; e += Math.max(0, (kind === 'kumpareet' || kind === 'portaat' ? .21 : .15) - gr) * 11 + Math.max(0, gr - .62) * 5 + Math.max(0, side - .16) * 5; if (Math.abs(x) > 116 || MAP.look.cave && (x + w / 2 > caveR(D + a) - 6 || x - w / 2 < caveL(D + a) + 6)) e += 9; } e += Math.abs(Math.abs(x - cx(D)) - hw(D) - 20) * .012; if (!best || e < best.e) best = { x, d: D, e }; }
    i++; if (!best || best.e > 4.4) { d += 34; continue; } offs.push({ x: best.x, a: best.d, b: best.d + L, w, k: 0, kind, s, f: [] }); const [len] = OFF[kind](best.x, best.d, R, s); offs.at(-1).b = best.d + len; d = best.d + len + 16 + R() * 22; } }
}
export const rough = (x, d, r = 2.2) => { const h = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => height(x + a, d + b)); return Math.max(...h) - Math.min(...h); };
// Rotkon seinät: kerrokselliset hyllyt, pystyhalkeamat ja lohkeamat
// Kerrokset ovat vinossa ja eripaksuisia, pilarit ja kuilut katkaisevat ne: seinä ei saa näyttää portaikolta
function crag(x, d, h, m) {
  const a0 = x - cx(d), sg = Math.sign(a0) || 1, pi = Math.abs(noise(d / 12.5 + 3.1, sg * 7) - .5) * 2, pj = Math.abs(noise(d / 4.6, x / 21 + sg * 5) - .5) * 2, kuilu = 6.5 * Math.pow(1 - pi, 3) + 2.4 * Math.pow(1 - pj, 4);
  const p0 = profile(d), on = smooth(1.5, 5, h - p0); if (on > 0 && m > .02) h = lerp(h, Math.min(h, macro(x - sg * kuilu, d)), m * on * smooth(4, 14, h - p0));
  const v = h - p0 + 9 * noise(x / 34 + 2, d / 41) + .16 * d + 1.6 * noise(d / 9, 4.4) + .7 * noise(d / 2.6, x / 3), w = v + 4.6 * noise(v / 8.5, 2.7), st = 6.4, q = w / st, f = q - Math.floor(q), up = smooth(.34, .8, f), t = (Math.floor(q) + up - q) * st, hy = smooth(.3, .62, noise(x / 17 + 9, d / 15 + v / 22));
  return h + m * on * (t * (.18 + .72 * hy) + 2.6 * (noise(x / 6.4 + 3, d / 5.2) - .4) + 1.1 * noise(x / 2.1, d / 1.7) - 1.8 * Math.pow(Math.max(0, noise(d / 5.5, 8.3)), 2));
}
// --- Railo repeää: rinne on ehjä, kunnes pelaaja tulee lähelle. Silloin lumi katoaa kohdasta [near, far] ja alta paljastuu ratsastettava jäärailo.
// Pinta (height) on aina kansi. Railon pohja on oma pintansa, jota käyttää vain laskija, joka on pudonnut (r.ala).
export let RAILO = null;
const saha = v => Math.abs(v - Math.floor(v) - .5) * 4 - 1;
export const railoZ = u => 1.1 * saha(u / 7.3 + .2) + .5 * saha(u / 2.9 + .6);           // särön sahalaita; sama kaava on lumen varjostimessa
const leik = u => 1 - smooth(11, 20, Math.abs(u)), suora = u => smooth(2.4, 5, Math.abs(u - RAILO.K));      // hyppyrin kohdalla reuna on suora                                       // särö kapenee kärkiin rinteen reunojen takana
export const railoA = u => RAILO.d0 + railoZ(u) * leik(u) * suora(u), railoB = (u, g) => RAILO.d0 + g * leik(u) + railoZ(u + 31) * leik(u);
export const railoAuki = (x, d) => { const R = RAILO, u = x - R.x; return R.g > 0 && Math.abs(u) < 19.5 && d > railoA(u) && d < railoB(u, R.g); };
export const railoL = d => lerp(17, 9.5, smooth(RAILO.d0 + 4, RAILO.dm, d));               // pohjan puolileveys
export const nosto = (x, d) => { const R = RAILO; if (!R || d < R.d0 - 12 || d >= R.d1) return 0; const a = Math.abs(x - cx(d)) - hw(d), t = d - R.d0; return R.H * smooth(R.d1 - 46, R.d1 - 3, d) * smooth(20, 4, a); };
export const pohja = (x, d) => { const R = RAILO, t = Math.max(0, d - R.d0), v = R.dm + 5, D = 3.5 * smooth(0, .8, t) + (R.D - 3.5) * smooth(0, 1, t / (v - R.d0)) * 1, k = d < v ? D : R.D * (1 - (d - v) / (R.d1 - v)), o = Math.min(3.9, Math.abs(x - cx(d)) - railoL(d) + 3.6); return profile(d) - Math.max(0, k) + (o > 0 ? .23 * o * o * smooth(R.d1 + 1, R.d1 - 8, d) * (x < cx(d) ? 1 - .93 * smooth(12, 6.5, Math.abs(d - R.mam)) : 1) : 0) + .1 * (noise(x / 3.1, d / 4) - .5); };
export const railoKatto = (x, d) => { const R = RAILO; d = Math.min(d, R.d1 - .1); const u = Math.min(1, Math.abs(x - cx(d)) / railoL(d)), top = profile(d) + nosto(cx(d), d) - 1.7, y = profile(d) - R.D * clamp(1 - (d - R.dm - 5) / (R.d1 - R.dm - 5)); return y + (top - y) * Math.pow(1 - Math.pow(u, 2.6), .42); };
// Lohkareet putoavat yksi kerrallaan: mitä nopeammin tulet, sitä kapeampi rako. Rako lukittuu, kun laskija on huulella.
export const railoStep = (dt, d) => { const R = RAILO; if (!R) return; if (R.k && (d < R.tr - 40 || d > R.d1 + 170)) { railoKiinni(); return 'kiinni'; } if (!R.k) { if (d > R.tr && d < R.d0 - 25) { R.k = 1; R.t = 0; return 'alku'; } return; } R.t += dt; if (d > R.d0 - 3 || R.n >= R.G.length || R.t < R.T[R.n]) return; R.g = R.G[R.n++]; return 'lohko'; };
export const railoKiinni = () => { if (RAILO) { RAILO.g = RAILO.k = RAILO.t = RAILO.n = 0; } };
// Kanaali: kivimuuri kummallakin puolella, rantakatu muurin tasalla. Oikea muuri alkaa vasta, kun rantakatu on erkaantunut.
export const kanH = (x, d) => { const K = MAP.kanaali; if (!K || d < K.a || d > K.b) return 0; const u = x - cx(d), e = Math.abs(u) - hw(d); if (e < 0) return 0; return K.H * smooth(.4, 1.2, e) * (u < 0 ? smooth(K.a, K.a + 18, d) * smooth(K.b, K.b - 18, d) : smooth(K.oa, K.oa + 25, d) * smooth(K.ob, K.ob - 18, d)); };
const KJ = {}; export function kanOsuma(x, y, d, m = .35) { const K = MAP.kanaali; if (!K || d < K.a || d > K.b) return null; const u = x - cx(d), s = u < 0 ? -1 : 1, e = Math.abs(u) - hw(d); if (e < -m || e > 1.2) return null; const H = kanH(cx(d) + s * (hw(d) + 1), d); if (H < .7 || y > floorY(d) + H - .4) return null; KJ.nx = -s; KJ.nd = s * (cx(d + 1) + s * hw(d + 1) - cx(d) - s * hw(d)); const l = Math.hypot(KJ.nx, KJ.nd); KJ.nx /= l; KJ.nd /= l; KJ.x = x + KJ.nx * (e + m); KJ.d = d + KJ.nd * (e + m); KJ.o = K; return KJ; }
// Kaupungissa rinteen vieressä on tasainen jalkakäytävä talojen eteen asti, ei lumivallia
function katu(x, d, h) { const u = x - cx(d), e = Math.abs(u) - hw(d); if (e <= 0) return h; const k = kanH(x, d); h += k; if (e > 22) return h; const K = MAP.kanaali, T = MAP.katot, o = u > 0 && d > T[0] - 8 && d < T[1] + 10 ? 0 : u > 0 && d > K.oa - 8 && d < K.ob + 8 ? 13 * smooth(K.oa - 8, K.oa + 25, d) * smooth(K.ob + 8, K.ob - 18, d) : 0, w = u > 0 && d > T[0] - 8 && d < T[1] + 10 ? 0 : smooth(0, 1.6, e) * smooth(12.5 + o, 7.5 + o, e) * smooth(486, 498, d) * smooth(1404, 1380, d); return w > 0 ? lerp(h, floorY(d) + k + .3, w) : h; }
export function height(x, d) {
  let h = macro(x, d), f = 0; if (wild && d > 0 && d < 1098) { const g = glade(x, d); if (g > -.6) h += .42 * smooth(-.6, 1.8, g) + .3 * smooth(0, 2, g) * noise(x / 3.4, d / 3.9); }
  const b = bins.get(Math.floor(d / BIN));
  if (b) for (const q of b) { const v = featH(q, x, d); if (v > f) f = v; }
  if (f > 0 && RATA && d < RATA.b) f *= smooth(2.6, 4.4, Math.abs(x - rataX(d)) + (d > RATA.a + 8 ? 9 : 0));
  if (MAP.kanaali && d > 486 && d < 1404) h = katu(x, d, h);
  const o = smooth(HALF - 2, HALF + 10, lat(x, d));
  if (o > .5 && offs.length) { const v = offH(x, d); if (v) h += v * smooth(HALF + 4, HALF + 10, lat(x, d)); }
  if (MAP.rosot && BIG && d > BIG.d - 3 && d < BIG.d + 100) { const a = lat(x, d) - HALF; if (a > 1) { const m = smooth(1, 14, a) * smooth(-3, 5, d - BIG.d) * smooth(100, 60, d - BIG.d), q = (h + 3.4 * noise(x / 15, d / 8)) / 6.8, f = q - Math.floor(q); h += m * ((Math.floor(q) + smooth(.4, .8, f) - q) * 5.6 + 2.2 * noise(x / 6.5, d / 5) + .7 * noise(x / 1.8, d / 1.7)); } }
  if (MAP.rosot && d > MAP.rosot[0] && d < MAP.rosot[1]) { const a = lat(x, d) - HALF; if (a > 1 && a < 74) h = crag(x, d, h, smooth(1, 6, a) * smooth(74, 40, a) * smooth(MAP.rosot[0], MAP.rosot[0] + 34, d) * smooth(MAP.rosot[1], MAP.rosot[1] - 34, d)); }
  if (d > LEN + 2 && d < LEN + 46 && LODGE) h += guide(x, d);
  if (o > 0 && Math.abs(x) < 260) h += o * (1 - onTrack(x, d)) * (.42 * noise(x / 9, d / 12) + .05 * noise(x / 3.2, d / 4));
  if (BIG && d > BIG.d + 2.5 && d < BIG.d + 34) { const t = d - BIG.d, m = smooth(2.5, 6, t) * smooth(34, 24, t), r = noise(x / 3.1, d / 9) + .5 * noise(x / 1.2 + 7, d / 3.4); h += m * (1.5 * r - .8); }   // kallioseinän rosot
  if (STORE) { const a = Math.abs(x - STORE.x), b = Math.abs(d - STORE.d); if (a < 9 && b < 12.5) { const k = smooth(9, 4.8, a) * smooth(12.5, 7, b); return lerp(h + f, STORE.y, k); } }   // kaupan tasattu piha
  return h + f + (RAILO ? nosto(x, d) : 0);
}
// ravintolan piha ja hissin asema pidetään vapaana
export const piha = (x, d) => { const L = LODGE; if (!L?.vuori || d < LEN - 10) return false; const dx = x - L.x, dd = d - L.d, b = dx * L.fx + dd * L.fd, a = dx * -L.fd + dd * L.fx; return b > -8 && b < 36 && Math.abs(a) < 19 || L.jarvi && jarvenK(x, d) < .12 || Math.abs(x - LIFTX) < 9 && Math.abs(d - LIFTBOT) < 12 || lat(x, d) < HALF + 3; };
// Maalin jälkeen lumiharjanne jakaa rinteen: suoraan hissille, sivulle mökin ovelle
function guide(x, d) {
  if (LODGE.jarvi || LODGE.tori) return 0; if (LODGE.vuori) { const a = d - LEN, c = -hw(d) - 1.6, r = Math.max(0, 1 - Math.abs(x - cx(d) - c) / 2.4); return 1.5 * r * r * (3 - 2 * r) * smooth(12, 22, a) * smooth(45, 38, a); }
  const s = LODGE.s, u = (x - cx(d)) * s, a = d - LEN, c = 7.4 - 1.2 * smooth(4, 26, a), w = 2.1, r = Math.max(0, 1 - Math.abs(u - c) / w), k = smooth(4, 13, a) * smooth(37, 31, a);
  const end = Math.max(0, 1 - Math.abs(a - 33.5) / 2.6) * smooth(c - .5, c + 1.5, u) * smooth(23, 19, u);
  return 1.7 * Math.max(r * r * (3 - 2 * r) * k, end * end * (3 - 2 * end));
}
// Asekauppa piiloutuu rinteen reunan taakse sinne, missä on eniten tilaa
function hideShop(a = .4, b = .64, off = 8.5, mid = .52, not = null) {
  let best = null, bs = -1; for (let d = LEN * a; d < LEN * b; d += 3) for (const s of [-1, 1]) { const x = cx(d) + s * (hw(d) + off); if (not && not(x, d) || Math.abs(height(x, d) - height(x - s * 8, d)) > 3.2 || tunnels.some(t => d > t.d - 12 && d < t.d + t.L + 12)) continue; let m = 14; for (const o of obstacles) m = Math.min(m, Math.hypot(o.x - x, o.d - d) - o.r); for (const f of features) if (d > f.d0 - 6 && d < f.end + 4) m = Math.min(m, Math.abs(f.x - x) - (f.w || 6) / 2); for (const r of rails) if (Math.abs(r.d - d) < 20) m = Math.min(m, Math.abs(r.x - x)); m -= Math.abs(d / LEN - mid) * 6 + Math.abs(height(x, d + 2) - height(x, d - 2)) * 1.6 + Math.abs(height(x, d) - height(x - s * 4, d)) * 1.6; if (m > bs) { bs = m; best = { x, d, s }; } }
  return best || { x: cx(LEN / 2) + hw(LEN / 2) + 8, d: LEN / 2, s: 1 };
}
export const shopY = () => { const f = -SHOP.s; return Math.max(...[-1, 1].map(k => height(SHOP.x + f * 2.4, SHOP.d + k * 1.6))) + .05; };
export const storeY = () => STORE.y + .2;
export function onFeature(x, d) { const b = bins.get(Math.floor(d / BIN)); let v = 0; if (b) for (const q of b) v = Math.max(v, featH(q, x, d)); return v; }
export function normal(x, d, out, e = .14) {
  if (RAILO) { const q = d - RAILO.d1; if (q >= 0 && q < e + .02) d = RAILO.d1 + e + .02; else if (q < 0 && q > -e - .02) d = RAILO.d1 - e - .02; }      // kannen reuna on pystysuora: kaltevuus luetaan omalta puolelta
  // z = -d, joten normaali (-dh/dx, 1, dh/dd)
  const gx = (height(x + e, d) - height(x - e, d)) / (2 * e), gd = (height(x, d + e) - height(x, d - e)) / (2 * e);
  const l = 1 / Math.hypot(gx, 1, gd); out.x = -gx * l; out.y = l; out.z = gd * l; return out;
}
export function railAt(r, s, out) {
  let i = 1; while (i < r.s.length - 1 && s > r.s[i]) i++;
  const a = r.pts[i - 1], b = r.pts[i], l = r.s[i] - r.s[i - 1], t = (s - r.s[i - 1]) / l;
  out.x = lerp(a.x, b.x, t); out.y = lerp(a.y, b.y, t); out.z = lerp(a.z, b.z, t);
  out.tx = (b.x - a.x) / l; out.ty = (b.y - a.y) / l; out.tz = (b.z - a.z) / l; return out;
}
export const obstacles = [];     // {x, d, r, h} puut, kivet ja pylväät törmäyksiä varten
const obBins = new Map();
export function addObstacle(o) { if (o.hw) o.r = Math.hypot(o.hw, o.hl); obstacles.push(o); const p = k => (obBins.get(k) || obBins.set(k, []).get(k)).push(o); if (o.r > 9) for (let k = Math.floor((o.d - o.r) / 10); k <= Math.floor((o.d + o.r) / 10); k++) p(k); else p(Math.floor(o.d / 10)); }
export function dropObstacle(o) { const i = obstacles.indexOf(o); if (i >= 0) obstacles.splice(i, 1); for (const b of obBins.values()) { const k = b.indexOf(o); if (k >= 0) b.splice(k, 1); } }
// Törmäys: palauttaa pinnan suunnan ja kohdan, johon kulkija siirtyy. Laatikoilla (hw, hl, ry) on oikeat seinät ja kulmat.
const PO = {}; export function pushOut(x, y, d, rad = .25) {
  const k = Math.floor(d / 10); for (let i = k - 1; i <= k + 1; i++) { const b = obBins.get(i); if (b) for (const o of b) { const dx = x - o.x, dd = d - o.d, r = o.r + rad, L2 = dx * dx + dd * dd; if (L2 >= r * r || y >= o.y + o.h) continue; PO.o = o;
    if (!o.hw) { const L = Math.sqrt(L2) || .01; PO.nx = dx / L; PO.nd = dd / L; PO.x = o.x + PO.nx * r; PO.d = o.d + PO.nd * r; return PO; }
    const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), u = dx * c + dd * s, v = dx * s - dd * c, a = o.hw + rad - Math.abs(u), e = o.hl + rad - Math.abs(v); if (a <= 0 || e <= 0) continue; let nu = 0, nv = 0, m = a; if (a < e) nu = Math.sign(u) || 1; else { nv = Math.sign(v) || 1; m = e; }
    PO.nx = nu * c + nv * s; PO.nd = nu * s - nv * c; PO.x = x + PO.nx * m; PO.d = d + PO.nd * m; return PO; } }
  return kivi ? kivi(x, y, d, rad) : null;
}
let kivi = null; export const kivet = f => { kivi = f; };   // esto.js: oikeiden kivien pinta
// Iso kulkija ja rakennukset: suunta ulos lähimmästä seinästä, tai null
export function houseOut(x, y, d, rad) {
  let X = x, D = d, hit = false; for (const o of obstacles) { if (!o.hw || Math.min(o.hw, o.hl) < .8 || o.h < 1.6 || Math.abs(d - o.d) > o.r + rad || Math.abs(x - o.x) > o.r + rad || y >= o.y + o.h) continue; const c = Math.cos(o.ry || 0), s = Math.sin(o.ry || 0), dx = X - o.x, dd = D - o.d, u = dx * c + dd * s, v = dx * s - dd * c, a = o.hw + rad - Math.abs(u), e = o.hl + rad - Math.abs(v); if (a <= 0 || e <= 0) continue; hit = true; const m = Math.min(a, e), nu = a < e ? Math.sign(u) || 1 : 0, nv = a < e ? 0 : Math.sign(v) || 1; X += (nu * c + nv * s) * m; D += (nu * s - nv * c) * m; }
  return hit ? [X, D] : null;
}
// Reilin kylki: matalan reilin läpi ei kävellä eikä lasketa
const RP = {}, RB = {}; export function railSide(x, y, d, rad = .2) {
  for (const r of rails) { if (d < r.d - .5 || d > r.d1 + .5 || Math.abs(x - r.x) > 26) continue; let bs = 0, bd = 9; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], lx = b.x - a.x, lz = b.z - a.z, t = clamp(((x - a.x) * lx + (-d - a.z) * lz) / (lx * lx + lz * lz)), q = Math.hypot(a.x + lx * t - x, a.z + lz * t + d); if (q < bd) { bd = q; bs = lerp(r.s[i - 1], r.s[i], t); } }
    const h = (r.half || .1) + rad; if (bd >= h || bs < .5 || bs > r.len - .25) continue; const p = railAt(r, bs, RP), dy = p.y - y; if (dy < .3 || dy > 1.75) continue; const l = Math.hypot(p.tx, p.tz) || 1; let nx = -p.tz / l, nz = p.tx / l; if ((x - p.x) * nx + (-d - p.z) * nz < 0) { nx = -nx; nz = -nz; } RB.o = r; RB.nx = nx; RB.nd = -nz; RB.x = p.x + nx * h; RB.d = -(p.z + nz * h); return RB; }
  return null;
}
export function hitObstacle(x, y, d) {
  const k = Math.floor(d / 10);
  for (let i = k - 1; i <= k + 1; i++) { const b = obBins.get(i); if (b) for (const o of b) { const dx = x - o.x, dd = d - o.d, r = o.r + .25; if (dx * dx + dd * dd < r * r && y < o.y + o.h && (!o.hw || (Math.abs(dx * Math.cos(o.ry || 0) + dd * Math.sin(o.ry || 0)) < o.hw + .25 && Math.abs(dx * Math.sin(o.ry || 0) - dd * Math.cos(o.ry || 0)) < o.hl + .25))) return o; } }
  return null;
}
export const lamps = [];
// Luolat ja talot, joiden läpi lasketaan: [tyyppi, sivupaikka, d, pituus, leveys, nimi]
export const tunnels = [];
const setTunnels = () => { for (const [type, o, d, L, w, name] of MAP.tun || []) { const x = cx(d + L / 2) + o; const th = { luola: 3.7, jaa: 3.4, linna: 2.3, alikulku: 1.5 }[type] || 1.3; tunnels.push({ type, x, d, L, w, name, th }); for (const s of [-1, 1]) for (const e of [d - .1, d + L + .1]) for (let o = .75; o < th; o += 1.1) addObstacle({ x: x + s * (w / 2 + o), d: e, y: height(x, e), r: .42, h: 5 }); } };
export const inTunnel = (x, d, m = 0) => tunnels.find(t => d > t.d - m && d < t.d + t.L && Math.abs(x - t.x) < t.w / 2 + .3);
// Vaihtaa mapin: kaikki taulukot täytetään uudelleen, joten muut moduulit näkevät uuden rinteen suoraan.
export function loadMap(id) {
  STORE = null; MAP = MAPS.find(m => m.id === id) || MAPS[0]; asetaVuoret(MAP.vuoret); LEN = MAP.len; BIG = null; RAILO = null; if (MAP.big) { const [at, k, a, L] = MAP.big; BIG = { d: MAP.uusi ? at : MAP.D(at) + 60, k, a, L }; } for (const a of [features, rails, obstacles, lamps, tunnels, cables]) a.length = 0; offs.length = 0; offB.clear(); bins.clear(); obBins.clear();
  let y = 0; for (let i = 0; i <= PN; i++) { prof[i] = y; y -= slopeAt(P0 + i + .5); } const o = prof[-P0]; for (let i = 0; i <= PN; i++) prof[i] -= o; lane(); makeRata(); if (MAP.railo) RAILO = { ...MAP.railo, x: cx(MAP.railo.d0), g: 0, k: 0, t: 0, n: 0 }; { let e = 0; for (let d = 20; d < LEN; d++) e = Math.max(e, CX[d] + HW[d]); LIFTX = e + 17; } LIFTBOT = LEN + (MAP.loppu?.hissi ?? 20); LIFTGATE = LEN + (MAP.loppu?.portti ?? 36); if (MAP.loppu) { const [o, m, t] = MAP.loppu.mokki, d = LEN + m; LODGE = { s: -1, d, x: cx(LEN - 40) + o + 4, w: 11, l: 15, fx: Math.sin(t), fd: -Math.cos(t), y0: MAP.loppu.jarvi ? profile(d) + .1 : profile(LEN + 40) + .3, vuori: 1, x0: cx(LEN - 40), jarvi: MAP.loppu.jarvi ? 1 : 0, tori: MAP.loppu.tyyppi === 'tori' ? 1 : 0 }; } else LODGE = null;
  TAKA = LEN + Math.max(58, LODGE?.jarvi || LODGE?.tori ? MAP.loppu.mokki[1] - 2 : 0); SEA = MAP.look.sea ? profile(LEN + 60) - 16 : -1e4;
  const CF = LIFTS[MAP.id] === 'ilmarata' ? null : cableSpot(); if (!CF) track = null;
  for (let j = 0; j < ND; j++) for (let i = 0; i < NX; i++) grid[j * NX + i] = macroRaw(X0 + i * GS, D0 + j * GS);
  MAP.build({ kicker, rail, cannon, gapRail, long, roller, quarter, stairs, ledge, pillow, cx, mega, giga, reili, ryoppy, tolppa, siirtymat, punos, vulkaani, selka, silta, katto, kattorinne, profile, hx, haara: hx, hw, huuli: (x, d, Lk, H, w, name) => features.push({ type: 'lip', x, d0: d - Lk, Lk, Hk: H, k: 2 * H / Lk, w, r: w / 2 + 3, lip: d, end: d + 1.5, name, railo: 1 }) }); tidyRails(); tower(); bends(); trimLandings(); if (CF) features.push(CF); binAll(); clearings(); lipSpeeds(); if (!MAP.loppu) { const s = LIFTX > 0 ? -1 : 1; LODGE = { s, d: LEN + 24, w: 11, l: 15, fx: -s, fd: 0 }; LODGE.x = cx(LODGE.d) + s * 21; }
  for (const r of rails) { // reilien pisteet maailmassa
    r.pts = r.raw.map(([a, h, o], i) => ({ x: r.x + o, y: r.abs ? r.abs[i] : r.alla ? pohja(r.x + o, r.d + a) + h : macro(r.x + o, r.d + a) + kanH(r.x + o, r.d + a) + h + nosto(r.x + o, r.d + a), z: -(r.d + a) })); r.s = [0];
    for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i]; r.s.push(r.s[i - 1] + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)); }
    r.len = r.s.at(-1); r.d1 = r.d + r.raw.at(-1)[0];
  }
  buildCables(); towerShape(); setTunnels(); grow(); SHOP = hideShop(...(RAILO ? [.4, .64, 8.5, .52, (x, d) => d > RAILO.d0 - 40 && d < RAILO.d1 + 30] : [])); { const S = hideShop(.66, .9, MAP.id === 'jatti' ? 13 : 12.4, .78, (x, d) => Math.abs(x - LIFTX) < 12); S.y = (height(S.x, S.d) + height(S.x - S.s * 7, S.d)) / 2; STORE = S; for (const o of [...obstacles]) if (o.tree && (S.x - o.x) * S.s < 17 && (S.x - o.x) * S.s > -9 && Math.abs(o.d - S.d) < 11) { dropObstacle(o); const i = grove.findIndex(t => t.x === o.x && t.d === o.d); if (i >= 0) grove.splice(i, 1); } }
  for (let i = 0; 36 + i * LAMP_GAP < LEN + 30; i++) lamps.push({ x: MAP.luola && 36 + i * LAMP_GAP > MAP.luola[0] - 6 && 36 + i * LAMP_GAP < MAP.luola[1] + 6 ? 2600 : wx((i % 2 ? 1 : -1) * (HALF - .5), 36 + i * LAMP_GAP), d: 36 + i * LAMP_GAP, side: i % 2 ? 1 : -1 });
  for (const l of lamps) for (let k = 0; k < 6 && railLane(l.x, l.d, .3); k++) l.x += l.side * .6;
}
loadMap(globalThis.process?.env?.MAP || 'kaira');
// Reilien tulo- ja loppulinja: sinne ei saa tulla puita, kiviä eikä tolppia. m = kohteen säde
export function railLane(x, d, m = 0) { return rails.some(r => { if (r.over || r.gate || d < r.d - 16 || d > r.d1 + 24) return false; const e = d < r.d ? 0 : d > r.d1 ? 1 : (d - r.d) / (r.d1 - r.d), p = railAt(r, e * r.len, {}), D = r.d + e * (r.d1 - r.d), h = haarassa(p.x, D) ? haaraNyt(D) : -1, c = q => h >= 0 && q < HB[h].b - 2 ? hx(h, q) : cx(q); return Math.abs(x - p.x - (d === D ? 0 : c(d) - c(D))) < 1.5 + m; }); }
