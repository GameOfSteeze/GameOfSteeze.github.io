// Tarkat muodot: tuolihissin tuoli, hyppyrimäen lähtökoppi ja vesitorni.
import * as THREE from 'three';
import { mergeGeo } from './props.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), up = V(0, 1, 0);
const box = (w, h, l, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, l).translate(x, y, z);
// taivutettu putki pisteiden läpi, r = säde, k = mutkan tarkkuus
export const tube = (pts, r, seg = 0, s = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'catmullrom', .25), seg || pts.length * 5, r, s);
const bar = (a, b, r, s = 6) => { const v = b.clone().sub(a), L = v.length(); return new THREE.CylinderGeometry(r, r, L, s).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, v.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
// pehmuste: laatikko, jonka reunat pyöristyvät ja keskiosa pullottaa
const pad = (w, h, l, ax) => { const g = new THREE.BoxGeometry(w, h, l, 8, 4, 8), p = g.attributes.position, H = [w / 2, h / 2, l / 2], R = Math.min(w, h, l) * .42; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], c = v.map((a, k) => Math.max(-H[k] + R, Math.min(H[k] - R, a))), d = v.map((a, k) => a - c[k]), n = Math.hypot(...d) || 1; if (d.some(a => a)) for (let k = 0; k < 3; k++) v[k] = c[k] + d[k] / n * R; const u = v[0] / H[0], q = ax === 1 ? v[2] / H[2] : v[1] / H[1], b = .12 * Math.min(h, l) * (1 - u * u) * (1 - q * q); if (ax === 1) v[1] += Math.sign(v[1]) * b; else v[2] += Math.sign(v[2]) * b; p.setXYZ(i, ...v); } g.computeVertexNormals(); return g; };

// Nelipaikkainen tuoli. Origo vaijerissa, istuin 2,7 m alempana, kasvot -z. Palauttaa rungon ja pehmusteet.
export function chair() {
  const f = [], c = [];
  // köysikiinnike: leuat, jousipaketti ja rulla
  f.push(box(.16, .15, .46, 0, .02, 0), new THREE.CylinderGeometry(.055, .055, .5, 14).rotateX(Math.PI / 2).translate(.13, .03, 0), new THREE.CylinderGeometry(.09, .09, .07, 16).rotateZ(Math.PI / 2).translate(-.12, .1, 0), box(.1, .24, .12, 0, -.12, 0));
  // ripustin kaartuu taakse ja jakautuu kehäksi
  f.push(tube([[0, -.1, 0], [0, -.7, .06], [0, -1.15, .3], [0, -1.6, .42]], .042, 18, 10), new THREE.CylinderGeometry(.075, .075, .16, 14).rotateZ(Math.PI / 2).translate(0, -1.6, .42));
  f.push(tube([[-1.12, -2.72, -.28], [-1.12, -2.7, .12], [-1.12, -2.3, .33], [-1.1, -1.82, .42], [-.95, -1.62, .43], [0, -1.6, .42], [.95, -1.62, .43], [1.1, -1.82, .42], [1.12, -2.3, .33], [1.12, -2.7, .12], [1.12, -2.72, -.28]], .032, 60, 9));
  for (const y of [-2.12, -2.52]) f.push(bar(V(-1.12, y, y > -2.3 ? .37 : .27), V(1.12, y, y > -2.3 ? .37 : .27), .02, 8)); for (const z of [-.24, .1]) f.push(bar(V(-1.12, -2.76, z), V(1.12, -2.76, z), .022, 8));
  // istuimet ja selkänojat, neljä paikkaa, sauman väli
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * .535; c.push(pad(.51, .1, .5, 1).translate(x, -2.69, -.02), pad(.51, .56, .09, 2).rotateX(.13).translate(x, -2.37, .255)); }
  // turvakaari ylhäällä sivuilta eteen, jalkatuet ja pehmustettu tanko
  for (const e of [-1, 1]) f.push(tube([[e * 1.14, -2.18, .32], [e * 1.17, -2.3, -.05], [e * 1.15, -2.38, -.42], [e * 1.02, -2.41, -.58]], .021, 16, 8), new THREE.SphereGeometry(.045, 10, 8).translate(e * 1.14, -2.18, .32));
  f.push(new THREE.CylinderGeometry(.021, .021, 2.06, 8).rotateZ(Math.PI / 2).translate(0, -2.41, -.58)); c.push(new THREE.CylinderGeometry(.038, .038, 1.7, 12).rotateZ(Math.PI / 2).translate(0, -2.41, -.58));
  for (const x of [-.54, .54]) f.push(tube([[x, -2.41, -.58], [x, -2.8, -.62], [x, -3.14, -.5]], .017, 10, 7), tube([[x - .4, -3.14, -.5], [x, -3.17, -.52], [x + .4, -3.14, -.5]], .021, 8, 8), box(.3, .02, .13, x - .24, -3.15, -.5), box(.3, .02, .13, x + .24, -3.15, -.5));
  return [mergeGeo(f.map(g => g.index ? g.toNonIndexed() : g)), mergeGeo(c.map(g => g.index ? g.toNonIndexed() : g))];
}

// Hyppyrimäen lähtökoppi: kaareva lasijulkisivu, karmit, lipat, parveke, kattolaitteet. Keskipiste lattialla.
export function kabin(M) {
  const w = 12, l = 8.6, h = 6.3, hw = w / 2, hl = l / 2, box2 = (k, ...a) => M[k].push(box(...a)), G0 = 3.25, G1 = 5.35;
  // lattialaatta viistetyllä alapinnalla ja kannatinpalkit
  { const s = new THREE.Shape(); s.moveTo(-hw - .9, .1); s.lineTo(-hw - .9, .55); s.lineTo(hw + .9, .55); s.lineTo(hw + .9, .1); s.lineTo(hw - .8, -.3); s.lineTo(-hw + .8, -.3); s.closePath(); M.conc.push(new THREE.ExtrudeGeometry(s, { depth: l + 1.6, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1 }).translate(0, 0, -hl - .8)); }
  for (let i = -4; i <= 4; i++) box2('dark', .14, .2, l + .9, i * 1.4, -.42, 0);
  // seinälevyt: pystysaumat ja vaakalista, yläosassa lasi syvennyksessä
  const panels = (n, len, put) => { const p = len / n; for (let i = 0; i < n; i++) { const u = (i + .5) * p - len / 2; M.red.push(put(box(p - .05, G0 - .55, .14, u, (G0 + .55) / 2, 0)), put(box(p - .05, h - G1 - .15, .14, u, (h + G1 + .15) / 2, 0))); } M.dark.push(put(box(len, h - .55, .06, 0, (h + .55) / 2, -.1))); };
  const glass = (n, len, put) => { const p = len / n; M.win.push(put(box(len - .1, G1 - G0, .03, 0, (G0 + G1) / 2, -.03))); for (let i = 0; i <= n; i++) M.dark.push(put(box(.09, G1 - G0 + .1, .22, i * p - len / 2, (G0 + G1) / 2, .02))); for (const y of [G0, G0 + (G1 - G0) * .3, G1]) M.dark.push(put(box(len, y === G0 || y === G1 ? .12 : .05, .22, 0, y, .02))); M.steel.push(put(box(len + .2, .06, .34, 0, G0 - .04, .1))); M.snow.push(put(box(len + .1, .07, .24, 0, G0 + .02, .14))); };
  for (const [n, len, ry, off] of [[8, w, 0, hl], [8, w, Math.PI, hl], [6, l, Math.PI / 2, hw], [6, l, -Math.PI / 2, hw]]) { const put = g => g.translate(0, 0, off).rotateY(ry); panels(n, len, put); glass(n, len, put); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) M.dark.push(new THREE.CylinderGeometry(.13, .13, h - .5, 14).translate(a * hw, (h + .55) / 2, b * hl));
  // sisällä valokatto, pöytä ja näytöt näkyvät lasin läpi yöllä
  // katto: räystäs kulmaraudoilla, otsalauta, lumi pehmeänä kerroksena
  box2('conc', w + 1.9, .32, l + 1.9, 0, h + .16, 0); for (const e of [-1, 1]) { box2('red', w + 2, .5, .08, 0, h + .2, e * (hl + .98)); box2('red', .08, .5, l + 2, e * (hw + .98), h + .2, 0); box2('steel', w + 2.06, .05, .16, 0, h + .47, e * (hl + .97)); box2('steel', .16, .05, l + 2.06, e * (hw + .97), h + .47, 0); }
  for (let i = -5; i <= 5; i++) for (const e of [-1, 1]) M.dark.push(box(.07, .2, .85, i * 1.15, h - .1, e * (hl + .5)));
  { const g = new THREE.BoxGeometry(w + 1.7, .46, l + 1.7, 30, 1, 22), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { const e = Math.max(Math.abs(p.getX(i)) / (hw + .85), Math.abs(p.getZ(i)) / (hl + .85)); p.setY(i, p.getY(i) - .26 * Math.pow(e, 8) + .06 * Math.sin(p.getX(i) * 1.1) * Math.cos(p.getZ(i) * .9)); } g.computeVertexNormals(); M.snow.push(g.translate(0, h + .55, 0)); }
  // ilmastointikone, masto harusvaijereineen, tuulimittari, lautasantenni ja valonheittimet
  box2('steel', 2, .95, 1.4, -2.7, h + 1.05, .9); for (let i = 0; i < 7; i++) box2('dark', 1.8, .05, .04, -2.7, h + .72 + i * .11, 1.62); M.dark.push(new THREE.CylinderGeometry(.42, .42, .08, 24).translate(-2.7, h + 1.56, .9)); box2('snow', 2.05, .12, 1.45, -2.7, h + 1.66, .2);
  const mast = V(4, h + .3, 0); M.dark.push(new THREE.CylinderGeometry(.05, .13, 11, 12).translate(4, h + 5.8, 0)); for (const [a, b] of [[-1.6, -2.4], [1.6, -2.4], [0, 2.8]]) M.dark.push(bar(V(4 + a, h + .4, b), V(4, h + 7, 0), .014, 5)); for (let y = 2; y < 10; y += 2.2) M.steel.push(box(.9, .04, .04, 4, h + y + 1, 0), box(.04, .5, .04, 4.42, h + y + 1, 0), box(.04, .5, .04, 3.58, h + y + 1, 0)); M.lamp.push(new THREE.SphereGeometry(.13, 12, 8).translate(4, h + 11.4, 0));
  M.steel.push(new THREE.SphereGeometry(.6, 18, 8, 0, 6.2832, 0, 1).rotateX(1.1).translate(-4.6, h + 1.3, 3), new THREE.CylinderGeometry(.04, .04, .9, 8).translate(-4.6, h + .9, 2.9));
  for (const e of [-1, 1]) for (const z of [-1, 1]) { const x = e * (hw + .5); M.dark.push(box(.5, .34, .22, x, h - .25, z * (hl + .55))); M.lamp.push(box(.42, .26, .02, x, h - .27, z * (hl + .67))); }
  // huoltotasanne ja kaide ympäri
  for (const [x, z, a, b] of [[0, hl + 1.35, w + 3.4, 1.1], [hw + 1.35, 0, 1.1, l + 1.6], [-hw - 1.35, 0, 1.1, l + 1.6]]) { box2('steel', a, .08, b, x, .5, z); for (let i = 0; i < 5; i++) box2('dark', a > b ? .09 : b * .02 + .9, .16, a > b ? b : .09, x + (a > b ? (i / 4 - .5) * a * .96 : 0), .38, z + (a > b ? 0 : (i / 4 - .5) * b * .96)); }
  const rail = (a, b) => { const n = Math.round(a.distanceTo(b) / 1.3); for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); M.red.push(bar(p, p.clone().setY(1.65), .028, 8)); } for (const y of [.9, 1.25, 1.65]) M.red.push(bar(a.clone().setY(y), b.clone().setY(y), y > 1.6 ? .035 : .018, 8)); }; const X = hw + 1.85, Z = hl + 1.85; rail(V(-X, .5, Z), V(X, .5, Z)); rail(V(X, .5, Z), V(X, .5, -hl - .75)); rail(V(-X, .5, Z), V(-X, .5, -hl - .75));
}

// Vesitornin säiliö: niitatut pellit, kupupohja, kehäkaide, tikkaat häkillä, venttiiliputki ja lumikupu. t = säiliön alareuna.
export function water(B, x, t, z, g0, back) {
  const R = 3.7, H = 6, m = 16, ring = (l, r, w, y, s = 48) => l.push(new THREE.TorusGeometry(r, w, 8, s).rotateX(Math.PI / 2).translate(x, y, z));
  B.tank.push(new THREE.LatheGeometry([[.4, -1.25], [1.6, -1.12], [2.7, -.68], [3.4, -.1], [R, .4], [R, H + .4]].map(p => new THREE.Vector2(...p)), 48).translate(x, t, z));
  for (let k = 0; k < 4; k++) for (let i = 0; i < m; i++) { const a = (i + (k % 2) / 2) / m * 6.2832, y = .4 + k * H / 4; B.tank.push(box(.12, H / 4, .03, 0, H / 8, R + .01).rotateY(a).translate(x, t + y, z)); }
  for (let k = 1; k < 4; k++) { ring(B.tank, R + .01, .035, t + .4 + k * H / 4); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832; B.tank.push(box(.05, .05, .05, 0, .12, R + .015).rotateY(a).translate(x, t + .4 + k * H / 4, z)); } }
  ring(B.red, R + .05, .09, t + .45); ring(B.red, R + .05, .09, t + H + .4);
  // katto: matala kartio, saumat, luukku ja paksu lumi
  B.dark.push(new THREE.ConeGeometry(R + .35, 1.15, 48).translate(x, t + H + 1, z)); B.snow.push(new THREE.LatheGeometry([[R + .42, .0], [R + .4, .2], [R - .2, .42], [2, .98], [.8, 1.3], [.01, 1.36]].map(p => new THREE.Vector2(...p)), 48).translate(x, t + H + .5, z)); B.steel.push(new THREE.CylinderGeometry(.26, .26, .6, 18).translate(x, t + H + 1.95, z), new THREE.SphereGeometry(.36, 18, 8, 0, 6.2832, 0, 1.57).translate(x, t + H + 2.2, z));
  // kävelytaso kannattimineen
  B.steel.push(new THREE.RingGeometry(R, R + .95, 48).rotateX(-Math.PI / 2).translate(x, t + .55, z), new THREE.RingGeometry(R, R + .95, 48).rotateX(Math.PI / 2).translate(x, t + .5, z)); ring(B.dark, R + .95, .05, t + .52); for (const y of [1.05, 1.6]) ring(B.dark, R + .9, .028, t + y); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, s = Math.sin(a), c = Math.cos(a); B.dark.push(bar(V(x + s * (R + .9), t + .5, z + c * (R + .9)), V(x + s * (R + .9), t + 1.6, z + c * (R + .9)), .024)); if (i % 2) B.dark.push(bar(V(x + s * (R + .9), t + .48, z + c * (R + .9)), V(x + s * (R - .25), t - .15, z + c * (R - .25)), .035)); }
  // nousuputki, laipat ja venttiili, tikkaat selkäkaarineen
  B.steel.push(new THREE.CylinderGeometry(.3, .3, t - g0 - .6, 18).translate(x, (t + g0) / 2 - .3, z)); for (let y = g0 + 2; y < t - 1; y += 4) B.steel.push(new THREE.CylinderGeometry(.42, .42, .16, 18).translate(x, y, z)); B.red.push(new THREE.TorusGeometry(.3, .035, 8, 20).translate(x, g0 + 1.3, z + .62)); B.dark.push(new THREE.CylinderGeometry(.05, .05, .4, 8).rotateX(Math.PI / 2).translate(x, g0 + 1.3, z + .45));
  const lz = z + back * (R + 1.15), top = t + 1.7; for (const e of [-.23, .23]) B.dark.push(bar(V(x + e, g0 + .4, lz), V(x + e, top, lz), .026, 8)); for (let y = g0 + .7; y < top; y += .3) B.dark.push(bar(V(x - .23, y, lz), V(x + .23, y, lz), .015)); for (let y = g0 + 3; y < top; y += .95) B.dark.push(new THREE.TorusGeometry(.38, .014, 6, 16, Math.PI).rotateX(back * Math.PI / 2).translate(x, y, lz)); for (const e of [-.36, 0, .36]) { const o = back * Math.sqrt(.1444 - e * e); B.dark.push(bar(V(x + e, g0 + 3, lz + o), V(x + e, top, lz + o), .012, 5)); }
}
