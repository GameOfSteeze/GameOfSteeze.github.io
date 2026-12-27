// Räjäytettävät kohteet rinteen sivuilla: radiomastot, vesitornit, valvontatornit, säiliöt ja mökit.
import * as THREE from 'three';
import * as W from './world.js';
import { U } from './shared.js';
import { rng, lerp } from './util.js';
import { mound } from './forms.js';
const KIND = ['mast', 'water', 'house', 'watch', 'tanks'];
// tasaiset paikat vuorotellen molemmin puolin rataa
export function sites(marks) {
  if (W.MAP.id === 'betoni') return []; const R = rng(77), o = [], Y = W.height; let i = 0;
  for (let d = 70; d < W.LEN - 30; d += 62) {
    const s = i % 2 ? 1 : -1; let b = null; for (let t = 0; t < 26; t++) {
      const D = d + R() * 40, x = W.cx(D) + s * (W.hw(D) + 24 + R() * 44), r = 6; if (Math.abs(x - W.LIFTX) < 17 || Math.hypot(x - W.LODGE.x, D - W.LODGE.d) < 34 || Math.hypot(x - W.SHOP.x, D - W.SHOP.d) < 30 || Math.hypot(x - W.STORE.x, D - W.STORE.d) < 34) continue;
      if (W.TOWER && Math.abs(x - W.TOWER.x) < 24 && D > W.TOWER.d - 30 && D < W.TOWER.d1 + 20) continue; if (marks.some(k => Math.abs(x - k.x) < k.w + 14 && D > k.d - k.a - 14 && D < k.d + k.b + 14) || W.features.some(f => Math.abs(f.x - x) < f.w / 2 + 14 && Math.abs((f.lip ?? f.d) - D) < 60 && f.w)) continue;
      const h = [[r, 0], [-r, 0], [0, r], [0, -r], [0, 0]].map(([a, e]) => Y(x + a, D + e)), e = Math.max(...h) - Math.min(...h); if (!b || e < b.e) b = { x, d: D, e, y: Math.min(...h), top: Math.max(...h), s };
    }
    if (b && b.e < 7.5) { b.kind = KIND[i % KIND.length]; o.push(b); } i++;
  } return o;
}
export function buildSites(ctx, H) {
  const { sites: S, mesh, mergeGeo, box, cyl, steel, black, snowCap, upd } = ctx; if (!S.length) return; const B = { red: [], white: [], conc: [], dark: [], snow: [], lamp: [], win: [], tank: [], steel: [] }, V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);
  const bar = (l, a, b, r, n = 6) => { const v = b.clone().sub(a), L = v.length(); l.push(new THREE.CylinderGeometry(r, r, L, n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)); };
  // ristikkojalat korkeudelta toiselle: leveydet a alhaalla, b ylhäällä
  const lattice = (x, z, y0, y1, a, b, n, r, col) => { const P = k => { const u = k / n, w = lerp(a, b, u); return [[-w, -w], [w, -w], [w, w], [-w, w]].map(([p, q]) => V(x + p, lerp(y0, y1, u), z + q)); }; for (let k = 0; k < n; k++) { const A = P(k), C = P(k + 1), l = col(k); for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; bar(l, A[j], C[j], r); bar(l, C[j], C[m], r * .55, 5); bar(l, k % 2 ? A[j] : A[m], k % 2 ? C[m] : C[j], r * .5, 5); } } };
  // aaltopeltinen siilo: renkaat, pystyjäykisteet, häkkitikkaat, luukku, kattokaide ja putki
  const silo = (X, y0, Z, R0, h, back) => {
    const n = Math.round(h / .32), pts = []; for (let i = 0; i <= n * 4; i++) pts.push(new THREE.Vector2(R0 + .045 * Math.sin(i / 4 * 2 * Math.PI), i / (n * 4) * (h + 1))); B.tank.push(new THREE.LatheGeometry(pts, 44).translate(X, y0, Z)); const T = y0 + h + 1, m = Math.round(R0 * 5);
    for (let i = 0; i < m; i++) { const a = i / m * 6.2832; B.steel.push(box(.09, h + .9, .07, 0, 0, 0).translate(0, (h + 1) / 2, R0 + .06).rotateY(a).translate(X, y0, Z)); }
    for (const k of [.25, .55, .85]) B.red.push(new THREE.TorusGeometry(R0 + .07, .06, 8, 44).rotateX(Math.PI / 2).translate(X, y0 + h * k + 1, Z));
    B.steel.push(new THREE.ConeGeometry(R0 + .14, R0 * .42, 44, 1, true).translate(X, T + R0 * .21, Z), new THREE.TorusGeometry(R0 + .12, .05, 8, 44).rotateX(Math.PI / 2).translate(X, T, Z), cyl(.32, .32, .6, X, T + R0 * .42, Z, 18), new THREE.ConeGeometry(.5, .28, 18).translate(X, T + R0 * .42 + .5, Z)); B.snow.push(new THREE.LatheGeometry([[R0 + .1, .02], [R0 + .06, .2], [R0 * .7, R0 * .13 + .24], [.42, R0 * .4 + .12]].map(p => new THREE.Vector2(...p)), 44).translate(X, T, Z), mound(R0 * 1.12, .55, X).translate(X, y0 + .9, Z));
    const at = (u, v, w) => V(X + u, v, Z + back * (R0 + w)), top = T + .9; for (const u of [-.24, .24]) bar(B.dark, at(u, y0 + .8, .22), at(u, top, .22), .025, 8); for (let q = y0 + 1.2; q < top; q += .3) bar(B.dark, at(-.24, q, .22), at(.24, q, .22), .016, 6);
    for (let q = y0 + 3.2; q < top; q += .9) B.dark.push(new THREE.TorusGeometry(.38, .014, 6, 18, Math.PI * 1.15).rotateX(Math.PI / 2 * -back).translate(X, q, Z + back * (R0 + .26))); for (const u of [-.36, 0, .36]) bar(B.dark, at(u, y0 + 3.2, .26 + Math.sqrt(.145 - u * u)), at(u, top, .26 + Math.sqrt(.145 - u * u)), .012, 6);
    for (let i = 0; i < 14; i++) { const a = i * .4488, b = a + .4488, p = (q, v) => V(X + Math.sin(q) * R0 * .96, T + .1 + v, Z + Math.cos(q) * R0 * .96); bar(B.dark, p(a, 0), p(a, .95), .02, 6); for (const v of [.5, .95]) bar(B.dark, p(a, v), p(b, v), .016, 6); }
    B.red.push(cyl(.42, .42, .1, 0, 0, 0, 24).rotateX(Math.PI / 2).translate(0, 2.2, R0 + .1).rotateY(1.1).translate(X, y0, Z)); for (let i = 0; i < 8; i++) B.dark.push(cyl(.03, .03, .05, 0, 0, 0, 6).rotateX(Math.PI / 2).translate(Math.cos(i * .785) * .34, 2.2 + Math.sin(i * .785) * .34, R0 + .17).rotateY(1.1).translate(X, y0, Z)); };
  for (const s of S) {
    const { x, d, y } = s, z = -d, yt = s.top, put = o => W.addObstacle({ x, d, y, ...o });
    if (s.kind === 'house') { H.chalet(x, d, 8.5, 11, 2, s.s * 1.35, 'timber', '#6b2f22'); continue; }
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) if (s.kind !== 'tanks') { const w = s.kind === 'mast' ? 2.2 : s.kind === 'water' ? 3 : 0; if (w) B.conc.push(box(1.2, yt - y + 1.6, 1.2, x + a * w, (y + yt) / 2 - .4, z + b * w)); }
    if (s.kind === 'mast') { lattice(x, z, yt, yt + 40, 2.2, .55, 11, .11, k => k % 4 < 2 ? B.red : B.white); B.white.push(cyl(.09, .13, 9, x, yt + 44, z, 8)); B.lamp.push(new THREE.SphereGeometry(.32, 14, 10).translate(x, yt + 48.6, z), new THREE.SphereGeometry(.22, 12, 8).translate(x + 1.1, yt + 20, z)); for (const [h, a] of [[31, .6], [35, 2.4], [27, 4]]) { const g = new THREE.SphereGeometry(1.25, 22, 8, 0, 6.2832, 0, 1.05).rotateX(-Math.PI / 2).translate(0, 0, 2.1).rotateY(a).translate(x, yt + h, z); B.white.push(g); B.dark.push(cyl(.08, .08, 1.5, 0, 0, 0, 8).rotateX(Math.PI / 2).translate(0, 0, .9).rotateY(a).translate(x, yt + h, z)); } B.conc.push(box(3.2, 2.7, 2.6, x + 4.4 * -s.s, yt + .9, z + 1)); B.snow.push(box(3.4, .3, 2.8, x + 4.4 * -s.s, yt + 2.35, z + 1)); put({ r: 3.2, h: yt - y + 46 }); }
    else if (s.kind === 'water') { lattice(x, z, yt, yt + 14, 3, 2.3, 4, .16, () => B.dark); const t = yt + 14; B.tank.push(cyl(3.7, 3.7, 6, x, t + 3.4, z, 34), new THREE.SphereGeometry(3.7, 34, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(1, .4, 1).translate(x, t + .4, z)); for (const h of [.6, 3.4, 6.2]) B.red.push(new THREE.TorusGeometry(3.72, .09, 8, 40).rotateX(Math.PI / 2).translate(x, t + h, z)); B.snow.push(new THREE.ConeGeometry(4.05, 2, 34).translate(x, t + 7.4, z)); B.dark.push(new THREE.TorusGeometry(4.5, .05, 6, 40).rotateX(Math.PI / 2).translate(x, t + 1.6, z), new THREE.RingGeometry(3.6, 4.5, 40).rotateX(-Math.PI / 2).translate(x, t + .55, z), cyl(.35, .35, 15, x, yt + 7, z, 14)); for (let k = 0; k < 14; k++) { const a = k * .4488; B.dark.push(cyl(.035, .035, 1.05, x + Math.cos(a) * 4.5, t + 1.1, z + Math.sin(a) * 4.5, 6)); } put({ r: 4.2, h: yt - y + 23 }); }
    else if (s.kind === 'watch') { const h = 26, t = yt + h; B.conc.push(cyl(2, 2.9, h + yt - y + 1, x, (y + t) / 2 - .5, z, 28), cyl(4.6, 2.1, 2.2, x, t + 1, z, 28), cyl(4.7, 4.7, .5, x, t + 2.3, z, 28)); B.win.push(cyl(4.5, 3.9, 2.3, x, t + 3.7, z, 12)); for (let k = 0; k < 12; k++) { const a = k * .5236; bar(B.dark, V(x + Math.sin(a) * 3.95, t + 2.5, z + Math.cos(a) * 3.95), V(x + Math.sin(a) * 4.55, t + 4.9, z + Math.cos(a) * 4.55), .1); } B.red.push(cyl(4.9, 4.9, .55, x, t + 5.1, z, 28)); B.snow.push(cyl(4.3, 4.75, .5, x, t + 5.6, z, 28)); B.dark.push(cyl(.06, .1, 6, x + 1, t + 8.5, z, 8)); B.lamp.push(new THREE.SphereGeometry(.24, 12, 8).translate(x + 1, t + 11.6, z)); put({ r: 4.3, h: t - y + 6 }); }
    else { for (const [a, b, R0, h] of [[-3.4, 0, 2.9, 11], [3.2, 1.6, 2.9, 11], [.6, -5, 2.2, 8]]) { const X = x + a, Z = z + b, y0 = W.height(X, -Z) - 1; silo(X, y0, Z, R0, h, b < -4 ? -1 : 1); } B.dark.push(cyl(.16, .16, 7, 0, 0, 0, 10).rotateZ(Math.PI / 2).translate(x, yt + 7.5, z + .8)); put({ hw: 6.4, hl: 6.6, h: yt - y + 13 }); }
  }
  const lamp = steel('#300804', .4, 0), M = { red: steel('#b3161c', .5, .15), white: steel('#e4e6e8', .5, .15), conc: steel('#8d8c88', .9, 0), dark: black, snow: snowCap, tank: steel('#a9b2b8', .42, .5), steel: steel('#8e979d', .45, .5), win: steel('#0d161e', .08, .3) }; lamp.emissive.set('#ff2010'); upd.push(t => { lamp.emissiveIntensity = (Math.sin(t * 3.2) > .2 ? 1 : .12) * lerp(3, 9, U.uNight.value); });
  for (const k in M) if (B[k].length) mesh(mergeGeo(B[k]), M[k]); if (B.lamp.length) mesh(mergeGeo(B.lamp), lamp, false);
}
