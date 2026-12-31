// Loojis Parkin maisemapaikat: jäätyneet vesiputoukset rotkossa ja jyrkänteellä.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { makeCavern } from './cavern.js';
import { noise, smooth, clamp, lerp } from './util.js';

// Jääputous: pinta seuraa kallioseinää. at(u, s) = kohta seinällä [x, d], u poikki 0..1, s ylhäältä alas 0..1. out = suunta seinästä ulos [x, z]
function fall(w, at, out, seed, nu, nv, K = 1) {
  const P = [], T = [], I = [], H = [], top = [], N = Math.max(9, Math.round(w * .55)), S = [...Array(N)].map((_, i) => [(i + .5 + .5 * noise(i * 3.7, seed)) / N, 9 / N * .055 + 9 / N * .05 * (.5 + .5 * noise(i * 5.1, seed + 3)), .5 + .5 * noise(i * 2.3, seed + 6)]);
  for (let i = 0; i <= nu; i++) { const u = i / nu; for (let j = 0; j <= nv; j++) { const [x, d] = at(u, j / nv); H.push([x, W.height(x, d), d]); } }
  // jää ei painu kallion sisään: pinta tasoitetaan poikkisuunnassa ja nostetaan irti kivestä
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv; let m = -1e9, a = 0, n = 0; for (let k = -3; k <= 3; k++) { const q = H[clamp(i + k, 0, nu) * (nv + 1) + j]; m = Math.max(m, q[1]); a += q[1]; n++; } const [x, , d] = H[i * (nv + 1) + j], y = .5 * m + .5 * a / n;
    let c = 0; for (const [b, r, len] of S) { const e = (u - b - .02 * noise(v * 4, b * 40)) / (r * (1 + .5 * v)), k = smooth(1.06, .9, v / (.72 + .4 * len)); if (e * e < 1) c = Math.max(c, Math.sqrt(1 - e * e) * k); }
    const edge = smooth(0, .1, u) * smooth(1, .9, u), o = edge * (.35 + 1.9 * c * (.6 + .5 * v) + .28 * noise(u * 34, v * 9 + seed) + .7 * smooth(.78, 1, v)) * smooth(0, .12, v) * smooth(1, .93, v) - .5 * (1 - edge) - .8 * smooth(.95, 1, v), oo = o > 0 ? o * (K < 1 ? lerp(K, 1, smooth(.22, .5, Math.abs(u - .5))) : 1) : o;
    const X = x + out[0] * oo, Z = -d + out[1] * oo; let Y = y + .25 * oo + (v < .06 ? .15 : 0) - .35 * (1 - edge);
    if (K < 1) { const h = W.hw(-Z), r = 1 - smooth(h - .5, h + 3, Math.abs(X - W.cx(-Z))); Y = Math.min(Y, W.height(X, Z * -1) + .07 + .17 * c + (1 - r) * 3.2); }   // laskettavalla kohdalla jää myötäilee pintaa: ei kohoumia laskijan eikä kameran päälle
    P.push(X, Y, Z); T.push(u * w / 6, v * 6 + seed);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function maisema(ctx) {
  if (!W.MAP.rosot) return; const { mesh, nightE, shade, q } = ctx, k = q.low ? .5 : 1;
  const ice = std({ color: '#ffffff', roughness: .16, metalness: 0, envMapIntensity: 1.3, side: THREE.DoubleSide }, { key: 'jaaputous', vHead: 'varying vec2 vQ;', vPos: 'vQ = uv;', fHead: 'varying vec2 vQ;', fColor: `float jSn; vec3 jN; {   // vQ on kuuden metrin yksiköissä: valumat noin viisi kertaa leveyttään pidempiä, väliin halkeamia ja lunta hyllyillä
      vec2 q = vQ, wp = texture2D(uNoise, q * .13).gb - .5; q += wp * vec2(.22, .5); float ds = length(vWP - cameraPosition), lh = 1. - smoothstep(14., 60., ds);
      vec4 a = texture2D(uNoise, q * vec2(.62, .12)), b = texture2D(uNoise, q * vec2(2.1, .47) + .3), c = texture2D(uNoise, q * 1.15 + wp), f = texture2D(uNoise, q * vec2(5.3, 3.1)), e = texture2D(uNoise, q * .31 + .7);
      float t = a.r * .55 + b.r * .3 + c.r * .15, dp = smoothstep(.3, .66, t); vec3 ice = mix(vec3(.03, .2, .33), vec3(.2, .52, .68), dp); ice = mix(ice, vec3(.6, .79, .87), smoothstep(.55, .74, t + (f.r - .5) * .16));
      float ck = 1. - smoothstep(.0, .035, abs(c.r - .5 + (f.r - .5) * .12)); ice = mix(ice, vec3(.74, .87, .93), ck * .5 * (.35 + .65 * lh)); ice *= .86 + .28 * f.r;
      float up = normalize(vWN).y; jSn = smoothstep(.45, .56, up * .62 + e.r * .42 + (c.r - .5) * .34 + (f.r - .5) * .16 * lh); diffuseColor.rgb = mix(ice, vec3(.86, .89, .94) * (.93 + .14 * f.r), jSn);
      jN = vec3((b.g - .5) * .9 + (f.g - .5) * .14 * lh, (c.b - .5) * .35 + (f.b - .5) * .12 * lh, (c.g - .5) * .3) * mix(1., .35, jSn); }`,
    fNormal: 'normal = normalize(normal + (viewMatrix * vec4(jN, 0.)).xyz);',
    fRough: '{ float r2 = texture2D(uNoise, vQ * 1.7).r; roughnessFactor = mix(mix(.2, .5, smoothstep(.35, .7, r2)), .85, jSn); }',
    fEmis: nightE + shade + 'totalEmissiveRadiance += (1. - jSn) * diffuseColor.rgb * vec3(.02, .10, .14) * (1. + 2.5 * pow(max(1. - abs(dot(normalize(cameraPosition - vWP), normalize(vWN))), 0.), 2.)) * (1. - .55 * uNight);' });
  const wall = (d0, w, s, a, b, seed) => mesh(fall(w, (u, v) => { const d = d0 + (u - .5) * w; return [W.cx(d) + s * (W.hw(d) + b + (a - b) * Math.pow(1 - v, 1.3)), d]; }, [-s, 0], seed, Math.round(w * 5 * k), Math.round(64 * k)), ice);
  // vanhan radan seinien jääputoukset jäivät uudella radalla makaamaan loivalle hangelle, joten ne lähtivät
  const B = W.BIG, w = 74; if (B) mesh(fall(w, (u, v) => { const x = W.cx(B.d) - 3 + (u - .5) * w; return [x, B.d - .6 + (B.a + 21 + 7 * noise(x / 8, 3.3)) * Math.pow(v, .95)]; }, [0, -1], 2.2, Math.round(w * 4 * k), Math.round(56 * k), .3), ice);
}

// Jääluola: koko rinne kulkee vuoren läpi. Sisäkuori, valokuilut, jääpylväät ja puikot tulevat cavern.js:stä omassa pienessä koordinaatistossaan.
export function jaaluola(ctx) {
  const L = W.MAP.luola; if (!L) return; const [a, b] = L, len = b - a, { group, q, rockM, snowCap } = ctx, sub = new THREE.Group(); sub.position.z = -a; group.add(sub);
  const l = d => W.cx(d) - W.hw(d) - 15 - 2.5 * noise(d / 31, 3.1), r = d => W.cx(d) + W.hw(d) + 10 + 2 * noise(d / 27, 9.2), H = d => 24 + 3.5 * noise(d / 37, 5.5) + 1.5 * noise(d / 15, 1.7), s = d => clamp(d, -4, len + 4) + a;
  const LW = { HALF: W.HALF, LEN: len - 20, CE: [0, 20], LIFTX: 1e4, LODGE: { x: 1e4, d: 1e4 }, MAP: W.MAP, caveL: d => l(s(d)), caveR: d => r(s(d)), caveH: d => H(s(d)), floorY: d => W.floorY(d + a), height: (x, d) => W.height(x, d + a), cx: d => W.cx(d + a), hw: d => W.hw(d + a), lat: (x, d) => W.lat(x, d + a), offNear: () => false,
    roof: (x, d) => { const u = Math.min(1, Math.abs(x - (l(s(d)) + r(s(d))) / 2) / ((r(s(d)) - l(s(d))) / 2)); return W.floorY(d + a) + H(s(d)) * Math.pow(1 - Math.pow(u, 2.8), .36); }, addObstacle: o => W.addObstacle({ ...o, d: o.d + a }) };
  const own = f => (...v) => { const o = f(...v); sub.add(o); return o; };
  makeCavern({ ...ctx, C: { cave: 'jaa' }, W: LW, short: len, dc: a, group: sub, mesh: own(ctx.mesh), inst: own(ctx.inst), busy: (x, d, m) => ctx.busy(x, d + a, m) });
  // vuoren ulkokuori ja suuaukkojen kallioreunat: sisäreunasta ulos, koko pituuden yli ja takaisin sisään
  const nu = q.low ? 60 : 120, F = q.low ? 6 : 12, M = q.low ? 26 : 56, P = [], I = [], rows = F * 2 + M, ring = (u, k, d) => { const D = clamp(d, a - 9, b + 9), t = 8.5 + 3 * noise(D / 23, u * 5), lx = l(D) + 3 - k * (t + 3), rx = r(D) - 3 + k * (t + 3), th = Math.PI * u, c = -Math.cos(th), sn = Math.sin(th); return [(lx + rx) / 2 + (rx - lx) / 2 * Math.sign(c) * Math.pow(Math.abs(c), .62), W.floorY(clamp(D, a, b)) - 8 + (H(D) + 5 + k * (t + 1)) * Math.pow(sn, .66)]; };
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, e = j <= F ? j / F : j >= F + M ? (rows - j) / F : 1, v = clamp((j - F) / M), lip = 4.5 * noise(u * 7, 2.2) + 2 * noise(u * 19, 7.1), bulge = 5 * Math.sin(Math.PI * Math.min(1, e) * .5) - 4 * Math.pow(1 - e, 2);
      const d = j <= F ? a + 1 + lip - bulge * -1 * (1 - e) - 3 * (1 - Math.abs(2 * e - 1)) : j >= F + M ? b - 1 + lip * .8 + 3 * (1 - Math.abs(2 * e - 1)) : (a + 1 + lip) * (1 - v) + (b - 1 + lip * .8) * v, [x, y] = ring(u, e, d), n = 1.9 * noise(x / 6.5, y / 6 + d / 7) + 1 * noise(x / 2.6 + 4, y / 2.4 + d / 2.7) + .4 * noise(x / 1.1, y / 1.1 + d); P.push(x + n * Math.cos(Math.PI * u) * -.8, y + n * (.35 + .65 * Math.sin(Math.PI * u)), -d + (j <= F ? 1 : j >= F + M ? -1 : 0) * n * 1.1); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < nu; i++) { const p = j * (nu + 1) + i, t = p + nu + 1; I.push(p, t, p + 1, p + 1, t, t + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); { const m = (F + (M >> 1)) * (nu + 1) + (nu >> 1); if (g.attributes.normal.getY(m) < 0) { for (let i = 0; i < I.length; i += 3) { const t = I[i]; I[i] = I[i + 1]; I[i + 1] = t; } g.setIndex(I); g.computeVertexNormals(); } }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); ctx.mesh(g, rockM);
}
