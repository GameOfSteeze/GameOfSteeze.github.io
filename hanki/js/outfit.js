// Laskuvaatteiden lisämuodot: paljas ylävartalo, uimashortsit, päähän vedetty huppu, reppu ja rukkanen.
import * as THREE from 'three';
import { cone, smin, ell, REST as R } from './body.js';
import { clamp, noise, smooth } from './util.js';
const S = (y, x = 0, z = 0) => new THREE.Vector3(x, y, z), P = (a, b, c) => new THREE.Vector3(a, b, c), box = (x, y, z, a, b, c, r) => { const u = Math.max(Math.abs(x) - a + r, 0), v = Math.max(Math.abs(y) - b + r, 0), w = Math.max(Math.abs(z) - c + r, 0); return Math.hypot(u, v, w) - r + Math.min(Math.max(Math.abs(x) - a, Math.abs(y) - b, Math.abs(z) - c) + r, 0); };
const dent = (v, w) => Math.exp(-v * v / (w * w));
// Treenattu, tavallinen ylävartalo: rinta, vatsa, lavat, olkapäät ja käsivarret
export function torsoF(x, y, z) {
  const ax = Math.abs(x), fr = smooth(.02, -.05, z), zz = z * 1.42 - .008; let d = cone(x, y, zz, S(.86), S(1.02), .152, .146); d = smin(d, cone(x, y, zz, S(1.04), S(1.28), .146, .172), .08);
  d = smin(d, cone(ax, y, z * 1.05, S(1.452, .03, .016), S(1.4, .172, .01), .05, .05), .07); d = smin(d, ell(ax - .082, y - 1.318, z + .078, .098, .062, .032), .045); d = smin(d, ell(ax - .09, y - 1.27, z - .068, .085, .12, .04), .05);
  d = smin(d, cone(x, y, z, S(1.41, 0, .016), S(1.56, 0, .006), .068, .06), .06);
  d += fr * (.0055 * dent(x, .009) * smooth(.96, 1.02, y) * smooth(1.38, 1.3, y) + smooth(.075, .05, ax) * (.004 * dent(y - 1.185, .008) + .004 * dent(y - 1.13, .008) + .0035 * dent(y - 1.07, .008)) + .004 * dent(ax - .078, .012) * smooth(1.0, 1.06, y) * smooth(1.22, 1.17, y) + .005 * dent(y - 1.262 - ax * .1, .012) * smooth(.02, .05, ax) * smooth(.15, .11, ax) + .006 * dent(Math.hypot(x, y - 1.03), .008));
  d += smooth(-.01, .05, z) * .006 * dent(x, .011) * smooth(1.0, 1.05, y);
  let a = ell((ax - .205) * .86, y - 1.376, z - .01, .062, .072, .06); a = smin(a, cone(ax, y, z, R.sh, R.el, .058, .043), .03); a = smin(a, cone(ax, y, z, P(.24, 1.35, -.012), P(.33, 1.262, -.008), .046, .04), .03); a = smin(a, cone(ax, y, z, P(.25, 1.33, .03), P(.32, 1.27, .026), .04, .034), .03);
  a = smin(a, cone(ax, y, z, R.el, P(.44, 1.15, .008), .046, .049), .02); a = smin(a, cone(ax, y, z, P(.44, 1.15, .008), P(.545, 1.045, .01), .047, .031), .03); d = smin(d, a, .03);
  return Math.max(d, .87 - y);
}
// Väljät uimashortsit ja paljaat jalat
export const SHORT = .6;
export function shortsF(x, y, z) {
  const ax = Math.abs(x), h = noise(ax * 6 + 3, z * 6 + y * 3); let d = cone(x, y, z * 1.34, S(1.0), S(.92), .148, .152); d = smin(d, ell(ax - .068, y - .89, z - .05, .094, .1, .09), .05);
  let l = cone(ax, y, z, P(.09, .93, 0), P(.122, .56, -.004), .1, .114); l += .009 * Math.sin(Math.atan2(z, ax - .11) * 5 + h * 3) * smooth(.8, .62, y) + .006 * (.5 - Math.abs(Math.sin(y * 26 + z * 9 + 2 * h))) * smooth(.95, .8, y); l = Math.max(l, SHORT - y, .004 - ax); d = Math.max(smin(d, l, .035), SHORT - y, y - 1.0);
  let g = cone(ax, y, z, R.hip, R.kn, .082, .058); g = smin(g, ell(ax - .125, y - .5, z + .034, .04, .048, .033), .025); g = smin(g, cone(ax, y, z, R.kn, R.an, .054, .038), .03); g = smin(g, cone(ax, y, z, P(.128, .42, .02), P(.134, .31, .024), .05, .042), .04); g = Math.max(g, y - .8, .1 - y); return Math.min(d, g);
}
// Huppu päässä: kangas laskeutuu kypärän tai pipon yli kaulukseen
export function hoodF(x, y, z) {
  const ax = Math.abs(x), f = .004 * Math.sin(y * 62 + z * 26 + 3 * noise(x * 9, z * 9)) * smooth(1.6, 1.52, y) + .003 * noise(x * 14, y * 14 + z * 9); let o = ell(x, y - 1.672, z - .016, .123, .146, .147); o = smin(o, cone(x, y, z, S(1.45, 0, .02), S(1.6, 0, .012), .118, .1), .06) + f;
  const open = z + .066 - .05 * smooth(1.6, 1.5, y) + .16 * Math.max(0, y - 1.72), rim = Math.max(Math.abs(o) - .008, Math.abs(z + .058 + .16 * Math.max(0, y - 1.72)) - .009, 1.56 - y); let d = Math.max(o, -(o + .009)); d = Math.max(d, -open * (y > 1.575 ? 1 : -1) * 1, y > 1.575 ? -1 : d); if (y < 1.575) d = Math.max(o, -(o + .02)); return Math.max(Math.min(d, rim), 1.43 - y);
}
// Reppu ja olkaimet takin (j = takin muoto) päällä
export const packF = (j, o = .007) => (x, y, z) => {
  const ax = Math.abs(x), Y = y - 1.2; let b = box(x, Y + .01, z - .215 + .1 * Math.max(0, Y - .1), .128, .215, .072, .05); b = smin(b, box(x, Y + .085, z - .29, .092, .085, .03, .024), .012); b += .003 * dent(Y - .1, .006) + .0025 * noise(x * 11, y * 11); b = smin(b, box(ax - .134, Y + .11, z - .205, .018, .07, .04, .016), .01);
  if (z > .3 || y > 1.52) return b; const s = j(x, y, z) - o, c = .098 + .03 * smooth(1.32, 1.1, y), str = Math.max(s, -(s + .03), Math.abs(ax - c) - .021, 1.08 - y, y > 1.3 && ax > .15 ? 1 : -1), ch = Math.max(s + .003, -(s + .02), Math.abs(y - 1.285) - .0095, ax - .1, z); return Math.min(b, str, ch, box(x, y - 1.285, z + .16, .018, .014, .02, .004) + (z < 0 ? Math.max(0, -.01 - s) * 0 : 1));
};
export function mittF(x, y, z) { const ax = Math.abs(x), px = ax - R.wr.x, py = y - R.wr.y, u = (px - py) * .707, v = (px + py) * .707, w = z - .01; let d = cone(u, v, w, P(-.075, 0, 0), P(.0, 0, 0), .056, .042); d = smin(d, ell(u - .062, v + .004, w, .066, .036, .05), .03); d = smin(d, cone(u, v, w, P(.09, 0, 0), P(.09, -.04, 0), .034, .03), .03); d += .003 * dent(u + .012, .007); return smin(d, cone(u, v, w, P(.03, -.012, -.036), P(.082, -.045, -.034), .019, .016), .014); }
