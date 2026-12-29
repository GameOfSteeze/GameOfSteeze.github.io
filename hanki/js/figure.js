// Naislaskijan vartalo ja letit. Vaatteet ovat samat kuin muillakin, mutta niiden leikkaus muotoillaan uudelleen.
import * as THREE from 'three';
import { cone, smin, ell } from './body.js';
import { clamp, lerp, smooth } from './util.js';
// hahmot: kasvojen numero (people.js FOLK) ja hiusten väri. 0 = mies, muut naisia.
export const WHO = [{ seed: 0 }, { seed: 8, hair: '#b98a4a' }, { seed: 1, hair: '#7c3418' }, { seed: 5, hair: '#2b1a10' }];
const MEN = [0, 2, 3, 4, 7, 9, 10];
export const seedOf = (look, n = 0) => WHO[look?.who]?.hair ? WHO[look.who].seed : MEN[Math.abs(n) % MEN.length];
const bump = (v, m, w) => Math.exp(-(v - m) * (v - m) / (w * w));
// kind: 'jacket' tai 'pants'. Kapeampi hartia, vyötärö ja hiha, leveämpi lantio.
export function shape(src, kind) {
  const g = src.clone(), p = g.attributes.position = src.attributes.position.clone();
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const s = Math.sign(x) || 1, ax = Math.abs(x), al = (ax - .215) * .707 - (y - 1.405) * .707;
    if (kind === 'jacket') {
      const arm = smooth(-.01, .07, al) * smooth(-.15, -.1, (ax - .215) * .707 + (y - 1.405) * .707), t = 1 - arm; let X = ax, Z = z - .008;
      const w = 1 - .17 * bump(y, 1.1, .1) + .035 * bump(y, .87, .09) - .07 * smooth(1.2, 1.36, y); X *= lerp(1, w, t); Z *= lerp(1, 1 - .15 * bump(y, 1.09, .1) - .09 * smooth(1.18, 1.4, y) * smooth(1.52, 1.44, y), t);
      if (z < 0) Z -= .022 * t * bump(y, 1.275, .062) * bump(ax, .075, .07);
      const v = (X - .215) * .707 + (y - 1.405) * .707, k = arm * .15; X -= v * .707 * k; y -= v * .707 * k; Z *= 1 - k; x = s * X; z = Z + .008;
    } else {
      const w = 1 + .05 * bump(y, .87, .1) - .13 * bump(y, 1.1, .1), cx = lerp(.1, .14, clamp((.95 - y) / .5)), k = .1 * smooth(.8, .55, y); x = s * Math.max(0, lerp(ax * w, cx + (ax - cx) * (1 - k), smooth(.86, .74, y))); z = .01 + (z - .01) * (1 - k); if (z > 0) z *= 1 + .06 * bump(y, .89, .08);
    }
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
// Letti kulkee takin pintaa pitkin: selässä yksi paksu, repun kanssa kaksi edessä.
export function braids(jacket, front) {
  const Y0 = 1.585, Y1 = front ? 1.2 : 1.13, N = 24, path = [];
  for (let i = 0; i <= N; i++) { const y = lerp(Y0, Y1, i / N), x = front ? lerp(.066, .088, smooth(0, .35, i / N)) : 0; let z = front ? -.34 : .34; const st = front ? .003 : -.003; while (Math.abs(z) > .02 && jacket(x, y, z) > .016) z += st; const z0 = front ? -.012 : .092; path.push([x, front ? Math.min(z, z0) : Math.max(z, z0)]); }
  for (let k = 0; k < 3; k++) for (let i = 1; i < N; i++) path[i][1] = (path[i - 1][1] + path[i][1] * 2 + path[i + 1][1]) / 4;
  const R0 = front ? .0125 : .0195, TW = front ? 62 : 44;
  return (x, y, z) => {
    let d = ell(x, y - 1.625, z - .026, .086, .085, .09); d = Math.max(d, -(z - .012 + (y - 1.6) * .3), 1.545 - y, y - 1.72);      // hiukset kypärän alla niskassa
    const u = clamp((Y0 - y) / (Y0 - Y1)), f = u * N, i = Math.min(N - 1, f | 0), k = f - i, cx = lerp(path[i][0], path[i + 1][0], k), cz = lerp(path[i][1], path[i + 1][1], k), X = (front ? Math.abs(x) : x) - cx, Z = z - cz, over = Math.max(0, y - Y0, Y1 - y), tail = u > .86, r = R0 * (1 - .28 * u);
    let q; if (tail) { const t = (u - .86) / .14; q = Math.hypot(X, Z * 1.2, over) - r * (t < .16 ? .82 : 1.05 + .55 * Math.sin(Math.min(1, (t - .16) * 1.3) * 2.6)) + .0012 * Math.sin(Math.atan2(X, Z) * 9); }
    else { q = 9; for (let s = 0; s < 3; s++) { const a = y * TW + s * 2.094; q = smin(q, Math.hypot(X - r * .82 * Math.sin(a), Z - r * .42 * Math.sin(a * 2), over) - r * .72, .0025); } }
    return smin(d, q, .012);
  };
}
export const BB = front => front ? [[-.14, 1.17, -.4], [.14, 1.74, .13]] : [[-.11, 1.1, -.05], [.11, 1.74, .4]];
export const hairMat = (std, c) => std({ color: '#fff', roughness: .5 }, { key: 'brd', uniforms: { uHc: c }, vHead: 'varying vec3 vR;', vPos: 'vR = position;', fHead: 'varying vec3 vR; uniform vec3 uHc;', fEmis: 'totalEmissiveRadiance += diffuseColor.rgb * uShade * .05 * (1. - uNight);',
  fColor: '{ float a = texture2D(uNoise, vec2(vR.x * 34. + vR.y * 7., vR.y * 2.6 + vR.z * 21.)).r, b = texture2D(uNoise, vec2(vR.x * 90. - vR.y * 16., vR.y * 5. + vR.z * 60.)).r; diffuseColor.rgb = uHc * (.5 + .62 * a + .42 * b); }',
  fNormal: '{ vec2 a = texture2D(uNoise, vec2(vR.x * 60. + vR.y * 11., vR.y * 3. + vR.z * 40.)).gb - .5; normal = normalize(normal + (viewMatrix * vec4(a.x, 0., a.y, 0.)).xyz * .5); }' });
