// Yhteiset uniformit, kohinatekstuurit ja sumu, joita kaikki materiaalit käyttävät.
import * as THREE from 'three';
import { fbm, noise, ridged, clamp, rng } from './util.js';
import { photo, base, texQuality } from './tex.js';

// Rinteen opastekyltit ja mainostaulut (Lauri 1.1.2027: turhat kyltit pois joka mapista). true tuo ne takaisin.
export const OPASTEET = false;
export const U = {
  uTime: { value: 0 }, uPuh: { value: 1 }, uPuu: { value: new THREE.Vector4(0, 0, 1, 0) }, uTaipu: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(1e6, 0, 0, 0)) }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFogD: { value: .0001 },
  uRA: { value: new THREE.Vector4(0, 0, 0, 0) }, uRB: { value: new THREE.Vector4(0, 0, 0, 0) }, uMist: { value: new THREE.Vector4(-350, 90, .0002, 0) }, uAmbA: { value: new THREE.Vector3(1, 1, 1) }, uAmbB: { value: new THREE.Vector3(1, 1, 1) }, uLuo: { value: new THREE.Vector4(0, -1, 0, 0) }, uKV: { value: [...Array(16)].map(() => new THREE.Vector4(0, 0, 1e6, 0)) }, uRevo: { value: 0 }, uKG: { value: new THREE.Vector3(0, 14, 0) }, uKA: { value: [...Array(16)].map(() => new THREE.Vector3(0, 1, 0)) }, uKC: { value: [...Array(16)].map(() => new THREE.Vector3(1, 1, 1)) }, uLask: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, -1e4, 0)) }, uNight: { value: 0 }, uNoise: { value: null }, uRock: { value: null }, uSnow: { value: null }, uShade: { value: new THREE.Color() }, uLampCol: { value: new THREE.Color(1, .9, .8) }, uHead: { value: new THREE.Vector3() }, uFill: { value: 0 }, uHp: { value: 0 }, uLyK: { value: 0 }, uJuK: { value: 0 }, uJuA: { value: new THREE.Vector3(0, -1e4, 0) }, uJuB: { value: new THREE.Vector3(0, -1e4, 0) }, uJuC: { value: new THREE.Vector3(0, -1e4, 0) }, uSunC: { value: new THREE.Color(1, 1, 1) }, uSkyC: { value: new THREE.Color(.5, .55, .8) }, uKan: { value: new THREE.Vector4(0, 0, 0, 0) }, uNeK: { value: 0 }, uKuk: { value: new THREE.Vector4(0, 0, 0, 0) }, uNeT: { value: new THREE.DataTexture(new Float32Array(256 * 3 * 4), 256, 3, THREE.RGBAFormat, THREE.FloatType) }, uLyT: { value: new THREE.DataTexture(new Float32Array(512), 128, 1, THREE.RGBAFormat, THREE.FloatType) }, uStorm: { value: 0 }, uLX: { value: new Float32Array(24).fill(1e4) }, uRkA: { value: new THREE.Color('#201f22') }, uRkB: { value: new THREE.Color('#5c5650') }, uGlit: { value: 1 }, uCaveT: { value: null }, uCaveK: { value: 0 }, uCaveN: { value: 1 }, uHaze: { value: 1 }, uWood: { value: 0 }, uVuoP: { value: null }, uVuoA: { value: null }, uVuoS: { value: null }, uVuoM: { value: new THREE.Vector2(0, 1) }, uVuoK: { value: 0 },
};
export const FOG_FN = `
uniform vec3 uFogCol, uFogSun, uSun; uniform float uFogD, uHaze; uniform vec4 uMist;
vec3 airlight(vec3 col, vec3 wp, vec3 cam){
  vec3 r = wp - cam; float dist = length(r); vec3 v = r / max(dist, .001);
  float od = uFogD * dist;
  float k = 1. / uMist.y, dy = clamp(r.y * k, -40., 40.), base = clamp(-(cam.y - uMist.x) * k, -30., 6.);
  float integ = abs(dy) < .01 ? 1. : (1. - exp(-dy)) / dy;
  od += min(uMist.z * exp(base) * integ * dist, 6.);
  float s = max(dot(v, uSun), 0.);
  vec3 fc = mix(uFogCol, uFogSun, .75 * pow(s, 5.) + .25 * pow(s, 40.));
  fc *= 1. - uMist.w * smoothstep(.08, .42, v.y);   // myrskyssä vuorten huiput sulautuvat tummiin pilviin
  return mix(col, fc, 1. - exp(-od * uHaze));
}`;
// Luolan kattovalot: kirkkaat kohdevalot, joista tulee hajavalo, kiilto ja laskijan varjo. gKat = hajavalo, gKas = kiilto
const KATTO = `
uniform vec4 uKV[16]; uniform vec3 uKC[16], uKA[16], uLask[4], uKG; vec3 gKat = vec3(0.), gKas = vec3(0.); float gLu = 0.;
void kattovalo(vec3 p, vec3 n, vec3 v, float gl){
  gl = .5 + 1.2 * gl * gl; float k0 = floor((-p.z - uKG.x) / uKG.y + .5);
  for (int j = -2; j <= 2; j++) { float fi = k0 + float(j); if (fi < 0. || fi >= uKG.z) continue; int i = int(fi); vec3 L = uKV[i].xyz - p; if (L.y < 1.) continue; float r2 = dot(L, L), r = sqrt(r2); vec3 l = L / r; float e = uKV[i].w * smoothstep(.82, .98, dot(l, uKA[i])) * smoothstep(2.5, 1.4, abs(L.z) / uKG.y) / (1. + r2 * .004); if (e < .004) continue;
for (int q = 0; q < 4; q++) { vec3 c = uLask[q] - p; if (c.y < .62 || dot(c.xz, c.xz) > 9.) continue; vec3 k = vec3(l.x, l.y * .42, l.z); c.y *= .42; float t = dot(c, k) / dot(k, k); if (t > 0.) e *= mix(.06, 1., smoothstep(.24, .5 + .02 * t, length(c - k * t))); }
    gKat += uKC[i] * e * max(dot(n, l), 0.); float s = max(dot(n, normalize(l + v)), 0.); gKas += uKC[i] * e * (pow(s, 18.) * .16 + pow(s, 140.) * .9) * gl; }
}
`;
// Muut pinnat kuin lumi: kolme lähintä valoa ilman varjoja. Kevyt, koska tämä käännetään jokaiseen materiaaliin
const KATTO2 = `
uniform vec4 uKV[16]; uniform vec3 uKC[16], uKA[16], uKG; vec3 gKat = vec3(0.), gKas = vec3(0.); float gLu = 0.;
void kv1(float fi, vec3 p, vec3 n, vec3 v, float gl){ int i = int(clamp(fi, 0., 15.)); vec3 L = uKV[i].xyz - p; float r2 = dot(L, L); vec3 l = L * inversesqrt(r2); float e = step(0., fi) * step(fi, uKG.z - .5) * uKV[i].w * smoothstep(.82, .98, dot(l, uKA[i])) * smoothstep(1.5, .9, abs(L.z) / uKG.y) / (1. + r2 * .004), s = max(dot(n, normalize(l + v)), 0.); s *= s; s *= s; s *= s; gKat += uKC[i] * e * max(dot(n, l), 0.); gKas += uKC[i] * e * (s * s * .2 + s * s * s * s * s * s * gl) * gl; }
void kattovalo(vec3 p, vec3 n, vec3 v, float gl){ float k = floor((-p.z - uKG.x) / uKG.y + .5); gl = .3 + gl; kv1(k - 1., p, n, v, gl); kv1(k, p, n, v, gl); kv1(k + 1., p, n, v, gl); }
`;
// Lisää materiaaliin sumun ja halutut omat palat.
// karhea pinta ilman ympäristön peilausta: pehmeä taivaanvalo riittää, säästää puhelimen tehoa
const MATTE = '#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )\n iblIrradiance += getIBLIrradiance( geometryNormal );\n#endif';
export function patch(mat, o = {}) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, o.uniforms || {});
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;\n' + (o.vHead || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vPos || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w4 = vec4(transformed, 1.); vec3 n3 = objectNormal;
      #ifdef USE_INSTANCING
        w4 = instanceMatrix * w4; n3 = mat3(instanceMatrix) * n3;
      #endif
      vWP = (modelMatrix * w4).xyz; vWN = normalize(mat3(modelMatrix) * n3); }
      ` + (o.vEnd || ''));
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D uNoise, uRock, uSnow; uniform vec3 uAmbA, uAmbB; uniform vec4 uLuo; uniform float uTime, uNight, uRevo; uniform vec3 uShade, uLampCol; uniform float uLX[24], uLyK;\n' + FOG_FN + (!/^snow/.test(o.key || '') ? KATTO2 : bare ? KATTO.replace('j = -2; j <= 2', 'j = -1; j <= 1').replace('q < 4', 'q < 1').replace('smoothstep(2.5, 1.4,', 'smoothstep(1.5, .9,') : KATTO) + (o.fHead || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.fColor || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.fNormal || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.fRough || ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (o.fEmis || ''))
      .replace('#include <opaque_fragment>', 'outgoingLight += reflectedLight.indirectDiffuse * (mix(uAmbB, uAmbA, .5 + .5 * dot(normalize(vWN), uSun)) - 1.);\nif (uLuo.y > uLuo.x) { float dl = -vWP.z, lu = smoothstep(uLuo.x - 3., uLuo.x + 24., dl) * (1. - smoothstep(uLuo.y - 24., uLuo.y + 3., dl)); gLu = lu; if (lu > 0.) { \n#ifndef SISAPINTA\nlu *= 1. - smoothstep(13., 18., vWP.y - mix(uLuo.z, uLuo.w, (dl - uLuo.x) / (uLuo.y - uLuo.x)));\n#endif\n outgoingLight -= lu * (1. * (reflectedLight.directDiffuse + reflectedLight.directSpecular) + .76 * reflectedLight.indirectDiffuse * mix(uAmbB, uAmbA, .5 + .5 * dot(normalize(vWN), uSun)) + .5 * reflectedLight.indirectSpecular) - lu * diffuseColor.rgb * vec3(.025, .1, .24); outgoingLight *= 1. - .6 * lu * uNight; kattovalo(vWP, inverseTransformDirection(normal, viewMatrix), normalize(cameraPosition - vWP), ' + (bare ? '.12' : '1. - roughnessFactor') + '); gKat *= lu * (1. - .4 * uNight); outgoingLight += diffuseColor.rgb * gKat + gKas * lu * (1. - .4 * uNight); } } else if (uLuo.y > 0. && uLuo.x > uLuo.y) outgoingLight += smoothstep(uLuo.y, uLuo.y + 40., -vWP.z) * smoothstep(uLuo.x + 6., uLuo.x - 20., -vWP.z) * smoothstep(110., 80., abs(vWP.x)) * diffuseColor.rgb * mix(vec3(.0, .035, .07), vec3(.0, .05, .2), uNight);\nif (uRevo * (1. - gLu) > .01) { float rl = texture2D(uNoise, vWP.xz * vec2(.0013, .001) + vec2(uTime * .0022, uTime * .0009), 6.).r, rm = texture2D(uNoise, vWP.zx * .0017 + vec2(-uTime * .0019, .4), 6.).r; vec3 rv = mix(vec3(.05, .85, .42), vec3(.55, .18, 1.), smoothstep(.42, .55, rm)); rv = mix(rv, vec3(.62, .26, .95), smoothstep(.53, .64, rm) * .55); outgoingLight += diffuseColor.rgb * rv * (.4 + .6 * smoothstep(.4, .58, rl)) * (.25 + .75 * max(normalize(vWN).y, 0.)) * .18 * uRevo * (1. - gLu); }\n' + (o.fOut || '') + '\n#include <opaque_fragment>\ngl_FragColor.rgb = airlight(gl_FragColor.rgb, vWP, cameraPosition);');
    if (o.f90) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularF90 = ' + o.f90 + ';');   // kangas ei kiillä vastavaloon kuin muovi
    if (o.matte) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', MATTE);
  };
  mat.fog = false; mat.customProgramCacheKey = () => o.key || JSON.stringify([o.vPos, o.fColor, o.fNormal, o.fEmis, o.fOut, o.fRough]);
  return mat;
}
// Perusmateriaali: hienorakenne, likaraidat, kuluneet kohdat ja lumipöly vaakapinnoilla
const FINE = `{ vec3 wn = normalize(vWN); vec2 su = abs(wn.y) > .6 ? vWP.xz : abs(wn.x) > abs(wn.z) ? vWP.zy : vWP.xy; float a = texture2D(uNoise, su * vec2(.9, .22)).r, b = texture2D(uNoise, su * vec2(3.1, 2.7)).r, c = texture2D(uNoise, su * vec2(1.7, .05) + .4).r; diffuseColor.rgb *= .74 + .34 * a + .18 * b; diffuseColor.rgb *= 1. - .3 * smoothstep(.55, .75, c) * (1. - abs(wn.y));
  float sn = smoothstep(.75, .97, wn.y) * smoothstep(.42, .58, texture2D(uNoise, vWP.xz * .8).r + .12 * b); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), sn * .85); }`;
// Tasainen maalipinta tai metalli: himmeitä kohtia, pölyä ja pientä epätasaisuutta, ei peilisileää muovia
const WEAR = { fColor: '{ vec3 wn = abs(normalize(vWN)); vec2 su = wn.y > .6 ? vWP.xz : wn.x > wn.z ? vWP.zy : vWP.xy; float a = texture2D(uNoise, su * .9).r, b = texture2D(uNoise, su * 4.7).r; diffuseColor.rgb *= .8 + .26 * a + .14 * b; }',
  fRough: '{ vec3 wn = abs(normalize(vWN)); vec2 su = wn.y > .6 ? vWP.xz : wn.x > wn.z ? vWP.zy : vWP.xy; float a = texture2D(uNoise, su * 1.3).r, b = texture2D(uNoise, su * vec2(9., .7)).r; roughnessFactor = clamp(roughnessFactor + (a - .5) * .5 + (b - .5) * .22, .05, 1.); }',
  fNormal: '{ vec3 wn = abs(normalize(vWN)); vec2 su = wn.y > .6 ? vWP.xz : wn.x > wn.z ? vWP.zy : vWP.xy; vec2 g = texture2D(uNoise, su * 2.6).gb - .5; normal = normalize(normal + vec3(g * .07, 0.)); }' };
// Kevyt tila: pinnat lasketaan yksinkertaisella valaistuksella, ilman heijastuksia, hienorakennetta ja varjokarttaa
let bare = false; export const setBare = v => { bare = v; }; export const isBare = () => bare;
const KEEP = ['color', 'map', 'transparent', 'opacity', 'alphaTest', 'side', 'emissive', 'emissiveMap', 'emissiveIntensity', 'depthWrite', 'depthTest', 'vertexColors', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'blending'];
const CAP = '{ float a = texture2D(uNoise, vWP.xz * .8).r; diffuseColor.rgb *= .92 + .16 * a; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), .85 * smoothstep(.75, .97, normalize(vWN).y) * smoothstep(.42, .58, a + .06)); }';
const lean = (p, o) => {
  const P = {}; for (const k of KEEP) if (p[k] !== undefined) P[k] = p[k]; if (p.metalness > .5) { const c = new THREE.Color(p.color ?? '#fff'); P.color = c.multiplyScalar(.75); }
  const r = { ...o, key: 'L' + (o.key || ''), matte: false }; if (o.key === 'st' && !o.fColor) r.fColor = CAP; if (/^av/.test(o.key || '')) r.fOut = ''; if (r.fHead) r.fHead = r.fHead.replace(ROCK_FN, ROCK_B);
  return patch(new THREE.MeshLambertMaterial(P), r);
};
// taivaan tai huoneen hajavalo kahtena värinä: ylhäältä ja alhaalta
export function ambient(renderer, env, k, light, later) {
  const S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 4); cam.position.z = 2; const mt = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), gs = [1, -1].map((s, i) => { const g = new THREE.PlaneGeometry(1, 2).translate(i - .5, 0, 0), n = g.attributes.normal; for (let j = 0; j < 4; j++) n.setXYZ(j, 0, s, .02); S.add(new THREE.Mesh(g, mt)); return g; });
  S.environment = env; S.environmentIntensity = k; const rt = new THREE.WebGLRenderTarget(2, 1, { type: THREE.HalfFloatType }), T = renderer.getRenderTarget(), tm = renderer.toneMapping, D = new Uint16Array(8); renderer.toneMapping = THREE.NoToneMapping; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(S, cam); const wait = later && renderer.readRenderTargetPixelsAsync(rt, 0, 0, 2, 1, D); if (!later) renderer.readRenderTargetPixels(rt, 0, 0, 2, 1, D); renderer.setRenderTarget(T); renderer.toneMapping = tm;
  const f = i => { const v = THREE.DataUtils.fromHalfFloat(D[i]); return isFinite(v) ? v * Math.PI : .5; }, set = () => { light.color.setRGB(f(0), f(1), f(2)); light.groundColor.setRGB(f(4), f(5), f(6)); light.intensity = 1; rt.dispose(); }; if (wait) { light.color.setRGB(.5, .5, .5); light.groundColor.setRGB(.4, .4, .4); light.intensity = 1; wait.then(set, () => rt.dispose()); } else set(); mt.dispose(); gs.forEach(g => g.dispose());
}
export const std = (p, o0) => { const o = photo(p, o0); return bare ? lean(p, o) : patch(new THREE.MeshStandardMaterial(p), o.key === 'st' && !o.fColor ? { ...o, fColor: FINE } : o.key === 'pl0' && !p.transparent ? { ...WEAR, ...o, key: 'pl0w' } : o); };

export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (!o.linear) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function dataTex(n, fn) {
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = fn(x / n, y / n), i = (y * n + x) * 4; for (let k = 0; k < 4; k++) d[i + k] = clamp(c[k]) * 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export function makeTextures(q) {
  // r = pehmeä kohina, g/b = pinnan kallistus (normaali), a = hieno rae
  const N = 256, hgt = new Float32Array(N * N), R = rng(3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) hgt[y * N + x] = fbm(x / N * 8, y / N * 8, 5, 8);
  const at = (a, n, x, y) => a[((y + n) % n) * n + (x + n) % n];
  U.uNoise.value = dataTex(N, (u, v) => { const x = Math.round(u * N), y = Math.round(v * N); return [.5 + hgt[y * N + x] * .8, .5 + (at(hgt, N, x + 1, y) - at(hgt, N, x - 1, y)) * 3.2, .5 + (at(hgt, N, x, y + 1) - at(hgt, N, x, y - 1)) * 3.2, R()]; });
  // Kallio ja lumi valokuvasta: korkeus tai kirkkaus, kallistus x ja y, sävy
  texQuality(q); return base(U);
}
// Kallion ja lumen sekoitus: sama koodi maastolle ja irtokiville
export const ROCK_FN = `uniform vec3 uRkA, uRkB; uniform float uFill;
vec3 triN(sampler2D t, vec3 p, vec3 n, float s, out float h, out float tone){
  vec3 b = pow(abs(n), vec3(4.)); b /= b.x + b.y + b.z;
  vec4 X = texture2D(t, p.zy * s), Y = texture2D(t, p.xz * s), Z = texture2D(t, p.xy * s);
  h = X.r * b.x + Y.r * b.y + Z.r * b.z; tone = X.a * b.x + Y.a * b.y + Z.a * b.z;
  vec3 r = vec3(0.); X.gb -= .5; Y.gb -= .5; Z.gb -= .5;
  r.zy += X.gb * b.x; r.xz += Y.gb * b.y; r.xy += Z.gb * b.z; return r;
}`;
// kevyt versio: yksi suunta kolmen sijaan
const ROCK_B = `uniform vec3 uRkA, uRkB; uniform float uFill;
vec3 triN(sampler2D t, vec3 p, vec3 n, float s, out float h, out float tone){
  vec3 b = abs(n); float l = log2(max(length(p - cameraPosition) * s * 2.6, 1.)); vec4 X; vec3 r = vec3(0.);
  if (b.x > b.y && b.x > b.z) { X = textureLod(t, p.zy * s, l); r.zy = X.gb - .5; } else if (b.y > b.z) { X = textureLod(t, p.xz * s, l); r.xz = X.gb - .5; } else { X = textureLod(t, p.xy * s, l); r.xy = X.gb - .5; }
  h = X.r; tone = X.a; return r;
}`;
