// Hallanväki: jään alta noussut ontto jättiläinen. Kylkiluiden takana palaa kylmä valo.
import * as THREE from 'three';
import { std } from './shared.js';
import { mergeGeo } from './props.js';
import { surf, cone, smin, ell } from './body.js';
import { noise } from './util.js';
import { Boss, V } from './boss.js';
const smax = (a, b, k) => -smin(-a, -b, k), sn = (x, y, z, f) => noise(x * f + 3.1, y * f + z * f * .8), chip = (x, y, z) => .022 * Math.abs(sn(x, y, z, 7)) + .012 * Math.abs(sn(z, x, y, 17));
// Kylkiluut ovat ontto kuori, jonka läpi valo paistaa
const chestF = (X, y, z) => {
  const ax = Math.abs(X); let e = ell(X, y - .44, z, .37 - .05 * Math.max(0, y - .5), .4, .26), sh = Math.abs(e + .03) - .03, rib = Math.abs(((y + ax * .34 - z * .12) * 7.6 % 1 + 1) % 1 - .5) / 7.6 - .034; let d = smax(sh, rib, .03);
  d = smin(d, cone(X, y, z, V(0, -.06, .1), V(0, .86, .16), .07, .06), .07); d = smin(d, cone(X, y, z, V(0, .22, -.25), V(0, .7, -.2), .03, .05), .05); // selkäranka ja rintalasta
  d = smin(d, cone(ax, y, z, V(.08, .8, .02), V(.44, .74, .03), .09, .14), .1); d = smin(d, ell(ax - .46, y - .73, z - .03, .19, .16, .18), .06); d = smin(d, ell(X, y + .02, z, .24, .15, .17), .1); d = smin(d, cone(X, y, z, V(0, .8, 0), V(0, .98, -.05), .1, .08), .06);
  return d + chip(X, y, z) - .012; };
const headF = (X, y, z) => {
  const ax = Math.abs(X); let d = ell(X, y - .05, z, .125, .17, .145); d = smin(d, cone(ax, y, z, V(.02, .055, -.13), V(.12, .1, -.08), .03, .022), .03); d = smin(d, cone(ax, y, z, V(.1, .0, -.06), V(.035, -.2, -.09), .035, .03), .05); d = smin(d, ell(X, y + .2, z + .07, .06, .05, .05), .05);
  d = smin(d, cone(X, y, z, V(0, .04, -.14), V(0, -.045, -.175), .014, .022), .02); d = smax(d, -ell(ax - .055, y - .012, z + .135, .037, .025, .05), .014); d = smax(d, -ell(X, y + .115, z + .13, .05, .035 + .02 * Math.abs(sn(X, 0, 0, 40)), .06), .014); return d + chip(X, y, z) * .6 - .006; };
const armF = (x, y, z) => { let d = cone(x, y, z, V(0, .02, 0), V(0, -.5, 0), .1, .075); d = smin(d, ell(x, y + .2, z - .01, .115, .17, .11), .06); return d + chip(x, y, z) - .012; };
const foreF = (x, y, z) => { let d = cone(x, y, z, V(0, .02, 0), V(0, -.42, 0), .075, .13); d = smin(d, ell(x, y + .5, z, .14, .13, .12), .07); for (let k = 0; k < 4; k++) { const u = k - 1.5; d = smin(d, cone(x, y, z, V(u * .062, -.56, -.04), V(u * .075, -.72 + .02 * Math.abs(u), -.09), .036, .026), .025); d = smin(d, cone(x, y, z, V(u * .075, -.72 + .02 * Math.abs(u), -.09), V(u * .07, -.83 + .03 * Math.abs(u), -.02), .026, .006), .015); } return d + chip(x, y, z) - .012; };
const thighF = (x, y, z) => cone(x, y, z, V(0, .02, 0), V(0, -.48, -.02), .15, .11) + chip(x, y, z) - .012;
const shinF = (x, y, z) => { let d = cone(x, y, z, V(0, .02, 0), V(0, -.4, 0), .1, .15); d = smin(d, ell(x, y + .49, z + .06, .15, .07, .2), .08); return d + chip(x, y, z) - .012; };
// Särmikäs jääpuikko: kärki alaspäin (n < 0) tai ylöspäin
const shard = (r, l, s = 5) => { const g = new THREE.ConeGeometry(r, l, s, 3).translate(0, l / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / l, a = Math.atan2(p.getX(i), p.getZ(i)); if (y < .98) { const k = 1 + .22 * Math.sin(a * 2 + y * 5); p.setX(i, p.getX(i) * k + .16 * r * Math.sin(y * 4)); p.setZ(i, p.getZ(i) * k); } } const f = g.toNonIndexed(); f.computeVertexNormals(); return f; };
const flat = list => { const p = [], n = []; for (const g of list) { p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };
const icicles = (n, f) => flat(Array.from({ length: n }, (_, i) => f(i))), rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };
export const iceMat = (key, glow, c = '#2c5c78') => std({ color: c, roughness: .2 }, { key: 'ha' + key, vHead: 'varying vec3 vR;', vPos: 'vR = position;', fHead: 'varying vec3 vR;',
  fColor: '{ float a = texture2D(uNoise, vR.xy * 2.1 + vR.z * 1.7).r, b = texture2D(uNoise, vR.zy * 6.3 - vR.x * 5.).r, v = texture2D(uNoise, vR.xy * 1.3 - vR.z * 1.9 + .4).r; diffuseColor.rgb *= .38 + .9 * a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .93, .98), smoothstep(.56, .72, b) * .55); float up = smoothstep(.45, .9, normalize(vWN).y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.88, .92, .97), up * .8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.75, .95, 1.), smoothstep(.007, .0, abs(v - .5)) * .7); }',
  fRough: '{ roughnessFactor = mix(.12, .7, smoothstep(.4, .7, texture2D(uNoise, vR.xy * 3. + vR.z * 2.).r)); }',
  fNormal: '{ vec2 a = texture2D(uNoise, floor(vR.xy * 26. + vR.z * 21.) / 26. * .9).gb - .5, b = texture2D(uNoise, vR.zy * 5.).gb - .5; normal = normalize(normal + vec3(a * .55 + b * .5, 0.)); }',
  fEmis: `{ float fr = pow(max(1. - abs(dot(normalize(vViewPosition), normal)), 0.), 2.5), v = texture2D(uNoise, vR.xy * 1.3 - vR.z * 1.9 + .4).r; vec3 g = vec3(.1, .55, .95); totalEmissiveRadiance += g * (fr * .5 + smoothstep(.008, .0, abs(v - .5)) * .45) + ${glow}; }` });
export class Hallan extends Boss {
  build() {
    this.big = 4; this.innS = 1.28; this.hot = false; this.moves = [{ throw: 3, crawl: 4, rush: 2 }, { throw: 2, crawl: 3, gate: 3.5, slam: 2.5 }, { crawl: 3, gate: 3, slam: 2.5, lanes: 3, twins: 2 }]; this.laneC = '#58c8ff';
    const ice = iceMat('b', 'vec3(.02, .1, .16)'), chest = iceMat('c', '(vec3(.12, .75, 1.3) * exp(-length((vR - vec3(0., .42, 0.)) * vec3(1., .85, 1.3)) * 7.) * (1.1 - .75 * smoothstep(.0, .3, dot(normalize(vR - vec3(0., .42, 0.)), normalize(vWN)))) * 5.)'), sh = std({ color: '#6fb4d4', roughness: .1 }, { key: 'hasp', fColor: '{ vec3 q = floor(normalize(vWN) * 5.); float f = fract(sin(dot(q, vec3(12.98, 78.23, 37.7))) * 4375.5); diffuseColor.rgb *= .35 + 1.1 * f * texture2D(uNoise, vWP.xy * .6 + vWP.z * .5).r * 1.6; }', fEmis: '{ float fr = pow(max(1. - abs(dot(normalize(vViewPosition), normal)), 0.), 2.); totalEmissiveRadiance += vec3(.06, .42, .75) * (.12 + .7 * fr); }' }); this.ice = sh;
    const eye = this.eye = std({ color: '#000', emissive: '#7fdcff', emissiveIntensity: 7 }, { key: 'pl0' }), core = this.core = new THREE.MeshBasicMaterial({ color: new THREE.Color('#8fe4ff').multiplyScalar(2.6), fog: false });
    const o = this.o = new THREE.Group(), add = (g, m, to = o) => { const k = new THREE.Mesh(g, m); k.castShadow = m !== core; to.add(k); return k; }, T = this.top = new THREE.Group(); T.position.y = 1.04; o.add(T);
    add(surf(chestF, [-.72, -.24, -.36], [.72, 1.1, .36], .0135), chest, T); this.heart = add(new THREE.IcosahedronGeometry(.115, 3).scale(1, 1.5, 1), core, T); this.heart.position.y = .42;
    const H = this.head = new THREE.Group(); H.position.set(0, 1.04, -.1); H.scale.setScalar(1.18); T.add(H); add(surf(headF, [-.2, -.3, -.25], [.2, .27, .2], .0062), ice, H); add(mergeGeo([-1, 1].map(s => new THREE.SphereGeometry(.018, 10, 8).scale(1.6, .75, 1).translate(s * .054, .012, -.108))), eye, H);
    // kruunu ja parta jääpuikoista, piikit hartioilla, selässä ja kyynärvarsissa
    this.hat = add(icicles(17, i => { const a = (i / 16 - .5) * 3.5, l = (.13 + .2 * Math.abs(Math.cos(a * .9)) + .12 * rnd(i)) * (i % 2 ? .55 : 1.15); return shard(.03 + .02 * rnd(i + 9), l).rotateX(.25 * rnd(i + 3)).rotateZ(-Math.sin(a) * .85).translate(Math.sin(a) * .12, .13 + .04 * Math.cos(a), Math.cos(a) * -.1 + .02); }), sh, H);
    add(icicles(19, i => { const u = i / 18 * 2 - 1; return shard(.017 + .008 * rnd(i), .13 + .24 * (1 - u * u) + .08 * rnd(i + 5)).rotateX(Math.PI - .12).translate(u * .1, -.17 + .1 * u * u, -.1 + .05 * u * u); }), sh, H);
    add(icicles(40, i => { const s = i % 2 ? 1 : -1, k = i >> 1; if (k < 12) return shard(.045 + .03 * rnd(i), .2 + .3 * rnd(i + 7)).rotateX(.5 - rnd(i + 2)).rotateZ(-s * (.25 + rnd(i + 4) * .75)).translate(s * (.36 + .2 * rnd(i + 1)), .8 + .03 * rnd(i), .03 + (rnd(i + 8) - .5) * .22); return shard(.04, .2 + .22 * rnd(i)).rotateX(1.1).rotateY(s * .3 * rnd(i)).translate(s * .05, .1 + (k - 12) * .1, .2); }), sh, T);
    add(icicles(15, i => { const a = i / 15 * 6.283; return shard(.03, .2 + .2 * rnd(i)).rotateX(Math.PI).translate(Math.sin(a) * .2, .0, Math.cos(a) * .14); }), sh, T);
    const up = surf(armF, [-.19, -.62, -.19], [.19, .14, .19], .014), fo = surf(foreF, [-.24, -.88, -.24], [.24, .13, .2], .0125), th = surf(thighF, [-.22, -.64, -.22], [.22, .2, .22], .015), si = surf(shinF, [-.22, -.6, -.32], [.22, .15, .22], .015), spk = icicles(13, i => shard(.028 + .015 * rnd(i), .1 + .2 * rnd(i + 3)).rotateX(Math.PI - .2).translate((rnd(i + 6) - .5) * .1, -.08 - i * .032, .06 + .05 * rnd(i)));
    const mk = (x, y, a0, b0, l, to, extra) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); add(a0, ice, a); b.position.y = -l; add(b0, ice, b); if (extra) add(extra, sh, b); a.add(b); to.add(a); return [a, b]; };
    this.legs = [-1, 1].map(s => mk(s * .17, 1.04, th, si, .5, o)); this.arms = [-1, 1].map(s => mk(s * .52, .72, up, fo, .5, T, spk));
    this.boneM = sh; this.boneG = flat([shard(.07, .34), shard(.07, .2).rotateX(Math.PI)]); this.spG = Array.from({ length: 5 }, (_, i) => flat([shard(.62, 1, 6), ...[0, 1, 2, 3].map(k => { const a = k * 1.7 + i; return shard(.3, .4 + .35 * rnd(i * 4 + k), 5).rotateX(Math.cos(a) * .4).rotateZ(-Math.sin(a) * .4).translate(Math.sin(a) * .42, 0, Math.cos(a) * .42); })]));
  }
  dress() { this.gait = { f: .8, sw: .5, lean: -.2, arm: .4, wide: .24 }; this.eye0 = 7; }
  spikeMesh(h) { const m = new THREE.Mesh(this.spG[Math.random() * 5 | 0], this.ice); m.castShadow = true; m.rotation.y = Math.random() * 6; return m; }
  live(dt) { const k = 1 + .16 * Math.sin(this.st * 4.2) + .1 * this.phase; this.heart.scale.setScalar(k); this.heart.rotation.y += dt; this.core.color.set('#8fe4ff').multiplyScalar(2 + .8 * this.phase + .5 * Math.sin(this.st * 9)); }
  sing(dt, wild, L) { this.whT -= dt; if (this.whT < 0) { this.whT = 17 + Math.random() * 9; wild.snd.roar?.(.16 + .2 * Math.max(0, 1 - L / 60), .34); wild.snd.breath?.(1.6, 420); } }
}
