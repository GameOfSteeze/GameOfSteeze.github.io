// Matematiikan apurit ja kohina. Ei riipu selaimesta, joten fysiikkaa voi testata ilman grafiikkaa.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const P = new Uint8Array(512), GX = new Float32Array(256), GY = new Float32Array(256);
{
  const r = rng(7331), p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  for (let i = 0; i < 256; i++) { const a = r() * 6.28318; GX[i] = Math.cos(a); GY[i] = Math.sin(a); }
}
// Gradienttikohina, noin -1..1. per > 0 tekee siitä saumattomasti toistuvan.
export function noise(x, y, per = 0) {
  let xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  let x1 = xi + 1, y1 = yi + 1;
  if (per) { xi = ((xi % per) + per) % per; yi = ((yi % per) + per) % per; x1 = ((x1 % per) + per) % per; y1 = ((y1 % per) + per) % per; }
  xi &= 255; yi &= 255; x1 &= 255; y1 &= 255;
  const a = P[P[xi] + yi], b = P[P[x1] + yi], c = P[P[xi] + y1], d = P[P[x1] + y1];
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  const n0 = GX[a] * xf + GY[a] * yf, n1 = GX[b] * (xf - 1) + GY[b] * yf;
  const n2 = GX[c] * xf + GY[c] * (yf - 1), n3 = GX[d] * (xf - 1) + GY[d] * (yf - 1);
  return (n0 + (n1 - n0) * u + (n2 + (n3 - n2) * u - n0 - (n1 - n0) * u) * v) * 1.5;
}
export function fbm(x, y, oct = 4, per = 0) {
  let s = 0, a = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * noise(x * f + i * 17 * (per ? 0 : 1), y * f, per * f); a *= 0.5; f *= 2; }
  return s;
}
// Teräväharjainen kohina vuorille, 0..1
export function ridged(x, y, oct = 6) {
  let s = 0, a = 0.5, f = 1, prev = 1, tot = 0;
  for (let i = 0; i < oct; i++) {
    let n = 1 - Math.abs(noise(x * f + i * 31.7, y * f - i * 11.3)); n *= n;
    s += n * a * prev; tot += a; prev = clamp(n * 1.4); a *= 0.5; f *= 2.07;
  }
  return s / tot;
}
