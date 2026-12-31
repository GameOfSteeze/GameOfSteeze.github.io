// Jäärännin jäätikkö: rännin seinät, jääsillat, jäätikön pää, jäätornit ja järven jää. Kaikki on oikeaa geometriaa, väri tulee syvyydestä.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { noise, smooth, clamp, lerp, rng } from './util.js';
import { icicles } from './forms.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
// kääntää pinnan niin, että korkeimman kohdan normaali osoittaa ylös
const ylos = g => { const p = g.attributes.position; let k = 0; for (let i = 1; i < p.count; i++) if (p.getY(i) > p.getY(k)) k = i; let s = 0; const N = g.attributes.normal, y = p.getY(k); for (let i = 0; i < p.count; i++) if (p.getY(i) > y - .25) s += N.getY(i); if (s < 0) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.computeVertexNormals(); } return g; };
const pinta = (n, m, f) => { const P = [], U = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const p = f(i / n, j / m, i, j); P.push(p[0], p[1], p[2]); U.push(p[3] ?? 0, p[4] ?? 0); if (i < n && j < m) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return ylos(g); };
// jäätikköjää: uv.x = syvyys (0 pinta, 1 railon pohja). Syvä jää on kylläisen sinistä ja hehkuu läpi, pinta vaalenee ja yläpinnoilla on lunta.
export const jaaMat = (nightE, shade, side = THREE.DoubleSide, lisa = '') => std({ color: '#ffffff', roughness: .2, metalness: 0, envMapIntensity: 1.15, side }, { key: 'jaatikko' + side + lisa, vHead: 'varying vec2 vQ;', vPos: 'vQ = uv;', fHead: 'varying vec2 vQ; float snJ;',
  fColor: `{ vec3 wn = normalize(vWN); float s = vWP.x * .7 + vWP.z; float a = texture2D(uNoise, vec2(s * .035, vWP.y * .021)).r, b = texture2D(uNoise, vec2(s * .21, vWP.y * .06)).r, c = texture2D(uNoise, vWP.xy * .33 + vWP.z * .27).r, e = texture2D(uNoise, vec2(s * .008, vWP.y * .16 + .8 * a)).r;
    float t = clamp(vQ.x * 1.05 + (a - .5) * .9 + (b - .5) * .35, 0., 1.); vec3 k = mix(vec3(.46, .74, .87), vec3(.08, .4, .68), smoothstep(.12, .55, t)); k = mix(k, vec3(.008, .13, .42), smoothstep(.5, 1., t));
    k = mix(k, vec3(.72, .87, .94), .55 * smoothstep(.54, .66, e) * (1. - t)); k *= 1. - .3 * smoothstep(.04, .0, abs(e - .47)) * (1. - .5 * t); k = mix(k, vec3(.86, .94, .98), .5 * smoothstep(.62, .74, c) * (1. - t));
    float cr = abs(texture2D(uNoise, vec2(s, vWP.y) * .052 + .37).r - .5); k = mix(k, vec3(.82, .94, 1.), .55 * smoothstep(.014, .002, cr));
    snJ = smoothstep(.5, .78, wn.y + .3 * (c - .5) + .2 * (b - .5)); diffuseColor.rgb = mix(k, vec3(.87, .9, .95), snJ); }`,
  fRough: '{ float r2 = texture2D(uNoise, vWP.xy * .8 + vWP.z).r; roughnessFactor = mix(mix(.1, .42, smoothstep(.35, .7, r2)), .95, snJ); }',
  fNormal: '{ vec3 cn = texture2D(uNoise, vWP.xy * .31 + vWP.z * .27).gba - .5, c2 = texture2D(uNoise, vWP.zy * 1.3 + vWP.x).gba - .5; normal = normalize(normal + (viewMatrix * vec4(cn * .5 + c2 * .22, 0.)).xyz * (1. - .7 * snJ)); }',
  fEmis: nightE + shade + '{ float fr = pow(max(1. - abs(dot(normalize(cameraPosition - vWP), normalize(vWN))), 0.), 2.); totalEmissiveRadiance += (1. - snJ) * mix(vec3(.015, .075, .11), vec3(.0, .1, .3), smoothstep(.2, .9, vQ.x)) * (.75 + 1.1 * fr) * (1. - .62 * uNight); }' });

// Rännin seinä: painanteet, railot, kerrokset ja ylhäällä sisään kaatuva reuna. Pinta pysyy aina maaston edessä.
function seina(s, a, b, low) {
  const N = Math.round((b - a) / (low ? 1.7 : .75)), M = low ? 20 : 42, col = [];
  for (let i = 0; i <= N; i++) { const d = lerp(a, b, i / N), c = W.cx(d), h = W.hw(d), H = o => W.height(c + s * (h + o), d), prof = []; for (let o = -1; o <= 13; o += .5) prof.push([o, H(o)]); col.push({ d, c, h, prof, y0: H(.6), top: H(12) }); }
  const sm = k => col.map((_, i) => { let v = 0, n = 0; for (let j = -7; j <= 7; j++) { const q = col[clamp(i + j, 0, N)]; v += q[k]; n++; } return v / n; }), top = sm('top');
  return pinta(N, M, (u, v, i) => { const q = col[i], d = q.d, y0 = q.y0 - .8, H = Math.max(.8, top[i] - y0), sd = s * 7.3, end = smooth(a, a + 16, d) * smooth(b, b - 5, d), w = Math.min(1, v / .84), y = y0 + H * w, k = H / 22;
    const big = noise(d / 19 + sd, y / 40) - .5, fl = noise(d / 4.6 + sd, y / 19) - .5, fine = noise(d / 1.5, y / 3.2 + sd) - .5, ly = y / 2.7 + .9 * noise(d / 15, sd), led = Math.pow(Math.abs((ly - Math.floor(ly)) - .5) * 2, 3);
    const cr = Math.pow(1 - Math.min(1, Math.abs(noise(d / 8.5 + .25 * noise(y / 6, d / 9), sd + 3) - .5) / .07), 1.4) * smooth(.12, .4, w), scoop = Math.sin(PI * clamp(w / .5)) * 1.7 * k;
    let o = 1.5 + 3 * big + 2 * fl + .6 * fine + .35 * led + scoop + 2.6 * cr - 1.9 * k * smooth(.5, .97, w); o = Math.max(o, .1 - 1.1 * smooth(.35, .8, w)) * end + (1 - end) * 5;
    { const j = smooth(.3, .08, w) * end; o = lerp(o, clamp(o, .7, 1.7 + .5 * big), j); }      // seinän juuri on tasaisella lumella: raja on siisti
    let lim = 13; for (const [oo, yy] of q.prof) if (yy > y - .1) { lim = oo; break; } if (w < .995) o = Math.min(o, lim - .35);
    let Y = y; if (v > .84) { const t = (v - .84) / .16; o = lerp(o, 12, t * t * (3 - 2 * t) * .5 + t * .5); const g = W.height(q.c + s * (q.h + o), d); Y = Math.max(g + .06, lerp(y, g + .1, smooth(0, .75, t)) + .5 * Math.sin(PI * Math.min(1, t * 1.4)) * (1 - t)); if (t === 1) Y = g - .4; }
    const dep = clamp(.22 + .55 * smooth(0, .3, big + .1) + .5 * fl + .75 * cr + .35 * (scoop / 1.7) - .5 * smooth(.6, 1, w)); return [q.c + s * (q.h + o), Y, -d, dep, w]; });
}
// luonnon jääsilta rännin yli: paksut tyvet, kaareva alapinta ja lunta päällä
function silta(d, seed, low) {
  const c = W.cx(d), h = W.hw(d), E = h + 9, yl = W.height(c - E, d), yr = W.height(c + E, d), y0 = W.floorY(d), N = low ? 26 : 56, M = low ? 12 : 26;
  return pinta(N, M, (u, v) => { const t = u * 2 - 1, th = v * 2 * PI, x = t * E, top = lerp(yl, yr, smooth(0, 1, u)) - 2.6 * (1 - t * t) + .9 * noise(x / 5 + seed, 2), H = top - y0, T = 2.3 + .8 * noise(x / 4, seed) + (H - 3) * Math.pow(Math.abs(t), 4.2), wz = 2.6 + 1.5 * noise(x / 7 + seed, 4) + 3 * Math.pow(Math.abs(t), 3), cs = Math.cos(th), sn = Math.sin(th), S = (q, k) => Math.sign(q) * Math.pow(Math.abs(q), k), r = 1 + .3 * (noise(x / 2.1 + cs * 1.4, sn * 1.6 + seed) - .5) + .16 * (noise(x / .9, th * 2 + seed) - .5);
    const zc = 2.4 * (noise(x / 13 + seed, 9) - .5); return [c + x, top - T / 2 + S(sn, .7) * T / 2 * (sn > 0 ? 1 : r), -d + zc - S(cs, .75) * wz * r, clamp(.35 - .5 * sn + .5 * (noise(x / 2.4, th) - .5)), 0]; });
}
// jäätorni: lohkeama, jossa tasaisia murtopintoja, porrastuksia ja lumihattu
export function serak(seed, low) {
  const R = rng(seed * 97 + 11), K = 5 + (R() * 3 | 0), A = [...Array(K)].map((_, i) => ({ a: (i + .25 + R() * .5) / K * 2 * PI, r: .3 + R() * .17, t: (R() - .4) * .16 })), cuts = [.28 + R() * .15, .6 + R() * .15], sh = [[0, 0], [(R() - .5) * .16, (R() - .5) * .16], [(R() - .5) * .28, (R() - .5) * .28]], n = low ? 16 : 36, m = low ? 9 : 22;
  return pinta(n, m, (u, v) => { const th = u * 2 * PI, w = Math.min(1, v / .8), lv = w < cuts[0] ? 0 : w < cuts[1] ? 1 : 2; let r = 9; for (const p of A) { const q = Math.cos(th - p.a); if (q > .12) r = Math.min(r, (p.r - p.t * w - .03 * lv * (1 + Math.sin(p.a * 5 + lv * 2))) / q); }
    const near = Math.min(...cuts.map(c => Math.abs(w - c))), gap = smooth(.05, 0, near); r *= 1 - .07 * gap; r += .035 * (noise(th * 2.4 + seed, w * 5) - .5) + .02 * (noise(th * 7, w * 13 + seed) - .5); r *= 1 - .1 * smooth(.86, 1, w); let y = w + .09 * (noise(Math.cos(th) + seed, Math.sin(th)) - .5) * w; if (v > .8) { const t = (v - .8) / .2; r *= 1 - t; y += .05 * Math.sin(t * PI / 2) + .04 * (noise(Math.cos(th) * (1 - t) * 1.6 + seed, Math.sin(th) * (1 - t) * 1.6) - .5) * t; }
    return [Math.cos(th) * r + sh[lv][0] * w, y, -Math.sin(th) * r + sh[lv][1] * w, clamp(.25 + .9 * gap + .6 * (noise(th * 1.6, w * 3 + seed) - .5) - .3 * w), w]; });
}
export function jaatikko(ctx) {
  const MP = W.MAP; if (!MP.ranni) return; const { mesh, mergeGeo, scatter, nightE, shade, q } = ctx, low = q.low, m = jaaMat(nightE, shade), [a, b] = MP.ranni, S = rng(33); m.isJaa = 1;
  for (const s of [-1, 1]) mesh(seina(s, a - 4, b + 4, low), m);
  // jäätikön pää: rosoinen rintama rännin suun molemmin puolin
  for (const s of [-1, 1]) { const w = 58, N = low ? 40 : 110, M = low ? 12 : 30; mesh(pinta(N, M, (u, v) => { const o = 1 + u * w, x = W.cx(b) + s * (W.hw(b) + o), top = W.height(x, b - 9), y0 = W.height(x, b + 7) - 1, H = Math.max(.5, top - y0), t = Math.min(1, v / .86), y = y0 + H * t, cr = Math.pow(1 - Math.min(1, Math.abs(noise(x / 6.5, 4 + s) - .5) / .08), 1.4); let d = b + 7.5 + 3 * (noise(x / 9, y / 22) - .5) + 1.6 * (noise(x / 2.6, y / 9) - .5) - 2.2 * cr - 1.5 * Math.sin(PI * clamp(t / .5)) + 1.2 * smooth(.5, 1, t); let Y = y; if (v > .86) { const k = (v - .86) / .14; d = lerp(d, b - 9, k); Y = Math.max(W.height(x, d) + .06, lerp(y, W.height(x, d), k) + .4 * Math.sin(PI * k)); } return [x, Y, -d, clamp(.3 + .7 * cr + .8 * (noise(x / 9, y / 22) - .5) + .3 * Math.sin(PI * clamp(t / .5)) - .3 * t), t]; }), m); }
  { const ic = []; (MP.sillat || []).forEach((d, i) => { mesh(silta(d, i * 3.7 + 1, low), m); const c = W.cx(d), h = W.hw(d); for (let k = 0; k < (low ? 2 : 5); k++) { const y = lerp(W.height(c - h - 9, d), W.height(c + h + 9, d), .5) - 5.4, x = c + (k - 2) * h * .3; ic.push(...icicles(V(x - 2.4, y, -d + (k % 2 ? 1 : -1)), V(x + 2.4, y - .2, -d + (k % 2 ? -.6 : .8)), k + i * 9, 2.1)); } }); if (ic.length) mesh(mergeGeo(ic), std({ color: '#d5eefb', roughness: .06, metalness: .1, transparent: true, opacity: .8 }, { key: 'jaapuikko' }), false); }
  // jäätornit rännin suulla, jääputouksen reunoilla ja jäätikön pinnalla
  const Z = [[458, 512, .5], [520, 632, 1], [640, 700, .6], [96, 160, .32]];
  for (let i = 0; i < 4; i++) scatter(serak(i + 1, low), m, low ? 16 : 26, () => { const [d0, d1, k] = Z[(S() * 8 | 0) < 3 ? 0 : (S() * 8 | 0) < 5 ? 1 : (S() * 4 | 0)], d = d0 + S() * (d1 - d0), s = S() < .5 ? -1 : 1, z = (4.5 + Math.pow(S(), 1.6) * 13) * (k < .4 ? .5 : 1), x = W.cx(d) + s * (W.hw(d) + 3.5 + z * .42 + Math.pow(S(), 1.5) * 42); if (Math.abs(x - W.LIFTX) < 7 + z * .4 || W.lat(x, d) < W.HALF + 1.5 + z * .42) return; return { x, d, s: z, w: .75 + S() * .7, dy: -z * .1, rx: (S() - .5) * .24, rz: (S() - .5) * .24, ob: z * .36, oh: z * .8 }; });
  // pienempiä jäälohkareita ryhminä aivan väylän ja sivureitin reunoilla: kapea kuja jään läpi, aukoista näkee laaksoon
  { const L = [[], [], [], []], near = [], put = (x, d, z) => { if (W.lat(x, d) < W.HALF + 1 + z * .4 || Math.abs(x - W.LIFTX) < 7 + z * .4 || W.piha(x, d) || W.offNear(x, d, 1) || W.railLane(x, d, z * .5) || near.some(q => Math.hypot(q.x - x, q.d - d) < (q.s + z) * .3)) return; near.push({ x, d, s: z }); if (near.length > 60) near.shift(); L[(S() * 4) | 0].push({ x, d, s: z, w: .8 + S() * .7, dy: -z * .12, rx: (S() - .5) * .34, rz: (S() - .5) * .34, ob: z * .36, oh: z * .8 }); };
    const E = []; for (let d = 26; d < 640; d += 4 + S() * 4) { if (d > a - 14 && d < b + 10) continue; for (const s of [-1, 1]) { E.push([W.cx(d) + s * W.hw(d), d, s, 0]); (W.haarat || []).forEach((h, k) => { if (d > h.a + 14 && d < h.b - 12) E.push([W.hx(k, d) + s * W.hhw(k, d), d, s, 1]); }); } }
    for (const [x, d, s, me] of E) { const g = noise(x / 26 + 3, d / 21) + (me ? .2 : 0); if (g < .4) continue; if (S() < .5) { const z = 3.4 + S() * 4.6; put(x + s * (1.8 + z * .45 + S() * 5), d, z); } for (let i = 0; i < 2 + S() * 3; i++) { const z = .9 + S() * 1.8; put(x + s * (1.2 + z * .45 + S() * 6), d + (S() - .5) * 6, z); } }
    for (let i = 0; i < 4; i++) { let n = 0; if (L[i].length) scatter(serak(i + 11, true), m, L[i].length, () => L[i][n++]); } }
}
// Järven jää: turkoosi syvyys, valkoiset halkeamat, kuplat ja tuulen tuomat kinokset. Lumi jää näkyviin väylän kohdalla.
export function jarvenJaa(ctx) {
  if (!W.LODGE?.jarvi) return; const { group, nightE, shade, q } = ctx, [ox, md, A, B] = W.MAP.loppu.jarvi, X0 = W.LODGE.x0 + ox, D0 = W.LEN + md, st = q.low ? 5 : 2.5, nx = Math.round(A * 2.5 / st), nd = Math.round(B * 2.5 / st);
  const g = pinta(nx, nd, (u, v) => { const x = X0 + (u - .5) * A * 2.5, d = D0 + (.5 - v) * B * 2.5, k = W.jarvenK(x, d), la = d < W.LEN + 64 ? W.lat(x, d) : 99; return [x, W.floorY(d) + .035, -d, smooth(-.02, -.12, k), smooth(W.HALF - 5, W.HALF + 1, la)]; });
  { const p = g.attributes.position, I = g.index.array, K = []; const ok = new Uint8Array(p.count); for (let i = 0; i < p.count; i++) ok[i] = W.jarvenK(p.getX(i), -p.getZ(i)) < .05 ? 1 : 0; for (let i = 0; i < I.length; i += 3) if (ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) K.push(I[i], I[i + 1], I[i + 2]); g.setIndex(K); }
  const m = std({ color: '#ffffff', roughness: .1, metalness: 0, envMapIntensity: 1.5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, { key: 'jarvi', vHead: 'varying vec2 vQ;', vPos: 'vQ = uv;', fHead: `varying vec2 vQ; float snL;
    vec2 jh(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); }
    float raja(vec2 p){ vec2 n = floor(p), f = fract(p); float a = 9., b = 9.; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(float(i), float(j)), r = g + jh(n + g) - f; float d = dot(r, r); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return sqrt(b) - sqrt(a); }`,
    fColor: `{ vec2 p = vWP.xz; float a = texture2D(uNoise, p * .012).r, b = texture2D(uNoise, p * .05 + .3).r, c = texture2D(uNoise, p * .31).r; vec2 wp = p + 2.2 * (vec2(b, a) - .5); vec3 v = normalize(vWP - cameraPosition); vec2 par = v.xz / max(.12, -v.y);
      float e1 = raja(wp * .085), e2 = raja(wp * .31 + 7.), e3 = raja((wp + par * .5) * .085); vec3 k = mix(vec3(.004, .1, .2), vec3(.02, .33, .42), smoothstep(.3, .7, a * .7 + b * .35));
      k += vec3(.1, .34, .38) * smoothstep(.1, .0, e3) * .6; k = mix(k, vec3(.72, .9, .95), smoothstep(.035, .004, e1) * .9); k = mix(k, vec3(.5, .78, .85), smoothstep(.03, .004, e2) * .42 * smoothstep(.4, .6, b));
      vec2 bp = (p + par * .25) * 1.6; float bu = step(length(fract(bp) - .5 - .28 * (jh(floor(bp)) - .5)), .09 + .16 * jh(floor(bp) + 4.).x) * step(.62, texture2D(uNoise, floor(bp) * .021).r); k = mix(k, vec3(.55, .8, .86), bu * .5);
      float dr = smoothstep(.56, .68, texture2D(uNoise, p * vec2(.016, .034) + .11).r * .75 + .25 * c + .12 * (1. - vQ.x)); snL = max(dr, 0.); diffuseColor.rgb = k; diffuseColor.a = clamp(vQ.x * 1.35 - .5 * (c - .3), 0., 1.) * smoothstep(.25, .75, vQ.y + .7 * (c - .5)) * (1. - snL); }`,
    fRough: '{ float r2 = texture2D(uNoise, vWP.xz * .6).r; roughnessFactor = mix(.05, .3, smoothstep(.42, .7, r2)); }', fNormal: '{ vec2 w = texture2D(uNoise, vWP.xz * .035).gb - .5; normal = normalize((viewMatrix * vec4(w.x * .035, 1., w.y * .035, 0.)).xyz); }',
    fEmis: nightE + shade + 'totalEmissiveRadiance += vec3(.0, .06, .085) * (1. - .6 * uNight);' });
  const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.renderOrder = 1; group.add(o);
}
