// Loojis Parkin maisemapaikat: jäätyneet vesiputoukset rotkossa ja jyrkänteellä.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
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
    P.push(x + out[0] * oo, y + .25 * oo + (v < .06 ? .15 : 0) - .35 * (1 - edge), -d + out[1] * oo); T.push(u * w / 6, v * 6 + seed);
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export function maisema(ctx) {
  if (!W.MAP.rosot) return; const { mesh, nightE, shade, q } = ctx, k = q.low ? .5 : 1;
  const ice = std({ color: '#ffffff', roughness: .16, metalness: 0, envMapIntensity: 1.3, side: THREE.DoubleSide }, { key: 'jaaputous', vHead: 'varying vec2 vQ;', vPos: 'vQ = uv;', fHead: 'varying vec2 vQ;', fColor: `{ float a = texture2D(uNoise, vec2(vQ.x * .9, vQ.y * .05)).r, b = texture2D(uNoise, vec2(vQ.x * 4.1, vQ.y * .16 + .3)).r, c = texture2D(uNoise, vWP.xy * .35 + vWP.z * .3).r;
      float t = smoothstep(.32, .68, a * .6 + b * .4); diffuseColor.rgb = mix(vec3(.12, .4, .56), vec3(.58, .79, .9), t); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .94, .97), smoothstep(.5, .72, b * .55 + c * .45) * .8 + .5 * smoothstep(.55, .95, vWN.y)); }`,
    fRough: '{ float r2 = texture2D(uNoise, vWP.xy * .8 + vWP.z).r; roughnessFactor = mix(.06, .5, smoothstep(.35, .7, r2)); }',
    fEmis: nightE + shade + 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.01, .05, .075) * (1. + 2.5 * pow(1. - abs(dot(normalize(cameraPosition - vWP), normalize(vWN))), 2.)) * (1. - .55 * uNight);' });
  const wall = (d0, w, s, a, b, seed) => mesh(fall(w, (u, v) => { const d = d0 + (u - .5) * w; return [W.cx(d) + s * (W.hw(d) + b + (a - b) * Math.pow(1 - v, 1.3)), d]; }, [-s, 0], seed, Math.round(w * 5 * k), Math.round(64 * k)), ice);
  wall(541, 17, -1, 22, -2.5, 1.3); wall(634, 13, 1, 17, -2.5, 4.1); wall(676, 15, -1, 22, -2.5, 7.7);
  const B = W.BIG, w = 74; if (B) mesh(fall(w, (u, v) => { const x = W.cx(B.d) - 3 + (u - .5) * w; return [x, B.d - .6 + (B.a + 21 + 7 * noise(x / 8, 3.3)) * Math.pow(v, .95)]; }, [0, -1], 2.2, Math.round(w * 4 * k), Math.round(56 * k), .3), ice);
}
