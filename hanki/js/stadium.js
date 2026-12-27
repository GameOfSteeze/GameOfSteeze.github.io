// Jättiparkin areena: katsomot, valomastot, jättinäytöt ja maaliportti. Näyttö kertoo hypyn mitan ja viimeisimmän tempun.
import * as THREE from 'three';
import * as W from './world.js';
import { std, canvasTex, U } from './shared.js';
import { lerp } from './util.js';
import { Crowd } from './crowd.js';
import { sheets } from './sheets.js';

let paint = null;
export const screen = (a, b) => paint?.(a, b);

export function stadium(ctx, glow, marksOf) {
  const { group, mesh, inst, steel, black, snowCap, upd, nightE, shade, mergeGeo, box, cyl, logo, RED } = ctx, Y = W.height, O = new THREE.Object3D(), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(99);
  const st = [], lampG = [], deck = [], back = [], people = [], hot = glow('#fff2dc', 1.2, 7), sheet = std({ color: '#8f1013', roughness: .55, metalness: .25, side: THREE.DoubleSide }, { key: 'katpelti', ph: { t: 'maali', k: .7, c: .1, n: .5 }, fEmis: nightE + shade }), wood = std({ color: '#a7a49c', roughness: .8 }, { key: 'katlauta', ph: { t: 'harmaa', k: 1, c: .25, rot: 0, s: 1.3 }, fEmis: nightE + shade }), zinc = std({ color: '#9aa0a5', roughness: .42, metalness: .6 }, { key: 'katsinkki', ph: { t: 'maali', k: .5, c: 0, n: .4 }, fEmis: nightE + shade }), plast = std({ color: '#ffffff', roughness: .42 }, { key: 'istuin', fEmis: nightE + shade });
  const tubes = [], seats = [], ban = [], roof = [], pipe = (a, b, r = .028, n = 8) => { const d = new THREE.Vector3().subVectors(b, a), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, n, 1).translate(0, l / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); return g.translate(a.x, a.y, a.z); }, P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const free = (x, d, r) => !W.tunnels.some(t => Math.abs(t.d - d) < r) && !(W.LIFTX > 0 && x > W.LIFTX - 6 - r && x < W.LIFTX + 6 + r);

  // valomasto: ristikko ja kaksi riviä heittimiä rinnettä kohti
  const mast = (s, d) => {
    let x = W.cx(d) + s * (W.hw(d) + 5.5); if (!free(x, d, 1)) x = W.cx(d) + s * (W.hw(d) + 3); const y = Y(x, d) - .4, H = 21, z = -d, a = .55;
    for (const i of [-1, 1]) for (const j of [-1, 1]) st.push(cyl(.06, .08, H, x + i * a, y + H / 2, z + j * a, 8));
    for (let k = 0; k < 14; k++) { const h = y + k * 1.5 + .75, e = k % 2 ? 1 : -1; for (const [rx, rz, px, pz] of [[0, e * .63, 0, a], [0, -e * .63, 0, -a]]) st.push(box(.05, 1.85, .05, 0, 0, 0).rotateZ(rz).translate(x + px, h, z + pz)); for (const p of [-a, a]) st.push(box(.05, 1.85, .05, 0, 0, 0).rotateX(e * .63).translate(x + p, h, z)); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const o = (i - 2) * .95, h = y + H + .5 + r * .85; const put = g => g.rotateX(.42).rotateY(-s * Math.PI / 2).translate(x - s * .5, h, z + o); st.push(put(box(.82, .74, .34, 0, 0, -.2))); lampG.push(put(new THREE.CircleGeometry(.31, 20).translate(0, 0, -.02))); }
    st.push(box(.14, 2.9, 5, x + s * .1, y + H + 1.2, z)); W.addObstacle({ x, d, y, r: .85, h: H });
  };
  // katsomo: putkirunko, porraslauta, muotoillut istuimet, kaiteet, aaltopeltikatto kattotuoleilla, portaat ja yleisö
  const stand = (s, d, L) => {
    const x0 = W.cx(d) + s * (W.hw(d) + 3.2); if (!free(x0 + s * 4, d, 5)) return; const y = Math.max(Y(x0, d - L / 2), Y(x0, d + L / 2), Y(x0 + s * 6, d)) + .5, rows = 7, z = -d, z0 = z - L / 2, X = o => x0 + s * o, ground = (o, zz) => Y(X(o), -zz) - .5, bays = Math.round(L / 3.4), B = L / bays, aisle = [Math.floor(bays / 3), Math.ceil(bays * 2 / 3)], inA = zz => aisle.some(a => Math.abs(zz - (z0 + a * B)) < .62), lo = Math.min(Y(x0, d + L / 2), Y(x0 + s * 7, d + L / 2)) - .6;
    for (let r = 0; r < rows; r++) {
      const o = r * .95 + .4, h = y + .3 + r * .52; for (const k of [-.33, 0, .33]) deck.push(box(.3, .045, L, X(o + k), h + .03, z)); deck.push(box(.03, .42, L, X(o - .47), h - .24, z)); st.push(box(.06, .09, L, X(o - .42), h - .05, z), box(.06, .09, L, X(o + .42), h - .05, z));
      const n = Math.floor(L / .56); for (let k = 0; k < n; k++) { const zz = z0 + .28 + k * (L - .56) / (n - 1); if (inA(zz)) continue; seats.push([X(o + .2), h + .05, zz, s, (r + Math.floor(k / 9)) % 4 === 0 ? 1 : 0]); if (rnd() < .82) people.push([X(o - .1 + rnd() * .08), h + .055, zz + (rnd() - .5) * .1, s, rnd()]); }
      for (const a of aisle) if (r < rows - 1) deck.push(box(.46, .045, 1.05, X(o + .5), h + .29, z0 + a * B)), st.push(box(.42, .22, 1, X(o + .5), h + .15, z0 + a * B));
    }
    // runko: pystyputket, vinotuet ja vaakaputket joka jaolla
    const t = o => y + .22 + Math.min(rows - 1, Math.max(0, (o - .4) / .95)) * .52; for (let k = 0; k <= bays; k++) { const zz = z0 + k * B, F = [.05, 2.2, 4.4, 6.5]; F.forEach((o, i) => { const g = ground(o, zz); tubes.push(pipe(P3(X(o), g, zz), P3(X(o), t(o), zz), .045)); deck.push(cyl(.16, .19, .12, X(o), g + .5, zz, 14)); if (i) { const q = F[i - 1]; tubes.push(pipe(P3(X(q), t(q) - .12, zz), P3(X(o), t(o) - .12, zz), .04), pipe(P3(X(q), Math.max(ground(q, zz), lo) + .7, zz), P3(X(o), t(o) - .3, zz))); } }); if (k) for (const o of [.05, 6.5]) { const a = z0 + (k - 1) * B; tubes.push(pipe(P3(X(o), ground(o, a) + .8, a), P3(X(o), t(o) - .15, zz)), pipe(P3(X(o), t(o) - .2, a), P3(X(o), t(o) - .2, zz))); } }
    // etukaide mainoskankaineen, sivu- ja takakaide
    const rail = (o, h, a, b, n) => { for (const e of [.5, 1.02]) tubes.push(pipe(P3(X(o), h + e, a), P3(X(o), h + e, b))); for (let i = 0; i <= n; i++) tubes.push(pipe(P3(X(o), h, a + (b - a) * i / n), P3(X(o), h + 1.02, a + (b - a) * i / n))); }; rail(-.12, y + .25, z0, z0 + L, bays * 2); rail(6.62, y + .3 + 6 * .52, z0, z0 + L, bays * 2);
    for (const e of [0, 1]) { const zz = z0 + e * L; for (const h of [.55, 1.05]) tubes.push(pipe(P3(X(-.12), y + .25 + h, zz), P3(X(6.62), y + .25 + 6 * .52 + h, zz))); for (let i = 0; i <= 7; i++) { const o = i * .95 - .12, q = y + .25 + Math.min(i, 6.6) * .52 * .94; tubes.push(pipe(P3(X(o), q, zz), P3(X(o), q + 1.05, zz))); } }
    for (let k = 0; k < bays; k++) ban.push(new THREE.PlaneGeometry(B - .12, 1.0, 8, 4).rotateY(-s * Math.PI / 2).translate(X(-.17), y - .28 + .5, z0 + (k + .5) * B));
    // takaseinä aaltopellistä, reunalistat; katto: kaareva reuna, orret ja ristikkotuolit
    const W0 = 7.05, top = y + 8.2, tilt = o => top + (o - 2.9) * .09; back.push(sheets(L, 4.6, .032).rotateY(-s * Math.PI / 2).translate(X(W0), y + 4.1, z)); st.push(box(.1, .12, L + .1, X(W0), y + 6.45, z), box(.1, .12, L + .1, X(W0), y + 1.8, z)); for (let k = 1; k < 3; k++) st.push(box(.06, .1, L, X(W0 - .06), y + 1.8 + k * 1.55, z));
    for (let k = 0; k <= bays; k += 2) { const zz = Math.min(z0 + L - .08, z0 + k * B + .08), a = o => P3(X(o), tilt(o) - .5 - .28 * Math.min(1, (o + 1.4) / 5), zz), b = o => P3(X(o), tilt(o) - .06, zz); st.push(cyl(.11, .13, tilt(7.1) - ground(7.1, zz), X(7.1), (tilt(7.1) + ground(7.1, zz)) / 2, zz, 14)); tubes.push(pipe(a(-1.2), a(7.1), .05), pipe(b(-1.4), b(7.1), .05)); for (let i = 0; i < 9; i++) { const o = -1.2 + i * 8.3 / 9; tubes.push(pipe(i % 2 ? a(o) : b(o), i % 2 ? b(o + 8.3 / 9) : a(o + 8.3 / 9), .026)); } tubes.push(pipe(P3(X(7.1), y + 5.6, zz), a(4.6), .05)); }
    for (const o of [-1.1, .9, 2.9, 4.9, 6.9]) st.push(box(.07, .1, L + .5, X(o), tilt(o), z)); roof.push(sheets(L + .7, 9, .03, true).rotateZ(s * .09).translate(X(2.95), top + .12, z)); st.push(box(.09, .24, L + .74, X(-1.56), tilt(-1.56) + .08, z)); for (const e of [-1, 1]) st.push(box(9, .2, .06, 0, 0, 0).rotateZ(s * .09).translate(X(2.95), top + .12, z + e * (L / 2 + .36)));
    snow.push(slab(8.5, L + .3, .24).rotateZ(s * .09).translate(X(3.2), top + .19, z)); for (let k = 0; k < bays; k++) lampG.push(new THREE.CapsuleGeometry(.05, B * .5, 4, 10).rotateX(Math.PI / 2).translate(X(2.6), tilt(2.6) - .6, z0 + (k + .5) * B));
    W.addObstacle({ x: x0 + s * 3.5, d, y: lo, hw: 3.7, hl: L / 2, h: 12 });
  };
  // pehmeäreunainen lumikerros
  const slab = (a, b, h) => { const g = new THREE.BoxGeometry(a, h, b, Math.ceil(a * 3), 3, Math.ceil(b * 3)), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i) + h / 2, z = P.getZ(i), k = Math.max(0, Math.min(1, Math.min(a / 2 - Math.abs(x), b / 2 - Math.abs(z)) / .4)); P.setY(i, y * (Math.sqrt(1 - (1 - k) ** 2) * (.8 + .3 * Math.sin(x * 1.3 + z * .7) * Math.sin(z * .9 - x)) + .15)); } g.computeVertexNormals(); return g; };
  const snow = [], scr = [], M = W.features.filter(f => f.mega), done = [];
  for (const f of M) { if (done.some(d => Math.abs(d - f.lip) < 40)) continue; done.push(f.lip); const mid = f.lip + f.T + f.Ll * .3, big = f.T > 30; for (const s of [-1, 1]) { mast(s, f.d0 - 22); mast(s, f.lip + f.T * .5); mast(s, f.lip + f.T + f.Ll * .62); } stand(-1, mid, big ? 34 : 24); stand(1, mid - 4, big ? 26 : 18); scr.push([W.cx(mid + 34) - (W.hw(mid + 34) + 5), mid + (big ? 36 : 29), f]); }
  for (const f of W.features) if (f.type === 'quarter' && f.dir > 0) for (const s of [-1, 1]) { mast(s, f.d0 + 14); mast(s, f.d0 + f.L - 12); }
  mesh(mergeGeo(st), black); mesh(mergeGeo(lampG), hot, false); mesh(mergeGeo(deck), wood); mesh(mergeGeo(back), sheet); if (tubes.length) mesh(mergeGeo(tubes), zinc); if (roof.length) mesh(mergeGeo(roof), sheet);
  if (ban.length) { const t = canvasTex(1024, 320, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c80d15'); g.addColorStop(1, '#9d0910'); c.fillStyle = g; c.fillRect(0, 0, w, h); const im = logo.a.image, H = 120; c.drawImage(im, (w - H * im.width / im.height) / 2, 100, H * im.width / im.height, H); c.fillStyle = '#e9e6de'; for (let i = 0; i < 9; i++) for (const y of [14, h - 14]) { c.beginPath(); c.arc(40 + i * (w - 80) / 8, y, 7, 0, 7); c.fill(); } }); mesh(mergeGeo(ban), std({ map: t, roughness: .8, side: THREE.DoubleSide }, { key: 'katkangas', vHead: 'uniform float uTime;', vPos: 'transformed.x += .035 * sin(position.z * 3.1 + uTime * 1.6) * sin(position.y * 2.2 + uTime);', fEmis: nightE + shade })); }
  if (seats.length) { const sh = new THREE.Shape(); sh.moveTo(-.2, .4); sh.quadraticCurveTo(-.22, .44, -.17, .435); sh.quadraticCurveTo(.02, .4, .1, .42); sh.quadraticCurveTo(.16, .44, .18, .6); sh.quadraticCurveTo(.195, .74, .215, .78); sh.quadraticCurveTo(.235, .79, .23, .76); sh.quadraticCurveTo(.2, .6, .19, .47); sh.quadraticCurveTo(.17, .39, .08, .385); sh.quadraticCurveTo(-.1, .37, -.2, .4); const g = mergeGeo([new THREE.ExtrudeGeometry(sh, { depth: .38, bevelSize: .012, bevelThickness: .02, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, -.19), box(.05, .4, .05, .02, .2, 0), box(.2, .02, .2, .02, .01, 0)]), I = inst(g, plast, seats.length, false), cc = [new THREE.Color('#b3131a'), new THREE.Color('#d9d6cd')]; seats.forEach(([x, y, z, s, k], i) => { O.position.set(x, y, z); O.rotation.set(0, s > 0 ? 0 : Math.PI, 0); O.scale.setScalar(1); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, cc[k]); }); } mesh(mergeGeo(snow), snowCap);

  // yleisö
  if (ctx.q.bare) for (let i = people.length - 1; i >= 0; i--) if (i % 3) people.splice(i, 1); // kevyt tila: harvempi yleisö
  { const C = new Crowd(group, people.map(([x, y, z, s, r]) => ({ x, y, z, yaw: s * Math.PI / 2 + (r * 37 % 1 - .5) * .7, r })), ctx.q); upd.push((t, dt, p) => C.update(dt, p)); }

  // jättinäytöt
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const fit = (t, w, px) => { do { c.font = `900 ${px}px "Archivo Black", Impact, sans-serif`; px -= 6; } while (c.measureText(t).width > w && px > 20); };
  paint = (a, b) => { c.fillStyle = '#0d0e11'; c.fillRect(0, 0, 1024, 512); c.fillStyle = RED; c.fillRect(0, 0, 1024, 96); const im = logo.a.image, h = 52; c.drawImage(im, 40, 22, h * im.width / im.height, h); c.fillStyle = '#fff'; c.textAlign = 'right'; c.textBaseline = 'middle'; fit('LIVE', 200, 44); c.fillText('LIVE', 984, 50); c.textAlign = 'left'; fit(a, 940, 150); c.fillText(a, 42, 236); c.fillStyle = '#ffc93c'; fit(b, 940, 104); c.fillText(b, 42, 398); tx.needsUpdate = true; };
  paint('JÄTTIPARKKI', '6 HYPPYRIÄ'); const px = 'diffuseColor.rgb *= 1.; ', led = new THREE.MeshBasicMaterial({ map: tx, toneMapped: true }); upd.push(() => { led.color.setScalar(lerp(1, 1.5, U.uNight.value)); });
  const fr = []; for (const [x, d] of scr) { const y = Y(x, d), z = -d, w = 11, h = 5.5, g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), led), ry = .5; g.position.set(x, y + 7.6, z); g.rotation.y = ry; group.add(g); const T = q => q.rotateY(ry).translate(x, y, z); fr.push(T(box(w + .5, h + .5, .5, 0, 7.6, -.3))); for (const e of [-1, 1]) fr.push(T(cyl(.16, .2, 9, e * 4, 3.6, -.5, 10)), T(box(.12, 8, .12, 0, 0, 0).rotateX(.5).translate(e * 4, 3.2, -2.4))); W.addObstacle({ x, d, y, hw: 5.2, hl: .7, ry: 0, h: 11 }); } mesh(mergeGeo(fr), black);
}
