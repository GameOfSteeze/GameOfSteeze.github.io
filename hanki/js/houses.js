// Rakennukset: julkisivut, joissa on syvyys, ja ikkunat, joiden takana on oikea huone.
import * as THREE from 'three';
import * as W from './world.js';
import { std, U } from './shared.js';
import { rng, clamp, lerp } from './util.js';
import { RED } from './park.js';

// Tuhansina kappaleina piirrettävät osat pidetään kevyinä
const flat = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const BUMP = `
vec3 bumpN(vec3 n, float h, float s){ vec3 dx = dFdx(vWP), dy = dFdy(vWP), a = cross(dy, n), b = cross(n, dx); float det = dot(dx, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b) * s; return normalize(abs(det) * n - g); }
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`;
const uvp = { vHead: 'varying vec2 vM;', vPos: 'vM = uv;' };
// Julkisivut: uv on metreinä, joten tiilet ja laatat ovat aina oikean kokoisia
const FAC = {
  brick: `vec2 b = vM / vec2(.27, .09); b.x += step(.5, fract(b.y * .5)) * .5; vec2 f = fract(b), id = floor(b); vec2 fw = fwidth(b); float det = 1. - smoothstep(.25, .9, max(fw.x, fw.y)); float m = min(smoothstep(.0, .05, f.x) * smoothstep(1., .95, f.x), smoothstep(.0, .13, f.y) * smoothstep(1., .87, f.y)); m = mix(.86, m, det); vec3 c = diffuseColor.rgb * (.72 + .5 * mix(.5, h1(id), det)); c = mix(vec3(.42, .4, .38), c, m); hg = m * .012 * det;`,
  panel: `vec2 b = vM / vec2(3., 2.9), f = fract(b), id = floor(b); vec2 e = min(f, 1. - f) * vec2(3., 2.9); float j = smoothstep(.012, .03, min(e.x, e.y)); vec3 c = diffuseColor.rgb * (.86 + .22 * h1(id)); c *= mix(.45, 1., j); c *= .9 + .2 * texture2D(uNoise, vM * 2.3).a; hg = j * .012;`,
  plaster: `vec3 c = diffuseColor.rgb * (.93 + .14 * texture2D(uNoise, vM * 1.1).a); hg = texture2D(uNoise, vM * 1.7).r * .006; float cr = abs(texture2D(uNoise, vM * .13).r - .5); c *= 1. - .35 * smoothstep(.006, .0, cr) * step(.55, texture2D(uNoise, vM * .031).r);`,
  timber: `float y = vM.y / .21, id = floor(y), f = fract(y); float r = sqrt(max(0., 1. - pow(f * 2. - 1., 2.))); vec4 g = texture2D(uNoise, vec2(vM.x * .16 + id * .37, vM.y * 2.6)); vec3 c = diffuseColor.rgb * (.62 + .55 * h1(vec2(id, 3.))) * (.7 + .6 * g.r); c *= mix(.25, 1., smoothstep(0., .5, r)); hg = r * .05 + g.r * .01;`,
  plank: `float x = vM.x / .16, id = floor(x), f = fract(x); float gp = smoothstep(0., .08, f) * smoothstep(1., .92, f); vec4 g = texture2D(uNoise, vec2(vM.x * 3., vM.y * .14 + id * .31)); vec3 c = diffuseColor.rgb * (.78 + .3 * h1(vec2(id, 7.))) * (.76 + .48 * g.r); c = mix(vec3(.34, .31, .28), c, smoothstep(.2, .32, g.r + .1)); c *= mix(.3, 1., gp); hg = gp * .02 + g.r * .006;`,
  stone: `vec2 b = vM / vec2(.62, .36); b += (texture2D(uNoise, vM * .33).gb - .5) * .7; b.x += step(.5, fract(b.y * .5)) * .5; vec2 f = fract(b), id = floor(b), e = min(f, 1. - f); float j = smoothstep(.03, .14, min(e.x, e.y)); vec3 c = diffuseColor.rgb * (.6 + .7 * h1(id)) * (.75 + .5 * texture2D(uNoise, vM * 1.9).r); c = mix(vec3(.3, .29, .28), c, j); hg = j * .05 + texture2D(uNoise, vM * 1.2).r * .02;`,
};
export function makeHouses({ mesh, inst, steel, black, snowCap, upd, nightE, shade, q, mergeGeo, box, cyl, logo, group }) {
  const R = rng(4242), mats = {}, buckets = new Map(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const wallM = (kind, color) => mats[kind + color] ||= std({ color, roughness: .88 }, { ...uvp, key: 'wall-' + kind, fHead: 'varying vec2 vM; float hg;' + BUMP, fColor: `{ hg = 0.; ${FAC[kind]}
      float gr = smoothstep(2.6, 0., vM.y) , dr = texture2D(uNoise, vec2(vM.x * .9, vM.y * .045)).r; c *= 1. - .34 * gr; c *= .8 + .36 * dr; c = mix(c, vec3(.86, .89, .94), smoothstep(.62, .1, vM.y + (texture2D(uNoise, vM * .6).r - .5) * .9) * .9); diffuseColor.rgb = c; }`,
    fNormal: 'normal = normalize((viewMatrix * vec4(bumpN(normalize(vWN), hg, 1.), 0.)).xyz);', fEmis: nightE + shade });
  const add = (m, g) => { (buckets.get(m) || buckets.set(m, []).get(m)).push(g); };
  // laatikko, jonka uv on metreinä maasta mitattuna
  function wallBox(w, h, l) { const g = new THREE.BoxGeometry(w, h, l), uv = g.attributes.uv, p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < uv.count; i++) uv.setXY(i, Math.abs(n.getX(i)) > .5 ? p.getZ(i) + 50 : p.getX(i) + 90, p.getY(i) + h / 2); return g; }
  // Ikkunat: karmi on oikeaa geometriaa, lasin takana säde osuu huoneen seiniin
  const wins = [], bal = [], shut = [];
  const frame = mergeGeo([flat(1, .07, .16, 0, .5, 0), flat(1.1, .06, .3, 0, -.52, .06), flat(.055, 1, .16, -.5, 0, 0), flat(.055, 1, .16, .5, 0, 0), flat(.04, 1, .1, .08, 0, -.02), flat(.42, .035, .08, .29, .2, -.02)]);
  const glassM = std({ color: '#0b1014', roughness: .07, metalness: .0, envMapIntensity: 1.5 }, { key: 'room', vHead: 'varying vec2 vQ; varying vec3 vT, vNn, vH; varying vec2 vSz;', vPos: `vQ = uv - .5;
      #ifdef USE_INSTANCING
        vT = normalize(instanceMatrix[0].xyz); vNn = normalize(instanceMatrix[2].xyz); vSz = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz)); vec3 o = instanceMatrix[3].xyz; vH = fract(sin(vec3(dot(o, vec3(12.98, 78.2, 37.7)), dot(o, vec3(39.3, 11.1, 83.1)), dot(o, vec3(73.1, 52.2, 9.1)))) * 4375.85);
      #endif`, fHead: 'varying vec2 vQ; varying vec3 vT, vNn, vH; varying vec2 vSz;',
    fEmis: `{ vec3 v = normalize(vWP - cameraPosition); vec3 rd = vec3(dot(v, vT), v.y, max(-dot(v, vNn), .02)); vec3 ro = vec3(vQ * vSz + vec2(0., .1), 0.); vec3 bx = vec3(1.9, 1.35, 3.6);
      vec3 t3 = vec3((sign(rd.x) * bx.x - ro.x) / (abs(rd.x) < .001 ? .001 : rd.x), (sign(rd.y) * bx.y - ro.y) / (abs(rd.y) < .001 ? .001 : rd.y), bx.z / rd.z); float t = min(t3.x, min(t3.y, t3.z)); vec3 p = ro + rd * t;
      vec3 wall = mix(vec3(.75, .68, .58), mix(vec3(.52, .6, .62), vec3(.72, .5, .4), step(.5, vH.y)), step(.55, vH.x)); vec3 c = wall; if (t == t3.y) c = rd.y < 0. ? vec3(.38, .24, .14) : vec3(.86);
      if (t == t3.z) { vec2 pic = abs(p.xy - vec2(vH.x * 1.6 - .8, .3)); c = mix(c, vec3(vH.z, .3 + vH.y * .4, .35), step(pic.x, .42) * step(pic.y, .3)); c = mix(c, vec3(.2, .15, .12), step(p.y, -.5) * step(abs(p.x + .4 - vH.y), .8)); }
      float tm = 1.9 / rd.z; vec3 pm = ro + rd * tm; if (tm < t) { float so = step(pm.y, -.62) * step(abs(pm.x - vH.z + .5), .75) + step(length((pm.xy - vec2(.9 - vH.x * 1.8, -.55)) * vec2(1.6, .62)), .34) * step(.7, vH.z); c = mix(c, vec3(.13, .1, .1) + vH * .12, clamp(so, 0., 1.)); }
      vec3 L = vec3(0., 1.05, 1.7) - p; float li = 1.4 / (.7 + dot(L, L)) + .16; float lamp = smoothstep(.2, .1, length((ro + rd * ((1.7) / rd.z)).xy - vec2(vH.x - .5, .82))) * step(1.7 / rd.z, t);
      float on = step(1. - mix(.12, .52, uNight), vH.y * .55 + vH.z * .45 + .06); vec3 tint = mix(vec3(1., .72, .42), mix(vec3(1., .9, .76), vec3(.55, .7, 1.), step(.86, vH.x)), step(.6, vH.x)); vec3 inl = c * li * tint * on + tint * lamp * on * 2.5; vec3 day = c * vec3(.5, .56, .64) * (.24 * exp(-p.z * .45)) * (1. - uNight);
      float cu = vH.z > .35 ? smoothstep(.012, -.012, .5 - abs(vQ.x) - (.06 + vH.x * .24)) : 0.; float fold = .75 + .25 * sin(vQ.x * vSz.x * 48.); vec3 cc = mix(vec3(.8, .77, .7), vec3(.55, .32, .28), step(.75, vH.y)) * fold; vec3 cl = cc * (tint * on * .42 + vec3(.22, .24, .27) * (1. - uNight));
      if (vH.x > .88) { float bl = step(vH.y * 1. - .5, vQ.y); cu = max(cu, bl); cl = mix(cl, vec3(.8) * (.6 + .4 * step(.5, fract(vQ.y * 22.))) * (tint * on * .4 + .2 * (1. - uNight)), bl); }
      vec3 res = mix(inl + day, cl, cu); totalEmissiveRadiance += res * mix(.6, .95, uNight); }` });
  function win(x, y, z, ry, w, h, depth = .06) { wins.push([x, y, z, ry, w, h]); }
  const D = new THREE.Object3D();
  function flush() {
    const fm = std({ color: '#d9d6cd', roughness: .6 }, { key: 'st', fEmis: nightE + shade }), n = wins.length; if (n) { const a = inst(frame, fm, n, false), g = inst(new THREE.PlaneGeometry(1, 1), glassM, n, false), sn = inst(flat(1.08, .09, .22, 0, -.455, .09), snowCap, n, false); wins.forEach(([x, y, z, ry, w, h], i) => { D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.set(w, h, 1); D.updateMatrix(); a.setMatrixAt(i, D.matrix); sn.setMatrixAt(i, D.matrix); D.position.set(x - Math.sin(ry) * .02, y, z - Math.cos(ry) * .02); D.updateMatrix(); g.setMatrixAt(i, D.matrix); }); }
    if (bal.length) { const slab = inst(mergeGeo([flat(1, .16, 1.35, 0, 0, .67), flat(.04, 1.05, 1.35, -.48, .55, .67), flat(.04, 1.05, 1.35, .48, .55, .67)]), steel('#8d8f90', .9, 0), bal.length, false), rail = inst(mergeGeo([flat(1, .05, .06, 0, 1.12, 1.34), flat(1, .72, .03, 0, .66, 1.34)]), steel(RED, .5, .15), bal.length, false), sn = inst(mergeGeo([flat(.94, .16, 1.24, 0, .16, .68), flat(1, .07, .1, 0, 1.17, 1.34)]), snowCap, bal.length, false); bal.forEach(([x, y, z, ry, w], i) => { D.position.set(x, y, z); D.rotation.set(0, ry, 0); D.scale.set(w, 1, 1); D.updateMatrix(); for (const o of [slab, rail, sn]) o.setMatrixAt(i, D.matrix); }); }
    for (const [m, l] of buckets) mesh(mergeGeo(l), m, true); buckets.clear();
  }
  // --- Kerrostalo kadun varteen ---
  function block(x, d, w, l, floors, kind, color, shop) {
    const FH = 2.95, h = floors * FH + (shop ? 1 : .6), y = Math.min(W.height(x - w / 2, d + l / 2), W.height(x + w / 2, d + l / 2)) - .2, z = -d, base = W.height(x, d - l / 2) - y, g = wallBox(w, h + base, l).translate(x, y + (h + base) / 2, z); add(wallM(kind, color), g);
    const top = y + h + base, y0 = y + base + (shop ? 1 : .4), s = x > W.cx(d) ? -1 : 1; add(wallM('panel', '#77797b'), wallBox(w + .5, .9, l + .5).translate(x, top + .2, z)); add(snowCap, box(w - .3, .35, l - .3, x, top + .72, z)); add(snowCap, box(.5, .16, l + .55, x + s * (w / 2 + .05), top + .72, z)); add(snowCap, box(w + .5, .16, .5, x, top + .72, z + l / 2 + .05)); add(snowCap, box(w + .5, .16, .5, x, top + .72, z - l / 2 - .05));
    for (let i = 0; i < 3; i++) if (R() < .75) { const a = 1.2 + R() * 2.6, vx = x + (R() - .5) * w * .6, vz = z + (R() - .5) * l * .7; add(wallM('panel', '#5f6467'), wallBox(a, 1.7, a * 1.2).translate(vx, top + 1.3, vz)); add(snowCap, box(a + .1, .28, a * 1.2 + .1, vx, top + 2.25, vz)); } if (R() < .5) { add(black, cyl(.04, .05, 5, x + w * .25, top + 3, z + l * .3, 6)); for (let i = 0; i < 4; i++) add(black, box(1.3 - i * .2, .03, .03, x + w * .25, top + 4.6 + i * .25, z + l * .3)); }
    // kadunpuoli ja päädyt
    const cols = Math.max(2, Math.floor(l / 3)), cw = l / cols, bc = R() < .7 ? 2 + ((R() * 2) | 0) : 99, ry = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    for (let f = -Math.floor(base / FH); f < floors; f++) { const yy = y0 + f * FH + 1.55; for (let c = 0; c < cols; c++) { const zz = z + (c + .5) * cw - l / 2, b = c % bc === 1; if (f < 0 && yy - 1.4 < W.height(x + s * w / 2, -zz)) continue; if (f === 0 && shop) continue; win(x + s * (w / 2 + .03), yy - (b ? .32 : 0), zz, ry, b ? 1.9 : 1.55, b ? 2.05 : 1.45); if (b && f > 0) bal.push([x + s * (w / 2), yy - 1.45, zz, ry, cw * .92]); }
      const ec = Math.max(1, Math.floor(w / 3.4)); for (let c = 0; c < ec; c++) for (const e of [-1, 1]) if (R() < .9) win(x + (c + .5) * w / ec - w / 2, yy, z + e * (l / 2 + .03), e > 0 ? 0 : Math.PI, 1.4, 1.45); }
    if (shop) { const m = cols, dark = steel('#17191b', .35, .5); add(dark, box(.35, 3.1, l - .6, x + s * (w / 2 + .05), y0 + 1.5, z)); for (let c = 0; c < m; c++) win(x + s * (w / 2 + .25), y0 + 1.5, z + (c + .5) * cw - l / 2, ry, cw * .86, 2.5); add(steel(RED, .7, 0), box(1.7, .1, l - 1.2, 0, 0, 0).rotateZ(s * -.28).translate(x + s * (w / 2 + 1), y0 + 3.15, z)); add(snowCap, box(1.6, .14, l - 1.3, 0, 0, 0).rotateZ(s * -.28).translate(x + s * (w / 2 + 1), y0 + 3.28, z)); }
    for (const e of [-1, 1]) { add(black, cyl(.06, .06, h, x + s * (w / 2 + .1), y + base + h / 2, z + e * (l / 2 - .3), 8)); } add(steel('#3a3d40', .7, .2), box(.12, .1, l, x + s * (w / 2 + .3), top - .25, z));
    W.addObstacle({ x, d, y, hw: w / 2 + .1, hl: l / 2 + .1, h: h + 3 }); return { top, y0, h };
  }
  // --- Harjakattoinen talo: kivijalka, hirsi- tai lautaseinä, parveke, räystäät ja jääpuikot ---
  function chalet(x, d, w, l, floors, ry, kind = 'timber', color = '#6d4a30', o = {}) {
    const FH = 2.7, h = floors * FH, y = Math.min(W.height(x, d), W.height(x - w / 2, d), W.height(x + w / 2, d), W.height(x, d + l / 2)) - .5, c = Math.cos(ry), s = Math.sin(ry), put = g => g.rotateY(ry).translate(x, y, -d), P = (lx, ly, lz) => [x + lx * c + lz * s, y + ly, -d - lx * s + lz * c];
    const bh = 1.7, rh = w * .4, WM = wallM(kind, color), trim = steel(o.trim || '#4a3322', .85, 0); add(wallM('stone', '#8b857c'), put(wallBox(w + .24, bh + .4, l + .24).translate(0, bh / 2, 0))); add(WM, put(wallBox(w, h, l).translate(0, bh + h / 2, 0)));
    { const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(0, rh); const g = new THREE.ExtrudeGeometry(sh, { depth: l, bevelEnabled: false }).translate(0, bh + h, -l / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) + 90, p.getY(i)); add(WM, put(g)); }
    const an = Math.atan2(rh, w / 2), ov = 1.05, L = Math.hypot(w / 2, rh) + ov; for (const k of [-1, 1]) { const sl = (t, len, up) => new THREE.BoxGeometry(L, t, len, 1, 1, 1).translate(k * L / 2, up, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-k * an)).translate(0, bh + h + rh, 0); add(trim, put(sl(.14, l + 1.9, .06)));
      { const g = new THREE.BoxGeometry(L - .1, .42, l + 1.7, 14, 2, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > .1) { const ex = Math.abs(p.getX(i)) / (L / 2), ez = Math.abs(p.getZ(i)) / (l / 2 + .85); p.setY(i, p.getY(i) - .26 * Math.pow(Math.max(ex, ez), 7) + .07 * Math.sin(p.getZ(i) * 1.3 + p.getX(i) + x)); } g.computeVertexNormals(); add(snowCap, put(g.translate(k * L / 2, .34, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-k * an)).translate(0, bh + h + rh, 0))); }
      const ex = k * (w / 2 + ov * Math.cos(an) * .96), ey = bh + h - ov * Math.sin(an) - .06; for (let i = 0; i < l * 2.2; i++) { const ln = .12 + Math.pow(R(), 3) * .75; add(iceM, put(new THREE.ConeGeometry(.028 + ln * .03, ln, 5).rotateX(Math.PI).translate(ex, ey - ln / 2, (R() - .5) * (l + 1.4)))); }
      for (let i = 0; i <= Math.round(l / 1.2); i++) add(trim, put(box(L * .98, .14, .1, 0, 0, 0).translate(k * L / 2, -.07, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-k * an)).translate(0, bh + h + rh, (i / Math.round(l / 1.2) - .5) * (l + 1.6)))); }
    for (let f = 0; f < floors; f++) { const yy = bh + f * FH + 1.45, n = Math.max(2, Math.floor(l / 2.5)); for (const k of [-1, 1]) for (let i = 0; i < n; i++) { const lz = ((i + .5) / n - .5) * l, p = P(k * (w / 2 + .03), yy, lz); win(...p, ry + k * Math.PI / 2, 1.05, 1.25); for (const e of [-1, 1]) add(shutM, put(box(.06, 1.3, .42, k * (w / 2 + .06), yy, lz + e * .8))); } for (const k of [-1, 1]) for (const e of [-1, 1]) win(...P(e * w * .25, yy, k * (l / 2 + .03)), ry + (k > 0 ? 0 : Math.PI), 1.15, 1.25); }
    win(...P(0, bh + h + rh * .36, l / 2 + .03), ry, .9, 1);
    if (floors > 1) { const yy = bh + FH + .1; for (const k of [-1, 1]) { add(trim, put(box(w + .4, .14, 1.5, 0, yy, k * (l / 2 + .75)))); add(snowCap, put(box(w + .2, .14, 1.2, 0, yy + .14, k * (l / 2 + .7)))); add(trim, put(box(w + .4, .1, .1, 0, yy + 1.02, k * (l / 2 + 1.45)))); add(snowCap, put(box(w + .4, .08, .14, 0, yy + 1.1, k * (l / 2 + 1.45)))); for (let i = 0; i < w * 3.2; i++) add(trim, put(box(.13, .8, .04, -w / 2 + (i + .5) / 3.2, yy + .56, k * (l / 2 + 1.45)))); } }
    if (o.corner) for (const a of [-1, 1]) for (const b of [-1, 1]) add(steel('#ddd9d0', .8, 0), put(box(.2, h, .2, a * w / 2, bh + h / 2, b * l / 2)));
    { const cx = w * .2, cz = l * .2, ty = bh + h + rh * .6; add(wallM('stone', '#8b857c'), put(wallBox(.8, 2.6, .8).translate(cx, ty + 1, cz))); add(snowCap, put(box(.9, .25, .9, cx, ty + 2.4, cz))); smoke.push(P(cx, ty + 2.7, cz)); }
    W.addObstacle({ x, d, y, hw: w / 2 + .15, hl: l / 2 + .15, ry, h: h + 6 });
  }
  const iceM = std({ color: '#cfe4f2', roughness: .08, transparent: true, opacity: .72, envMapIntensity: 1.6 }, { key: 'pl3' }), shutM = steel('#8f0a10', .75, 0), smoke = [];
  // savupiippujen savu
  const smokeUp = () => { if (!smoke.length) return; const n = Math.min(smoke.length, 26), K = 9, P = new Float32Array(n * K * 3), A = new Float32Array(n * K * 2); for (let i = 0; i < n * K; i++) { const s = smoke[(i / K) | 0]; P.set(s, i * 3); A[i * 2] = (i % K) / K; A[i * 2 + 1] = R(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('a', new THREE.BufferAttribute(A, 2));
    const m = new THREE.ShaderMaterial({ uniforms: { ...U }, transparent: true, depthWrite: false, vertexShader: 'attribute vec2 a; varying float vF; uniform float uTime; void main(){ float f = fract(a.x + uTime * .07 + a.y * .05); vF = f; vec3 p = position + vec3(f * f * 7. + sin(uTime * .4 + a.y * 9.) * f, f * 6.5, f * 2.); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((.5 + f * 3.2) * 620. / -v.z, 0., 200.); }', fragmentShader: 'varying float vF; uniform vec3 uFogCol; uniform sampler2D uNoise; void main(){ vec2 p = gl_PointCoord - .5; float n = texture2D(uNoise, gl_PointCoord * .3 + vF).r; float a = smoothstep(.5, .1, length(p) + (n - .5) * .5) * (1. - vF) * smoothstep(0., .1, vF) * .3; gl_FragColor = vec4(mix(uFogCol, vec3(.8), .4), a); }' }); const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 4; group.add(o); };
  return { block, chalet, win, add, wallM, wallBox, flush() { flush(); smokeUp(); } };
}
