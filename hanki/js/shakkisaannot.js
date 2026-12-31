// Shakin säännöt ja vastustajan laskenta. Ruutu 0–63: 0 = a8, 63 = h1. Nappula: 1 sotilas, 2 ratsu, 3 lähetti, 4 torni, 5 daami, 6 kuningas; valkoinen +, musta -.
// Siirto on luku: mistä | mihin << 6 | korotus << 12
const N8 = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], K8 = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]], BD = [K8[0], K8[2], K8[5], K8[7]], RD = [K8[1], K8[3], K8[4], K8[6]];
const step = L => [...Array(64)].map((_, s) => L.map(([a, b]) => [(s >> 3) + a, (s & 7) + b]).filter(([r, f]) => r >= 0 && r < 8 && f >= 0 && f < 8).map(([r, f]) => r * 8 + f)), ray = L => [...Array(64)].map((_, s) => L.map(([a, b]) => { const o = []; let r = (s >> 3) + a, f = (s & 7) + b; while (r >= 0 && r < 8 && f >= 0 && f < 8) { o.push(r * 8 + f); r += a; f += b; } return o; }).filter(o => o.length));
const KN = step(N8), KI = step(K8), BI = ray(BD), RO = ray(RD);
export const from = m => m & 63, to = m => m >> 6 & 63, promo = m => m >> 12;
export function start() { const o = [4, 2, 3, 5, 6, 3, 2, 4], b = new Int8Array(64); for (let i = 0; i < 8; i++) { b[i] = -o[i]; b[8 + i] = -1; b[48 + i] = 1; b[56 + i] = o[i]; } return { b, w: 1, c: 15, e: -1, h: 0, n: 0 }; }   // w = vuoro, c = linnoitusoikeudet (1 K, 2 Q, 4 k, 8 q), e = ohestalyöntiruutu, h = siirtoja ilman lyöntiä
export function parse(fen) { const [p, w, c, e, h] = fen.split(' '), b = new Int8Array(64); let i = 0; for (const x of p) { if (x === '/') continue; if (x > '0' && x < '9') { i += +x; continue; } const k = ' pnbrqk'.indexOf(x.toLowerCase()); b[i++] = x === x.toLowerCase() ? -k : k; } return { b, w: w === 'w' ? 1 : -1, c: ['K', 'Q', 'k', 'q'].reduce((s, x, j) => s | (c.includes(x) ? 1 << j : 0), 0), e: e && e !== '-' ? (8 - +e[1]) * 8 + e.charCodeAt(0) - 97 : -1, h: +h || 0, n: 0 }; }
// onko ruutu s puolen w uhkaama
export function hit(b, s, w) {
  const r = s >> 3, f = s & 7, q = r + w; if (q >= 0 && q < 8) { if (f > 0 && b[q * 8 + f - 1] === w) return true; if (f < 7 && b[q * 8 + f + 1] === w) return true; } for (const t of KN[s]) if (b[t] === 2 * w) return true; for (const t of KI[s]) if (b[t] === 6 * w) return true;
  for (const L of BI[s]) for (const t of L) { const p = b[t]; if (p) { if (p === 3 * w || p === 5 * w) return true; break; } } for (const L of RO[s]) for (const t of L) { const p = b[t]; if (p) { if (p === 4 * w || p === 5 * w) return true; break; } } return false;
}
export const king = (b, w) => b.indexOf(6 * w), check = (P, w = P.w) => hit(P.b, king(P.b, w), -w);
export function pseudo(P, caps = false) {
  const { b, w } = P, L = [], add = (a, t) => L.push(a | t << 6), pw = (a, t) => { const r = t >> 3; if (r === 0 || r === 7) for (const k of [5, 2, 4, 3]) L.push(a | t << 6 | k << 12); else add(a, t); };
  for (let s = 0; s < 64; s++) { const p = b[s] * w; if (p <= 0) continue;
    if (p === 1) { const t = s - 8 * w, f = s & 7; if (!b[t]) { const last = t < 8 || t > 55; if (!caps || last) pw(s, t); if (!caps && (s >> 3) === (w > 0 ? 6 : 1) && !b[t - 8 * w]) add(s, t - 8 * w); } if (f > 0 && (b[t - 1] * w < 0 || t - 1 === P.e)) pw(s, t - 1); if (f < 7 && (b[t + 1] * w < 0 || t + 1 === P.e)) pw(s, t + 1); }
    else if (p === 2 || p === 6) { for (const t of (p === 2 ? KN : KI)[s]) if (b[t] * w < 0 || (!caps && !b[t])) add(s, t); if (p === 6 && !caps) { const R = w > 0 ? 56 : 0, k = w > 0 ? P.c & 3 : P.c >> 2; if (s === R + 4 && k && !hit(b, s, -w)) { if (k & 1 && !b[R + 5] && !b[R + 6] && b[R + 7] === 4 * w && !hit(b, R + 5, -w)) add(s, R + 6); if (k & 2 && !b[R + 3] && !b[R + 2] && !b[R + 1] && b[R] === 4 * w && !hit(b, R + 3, -w)) add(s, R + 2); } } }
    else for (const T of [p !== 4 ? BI[s] : [], p !== 3 ? RO[s] : []]) for (const D of T) for (const t of D) { const q = b[t] * w; if (q > 0) break; if (q < 0 || !caps) add(s, t); if (q) break; } }
  return L;
}
const CR = (() => { const a = new Uint8Array(64).fill(15); a[56] = 13; a[60] = 12; a[63] = 14; a[0] = 7; a[4] = 3; a[7] = 11; return a; })();
export function make(P, m) {
  const b = Int8Array.from(P.b), a = m & 63, t = m >> 6 & 63, k = m >> 12, p = b[a], w = P.w; let h = P.h + 1; if (b[t] || Math.abs(p) === 1) h = 0; b[a] = 0; b[t] = k ? k * w : p; let e = -1;
  if (p === w) { if (t === P.e) b[t + 8 * w] = 0; if (Math.abs(t - a) === 16) e = (a + t) >> 1; } else if (p === 6 * w && Math.abs(t - a) === 2) { const R = a & 56; if (t > a) { b[R + 5] = b[R + 7]; b[R + 7] = 0; } else { b[R + 3] = b[R]; b[R] = 0; } } return { b, w: -w, c: P.c & CR[a] & CR[t], e, h, n: P.n + 1 };
}
export const legal = P => pseudo(P).filter(m => !check(make(P, m), P.w));
export const key = P => { let e = -1; if (P.e >= 0) { const f = P.e & 7, r = P.e + 8 * P.w; if ((f > 0 && P.b[r - 1] === P.w) || (f < 7 && P.b[r + 1] === P.w)) e = P.e; } return String.fromCharCode(...P.b.map(v => v + 70)) + P.w + P.c + e; };
// tilanne: null = kesken, muuten [voittaja 1/-1/0, syy]
export function over(P, seen) {
  if (!legal(P).length) return check(P) ? [-P.w, 'matti'] : [0, 'patti']; if (P.h >= 100) return [0, 'viisikymmentä']; if (seen && seen.get(key(P)) >= 3) return [0, 'toisto'];
  const q = []; for (let s = 0; s < 64; s++) { const p = Math.abs(P.b[s]); if (p && p < 6) q.push([p, (s >> 3) + s & 1]); } if (!q.length || (q.length === 1 && (q[0][0] === 2 || q[0][0] === 3)) || q.every(x => x[0] === 3 && x[1] === q[0][1])) return [0, 'nappulat']; return null;
}
// --- Vastustaja: alfa-beeta, lyöntien loppuunlasku ja asema-arvot ---
const VAL = [0, 100, 320, 332, 500, 910, 0], T = [null,
  [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 12, 12, 22, 32, 32, 22, 12, 12, 5, 5, 11, 27, 27, 11, 5, 5, 0, 0, 2, 24, 24, 2, 0, 0, 5, -4, -9, 2, 2, -9, -4, 5, 5, 10, 10, -22, -22, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 11, 15, 15, 11, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -38, -30, -30, -30, -30, -38, -50],
  [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 8, 0, 0, 0, 0, 8, -10, -20, -10, -12, -10, -10, -12, -10, -20],
  [0, 0, 0, 0, 0, 0, 0, 0, 8, 12, 12, 12, 12, 12, 12, 8, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 3, 7, 7, 4, 0, 0],
  [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 32, 10, 0, 0, 10, 32, 20]], KE = [...Array(64)].map((_, s) => 30 - 12 * (Math.abs((s >> 3) - 3.5) + Math.abs((s & 7) - 3.5)));
export function score(P) { const b = P.b; let v = 0, big = 0; for (let s = 0; s < 64; s++) { const p = Math.abs(b[s]); if (p > 1 && p < 6) big += VAL[p]; } const end = big < 2700; for (let s = 0; s < 64; s++) { const p = b[s]; if (!p) continue; const k = p > 0 ? p : -p, i = p > 0 ? s : s ^ 56, x = VAL[k] + (k === 6 && end ? KE[i] : k === 1 && end ? T[1][i] + 9 * (6 - (i >> 3)) : T[k][i]); v += p > 0 ? x : -x; } return v * P.w; }
export function think(P, { ms = 700, depth = 20, noise = 0, seen = null, R = Math.random } = {}) {
  const t0 = performance.now(), root = legal(P); if (!root.length) return 0; let nodes = 0, stop = false, tm = 0; const kill = [], TT = new Map(), out = () => { if ((++nodes & 511) === 0 && performance.now() - t0 > ms) stop = true; return stop; };
  const ord = (P, L, pv, ply) => { const b = P.b, k = kill[ply], s = L.map(m => m === pv ? 1e6 : (b[m >> 6 & 63] ? 1e4 + 10 * VAL[Math.abs(b[m >> 6 & 63])] - VAL[Math.abs(b[m & 63])] : m === k ? 9e3 : 0) + (m >> 12 === 5 ? 8e3 : 0)); return L.map((m, i) => [s[i], m]).sort((a, b) => b[0] - a[0]).map(x => x[1]); };
  const qs = (P, a, b, d) => { if (out()) return 0; const v = score(P); if (v >= b || d > 8) return v; if (v > a) a = v; for (const m of ord(P, pseudo(P, true), 0, 99)) { if (v + VAL[Math.abs(P.b[m >> 6 & 63])] + 200 + (m >> 12 ? 800 : 0) < a) continue; const Q = make(P, m); if (check(Q, P.w)) continue; const x = -qs(Q, -b, -a, d + 1); if (stop) return 0; if (x >= b) return x; if (x > a) a = x; } return a; };
  const ab = (P, d, a, b, ply) => { if (out()) return 0; if (P.h >= 100) return 0; const c = check(P); if (c) d++; if (d <= 0) return qs(P, a, b, 0); const k = key(P), e = TT.get(k); if (e && e[0] >= d && ply > 0) { if (e[2] === 0 || (e[2] === 1 && e[1] >= b) || (e[2] === -1 && e[1] <= a)) return e[1]; } let n = 0, best = -1e9, bm = 0, a0 = a; for (const m of ord(P, pseudo(P), e?.[3] || 0, ply)) { const Q = make(P, m); if (check(Q, P.w)) continue; n++; let x; if (n > 5 && d > 2 && !c && !P.b[m >> 6 & 63] && !(m >> 12)) { x = -ab(Q, d - 2, -a - 1, -a, ply + 1); if (x > a) x = -ab(Q, d - 1, -b, -a, ply + 1); } else x = -ab(Q, d - 1, -b, -a, ply + 1); if (stop) return 0; if (x > best) { best = x; bm = m; } if (x > a) a = x; if (a >= b) { if (!P.b[m >> 6 & 63]) kill[ply] = m; break; } } if (!n) return c ? -30000 + ply : 0; if (TT.size < 3e5) TT.set(k, [d, best, best >= b ? 1 : best <= a0 ? -1 : 0, bm]); return best; };
  let best = root[0], L = root.map(m => [m, 0]); const nz = new Map(root.map(m => [m, (R() - .5) * 2 * noise]));
  for (let d = 1; d <= depth && !stop; d++) { let a = -1e9, bm = 0; const N = []; for (const [m] of L) { const Q = make(P, m); let x = seen && seen.get(key(Q)) >= 2 ? 0 : -ab(Q, d - 1, -1e9, noise ? 1e9 : -a + 1, 1); if (stop) break; x += nz.get(m); N.push([m, x]); if (x > a) { a = x; bm = m; } } if (stop) { if (bm && N.length > 1) best = bm; break; } best = bm; tm = a; L = N.sort((x, y) => y[1] - x[1]); if (Math.abs(a) > 29000) break; }
  return best;
}
export const LEVELS = [{ depth: 1, noise: 130, ms: 200 }, { depth: 3, noise: 28, ms: 600 }, { depth: 20, noise: 0, ms: 1100 }];
