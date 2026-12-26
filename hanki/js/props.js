// Puut, kivet, reilit, valot, hissi ja muu rinteen kalusto. Kaikki muodot luodaan koodissa.
import * as THREE from 'three';
import * as W from './world.js';
import { std, canvasTex, U, ROCK_FN } from './shared.js';
import { makeScenery } from './scenery.js';
import { makePark, RED } from './park.js';
import { marks, makeLandmarks } from './landmarks.js';
import { sites } from './sites.js';
import { LOGO } from './logo.js';
import { rng, noise, ridged, fbm, clamp, lerp, smooth } from './util.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
class Geo { constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  strip(pts, wid, nrm) { const b = this.p.length / 3, m = pts.length; pts.forEach((c, k) => { const w = wid[k]; for (const s of [-1, 1]) { this.p.push(c.x + w.x * s, c.y + w.y * s, c.z + w.z * s); const n = nrm[k]; this.n.push(n.x, n.y, n.z); this.u.push(s * .5 + .5, k / (m - 1)); } if (k < m - 1) { const a = b + k * 2; this.i.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; } }
export function mergeGeo(list) { const p = [], n = [], u = [], ix = []; for (const g of list) { const b = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); u.push(...(g.attributes.uv ? g.attributes.uv.array : new Array(g.attributes.position.count * 2).fill(0))); const id = g.index ? g.index.array : [...Array(g.attributes.position.count).keys()]; for (const i of id) ix.push(i + b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
// Laatikon särmät pyöristetään: terävä reuna näyttää muovilta, pyöristetty nappaa valon
const BOX = { on: true }; export const crisp = v => { BOX.on = !v; };
export function soft(w, h, d, r) { const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, H = [w / 2, h / 2, d / 2], I = H.map(v => v - r), a = [0, 0, 0]; for (let i = 0; i < p.count; i++) { let l = 0; const q = [p.getX(i), p.getY(i), p.getZ(i)]; for (let k = 0; k < 3; k++) { const e = Math.abs(q[k]) > H[k] * .9 ? 1 : 0; a[k] = e ? Math.sign(q[k]) : 0; q[k] = Math.sign(q[k]) * I[k]; l += e; } l = Math.sqrt(l); p.setXYZ(i, q[0] + a[0] / l * r, q[1] + a[1] / l * r, q[2] + a[2] / l * r); n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }
export const box = (w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0) => { const m = Math.min(w, h, d), g = BOX.on && m > .035 ? soft(w, h, d, Math.min(.03, m * .14)) : new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); return g.translate(x, y, z); };
export const cyl = (a, b, h, x = 0, y = 0, z = 0, s = 16) => new THREE.CylinderGeometry(a, b, h, s).translate(x, y, z);

// Kuusenoksa: havut ja lumi piirretään tekstuuriin
function boughTex(snow, seed) {
  return canvasTex(256, 512, (c, w, h) => { const r = rng(seed); c.lineCap = 'round';
    const twig = (x, y, a, len, t) => { const n = Math.floor(len / 2.4); let px = x, py = y; for (let i = 0; i < n; i++) { const f = i / n; px += Math.cos(a) * 2.4; py += Math.sin(a) * 2.4; for (const s of [-1, 1]) { const na = a + s * (.75 + r() * .3), nl = (9 - f * 4) * (.7 + r() * .5); const g = 22 + r() * 26; c.strokeStyle = `rgb(${g * .62},${g * 1.0},${g * .72})`; c.lineWidth = 1.7; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); c.stroke(); } a += (r() - .5) * .05; } t.push([x, y, px, py]); };
    const tw = []; for (let y = h - 8; y > 24; y -= 13) { const f = 1 - y / h; const L = (w * .47) * Math.pow(Math.sin(Math.PI * Math.min(1, .18 + f * .86)), .7) * (.75 + r() * .3); for (const s of [-1, 1]) twig(w / 2, y + r() * 6, -Math.PI / 2 + s * (1.0 - f * .35), L, tw); } twig(w / 2, h - 4, -Math.PI / 2, h * .92, tw);
    c.globalCompositeOperation = 'source-atop'; for (const [x, y, X, Y] of tw) { const n = Math.hypot(X - x, Y - y) / 7; for (let i = 0; i < n; i++) if (r() < snow) { const f = i / n, g = 205 + r() * 45; c.fillStyle = `rgba(${g * .95},${g * .98},${g + 5},${.6 + r() * .4})`; c.beginPath(); c.ellipse(lerp(x, X, f) + (r() - .5) * 8, lerp(y, Y, f) + (r() - .5) * 8, 4 + r() * 6, 3 + r() * 4, r() * 3, 0, 7); c.fill(); } }
  });
}
function spruce(seed, H, spread) {
  const r = rng(seed), G = new Geo(), tiers = Math.round(H * 2.9);
  for (let t = 0; t < tiers; t++) {
    const f = t / tiers, y = H * (.07 + .9 * f), L = (spread * Math.pow(1 - f, .82) + .16) * (.8 + r() * .35), n = Math.max(4, Math.round(7 - f * 3)), off = r() * 6.28;
    for (let b = 0; b < n; b++) { const a = off + b / n * 6.283 + (r() - .5) * .5, len = L * (.72 + r() * .45), dir = V(Math.cos(a), 0, Math.sin(a)), side = V(-Math.sin(a), 0, Math.cos(a)), droop = .22 + (1 - f) * .28 + r() * .12, roll = (r() - .5) * 1.1, pts = [], ws = [], ns = [];
      for (let k = 0; k < 4; k++) { const q = k / 3, rr = q * len, yy = y + (f > .8 ? .35 * rr : .08 * rr) - droop * rr * q * 1.1 + (q > .7 ? .05 * len : 0); pts.push(V(dir.x * rr, yy, dir.z * rr)); const wd = len * .36; ws.push(V(side.x * wd * Math.cos(roll), wd * Math.sin(roll) - wd * .0, side.z * wd * Math.cos(roll))); ns.push(V(dir.x * .75, .75, dir.z * .75).normalize()); } G.strip(pts, ws, ns); }
  }
  return G.build();
}
function birch(seed) { // tunturikoivu: kuurainen, mutkikas
  const r = rng(seed), P = [], N = [], I = []; const tube = (a, b, ra, rb) => { const d = b.clone().sub(a).normalize(), s = Math.abs(d.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), u = V(0, 0, 0).crossVectors(d, s).normalize(), v = V(0, 0, 0).crossVectors(d, u), k = P.length / 3; for (const [c, q] of [[a, ra], [b, rb]]) for (let i = 0; i < 3; i++) { const n = u.clone().multiplyScalar(Math.cos(i * 2.094)).addScaledVector(v, Math.sin(i * 2.094)); P.push(c.x + n.x * q, c.y + n.y * q, c.z + n.z * q); N.push(n.x, n.y, n.z); } for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; I.push(k + i, k + j, k + 3 + i, k + j, k + 3 + j, k + 3 + i); } };
  const grow = (p, d, L, rad, dep) => { let c = p; for (let s = 0; s < 3; s++) { const n = d.clone().add(V((r() - .5) * .45, .1, (r() - .5) * .45)).normalize(), e = c.clone().addScaledVector(n, L / 3); tube(c, e, rad * (1 - s * .2), rad * (.8 - s * .2)); if (dep > 0) { const m = dep > 1 ? 2 : 3; for (let i = 0; i < m; i++) grow(e, n.clone().add(V((r() - .5) * 1.9, r() * .5, (r() - .5) * 1.9)).normalize(), L * (.5 + r() * .2), rad * .5, dep - 1); } c = e; d = n; } };
  for (let i = 0; i < 2; i++) grow(V((r() - .5) * .3, -.2, (r() - .5) * .3), V((r() - .5) * .7, 1, (r() - .5) * .7).normalize(), 2.7, .055, 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
function crownTree(seed) { // tykkypuu: kuusi kokonaan lumen sisällä
  const g = new THREE.SphereGeometry(1, 28, 40), p = g.attributes.position, r = rng(seed), lean = (r() - .5) * .9, o = r() * 50; const top = 4.6 + r() * 2;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = (y + 1) / 2, a = Math.atan2(z, x); const prof = (.95 * Math.pow(1 - f, .6) + .22) * Math.min(1, Math.sqrt(Math.max(0, 1 - Math.pow(f, 9)))) * (f < .04 ? f * 25 : 1); const lump = 1 + .34 * noise(a * 1.3 + o, f * 7 + o) + .16 * noise(a * 3 + o, f * 17); const cs = Math.cos(a), sn = Math.sin(a), rr = prof * lump; p.setXYZ(i, cs * rr + lean * f * f * 1.6, f * top - .25, sn * rr + lean * .4 * f * f); }
  // sauma umpeen
  const n = 29; for (let k = 0; k < p.count; k += n) p.setXYZ(k + n - 1, p.getX(k), p.getY(k), p.getZ(k)); g.computeVertexNormals(); const q = g.attributes.normal; for (let k = 0; k < q.count; k += n) { const v = V(q.getX(k) + q.getX(k + n - 1), q.getY(k) + q.getY(k + n - 1), q.getZ(k) + q.getZ(k + n - 1)).normalize(); q.setXYZ(k, v.x, v.y, v.z); q.setXYZ(k + n - 1, v.x, v.y, v.z); } return g;
}
function rockGeo(seed, q0) {
  let g = new THREE.IcosahedronGeometry(1, q0 ? 6 : 9); const p = g.attributes.position, r = rng(seed), pl = [...Array(9)].map(() => [V(r() - .5, (r() - .35) * .8, r() - .5).normalize(), .58 + r() * .3]);
  for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); let k = 1; for (const [n, d] of pl) { const q = v.dot(n); if (q * k > d) k = d / q; } k *= 1 + .1 * noise(v.x * 3 + seed, v.y * 3 + v.z * 2) + .06 * ridged(v.x * 2 + v.y, v.z * 2 + seed, 3); p.setXYZ(i, v.x * k * 1.25, v.y * k * .95, v.z * k); }
  // yhtenäiset normaalit jaetuille pisteille
  g.computeVertexNormals(); const m = new Map(), n = g.attributes.normal, key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; for (let i = 0; i < n.count; i++) { const k = key(i), a = m.get(k) || m.set(k, [0, 0, 0]).get(k); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } for (let i = 0; i < n.count; i++) { const a = m.get(key(i)), l = Math.hypot(...a); n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g;
}
const LAMP = `vec3 lp = vec3(0.); { float d = -vWP.z, i = clamp(floor((d - 36.) / ${W.LAMP_GAP}. + .5), 0., 23.); vec3 L = vec3(uLX[int(i)], 0., -(36. + i * ${W.LAMP_GAP}.)) - vec3(vWP.x, 0., vWP.z); float r2 = dot(L, L) + 60.; lp = uLampCol * 90. / r2; }`;

export const ctx0 = { all: false };   // kartta näyttää koko rinteen kerralla
export function makeProps(scene, renderer, q) {
  U.uLX.value.fill(1e4); W.lamps.forEach((l, i) => { U.uLX.value[i] = l.x - l.side * 2.5; }); const MK = marks(), ST = sites(MK), busy = (x, d, m = 0) => (Math.abs(x - W.SHOP.x) < 6 + m && Math.abs(d - W.SHOP.d) < 6 + m) || MK.some(k => Math.abs(x - k.x) < k.w + m && d > k.d - k.a - m && d < k.d + k.b + m) || ST.some(k => Math.abs(x - k.x) < 8 + m && Math.abs(d - k.d) < 8 + m);
  crisp(q.low && !q.soft); const C = W.MAP.look, group = new THREE.Group(); scene.add(group); const upd = []; U.uFill.value = C.city ? .055 : C.stadium ? .2 : 0; U.uRkA.value.set(C.rock[0]); U.uRkB.value.set(C.rock[1]); const R = rng(2024), dummy = new THREE.Object3D();
  const nightE = `if (uNight > .01) { ${LAMP} totalEmissiveRadiance += diffuseColor.rgb * lp * uNight * .55; }`, shade = 'totalEmissiveRadiance += diffuseColor.rgb * uShade * .07 * (1. - uNight);';
  const steel = (c, r = .5, m = .4) => std({ color: c, roughness: r, metalness: m }, { key: 'st', fEmis: nightE + shade });
  const snowCap = std({ color: '#dfe5ee', roughness: .85 }, { key: 'cap', fColor: 'diffuseColor.rgb *= .95 + .1 * texture2D(uNoise, vWP.xz * .4 + vWP.y * .3).r;', fNormal: 'vec3 cn = texture2D(uNoise, vWP.xz * .5 + vWP.yy * .37).gba - .5; normal = normalize(normal + (viewMatrix * vec4(cn.x, 0., cn.y, 0.)).xyz * .3);', fEmis: nightE, fOut: 'outgoingLight += uShade * .05 * (1. - uNight);' });
  const mesh = (g, m, cast = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  const inst = (g, m, n, cast = true) => { const o = new THREE.InstancedMesh(g, m, Math.max(1, n)); o.count = n; o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; group.add(o); return o; };

  // --- Metsä ---
  const kinds = [[11, 8.5, 1.75, .5, 0], [23, 6.6, 1.35, .78, 1], [37, 10.5, 1.9, .34, 0], ...(C.forest ? [[51, 9.6, 1.5, .4, 2.6]] : [])].map(([s, H0, sp, sn, up], i) => { const H = H0 + (up > 1 ? up : 0);
    const tex = boughTex(sn, s); const mat = std({ map: tex, alphaTest: .42, side: THREE.DoubleSide, roughness: .9, alphaToCoverage: q.msaa > 0 }, { key: 'tree', vHead: 'varying vec3 vTr;', vPos: `vTr = vec3(length(position.xz), position.y, 0.);
      #ifdef USE_INSTANCING
        vTr.z = fract(instanceMatrix[3].x * .37 + instanceMatrix[3].z * .71);
      #endif`, fHead: 'varying vec3 vTr;', fColor: `{ float R0 = ${sp.toFixed(2)} * pow(max(1. - vTr.y / ${H.toFixed(2)}, .04), .82) + .1, in0 = smoothstep(.05, .95, vTr.x / R0); vec4 nz = texture2D(uNoise, vWP.xz * 1.7 + vWP.y * .9), n2 = texture2D(uNoise, vWP.xy * 6.3); float g0 = dot(diffuseColor.rgb, vec3(.33)); diffuseColor.rgb *= mix(vec3(.8, .95, .86), vec3(1.12, 1.04, .86), vTr.z); diffuseColor.rgb *= mix(.34, 1.08, in0) * (.72 + .56 * nz.r) * (.8 + .4 * n2.r); float ca = smoothstep(.62, .8, nz.r + .16 * in0 + ${(sn*.2).toFixed(3)}) * smoothstep(.35, .9, in0) * smoothstep(.0, .5, normalize(vWN).y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .94) * (.82 + .3 * n2.r), ca * .7); }`, fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vWN), 0.)).xyz);', fEmis: nightE + shade + 'totalEmissiveRadiance += diffuseColor.rgb * vec3(.02);' });
    const trunk = std({ color: '#4a3a30', roughness: .95 }, { key: 'bark', fColor: '{ float a = texture2D(uNoise, vec2((vWP.x + vWP.z) * 3.1, vWP.y * .55)).r, b = texture2D(uNoise, vec2((vWP.x - vWP.z) * 7., vWP.y * 1.9)).r; diffuseColor.rgb *= .35 + 1.1 * smoothstep(.3, .7, a * .6 + b * .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .84, .9), smoothstep(.62, .7, a + .25 * normalize(vWN).x) * .7); }', fEmis: nightE + shade }); const g = spruce(s, up > 1 ? H0 : H, sp), tg = up > 1 ? cyl(.03, .19, H * .95, 0, H * .475 - .2, 0, 9) : cyl(.02, .15, H * .93, 0, H * .465 - .2, 0, 7); if (up > 1) g.translate(0, up, 0); return { g, tg, mat, trunk, H, sp, tex };
  });
  const trees = []; const far = [];
  const place = (x, d, s, k) => { const y = W.height(x, d); trees.push({ x, d, y: y - .15, s, k, a: R() * 6.28, t: (R() - .5) * .08 }); };
  for (let i = 0; i < 9000 * Math.min(1, C.trees * 1.3); i++) {
    const side = R() < .5 ? -1 : 1, d = -60 + R() * 1640, ax = W.HALF + 9 + Math.pow(R(), 1.5) * 210, x = W.wx(side * ax, d); if (busy(x, d, 3)) continue; const dens = smooth(.42, .62, .5 + .7 * fbm(x / 60 + 2, d / 60, 3)) * lerp(.2, 1, smooth(0, 700, d)) * (ax < 48 && !C.forest ? .45 : 1);
    if (R() > dens * (C.trees < .5 ? .7 : 1) || W.height(x, d) < W.SEA + 3) continue; if (side > 0 && Math.abs(x - W.LIFTX) < 8) continue; const n = W.normal(x, d, {}, 1.2); if (n.y < .8) continue;
    if (trees.some !== undefined && ax < 60 && trees.slice(-60).some(t => Math.hypot(t.x - x, t.d - d) < 2)) continue; place(x, d, .55 + R() * .65, (R() * 3) | 0);
  }
  const own = trees.length; for (const t of W.grove) place(t.x, t.d, t.s, t.k);
  for (const t of trees.slice(0, own)) if (Math.abs(t.x) < 130) W.addObstacle({ x: t.x, d: t.d, y: t.y, r: .22, h: kinds[t.k].H * t.s * .85 });
  // Kaukopuut kuvataan kerran kuvaksi
  const rts = [], bake = k => { const rt = new THREE.WebGLRenderTarget(256, 512, { samples: 4 }); rts.push(rt); rt.texture.generateMipmaps = true; rt.texture.minFilter = THREE.LinearMipmapLinearFilter; const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-k.sp * 1.15, k.sp * 1.15, k.H * 1.02, -.1, .1, 50); cam.position.set(0, 0, 20);
    s.add(new THREE.Mesh(k.g, new THREE.MeshBasicMaterial({ map: k.tex, alphaTest: .35, side: THREE.DoubleSide }))); s.add(new THREE.Mesh(k.tg, new THREE.MeshBasicMaterial({ color: '#2a221d' }))); const c0 = new THREE.Color(); renderer.getClearColor(c0); const a0 = renderer.getClearAlpha(), tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; renderer.setClearColor('#6f7f86', 0); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(s, cam); renderer.setRenderTarget(null); renderer.setClearColor(c0, a0); renderer.toneMapping = tm; return rt.texture; };
  for (const k of kinds) {
    k.near = inst(k.g, k.mat, q.trees); k.nt = inst(k.tg, k.trunk, q.trees); k.near.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: k.tex, alphaTest: .42, side: THREE.DoubleSide });
    const w = k.sp * 1.15, h = k.H * 1.02, G = new Geo(); for (const a of [0, 1.05, 2.1]) { const s = V(Math.cos(a) * w, 0, Math.sin(a) * w), u = V(0, 1, 0); G.strip([V(0, -.1, 0), V(0, h, 0)], [s, s], [u, u]); }
    const fm = std({ map: bake(k), alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }, { key: 'far', fNormal: 'normal = normalize((viewMatrix * vec4(normalize(vec3(cameraPosition.x - vWP.x, 0., cameraPosition.z - vWP.z)) * .6 + vec3(0., .8, 0.), 0.)).xyz);', fEmis: nightE + shade }); k.far = inst(G.build(), fm, 3200, false);
  }
  const lastT = { x: 1e9, d: 1e9 }, cutT = []; const M = new THREE.Matrix4();
  upd.push((t, dt, p) => { const d = -p.z; if (Math.hypot(p.x - lastT.x, d - lastT.d) < 7) return; lastT.x = p.x; lastT.d = d; const c = kinds.map(() => [0, 0]);
    for (const t of trees) { if (t.cut) continue; const D = Math.hypot(t.x - p.x, t.d - d - 12), k = kinds[t.k], n = c[t.k]; dummy.position.set(t.x, t.y, -t.d); dummy.rotation.set(t.t, t.a, t.t); dummy.scale.setScalar(t.s); dummy.updateMatrix(); if (D < q.treeR && n[0] < q.trees) { k.near.setMatrixAt(n[0], dummy.matrix); k.nt.setMatrixAt(n[0], dummy.matrix); n[0]++; } else if (D < 1500 && n[1] < 3200) k.far.setMatrixAt(n[1]++, dummy.matrix); }
    kinds.forEach((k, i) => { k.near.count = k.nt.count = c[i][0]; k.far.count = c[i][1]; k.near.instanceMatrix.needsUpdate = k.nt.instanceMatrix.needsUpdate = k.far.instanceMatrix.needsUpdate = true; }); });
  // Tykkypuut ylhäällä, koivut reunoilla
  const cull = []; const scatter = (g, m, n, fn, cast = true) => { const o = inst(g, m, n, cast), all = []; cull.push([o, all]); let c = 0, tries = 0; while (c < n && tries++ < n * 30) { const a = fn(); if (!a || busy(a.x, a.d, a.s * .8)) continue; dummy.position.set(a.x, W.height(a.x, a.d) + (a.dy || 0), -a.d); dummy.rotation.set(a.rx || 0, R() * 6.28, a.rz || 0); dummy.scale.set(a.s * (a.w || 1), a.s, a.s); dummy.updateMatrix(); all.push([a.x, a.d, a.s, dummy.matrix.clone()]); c++; if (a.ob) W.addObstacle({ x: a.x, d: a.d, y: W.height(a.x, a.d), r: a.ob, h: a.s * (a.oh || 4) }); } return o; };
  let cullD = 1e9, cullA = false; upd.push((t, dt, p) => { const d = -p.z; if (Math.abs(d - cullD) < 12 && ctx0.all === cullA) return; cullD = d; cullA = ctx0.all; for (const [o, all] of cull) { let n = 0; for (const [x, a, s, m] of all) if (Math.hypot(x - p.x, a - d) < (ctx0.all ? 1500 : q.cull) * (.5 + s * .35)) o.setMatrixAt(n++, m); o.count = n; o.instanceMatrix.needsUpdate = true; } });
  for (let i = 0; i < 3; i++) if (C.crown) scatter(crownTree(60 + i * 7), snowCap, q.low ? Math.min(C.crown, 70) : C.crown, () => { const s = R() < .5 ? -1 : 1, d = -30 + (C.crown > 60 ? R() * W.LEN : Math.pow(R(), 1.7) * 700), x = W.wx(s * (W.HALF + 6 + R() * 75), d); if (s > 0 && Math.abs(x - W.LIFTX) < 8) return; return { x, d, s: .5 + R() * .62, ob: .55, dy: -.1 }; }, !q.low);
  const frost = std({ color: '#c9ccd6', roughness: 1 }, { key: 'frost', fEmis: nightE + shade }); if (C.birch) for (let i = 0; i < 2; i++) scatter(birch(5 + i), frost, Math.round((q.low ? 30 : 70) * C.birch), () => { const s = R() < .5 ? -1 : 1, d = 60 + R() * 1400, x = W.wx(s * (W.HALF + 3 + R() * 40), d); if (s > 0 && Math.abs(x - W.LIFTX) < 6) return; return { x, d, s: .8 + R() * .7, ob: .15 }; }, !q.low);
  U.uWood.value = C.wood || 0;
  const rockM = std({ roughness: .9 }, { key: 'rock', fHead: ROCK_FN + 'vec3 gN;', fColor: `{ vec3 wn = normalize(vWN); float a, b, c, d; vec3 r1 = triN(uRock, vWP, wn, .06, a, b), r2 = triN(uRock, vWP, wn, .33, c, d); float nz = texture2D(uNoise, vWP.xz * .13).r; float sn = smoothstep(.5, .68, wn.y + (nz - .5) * .7 - (a - .5) * .35);
    gN = normalize(mix(wn + r1 * 1.3 + r2 * .8, wn + (texture2D(uNoise, vWP.xz * .5).gbr - .5) * vec3(.3, 0., .3), sn)); vec3 rock = mix(uRkA * 8.5, uRkB * 4.2, clamp(b * 1.1 + (c - .5) * .5, 0., 1.)) * (.45 + .8 * a); float li = smoothstep(.62, .7, texture2D(uNoise, vWP.xy * .37 + vWP.z * .2).r); rock = mix(rock, vec3(.34, .33, .2), li * .35); diffuseColor.rgb = mix(rock, vec3(.88, .905, .945), sn); }`, fNormal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);', fEmis: nightE + shade });
  if (C.rocks) for (let i = 0; i < 4; i++) scatter(rockGeo(i * 13 + 4, q.low), rockM, Math.round(60 * C.rocks), () => { const s = R() < .5 ? -1 : 1, near = R() < .35, d = -40 + R() * 1560, x = W.wx(s * (W.HALF + (near ? 9 : 26) + R() * (near ? 16 : 90)), d); if (s > 0 && Math.abs(x - W.LIFTX) < 8) return; const z = near ? .8 + R() * 1.6 : 1.5 + Math.pow(R(), 2) * 6.5; return { x, d, s: z, w: .8 + R() * .6, dy: -z * .15, rx: (R() - .5) * .6, rz: (R() - .5) * .6, ob: z * .85, oh: .75 }; }, !q.low);

  // --- Reilit, boksit ja hissit ---
  const black = steel('#1b1d20', .4, .55), logo = LOGO();
  // --- Valopylväät ---
  const pole = [], pads = [], heads = [], lampM = std({ color: '#d8dce0', emissive: '#ffe9c4', emissiveIntensity: 0, roughness: .3 }, { key: 'lamp' }), lampG = [], glowP = [];
  for (const l of W.lamps) { const y = W.height(l.x, l.d), h = 10.5; l.y = y; pole.push(cyl(.075, .13, h, l.x, y + h / 2 - .4, -l.d)); pads.push(cyl(.27, .27, 2.1, l.x, y + 1.15, -l.d, 14)); const ix = -l.side;
    heads.push(box(.1, .1, 2.7, l.x + ix * .25, y + h - .35, -l.d)); for (let i = 0; i < 4; i++) { const z = -l.d + (i - 1.5) * .68; heads.push(new THREE.BoxGeometry(.5, .1, .56).rotateZ(ix * -.62).translate(l.x + ix * .55, y + h - .3, z)); lampG.push(new THREE.BoxGeometry(.42, .03, .48).rotateZ(ix * -.62).translate(l.x + ix * .55 + ix * -.035, y + h - .36, z)); } glowP.push(l.x + ix * .6, y + h - .4, -l.d); W.addObstacle({ x: l.x, d: l.d, y, r: .28, h: 10 }); }
  mesh(mergeGeo(pole), steel('#474b50', .6, .5)); mesh(mergeGeo(pads), std({ color: '#c80d15', roughness: .75 }, { key: 'pad', fColor: 'float st = step(.5, fract((vWP.y + vWP.x * .0) * .9 + .1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .85, .84), st * .92);', fEmis: nightE + shade })); mesh(mergeGeo(heads), black); mesh(mergeGeo(lampG), lampM, false);
  const gt = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,214,1)'); g.addColorStop(.12, 'rgba(255,226,180,.45)'); g.addColorStop(.4, 'rgba(255,214,160,.1)'); g.addColorStop(1, 'rgba(255,210,150,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(glowP, 3)); const glow = new THREE.Points(gg, new THREE.PointsMaterial({ map: gt, size: 9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffd9a0' })); glow.frustumCulled = false; group.add(glow);
  const spots = [0, 1].map(() => { const s = new THREE.PointLight('#ffdcae', 0, 55, 1.6); group.add(s); return s; });
  // --- Suojaverkot ---
  const net = canvasTex(64, 64, (c, w) => { c.clearRect(0, 0, w, w); c.strokeStyle = '#c80d15'; c.lineWidth = 5; for (let i = 0; i <= 64; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 64); c.moveTo(0, i); c.lineTo(64, i); c.stroke(); } }, { repeat: true }); const nm = std({ map: net, side: THREE.DoubleSide, alphaTest: .35, roughness: .9 }, { key: 'net', fEmis: nightE + shade }), NG = new Geo(), sticks = [];
  for (const [a, b, s] of W.features.filter(f => f.type === 'kicker' && !f.cable && !C.forest).map(f => [f.d0 - 8, f.lip + f.T + 30, f.x - W.cx(f.lip) < 4 ? -1 : 1])) { let k = 0; const p = [], w = [], n = []; for (let d = a; d <= b; d += 2.5) { const x = W.wx(s * (W.HALF + 1), d), y = W.height(x, d); p.push(V(x, y + .62 - .05 * (k++ % 2), -d)); w.push(V(0, .52, 0)); n.push(V(-s, 0, 0)); if (k % 2) sticks.push(cyl(.02, .02, 1.7, x, y + .6, -d, 6)); } const b0 = NG.u.length; NG.strip(p, w, n); for (let i = b0; i < NG.u.length; i += 2) { const v = NG.u[i + 1]; NG.u[i + 1] = NG.u[i] * 3; NG.u[i] = v * p.length * 7; } } mesh(NG.build(), nm); mesh(mergeGeo(sticks), steel('#a00c12', .7, 0));
  // --- Lähtöalue: kota-asema, portti, taulut ---
  const wood = std({ color: '#6b4a34', roughness: .85 }, { key: 'wood', fColor: 'float pl = fract(vWP.y * 4.5); diffuseColor.rgb *= (.75 + .5 * texture2D(uNoise, vec2((vWP.x + vWP.z) * .2, vWP.y * 3.)).r) * (.55 + .45 * smoothstep(0., .12, pl));', fEmis: nightE + shade });
  if (C.hut) { const x = -19, d = -4, y = W.height(x, d), A = [box(7, 3, 6, x, y + 1.4, -d)]; const roof = new THREE.CylinderGeometry(.01, 5.4, 3.2, 4, 1).rotateY(Math.PI / 4).translate(x, y + 4.4, -d); mesh(mergeGeo(A), wood); mesh(roof, black); mesh(new THREE.CylinderGeometry(.5, 5.6, 3.1, 4, 6).rotateY(Math.PI / 4).translate(x, y + 4.75, -d), snowCap); const win = std({ color: '#201a12', emissive: '#ffb45e', emissiveIntensity: .7, roughness: .2 }, { key: 'win' }); mesh(mergeGeo([box(.05, 1.1, 1.5, x + 3.52, y + 1.7, -d + 1.2), box(1.6, 1.1, .05, x + 1, y + 1.7, -d - 3.02)]), win, false); mesh(box(1, 2.1, .08, x - 1.6, y + 1.05, -d - 3.03), black); W.addObstacle({ x, d, y, r: 3.6, h: 4 }); mesh(cyl(.16, .16, 1.6, x + 1.6, y + 5.6, -d + 1), black); }
  const sign = (txt, w, h, bg, fg, sz) => canvasTex(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `900 ${sz}px "Archivo Black", Impact, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; txt.split('\n').forEach((l, i, a) => c.fillText(l, w / 2, h / 2 + (i - (a.length - 1) / 2) * sz * 1.05)); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * .12})`; c.beginPath(); c.arc(Math.random() * w, Math.random() * h, Math.random() * 9, 0, 7); c.fill(); } });
  // kyltti: jalat yltävät omaan maahansa ja taulu kallistuu rinteen mukaan, joten kumpikaan pää ei jää ilmaan
  const board = (t, x, d, w, h, up, ry = 0, raw = false) => {
    if (!raw) x = W.wx(x, d); const c = Math.cos(ry), q = Math.sin(ry), at = u => W.height(x + u * c, d + u * q), y0 = at(-w / 2), y1 = at(w / 2), k = clamp((y1 - y0) / w, -.16, .16), g = new THREE.Group(); let y = -1e9; for (let i = 0; i <= 8; i++) { const u = (i / 8 - .5) * w; y = Math.max(y, at(u) - u * k); }
    const m = new THREE.Mesh(mergeGeo([new THREE.PlaneGeometry(w, h).translate(0, 0, .02), new THREE.PlaneGeometry(w, h).rotateY(Math.PI)]), std({ map: t, roughness: .8 }, { key: 'sgn', fEmis: nightE + shade })), a = Math.atan(k); m.position.y = up + h / 2; m.rotation.z = a; m.castShadow = true; g.add(m);
    for (const s of [-1, 1]) { const u = s * w / 2 * Math.cos(a), gy = (s < 0 ? y0 : y1) - y, top = up + h + s * w / 2 * Math.sin(a) + .1, p = new THREE.Mesh(cyl(.05, .05, top - gy + 1.1, u, (top + gy - 1.1) / 2, -.04), black); p.castShadow = true; g.add(p); W.addObstacle({ x: x + u * c, d: d + u * q, y: y + gy, r: .08, h: top - gy }); }
    g.position.set(x, y, -d); g.rotation.y = ry; group.add(g); };
  const park = makePark({ mesh, inst, steel, black, upd, nightE, shade, q, mergeGeo, box, cyl, logo, snowCap, board, sign });
  // Loojis-taulut rinteen varrella, lähdössä ja maalissa
  const lsign = k => { const t = logo[k], im = t.image, w = im.width + 120, h = im.height + 110; return canvasTex(w, h, c => { c.fillStyle = RED; c.fillRect(0, 0, w, h); c.drawImage(im, 60, 55); }); }, LA = lsign('a'), LB = lsign('b');
  board(sign(W.MAP.name.toUpperCase().replace(' ', '\n'), 768, 330, '#c80d15', '#ffffff', Math.min(118, 1120 / Math.max(...W.MAP.name.split(' ').map(s => s.length)))), -13, 33, 6.4, 2.75, 1, .25); board(LA, 13, 33, 6, 1.8, 1.2, -.25); board(LB, 0, W.LEN - 26, 7, 3.2, 7.2);
  if (!C.forest) for (let d = 150, i = 0; d < W.LEN - 60; d += 155, i++) { const e = i % 2 ? 1 : -1; board(i % 2 ? LA : LB, e * (W.HALF - 1.5), d, 5, i % 2 ? 1.5 : 2.3, .7, e * -.55); }
  { const f = W.features.find(f => f.cable), mono = W.LIFTS[W.MAP.id] === 'ilmarata'; for (const a of [100, 58]) if (f.d0 - a > 20) board(sign((mono ? 'ILMARATA' : 'VAIJERI') + ' →', 768, 160, '#17181a', '#ffc814', 118), W.HALF - 3, f.d0 - a, 5, 1.1, 1.1, -.3); }
  if (W.MAP.id === 'kaira') board(sign('LOOJIS XL', 768, 160, '#17181a', '#ffffff', 120), -23, W.MAP.D(687), 5, 1.1, 1, .3);
  board(sign('MAALI', 1024, 150, '#c80d15', '#ffffff', 120), 0, W.LEN - 26, 18, 2.2, 5);
  { const y = d => W.height(18, d); const L = []; for (const d of [6, 9.5]) { L.push(box(1.9, .07, .75, 19, y(d) + .75, -d), box(1.9, .06, .28, 19, y(d) + .45, -d - .7), box(1.9, .06, .28, 19, y(d) + .45, -d + .7), box(.08, .75, 1.3, 18.3, y(d) + .36, -d), box(.08, .75, 1.3, 19.7, y(d) + .36, -d)); W.addObstacle({ x: 19, d, y: y(d), r: 1, h: 1 }); } mesh(mergeGeo(L), wood); }
  makeScenery({ C, group, mesh, inst, scatter, steel, black, wood, snowCap, upd, nightE, shade, q, mergeGeo, box, cyl, rockGeo, birch, sign, board, logo, busy, marks: MK, sites: ST, AS: park.AS });
  makeLandmarks({ C, group, mesh, inst, steel, black, snowCap, rockM, wood, upd, nightE, shade, q, mergeGeo, box, cyl, rockGeo, scatter, sign, board, logo, marks: MK, RED });
  // Puu tai kivi pois paikaltaan: palauttaa sen osat lentoon lähetettäviksi
  const fell = o => {
    const near = (x, d) => Math.abs(x - o.x) < .05 && Math.abs(d - o.d) < .05, t = trees.find(t => !t.cut && near(t.x, t.d));
    if (t) { t.cut = true; cutT.push(() => { t.cut = false; }); lastT.x = 1e9; const k = kinds[t.k]; return { tree: true, h: k.H * t.s, s: t.s, parts: [[k.g, k.mat], [k.tg, k.trunk]] }; }
    for (const [m, all] of cull) { const i = all.findIndex(a => near(a[0], a[1])); if (i < 0) continue; const [a] = all.splice(i, 1); cutT.push(() => all.push(a)); cullD = 1e9; return { tree: m.material !== rockM, h: a[2] * 2, s: a[2], parts: [[m.geometry, m.material]] }; }
    return null;
  };
  const regrow = () => { for (const f of cutT) f(); cutT.length = 0; lastT.x = cullD = 1e9; };
  return { group, fell, regrow, dispose() { scene.remove(group); rts.forEach(t => t.dispose()); kinds.forEach(k => k.tex.dispose()); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material) { o.material.map?.dispose(); o.material.emissiveMap?.dispose(); o.material.dispose(); } }); }, update(t, dt, p) { for (const f of upd) f(t, dt, p); const n = U.uNight.value; lampM.emissiveIntensity = n ? 9 : .15; glow.visible = n > 0; const near = W.lamps.map(l => [Math.abs(l.d + p.z), l]).sort((a, b) => a[0] - b[0]); spots.forEach((s, i) => { const l = near[i][1]; s.position.set(l.x - l.side * 4, l.y + 9.6, -l.d); s.intensity = n * 420; }); } };
}
