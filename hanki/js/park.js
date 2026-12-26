// Reilit, boksit, vaijerit ja hissit. Paneelit, putket ja kyltit seuraavat reilin oikeaa muotoa.
import * as THREE from 'three';
import * as W from './world.js';
import { std, U } from './shared.js';
import { clamp, lerp } from './util.js';
import { makeLift } from './lift.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
export const RED = '#c80d15';
class Buf { constructor() { this.p = []; this.n = []; this.u = []; this.i = []; }
  v(q, n, u, v) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); return this.p.length / 3 - 1; }
  grid(rows) { for (let r = 1; r < rows.length; r++) for (let k = 1; k < rows[r].length; k++) { const a = rows[r - 1][k - 1], b = rows[r - 1][k], c = rows[r][k - 1], d = rows[r][k]; this.i.push(a, c, b, b, c, d); } }
  get empty() { return !this.i.length; }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; } }

export function makePark({ mesh, inst, steel, black, upd, nightE, shade, q, mergeGeo, box, cyl, logo, snowCap, board, sign }) {
  const uvp = { vHead: 'varying vec2 vPu;', vPos: 'vPu = uv;' };
  // maalattu vaneri: saumat, naarmut ja lumipöly alareunassa
  const panel = (c, key) => std({ color: c, roughness: .55, side: THREE.DoubleSide }, { ...uvp, key: 'panel', fHead: 'varying vec2 vPu;', fColor: `{ vec4 a = texture2D(uNoise, vPu * vec2(.35, .9)), b = texture2D(uNoise, vPu * vec2(.12, 3.1) + .3); float sm = smoothstep(.022, .006, abs(fract(vPu.x / 2.44) - .5) * 2.44); float sc = smoothstep(.6, .72, b.r) * smoothstep(.45, .6, a.r);
    diffuseColor.rgb *= .8 + .34 * a.r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .3, .2), sc * .55); vec2 bolt = abs(vec2(fract(vPu.x / 2.44 + .5) * 2.44 - 1.22, 0.)); diffuseColor.rgb *= 1. - .75 * sm;
    float pd = smoothstep(.34, .02, vPu.y + (a.r - .5) * .5 + (b.r - .5) * .12); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), pd * .92); }`, fRough: 'roughnessFactor = .5 + .3 * texture2D(uNoise, vPu * .8).r;', fEmis: nightE + shade });
  const paint = c => std({ color: c, roughness: .34, metalness: .35 }, { key: 'paint', fColor: '{ float w = texture2D(uNoise, vec2(vWP.x * 1.7 + vWP.y * 2., vWP.z * .35)).r, w2 = texture2D(uNoise, vWP.xz * vec2(7., 1.1)).r; float sc = smoothstep(.55, .66, w * .6 + w2 * .45) * smoothstep(.1, .8, normalize(vWN).y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55, .57, .6), sc * .8); }', fEmis: nightE + shade });
  const redP = panel(RED), wht = panel('#e9e6e0'), COL = [paint(RED), paint('#d9dbdd'), paint(RED), paint('#8b9198'), paint('#8f0a10')], galv = steel('#9aa1a8', .38, .75);
  const top = std({ color: '#eceae5', roughness: .22, side: THREE.DoubleSide }, { ...uvp, key: 'boxtop2', fHead: 'varying vec2 vPu;', fColor: 'float sc = texture2D(uNoise, vec2(vPu.y * 3., vPu.x * .16)).r, s2 = texture2D(uNoise, vec2(vPu.y * 11., vPu.x * .5)).r; diffuseColor.rgb *= .62 + .5 * smoothstep(.3, .62, sc * .7 + s2 * .35); diffuseColor.rgb *= 1. - .6 * smoothstep(.02, .005, abs(fract(vPu.x / 2.44) - .5) * 2.44);', fEmis: nightE + shade });
  const logoM = std({ map: logo.a, transparent: true, alphaTest: .35, color: '#f3f1ec', roughness: .5, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }, { key: 'decal', fColor: '{ float w = texture2D(uNoise, vWP.zy * vec2(.5, 1.7) + vWP.x).r; diffuseColor.a *= smoothstep(.22, .34, w); }', fEmis: nightE + shade });

  const at = (r, s) => { const p = W.railAt(r, clamp(s, 0, r.len), {}), l = Math.hypot(p.tx, p.tz) || 1; p.sx = -p.tz / l; p.sz = p.tx / l; p.g = W.height(p.x, -p.z); return p; };
  const G = { panel: [new Buf(), new Buf()], top: new Buf(), logo: new Buf(), tube: COL.map(() => []), leg: [], galv: [], crate: new Buf() };
  const path = r => { const n = Math.max(2, Math.ceil(r.len / .9)), a = []; for (let i = 0; i <= n; i++) a.push([r.len * i / n, at(r, r.len * i / n)]); return a; };
  // kylki: seinämä reilin alta lumeen
  function wall(B, pts, off, drop, side, y1 = () => 0) { const rows = pts.map(([s, p]) => { const x = p.x + p.sx * off * side, z = p.z + p.sz * off * side, g = W.height(x, -z), N = V(p.sx * side, 0, p.sz * side), t = p.y - drop, b = Math.min(g - .25, t - .05); return [B.v(V(x, t, z), N, s, t - g), B.v(V(x, b, z), N, s, b - g)]; }); B.grid(rows); }
  function decal(r, s0, w, h, off, side, yc) { const n = 6, rows = []; for (let i = 0; i <= n; i++) { const u = i / n, p = at(r, s0 + (u - .5) * w), N = V(p.sx * side, 0, p.sz * side), x = p.x + p.sx * off * side, z = p.z + p.sz * off * side, y = yc(p); const uu = side > 0 ? u : 1 - u; rows.push([G.logo.v(V(x, y + h / 2, z), N, uu, 1), G.logo.v(V(x, y - h / 2, z), N, uu, 0)]); } G.logo.grid(rows); }
  function tube(r, rad, off, dy, list) { const c = path(r).map(([, p]) => V(p.x + p.sx * off, p.y + dy, p.z + p.sz * off)); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c, false, 'centripetal'), Math.ceil(r.len / .5), rad, rad > .1 ? 14 : 9); list.push(g, new THREE.SphereGeometry(rad, 12, 8).translate(c[0].x, c[0].y, c[0].z), new THREE.SphereGeometry(rad, 12, 8).translate(c.at(-1).x, c.at(-1).y, c.at(-1).z)); }
  const AS = logo.a.image.width / logo.a.image.height, chairs = [];
  W.rails.forEach((r, k) => {
    const pts = path(r), clear = (s, off = 0) => { const p = at(r, s); return p.y - p.g; };
    if (r.cable) {
      tube(r, .05, 0, -.05, G.galv); for (const s of [.4, r.len * .5, r.len - .4]) { const p = at(r, s), h = p.y - p.g + .5; for (const e of [-1, 1]) { const L = Math.hypot(h, 1.3), g = cyl(.09, .13, L, 0, 0, 0, 10).rotateZ(e * -Math.atan2(1.3, h)).translate(e * .7, h / 2 - .55, 0).rotateY(Math.atan2(-p.tx, -p.tz)).translate(p.x, p.g, p.z); G.leg.push(g); } G.tube[0].push(box(.5, .16, .7, 0, 0, 0).rotateY(Math.atan2(-p.tx, -p.tz)).translate(p.x, p.y - .2, p.z)); }
      for (let s = 7; s < r.len - 6; s += 9.5) if (clear(s) > 2.35 && Math.abs(s - r.len / 2) > 3) { const p = at(r, s); chairs.push([p.x, p.y - .06, p.z, Math.atan2(-p.tx, -p.tz)]); } return; }
    if (r.kind === 'tube') {
      const rad = r.half + .012; tube(r, rad, 0, -rad, G.tube[r.col]);
      const lo = r.kick ? 0 : pts.reduce((m, [, p]) => Math.max(m, p.y - p.g), 0), panelled = !r.kick && k % 5 < 3 && lo < 2.6;
      if (panelled) { for (const e of [-1, 1]) wall(G.panel[k % 5 === 1 ? 1 : 0], pts, .045, rad * 1.6, e); if (k % 5 !== 1) for (let s = 4.5; s < r.len - 3; s += 9) { const h = Math.min(.62, clear(s) * .52); if (h > .26) for (const e of [-1, 1]) decal(r, s, h * AS, h, .062, e, p => lerp(p.g, p.y - rad * 2, .56)); } }
      else { const n = Math.max(2, Math.round(r.len / 4.2)); for (let i = 0; i <= n; i++) { const p = at(r, clamp(i / n, .03, .97) * r.len), h = p.y - rad - p.g + .3, a = Math.atan2(-p.tx, -p.tz); G.leg.push(cyl(.05, .05, h, p.x, p.g - .3 + h / 2, p.z, 9), box(.75, .035, .16, 0, .012, 0).rotateY(a).translate(p.x, p.g, p.z)); if (h > 1.7) G.leg.push(cyl(.028, .028, 1.1, 0, 0, 0, 6).rotateZ(.7).translate(.33, h - .75, 0).rotateY(a).translate(p.x, p.g, p.z)); }
        if (r.kick) for (let i = 0; i <= 5; i++) { const p = at(r, r.len * i / 5), f = new THREE.CylinderGeometry(rad * 1.45, rad * 1.45, .09, 18).rotateX(Math.PI / 2).applyMatrix4(new THREE.Matrix4().lookAt(V(0, 0, 0), V(p.tx, p.ty, p.tz), UP).setPosition(p.x, p.y - rad, p.z)); f.translate(0, -rad * .47, 0); G.tube[1].push(f); } }
    } else {
      const w = r.half, rows = pts.map(([s, p]) => { const n = V(-p.tx * p.ty, 1 - p.ty * p.ty, -p.tz * p.ty).normalize(); return [-1, 0, 1].map(e => G.top.v(V(p.x + p.sx * w * e, p.y + .004, p.z + p.sz * w * e), n, s, e * w)); }); G.top.grid(rows);
      const B = r.crate ? G.crate : G.panel[k % 4 === 3 ? 1 : 0]; for (const e of [-1, 1]) { wall(B, pts, w, .03, e); tube(r, .035, w * e, -.025, G.galv); }
      for (const [s, d] of [[0, 1], [r.len, -1]]) { const p = at(r, s), N = V(-p.tx * d, 0, -p.tz * d), g = p.g - .3; const a = B.v(V(p.x - p.sx * w, p.y - .02, p.z - p.sz * w), N, 0, p.y - p.g), b = B.v(V(p.x + p.sx * w, p.y - .02, p.z + p.sz * w), N, w * 2, p.y - p.g), c = B.v(V(p.x - p.sx * w, g, p.z - p.sz * w), N, 0, -.3), e = B.v(V(p.x + p.sx * w, g, p.z + p.sz * w), N, w * 2, -.3); B.i.push(a, c, b, b, c, e); }
      if (r.crate || k % 4 !== 3) for (let s = r.crate ? 6.1 : 4; s < r.len - 3; s += r.crate ? 12.2 : 7.5) { const h = Math.min(r.crate ? 1.5 : .7, clear(s) * .55); if (h > .24) for (const e of [-1, 1]) decal(r, s, h * AS, h, w + (r.crate ? .06 : .02), e, p => lerp(p.g, p.y, .54)); }
    }
  });
  const put = (b, m, c = true) => { if (!b.empty) mesh(b.build(), m, c); }; put(G.panel[0], redP); put(G.panel[1], wht); put(G.top, top); put(G.logo, logoM, false);
  put(G.crate, std({ color: RED, roughness: .5, metalness: .25, side: THREE.DoubleSide }, { ...uvp, key: 'crate2', fHead: 'varying vec2 vPu;', fColor: '{ float e = fract(vPu.x / 12.2), dr = step(e, .012) + step(.988, e); vec4 a = texture2D(uNoise, vPu * vec2(.15, .4)); diffuseColor.rgb *= .75 + .4 * a.r; float ru = smoothstep(.6, .75, texture2D(uNoise, vPu * vec2(.9, .22)).r + .1 * a.r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.22, .09, .045), ru * .7); diffuseColor.rgb *= 1. - .7 * clamp(dr, 0., 1.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), smoothstep(.4, .05, vPu.y + (a.r - .5) * .6) * .9); }', fNormal: '{ float ph = vPu.x * 22.4; vec3 dx = dFdx(vWP), dy = dFdy(vWP); float ux = dFdx(vPu.x), uy = dFdy(vPu.x); vec3 T = normalize(dx * uy * 0. + dx * ux + dy * uy); float fw = 1. - smoothstep(.6, 2.2, fwidth(ph)); normal = normalize(normal + (viewMatrix * vec4(T, 0.)).xyz * clamp(cos(ph) * 2.2, -.8, .8) * fw); }', fEmis: nightE + shade }));
  G.tube.forEach((l, i) => l.length && mesh(mergeGeo(l), COL[i])); if (G.leg.length) mesh(mergeGeo(G.leg), black); if (G.galv.length) mesh(mergeGeo(G.galv), galv);

  // --- Hissit: linja kahden pisteen välillä, pylväät, vaijerit ja liikkuvat tuolit ---
  const chairG = mergeGeo([cyl(.035, .035, 1.3, 0, -.65, 0, 7), cyl(.03, .03, 1.15, -.0, -1.75, .28, 7).rotateX(.0), box(.06, .06, .34, 0, -1.25, .13), box(2.2, .05, .5, 0, -2.75, 0), box(2.2, .05, .05, 0, -2.2, .3), cyl(.022, .022, .62, -1.08, -2.5, .26, 6), cyl(.022, .022, .62, 1.08, -2.5, .26, 6), box(.05, .05, .95, -1.08, -2.42, -.1), box(.05, .05, .95, 1.08, -2.42, -.1), box(2.16, .045, .045, 0, -2.38, -.55), box(1.6, .04, .22, 0, -3.18, -.5), cyl(.018, .018, .8, -.5, -2.8, -.53, 6), cyl(.018, .018, .8, .5, -2.8, -.53, 6), box(.3, .16, .42, 0, .02, 0)]);
  const padG = mergeGeo([box(2.08, .1, .48, 0, -2.69, 0), box(2.08, .52, .08, 0, -2.4, .27, 0, .12)]), padM = std({ color: RED, roughness: .7 }, { key: 'st', fEmis: nightE + shade }), dummy = new THREE.Object3D();
  if (chairs.length) { const a = inst(chairG, black, chairs.length), b = inst(padG, padM, chairs.length); chairs.forEach(([x, y, z, ry], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.setScalar(.72); dummy.updateMatrix(); a.setMatrixAt(i, dummy.matrix); b.setMatrixAt(i, dummy.matrix); }); }
  const tw = [], arm = [], sheave = [], ropes = [], signs = [];
  function lift(A, B, n, H, chairsN, speed, o = {}) { // A, B = [x, d]
    const ar = o.arm || 1, dx = B[0] - A[0], dd = B[1] - A[1], L = Math.hypot(dx, dd), ux = dx / L, uz = -dd / L, sx = -uz, sz = ux, ry = Math.atan2(-ux, -uz), T = [...Array(n + 1)].map((_, i) => { const x = A[0] + dx * i / n, d = A[1] + dd * i / n, y = W.height(x, d); return { x, d, y, s: L * i / n }; });
    for (const t of T) { const top = t.y + H; tw.push(cyl(.27, .42, H + .8, t.x, t.y + H / 2 - .4, -t.d, 18), cyl(.62, .7, .5, t.x, t.y + .15, -t.d, 18)); arm.push(box(6.6 * ar, .3, .36, 0, 0, 0).rotateY(ry).translate(t.x, top, -t.d), box(.14, 1.1, .14, 0, .6, 0).translate(t.x, top, -t.d)); for (const e of [-1, 1]) { const ox = sx * 2.9 * ar * e, oz = sz * 2.9 * ar * e; arm.push(box(.12, .22, 3, 0, .32, 0).rotateY(ry).translate(t.x + ox, top, -t.d + oz)); for (let i = 0; i < 6; i++) sheave.push(new THREE.CylinderGeometry(.19, .19, .09, 14).rotateZ(Math.PI / 2).translate(0, .42, (i - 2.5) * .46).rotateY(ry).translate(t.x + ox, top, -t.d + oz)); } W.addObstacle({ x: t.x, d: t.d, y: t.y, r: .5, h: H }); signs.push([t.x, t.y + 3.4, -t.d]); }
    const rope = s => { const i = clamp(Math.floor(s / L * n), 0, n - 1), u = s / L * n - i; return lerp(T[i].y, T[i + 1].y, u) + H + .64 - Math.min(2.6, L / n * .028) * 4 * u * (1 - u); };
    for (const e of [-1, 1]) { const c = [], m = Math.ceil(L / 6); for (let i = 0; i <= m; i++) { const s = L * i / m; c.push(V(A[0] + ux * s + sx * 2.9 * ar * e, rope(s), -A[1] + uz * s + sz * 2.9 * ar * e)); } ropes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), m * 2, .032, 5)); }
    const ch = (o.geo || [[chairG, black], [padG, padM]]).map(([g, m]) => inst(g, m, chairsN, !m.transparent)), off = o.off || (() => 0);
    if (ch.length) upd.push(t => { const S = o.slots?.(chairsN / 2, L); for (let i = 0; i < chairsN; i++) { const upw = i < chairsN / 2, s0 = S && upw ? S[i] : ((i % (chairsN / 2)) / (chairsN / 2) * L + t * speed + off()) % L, s = upw ? L - s0 : s0, e = upw ? -1 : 1; dummy.position.set(A[0] + ux * s + sx * 2.9 * ar * e, rope(s) - .1, -A[1] + uz * s + sz * 2.9 * ar * e); dummy.rotation.set(i ? Math.sin(t * 1.1 + i * 2.4) * .04 : 0, ry + (upw ? Math.PI : 0), 0); dummy.scale.setScalar(1); dummy.updateMatrix(); for (const c of ch) c.setMatrixAt(i, dummy.matrix); } for (const c of ch) c.instanceMatrix.needsUpdate = true; });
    return { L, rope };
  }
  const C = W.MAP.look; makeLift({ mesh, inst, steel, black, snowCap, upd, nightE, shade, mergeGeo, box, cyl, line: lift, chairG, padG, padM, board, sign, logo });
  for (const [d0, s] of C.cross || []) { const d = W.MAP.D(d0), c = W.cx(d), e = s * (W.HALF + 9); lift([c - e, d - 26], [c + e, d + 26], 1, 16, 8, 2.2); lift([c + e, d + 26], [c + e + s * 86, d + 75], 1, 16, 10, 2.2); lift([c - e - s * 86, d - 75], [c - e, d - 26], 1, 16, 10, 2.2); }
  if (tw.length) { mesh(mergeGeo(tw), steel('#7d868d', .5, .55)); mesh(mergeGeo(arm), black); mesh(mergeGeo(sheave), std({ color: RED, roughness: .5 }, { key: 'st', fEmis: nightE + shade })); mesh(mergeGeo(ropes), black, true); }
  return { redP, wht, logoM, AS, panel, paint };
}
