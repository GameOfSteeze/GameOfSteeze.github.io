// Jättiparkin areena: katsomot, valomastot, jättinäytöt ja maaliportti. Näyttö kertoo hypyn mitan ja viimeisimmän tempun.
import * as THREE from 'three';
import * as W from './world.js';
import { std, canvasTex, U } from './shared.js';
import { lerp } from './util.js';

let paint = null;
export const screen = (a, b) => paint?.(a, b);

export function stadium(ctx, glow, marksOf) {
  const { group, mesh, inst, steel, black, snowCap, upd, nightE, shade, mergeGeo, box, cyl, logo, RED } = ctx, Y = W.height, O = new THREE.Object3D(), rnd = (s => () => (s = s * 16807 % 2147483647) / 2147483647)(99);
  const st = [], lampG = [], deck = [], back = [], people = [], hot = glow('#fff2dc', 1.2, 7), sheet = std({ color: RED, roughness: .7 }, { key: 'st' }), wood = std({ color: '#8f8a80', roughness: .85 }, { key: 'conc', fColor: '{ float a = texture2D(uNoise, vWP.xz * vec2(.6, 3.)).r; diffuseColor.rgb *= .6 + .6 * a; }', fEmis: nightE + shade });
  const free = (x, d, r) => !W.tunnels.some(t => Math.abs(t.d - d) < r) && !(W.LIFTX > 0 && x > W.LIFTX - 6 - r && x < W.LIFTX + 6 + r);

  // valomasto: ristikko ja kaksi riviä heittimiä rinnettä kohti
  const mast = (s, d) => {
    let x = W.cx(d) + s * (W.hw(d) + 5.5); if (!free(x, d, 1)) x = W.cx(d) + s * (W.hw(d) + 3); const y = Y(x, d) - .4, H = 21, z = -d, a = .55;
    for (const i of [-1, 1]) for (const j of [-1, 1]) st.push(cyl(.06, .08, H, x + i * a, y + H / 2, z + j * a, 8));
    for (let k = 0; k < 14; k++) { const h = y + k * 1.5 + .75, e = k % 2 ? 1 : -1; for (const [rx, rz, px, pz] of [[0, e * .63, 0, a], [0, -e * .63, 0, -a]]) st.push(box(.05, 1.85, .05, 0, 0, 0).rotateZ(rz).translate(x + px, h, z + pz)); for (const p of [-a, a]) st.push(box(.05, 1.85, .05, 0, 0, 0).rotateX(e * .63).translate(x + p, h, z)); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const o = (i - 2) * .95, h = y + H + .5 + r * .85; const put = g => g.rotateX(.42).rotateY(-s * Math.PI / 2).translate(x - s * .5, h, z + o); st.push(put(box(.82, .74, .34, 0, 0, -.2))); lampG.push(put(new THREE.CircleGeometry(.31, 20).translate(0, 0, -.02))); }
    st.push(box(.14, 2.9, 5, x + s * .1, y + H + 1.2, z)); W.addObstacle({ x, d, y, r: .85, h: H });
  };
  // katsomo: porrastettu lava, kaide, katto ja yleisö
  const stand = (s, d, L) => {
    const x0 = W.cx(d) + s * (W.hw(d) + 3.2); if (!free(x0 + s * 4, d, 5)) return; const y = Math.max(Y(x0, d - L / 2), Y(x0, d + L / 2), Y(x0 + s * 6, d)) + .5, rows = 7, z = -d, lo = Math.min(Y(x0, d + L / 2), Y(x0 + s * 7, d + L / 2)) - .6;
    for (let r = 0; r < rows; r++) { const X = x0 + s * (r * .95 + .4), h = y + .3 + r * .52; deck.push(box(.95, .1, L, X, h, z), box(.34, .07, L, X + s * .22, h + .44, z)); st.push(box(.05, .5, L, X - s * .46, h - .22, z)); for (let k = 0; k < L / .62; k++) if (rnd() < .86) people.push([X + s * (.08 + rnd() * .1), h + .05, z - L / 2 + .4 + k * .62 + rnd() * .14, s, rnd()]); }
    for (let k = 0; k <= 6; k++) for (const o of [.2, 3.4, 6.8]) { const X = x0 + s * o, zz = z - L / 2 + k * L / 6, t = y + .3 + Math.floor(o / .95) * .52; st.push(cyl(.05, .05, t - lo, X, (t + lo) / 2, zz, 7)); }
    back.push(box(.08, 5.6, L, x0 + s * 7, y + 3, z), box(.06, 1, L, x0 - s * .12, y + .2, z)); const top = y + 8; for (let k = 0; k <= 4; k++) { const zz = z - L / 2 + k * L / 4; st.push(cyl(.09, .09, 8.6, x0 + s * 7.1, y + 3.8, zz, 8), box(8.6, .16, .12, 0, 0, 0).rotateZ(s * .09).translate(x0 + s * 2.9, top + .1, zz)); }
    back.push(box(8.8, .1, L + .6, 0, 0, 0).rotateZ(s * .09).translate(x0 + s * 2.9, top + .25, z)); snow.push(box(8.6, .28, L + .4, 0, 0, 0).rotateZ(s * .09).translate(x0 + s * 2.9, top + .44, z)); lampG.push(box(.12, .06, L * .9, x0 + s * 2.6, top - .06, z));
    W.addObstacle({ x: x0 + s * 3.5, d, y: lo, hw: 3.7, hl: L / 2, h: 12 });
  };
  const snow = [], scr = [], M = W.features.filter(f => f.mega), done = [];
  for (const f of M) { if (done.some(d => Math.abs(d - f.lip) < 40)) continue; done.push(f.lip); const mid = f.lip + f.T + f.Ll * .3, big = f.T > 30; for (const s of [-1, 1]) { mast(s, f.d0 - 22); mast(s, f.lip + f.T * .5); mast(s, f.lip + f.T + f.Ll * .62); } stand(-1, mid, big ? 34 : 24); stand(1, mid - 4, big ? 26 : 18); scr.push([W.cx(mid + 34) - (W.hw(mid + 34) + 5), mid + (big ? 36 : 29), f]); }
  for (const f of W.features) if (f.type === 'quarter' && f.dir > 0) for (const s of [-1, 1]) { mast(s, f.d0 + 14); mast(s, f.d0 + f.L - 12); }
  mesh(mergeGeo(st), black); mesh(mergeGeo(lampG), hot, false); mesh(mergeGeo(deck), wood); mesh(mergeGeo(back), sheet); mesh(mergeGeo(snow), snowCap);

  // yleisö: hyppii ja huojuu varjostimessa, jokaisella oma tahti
  if (ctx.q.bare) for (let i = people.length - 1; i >= 0; i--) if (i % 3) people.splice(i, 1); // kevyt tila: harvempi yleisö
  const N = people.length, sway = { vHead: 'uniform float uTime;', vPos: '{ float o = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 437.5); transformed.y += pow(abs(sin(uTime * (2.6 + o * 2.4) + o * 40.)), 3.) * (.02 + .16 * step(.55, o)); transformed.x += sin(uTime * 1.7 + o * 30.) * .03 * position.y; }' };
  const sm = (k, c = '#ffffff') => std({ color: c, roughness: .9 }, { key: 'fan' + k, ...sway, fColor: k ? '' : '{ float q = fract(vWP.y * 7.5); diffuseColor.rgb *= .78 + .3 * smoothstep(0., .25, q) * smoothstep(1., .8, q); }', fEmis: nightE + shade });
  const cap = (r, h, y, z = 0, sx = 1, sz = 1) => new THREE.CapsuleGeometry(r, h, 4, 10).scale(sx, 1, sz).translate(0, y, z);
  const arm = (e, up) => up ? cap(.055, .42, 0).rotateZ(-e * .35).translate(e * .27, 1.62, 0) : cap(.058, .4, 0).rotateX(-.5).translate(e * .25, 1.1, .1);
  const torso = mergeGeo([cap(.17, .34, 1.12, 0, 1.12, .82), arm(-1, 0), arm(1, 0)]), cheer = mergeGeo([cap(.17, .34, 1.12, 0, 1.12, .82), arm(-1, 1), arm(1, 1)]), legs = mergeGeo([cap(.085, .6, .42).translate(-.1, 0, 0), cap(.085, .6, .42).translate(.1, 0, 0)]), head = new THREE.SphereGeometry(.105, 14, 12).scale(.92, 1.14, 1).translate(0, 1.6, 0), hat = mergeGeo([new THREE.SphereGeometry(.118, 14, 8, 0, 6.29, 0, 1.55).scale(.98, 1.05, 1.04).translate(0, 1.63, -.005), new THREE.SphereGeometry(.035, 8, 6).translate(0, 1.77, 0)]);
  const JK = ['#b3161b', '#1d3f7a', '#e0a21b', '#24523a', '#26272b', '#d8d4c8', '#7a2f6b', '#2c7f92', '#c75a1e', '#4b4f58'], SK = ['#d9a98a', '#c98f6d', '#e6bda2', '#8a5a3e', '#5b3a28'], col = new THREE.Color(), A = people.filter(p => p[4] < .7), B = people.filter(p => p[4] >= .7);
  const lay = (g, m, L, c, k) => { if (!L.length) return; const I = inst(g, m, L.length); L.forEach(([x, y, z, s, r], i) => { O.position.set(x, y, z); O.rotation.set(0, -s * Math.PI / 2 + (r * 37 % 1 - .5) * .9, 0); O.scale.setScalar(.92 + (r * 91 % 1) * .16); O.updateMatrix(); I.setMatrixAt(i, O.matrix); I.setColorAt(i, col.set(c[Math.floor((r * k) % 1 * c.length)])); }); I.castShadow = false; };
  if (N) { lay(torso, sm(0), A, JK, 517); lay(cheer, sm(0), B, JK, 517); lay(legs, sm(1), people, ['#17181b', '#23262d', '#2f2a26', '#1c2433'], 233); lay(head, sm(1), people, SK, 911); lay(hat, sm(1), people, JK, 1377); }

  // jättinäytöt
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const fit = (t, w, px) => { do { c.font = `900 ${px}px "Archivo Black", Impact, sans-serif`; px -= 6; } while (c.measureText(t).width > w && px > 20); };
  paint = (a, b) => { c.fillStyle = '#0d0e11'; c.fillRect(0, 0, 1024, 512); c.fillStyle = RED; c.fillRect(0, 0, 1024, 96); const im = logo.a.image, h = 52; c.drawImage(im, 40, 22, h * im.width / im.height, h); c.fillStyle = '#fff'; c.textAlign = 'right'; c.textBaseline = 'middle'; fit('LIVE', 200, 44); c.fillText('LIVE', 984, 50); c.textAlign = 'left'; fit(a, 940, 150); c.fillText(a, 42, 236); c.fillStyle = '#ffc93c'; fit(b, 940, 104); c.fillText(b, 42, 398); tx.needsUpdate = true; };
  paint('JÄTTIPARKKI', '6 HYPPYRIÄ'); const px = 'diffuseColor.rgb *= 1.; ', led = new THREE.MeshBasicMaterial({ map: tx, toneMapped: true }); upd.push(() => { led.color.setScalar(lerp(1, 1.5, U.uNight.value)); });
  const fr = []; for (const [x, d] of scr) { const y = Y(x, d), z = -d, w = 11, h = 5.5, g = new THREE.Mesh(new THREE.PlaneGeometry(w, h), led), ry = .5; g.position.set(x, y + 7.6, z); g.rotation.y = ry; group.add(g); const T = q => q.rotateY(ry).translate(x, y, z); fr.push(T(box(w + .5, h + .5, .5, 0, 7.6, -.3))); for (const e of [-1, 1]) fr.push(T(cyl(.16, .2, 9, e * 4, 3.6, -.5, 10)), T(box(.12, 8, .12, 0, 0, 0).rotateX(.5).translate(e * 4, 3.2, -2.4))); W.addObstacle({ x, d, y, hw: 5.2, hl: .7, ry: 0, h: 11 }); } mesh(mergeGeo(fr), black);
}
