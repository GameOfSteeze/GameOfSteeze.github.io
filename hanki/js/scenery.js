// Mappien omat maisemat: kaupunki, hirsikylä ja jäätikkö, portit ja kirsikkapuut, meri ja kalastajakylä.
import * as THREE from 'three';
import * as W from './world.js';
import { Jako } from './lod.js';
import { std, canvasTex, U } from './shared.js';
import { makeHouses } from './houses.js';
import { RED } from './park.js';
import { buildSites } from './sites.js';
import { makeKaupunki } from './kaupunki.js';
import { valotNollaan } from './kanaali.js';
import { makeRata } from './rata.js';
import { kirsikkapuu, kukkaKuva, makeJapani } from './temppeli.js';
import { satuKori, satuPiirto, pillow, kivi } from './satu.js';
import { makeCaves } from './caves.js';
import { makeCavern } from './cavern.js';
import { car, carMat } from './cars.js';
import { rng, noise, lerp, clamp } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), HP2 = Math.PI / 2;
export function makeScenery(ctx) {
  const { C, group, mesh, inst, scatter, steel, black, wood, snowCap, upd, nightE, shade, q, mergeGeo, box, cyl, rockGeo, birch, sign, board } = ctx, R = rng(91), Y = (x, d) => W.height(x, d);
  const glow = (c, day = .25, night = 1) => { const m = std({ color: '#2a2118', emissive: c, roughness: .4 }, { key: 'lamp' }); upd.push(() => { m.emissiveIntensity = lerp(day, night, U.uNight.value) * 2.2; }); return m; };
  const turn = (g, ry, x, y, d) => g.rotateY(ry).translate(x, y, -d);
  const flush = (list, m, cast = true) => { if (list.length) mesh(mergeGeo(list), m, cast); };
  // Harjakatto: kaksi lapetta ja paksu lumi
  const gable = (w, len, h, t, over = .5) => { const s = Math.atan2(h, w / 2), L = Math.hypot(w / 2, h) + over; return [-1, 1].map(k => new THREE.BoxGeometry(L, t, len + over * 2).translate(k * L / 2, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-k * s)).translate(0, h, 0)); };
  const tri = (w, len, h) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2); };
  valotNollaan(); const H = makeHouses(ctx), MD = W.MAP.D, X = W.wx, busy = ctx.busy;      // D ja X siirtävät maiseman mutkittelevan rinteen mukaan

  if (C.cave) { makeCavern(ctx); }
  if (C.ice) { // --- Neulajää: jääseinämät, jääkaaret, hirsikylä ja kirkko ---
    const ice = std({ color: '#8fc4e4', roughness: .16, metalness: 0, envMapIntensity: 1.5 }, { key: 'ice', fColor: 'float ib = texture2D(uNoise, vWP.xy * .06 + vWP.z * .04).r, ic = texture2D(uNoise, vWP.zy * vec2(.05, .4)).r; diffuseColor.rgb = mix(vec3(.16, .42, .62), vec3(.72, .87, .95), smoothstep(.3, .7, ib * .6 + ic * .5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.9, .93, .97), smoothstep(.55, .85, normalize(vWN).y));', fNormal: 'vec3 cn = texture2D(uNoise, vWP.xy * .23 + vWP.z * .19).gba - .5; normal = normalize(normal + (viewMatrix * vec4(cn, 0.)).xyz * .35);', fEmis: nightE + 'totalEmissiveRadiance += vec3(.03, .09, .13) * (1. - uNight * .6);' });
    if (!W.MAP.uusi) {
    for (let i = 0; i < 3; i++) scatter(rockGeo(200 + i * 9, q.low), ice, 34, () => { const band = [[150, 270], [510, 650], [870, 985]][(R() * 3) | 0], s = R() < .5 ? -1 : 1, z = 2.2 + R() * 5.5, d = MD(band[0]) + R() * (MD(band[1]) - MD(band[0])), x = X(s * (W.HALF + 6 + z * 1.3 + R() * 55), d); if (s > 0 && Math.abs(x - W.LIFTX) < 9) return; return { x, d, s: z, w: .55 + R() * .4, dy: z * .25, rx: (R() - .5) * .5, rz: (R() - .5) * .5, ob: z * .75, oh: 1.5 }; });
    for (const d of [MD(205), MD(495), MD(870)]) { const cx = W.cx(d), g = new THREE.TorusGeometry(29, 6.2, 16, 64, Math.PI), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .09 * noise(x * .16 + d, y * .16 + z * .2) + .05 * noise(x * .5, y * .5 + z * .5 + d); p.setXYZ(i, x * k, y * k * .95, z * (1.1 + .4 * noise(x * .1, y * .1 + d))); } g.computeVertexNormals(); mesh(g.translate(cx, Y(cx, d) - 2.5, -d), ice); for (const s of [-1, 1]) W.addObstacle({ x: cx + s * 30, d, y: Y(cx + s * 30, d) - 1, r: 5.4, h: 16 }); }
    }
    const TIM = ['#6d4a30', '#59402c', '#7d5636', '#4b382a']; let ch = 0; const vil = (x, d, big) => { d = MD(d); x = X(x, d); if (busy(x, d, 8)) return; if (x > 0 && Math.abs(x - W.LIFTX) < 11) return; H.chalet(x, d, 7.5 + R() * 2.5, 9 + R() * 4, big ? 2 : 1 + (R() * 2 | 0), (x > W.cx(d) ? 1 : -1) * (1.1 + R() * .8), R() < .75 ? 'timber' : 'plaster', R() < .75 ? TIM[ch++ % 4] : '#d9d2c4'); };
    if (W.MAP.uusi) { // hirsikylän katu: talot vieri vieressä kadun molemmin puolin, päädyt ja parvekkeet kadulle, valonauhat talosta taloon
      const put = (x, d, w, l, f, ry, k) => { if (busy(x, d, 5.5) || Math.abs(x - W.LIFTX) < 10 || Math.abs(x - W.STORE.x) < 13 && Math.abs(d - W.STORE.d) < 15 || Math.abs(x - W.SHOP.x) < 10 && Math.abs(d - W.SHOP.d) < 13 || ctx.marks.some(m => Math.abs(x - m.x) < 15 && d > m.d - 22 && d < m.d + 34)) return 0; H.chalet(x, d, w, l, f, ry, k % 4 === 2 ? 'plaster' : 'timber', k % 4 === 2 ? '#d9d2c4' : TIM[ch++ % 4]); return 1; };
      for (const s of [-1, 1]) { let k = s > 0 ? 0 : 2; for (let d = 768; d < 1016; k++) { const w = 7.2 + R() * 2, l = 9 + R() * 3; put(W.cx(d) + s * (W.hw(d) + 6.6 + w * .5), d, w, l, 1 + (k % 3 > 0 ? 1 : 0), s * HP2 + Math.atan(W.cx(d + 2) - W.cx(d - 2)) * -.25, k); d += l + 3.4 + R() * 2.4; } for (let i = 0; i < 9; i++) { const d = 775 + i * 27 + R() * 9; put(W.cx(d) + s * (W.hw(d) + 25 + R() * 16), d, 7.5, 10, 1 + (i % 2), s * (1 + R() * .9), i); } }
      const wire = [], bulbs = [], KO = satuKori(); for (let d = 782; d < 1008; d += 19) { const e = W.hw(d) + 5.6, A = W.cx(d) - e, B = W.cx(d) + e, a = V(A, Y(A, d) + 7.6, -d), b = V(B, Y(B, d + 5) + 7.6, -d - 5); for (const [p] of [[a], [b]]) { KO.log([p.x, p.y - 8.3, p.z], [p.x, p.y + .25, p.z], .15, d + p.x); KO.M.snow.push(pillow(.17, .17, () => 0, .22, d, 10, 10, .05).translate(p.x, p.y + .27, p.z)); for (let i = 0; i < 7; i++) { const a = i * .9; KO.M.stone.push(kivi(.5, .36, .4, i + d).rotateY(a).translate(p.x + Math.cos(a) * .36, p.y - 7.5 + .1 * (i % 3), p.z + Math.sin(a) * .36)); } KO.M.iron.push(new THREE.TorusGeometry(.16, .025, 6, 16).rotateX(Math.PI / 2).translate(p.x, p.y, p.z)); } const pts = [...Array(33)].map((_, i) => { const u = i / 32; return V(lerp(a.x, b.x, u), lerp(a.y, b.y, u) - 5.6 * u * (1 - u), lerp(a.z, b.z, u)); }); wire.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, .016, 4)); pts.forEach((p, i) => i % 32 && bulbs.push(new THREE.SphereGeometry(.1, 8, 6).scale(1, 1.3, 1).translate(p.x, p.y - .14, p.z))); } flush(wire, black, true); flush(bulbs, glow('#ffc070', 1.1, 4), false); satuPiirto({ ...ctx, std, nightE, shade }, glow, black, { log: '#7a5236' })(KO.M, g => g);
    } else {
    for (let i = 0; i < 26; i++) { const e = i % 2 ? 1 : -1, row = i % 3; vil(e * (W.HALF + 11 + row * 17 + R() * 3), 318 + i * 6.6 + R() * 3, row === 0); } for (let i = 0; i < 12; i++) vil((i % 2 ? 1 : -1) * (W.HALF + (i % 2 ? 38 : 12) + R() * 16), 1140 + i * 9, i % 3 === 0);
    }
  }

  if (C.city) makeKaupunki(ctx, { H, glow, flush, busy, train: 1 });
  if (W.RATA) makeRata(ctx, { H, glow });

  if (C.japan) { // --- Kirsikkavuori: portit, lyhdyt, pagodi, kirsikkapuut ---
    makeJapani(ctx, { glow, busy });
    // kirsikkapuut
    const bt = kukkaKuva(), KP = kirsikkapuu(q.low ? 4 : 3), bg = KP.kukat(q.low ? 2 : 1, q.low ? 1.35 : 1);
    const bm = std({ map: bt, alphaTest: .4, side: THREE.DoubleSide, roughness: .9 }, { key: 'cherry', fColor: '{ vec3 fq = normalize(cross(dFdx(vWP), dFdy(vWP))); if (abs(dot(fq, normalize(cameraPosition - vWP))) < .22) discard; }', fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN), 0.)).xyz);', fEmis: nightE + shade + 'totalEmissiveRadiance += diffuseColor.rgb * .1 * (1. - uNight);' }), tm = std({ color: '#6a4a40', roughness: .95 }, { key: 'kirsrunko', ph: { t: 'kuori', k: .9, c: .4, n: 1.4 }, fColor: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92, .95, 1.), smoothstep(.45, .8, normalize(vWN).y) * .85);', fEmis: nightE + shade }), spots = []; for (let i = 0; i < 74; i++) { const s = R() < .5 ? -1 : 1; const d = 20 + (i + R()) / 74 * (W.LEN - 20), x = X(s * (W.HALF + 5 + Math.pow(R(), 1.6) * 22), d); if (!busy(x, d, 3)) spots.push({ x, d, s: .9 + R() * .75 }); }
    for (const [g, m, cast] of [[bg, bm, true], [KP.puu, tm, true]]) { const o = inst(g, m, spots.length, cast), D = new THREE.Object3D(); spots.forEach((p, i) => { D.position.set(p.x, Y(p.x, p.d) - .1, -p.d); D.rotation.set(0, p.d * 1.7, 0); D.scale.setScalar(p.s); D.updateMatrix(); o.setMatrixAt(i, D.matrix); }); if (!q.bare) { if (g === bg) o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bt, alphaTest: .4, side: THREE.DoubleSide }); const J = new Jako(o, inst, g === bg ? [KP.kukat(2, 1.35), KP.kukat(5, 2.05)] : [.02, .06], [32, 90], q.cull); upd.push((t, dt, p) => J.update(p)); } if (g === bg) { o.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bt, alphaTest: .4, side: THREE.DoubleSide }); spots.forEach(p => W.addObstacle({ x: p.x, d: p.d, y: Y(p.x, p.d), r: .3, h: 4 * p.s })); } }
    // terälehdet leijuvat tuulessa laskijan ympärillä
    const n = q.low ? 120 : 260, pg = new THREE.PlaneGeometry(.07, .05), pm = std({ color: '#f2a7bd', side: THREE.DoubleSide, roughness: .9 }, { key: 'pl2', fEmis: 'totalEmissiveRadiance += diffuseColor.rgb * .12;' }), petals = inst(pg, pm, n, false), D = new THREE.Object3D(), seeds = [...Array(n)].map(() => [R() * 40, R() * 12, R() * 40, R() * 6]); petals.receiveShadow = false;
    upd.push((t, dt, p) => { const base = p.y ?? 0; seeds.forEach(([a, b, c, f], i) => { const w = (v, m) => ((v % m) + m) % m; const x = w(a + t * 1.1 - p.x, 40) - 20, y = w(b - t * .55 - base, 12) - 3, z = w(c + t * .5 - p.z, 40) - 20; D.position.set(p.x + x + Math.sin(t * 1.3 + f) * .4, base + y, p.z + z); D.rotation.set(t * 1.6 + f, t + f * 2, f); D.updateMatrix(); petals.setMatrixAt(i, D.matrix); }); petals.instanceMatrix.needsUpdate = true; });
  }

  if (C.sea) { // --- Musta vuono: meri, jäälautat, punaiset mökit, majakka, veneet ---
    const sea = std({ color: '#0a1a22', roughness: .13, metalness: 0, envMapIntensity: 1.15 }, { key: 'sea', fColor: 'float wd = length(vWP - cameraPosition); diffuseColor.rgb = mix(vec3(.012, .045, .06), vec3(.03, .085, .1), texture2D(uNoise, vWP.xz * .0016).r);', fNormal: 'vec2 sw = (texture2D(uNoise, vWP.xz * .021 + uTime * .006).gb - .5) * .5 + (texture2D(uNoise, vWP.xz * .083 - uTime * .011).gb - .5) * .35 + (texture2D(uNoise, vWP.zx * .0043 + uTime * .0016).gb - .5) * .4; normal = normalize((viewMatrix * vec4(sw.x * .5, 1., sw.y * .5, 0.)).xyz);' });
    const m = mesh(new THREE.PlaneGeometry(17000, 17000).rotateX(-Math.PI / 2).translate(0, W.SEA, -2500), sea, false); m.receiveShadow = false;
    const ice = std({ color: '#d9e8f0', roughness: .35 }, { key: 'floe', fEmis: 'totalEmissiveRadiance += vec3(.02, .06, .08);' }), D = new THREE.Object3D(); for (let k = 0; k < 2; k++) { const o = inst(rockGeo(310 + k, true), ice, 90, false); for (let i = 0; i < 90; i++) { let x, d, t = 0; do { x = (R() - .5) * 2400; d = R() * 2900; } while (W.macroRaw(x, d, 4) > W.SEA - 6 && t++ < 40); const s = 1.5 + Math.pow(R(), 3) * 15; D.position.set(x, W.SEA + s * .08 * k, -d); D.rotation.set(R() * .3, R() * 6, R() * .3); D.scale.set(s * 1.4, s * (k ? .6 : .13), s); D.updateMatrix(); o.setMatrixAt(i, D.matrix); } }
    const L = []; for (let i = 0; i < 46; i++) { const e = i % 2 ? 1 : -1, d = i < 24 ? W.LEN - 60 + R() * 110 : i < 38 ? MD(270) + R() * 180 : MD(640) + R() * 120, x = X(e * (W.HALF + 9 + R() * 40), d); if (busy(x, d, 8)) continue; if (Y(x, d) < W.SEA + 2 || Math.abs(x - W.LIFTX) < 12 || L.some(h => Math.hypot(h[0] - x, h[1] - d) < 14)) continue; L.push([x, d]); H.chalet(x, d, 6 + R() * 1.5, 7.5 + R() * 2.5, R() < .3 ? 2 : 1, e * 1.2 + R() * .8, 'plank', ['#98281c', '#98281c', '#a8741f', '#e2ddd2', '#3d5560'][(R() * 5) | 0], { corner: 1, trim: '#d9d5cb' }); }
    const hull = [], cabin = [], mast = []; for (const [x, d, r] of [[330, 900, .6], [-420, 700, 2.1], [250, 1720, 1.2], [-160, 1850, -.5], [60, 2000, .2], [560, 1500, 2.6]]) { const put = g => g.rotateY(r).translate(x, W.SEA, -d), s = new THREE.Shape(); s.moveTo(-1.9, -6); s.lineTo(1.9, -6); s.quadraticCurveTo(2.4, 2, 0, 7); s.quadraticCurveTo(-2.4, 2, -1.9, -6); hull.push(put(new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -.4, 0))); cabin.push(put(box(2.4, 2.2, 3, 0, 2.6, 2.6))); mast.push(put(cyl(.06, .08, 6, 0, 4.6, -1, 6)), put(box(.08, .08, 4, 0, 6.4, -1))); } flush(hull, steel('#23485a', .5, .1), false); flush(cabin, steel('#e6e0d2', .7, 0), false); flush(mast, black, false);
  }
  buildSites(ctx, H, glow);
  makeCaves({ ...ctx, H });
  H.flush();
}
