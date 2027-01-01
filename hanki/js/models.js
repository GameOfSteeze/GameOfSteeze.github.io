// Valmiit skannatut ja mallinnetut esineet: Poly Haven (polyhaven.com, CC0). Pakkaus: hanki-tyokalut/mallit/pack.mjs
import * as THREE from 'three';
import { std, isBare } from './shared.js'; import { Sarja } from './haive.js'; import { tuuleen } from './tuuli.js';
const cache = {}, TL = new THREE.TextureLoader(), url = f => new URL('../tex/m/' + f, import.meta.url).href;
const wait = []; // malli näytetään vasta, kun sen kuvat ovat perillä
const tex = (f, srgb) => { let ok; wait.push(new Promise(r => ok = r)); const t = TL.load(url(f), ok, undefined, ok); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
// lumi laskeutuu ylöspäin osoittaville pinnoille
const SNOW = '{ vec3 wn = normalize(vWN); float n = texture2D(uNoise, vWP.xz * 1.3).r, m = texture2D(uNoise, vWP.xz * 6. + vWP.y).r; float s = smoothstep(.62, .82, wn.y + (n - .5) * .5 + (m - .5) * .18); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), s * SNOWK); }';
const JAETTU = { sammalkivi2: 'sammalkivi1', sammalkivi3: 'sammalkivi1', sammalkivi5: 'sammalkivi4' };   // samat kuvat usealla kivellä
export function model(name) {
  return cache[name] ||= { name, ready: null, load() { return this.ready ||= fetch(url(name + '.bin')).then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer(); }).then(b => {
    const n = new Uint32Array(b, 0, 1)[0], H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n; this.size = H.size; this.H = H;
    const lod = H.lod.map(L => L.map(x => { const P = new Int16Array(b, o + x.p, x.nv * 3), N = new Int8Array(b, o + x.n, x.nv * 4), T = new Int16Array(b, o + x.u, x.nv * 2), p = new Float32Array(x.nv * 3), m = new Float32Array(x.nv * 3), u = new Float32Array(x.nv * 2); for (let i = 0; i < x.nv; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = P[i * 3 + j] / H.ps; m[i * 3 + j] = N[i * 4 + j] / 127; } u[i * 2] = T[i * 2] / x.us; u[i * 2 + 1] = T[i * 2 + 1] / x.us; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(m, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(x.big ? new Uint32Array(b, o + x.i, x.ni).slice() : new Uint16Array(b, o + x.i, x.ni).slice(), 1)); g.userData.m = x.m; return g; }));
    this.mats = {}; const J = JAETTU[name] || name; this.T = H.mats.map((m, k) => ({ d: m.d && tex(`${J}_${k}d.webp`, true), n: m.n && tex(`${J}_${k}n.webp`), a: m.a && tex(`${J}_${k}a.webp`) })); return Promise.all(wait.splice(0)).then(() => { this.lod = lod; return this; }); }).catch(e => { console.warn(e); return null; }); },
  // snow = 0..1, em = hehku (fEmis), tint = sävy
  // harmaa: skannatun kiven ruskea sävy vaihtuu kylmäksi vuorikiveksi, lumi kasautuu hyllyille
  mat(k, snow = 0, em = '', tint, harmaa = 0) { const id = k + '|' + snow + '|' + em.length + '|' + (tint || '') + harmaa; return this.mats[id] ||= (() => { const m = this.H.mats[k], t = this.T[k], p = { color: Array.isArray(tint) ? new THREE.Color(...tint) : tint || (m.f ? new THREE.Color(m.f[0], m.f[1], m.f[2]) : '#ffffff'), roughness: m.a ? 1 : m.r, metalness: m.a ? 1 : Math.min(m.m, m.d ? 0 : 1) }; if (t.d) p.map = t.d; else if (m.al) Object.assign(p, { transparent: true, opacity: .25, roughness: .05 }); if (t.n) p.normalMap = t.n; if (t.a) p.roughnessMap = p.metalnessMap = p.aoMap = t.a; if (m.al && t.d) p.alphaTest = .5; if (m.ds || m.al) p.side = THREE.DoubleSide; return std(p, { key: 'mal' + (snow ? 's' + snow : '') + (em ? 'e' + em.length : '') + (harmaa ? 'h' : ''), ...(snow ? { fColor: (harmaa ? '{ float gl = dot(diffuseColor.rgb, vec3(.3, .55, .15)); diffuseColor.rgb = mix(vec3(gl), diffuseColor.rgb, .22) * vec3(1.02, 1.12, 1.3) * 1.15; }' : '') + SNOW.replace('SNOWK', snow.toFixed(2)) } : {}), ...(em ? { fEmis: em } : {}) }); })(); },
  // yksi kappale, esim. sisätiloihin tai käteen
  mesh(o = {}) { const g = new THREE.Group(); const fill = () => { for (const x of this.lod[o.lo ? 1 : 0]) { const m = new THREE.Mesh(x, this.mat(x.userData.m, o.snow, o.em, o.tint)); m.castShadow = o.cast !== false; m.receiveShadow = true; g.add(m); } }; if (this.lod) fill(); else this.load().then(v => v && fill()); return g; } };
}
export const modelsReady = () => Promise.all(Object.values(cache).map(m => m.ready));
export const loadModels = L => Promise.all(L.map(n => model(n).load()));
// Monta kappaletta maailmaan: lähellä tarkka malli, kaukana kevyt, hyvin kaukana ei mitään
export class Placed {
  constructor(group, low) { this.group = group; this.low = low; this.L = []; }
  add(name, list, o = {}) { const E = { m: model(name), list: list.map(p => ({ p, x: p.x, z: p.z, s: 1, M: new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), p.q || new THREE.Quaternion().setFromEuler(new THREE.Euler(p.rx || 0, p.ry || 0, p.rz || 0, 'YXZ')), new THREE.Vector3(1, 1, 1).multiplyScalar(p.s || 1)) })), I: null, o }; if (!list.length) return;
    const go = () => { if (this.dead) return; const R = (o.r || 1) * Math.max(...E.m.size), low = this.low; E.I = E.m.lod.map((L, i) => L.map(g => { const m = new THREE.InstancedMesh(g, (x => o.tuuli ? tuuleen(x, o.tuuli, 'kein') : x)(E.m.mat(g.userData.m, o.snow, o.lasi?.[g.userData.m] || o.em, o.tint, o.harmaa)), E.list.length); m.count = 0; m.castShadow = !i || !low; m.receiveShadow = true; m.frustumCulled = false; m.userData.shared = 1; this.group.add(m); return m; })); E.S = new Sarja(E.list, E.I, { R: [low ? 10 : 20 + R * 7, low ? 90 : 90 + R * 60], kova: isBare() }); this.L.push(E); };
    if (E.m.lod) go(); else E.m.load().then(v => v && go()); return E; }
  update(p) { for (const E of this.L) E.S.update(p); }
}
