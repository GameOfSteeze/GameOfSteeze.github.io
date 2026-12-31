// Valokeilat ilmassa: jokaiselle kuvapisteelle kuljetaan katseen suuntaan ja katsotaan varjokartoista, osuuko aurinko siihen kohtaan ilmaa.
// Puiden, kallioiden ja pilvien väliin syntyy oikeat keilat, myös silloin, kun aurinko ei itse ole kuvassa. Puolikas tarkkuus, 4 x 4 hajautus ja syvyyden mukaan pehmennys.
import * as THREE from 'three'; import { U } from './shared.js'; import * as W from './world.js'; import { UUSI } from './tyylit.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
// voimakkuus, pilvien aukkojen osuus, usvan korkeus m
const AIKA = { aamu: [.24, .8, 26], paiva: [.16, .95, 34], ilta: [.13, .85, 24], sumu: [4.5, 1, 60], yo: [.1, .5, 26] }, AIKA2 = { paiva: [.045, .9, 30], sumu: [1.3, 1, 40] };
export class Keilat {
  constructor(q) {
    this.n = q.ultra ? 15 : 11; this.on = true; const S = { dt: { value: null }, pr: { value: new THREE.Vector4() }, px: { value: new THREE.Vector2() } };
    const D = 'varying vec2 vUv; uniform sampler2D dt; uniform vec4 pr; uniform vec2 px; float zz(vec2 u){ return pr.w / (texture2D(dt, u).r * 2. - 1. + pr.z); }\n';
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { ...S, uVs: U.uVs, uVk: U.uVk, uVA: U.uVA, uVB: U.uVB, uNoise: U.uNoise, uSun: U.uSun, uFogCol: U.uFogCol, uFogSun: U.uFogSun, pm: { value: new THREE.Vector4() }, sm: { value: new THREE.Matrix4() }, cw: { value: new THREE.Matrix4() }, col: { value: new THREE.Color() }, o: { value: new THREE.Vector4() }, time: { value: 0 }, ha: { value: 0 } }, fragmentShader: `precision highp sampler2DShadow;
${D}uniform sampler2DShadow uVs, uVk; uniform sampler2D uNoise; uniform vec3 uVA, uVB, uSun, col; uniform mat4 sm, cw; uniform vec4 o, pm; uniform vec3 uFogCol, uFogSun; uniform float time, ha;
// pilvimeren pinta: isot kummut, niiden päällä pienemmät, hidas ajelehtiminen
float pinta(vec2 x){ x += time * vec2(1.6, .7); float a = texture2D(uNoise, x * .00021).r, b = texture2D(uNoise, x * .00083 + .37).r, c = texture2D(uNoise, x * .0031 + a * .2).r, d = texture2D(uNoise, x * .0104 - time * .0004).r; return pm.x + pm.y * ((a - .5) * 2.2 + (1. - abs(b * 2. - 1.) * 2.4) * .55 + (c - .5) * .7 + (d - .5) * .22); }
float nakyy(vec3 p){ vec3 c = (sm * vec4(p, 1.)).xyz; vec2 q = abs(c.xy - .5); if (max(q.x, q.y) < .47 && c.z < 1.) return textureLod(uVs, vec3(c.xy, c.z - .0006), 0.); vec3 f = c * uVA + uVB; q = abs(f.xy - .5); return max(q.x, q.y) < .49 && f.z < 1. && f.z > 0. ? textureLod(uVk, vec3(f.xy, f.z - .001), 0.) : 1.; }
vec3 keha(vec3 d, float ang){ float q = (ang - .384) / .021, h = d.y; vec3 c = vec3(exp(-pow(q + .3, 2.)), exp(-pow(q, 2.)), exp(-pow(q - .4, 2.))) * vec3(1., .96, .94) * .17 + smoothstep(.384, .41, ang) * exp(-(ang - .384) * 9.) * .03;
  vec2 hd = normalize(d.xz), hs = normalize(uSun.xz); float az = acos(clamp(dot(hd, hs), -1., 1.)) * cos(asin(uSun.y)), dy = h - uSun.y, t = (az - .392) / .024; vec3 dog = vec3(exp(-pow(t + .5, 2.)), exp(-pow(t, 2.)), exp(-pow(t - .6, 2.))) + .4 * smoothstep(0., 1., t) * exp(-max(t, 0.) * .45); return c + dog * exp(-pow(dy / .024, 2.)) * 1.5 + vec3(1., .9, .72) * exp(-pow(az / .014, 2.)) * exp(-abs(dy) * 6.) * .28; }
void main(){
  float z = zz(vUv), L = min(z, 190.); vec3 v = mat3(cw) * vec3((vUv * 2. - 1.) * pr.xy, -1.), C = cw[3].xyz; ivec2 g = ivec2(gl_FragCoord.xy) % 4; float j = (float((g.x * 7 + g.y * 11 + ((g.x ^ g.y) & 1) * 8) % 16) + .5) / 16.;
  vec2 lean = uSun.xz / max(uSun.y, .12); float s = 0., kaikki = 0., t0 = 0., od = 0., lv = length(v); vec3 vn = v / lv;
  for (int i = 0; i < ${this.n}; i++) { float f = (float(i) + j) / ${this.n}., t = L * f * sqrt(f), t1 = L * pow((float(i) + 1.) / ${this.n}., 1.5), dt1 = (t1 - t0) * lv; t0 = t1; vec3 p = C + v * t;
    vec2 cp = (p.xz - lean * p.y) / 310. + time * vec2(.004, .0025); float pilvi = mix(1., smoothstep(.42, .62, texture2D(uNoise, cp).r * .7 + texture2D(uNoise, cp * 2.7 + .3).r * .3), o.y);
    float h = exp(clamp(-(p.y - C.y + 4.) / o.z, -4., .9)), us = .55 + .9 * texture2D(uNoise, p.xz * .011 + p.y * .02 - time * .006).r, de = h * us * dt1; od += de * .0035; float e = de * exp(-od); kaikki += e; if (pilvi > .01) s += nakyy(p) * pilvi * e; }
  float m = dot(vn, uSun), ph = .55 / pow(1.5 - 1.2 * clamp(m, -1., 1.), 1.5) + .1; ph = min(ph, 1.6); s = max(s - kaikki * .3, 0.) * 1.45;   // tasainen usva pois: vain varjon ja valon ero jää näkyviin
  vec3 ulos = col * s * ph * o.x * .00115; float A = 1.;
  // pilvimeri laaksossa: kuljetaan pilvikerroksen läpi, pinta valaistaan auringon puolelta ja reuna häipyy rinteeseen
  if (pm.y > 0. && vn.y < -.004) { float hi = pm.x + pm.y * 1.7, lo = pm.x - pm.y * 1.3, ta = max((hi - C.y) / v.y, 0.), tb = min((lo - C.y) / v.y, z), rj = min(tb, 9000.); if (rj > ta) { float dt2 = (rj - ta) / 9., T = 1.; vec3 pc = vec3(0.); vec2 ls = normalize(uSun.xz) * pm.y * 1.5;
    for (int i = 0; i < 9; i++) { vec3 p = C + v * (ta + dt2 * (float(i) + j)); float H = pinta(p.xz), de = clamp((H - p.y) / (pm.y * .55), 0., 1.); if (de < .01) continue; float a = 1. - exp(-de * min(dt2 * lv, 220.) * .02), sh = clamp(.62 + (H - pinta(p.xz + ls)) / (pm.y * 1.1), 0., 1.), k = clamp((p.y - pm.x) / pm.y * .5 + .6, .15, 1.); vec3 cc = (mix(uFogCol * .62, uFogSun * 1.25 + col * .02, sh * k) + uFogSun * pow(max(m, 0.), 6.) * .5) * o.w; pc += cc * a * T; T *= 1. - a; if (T < .02) break; }
    float et = smoothstep(9000., 4200., ta); pc *= et; T = mix(1., T, et); ulos = ulos * mix(T, 1., .6) + pc; A = T; } }
  // timanttipöly: valokeha, sivuauringot ja pilari syntyvät ilmassa olevista jääkiteistä, joten ne näkyvät myös vuorten ja metsän edessä
  if (ha > .01) { float e = 1. - exp(-max(z * lv - 12., 0.) / 300.), ang = acos(clamp(m, -1., 1.)), h = vn.y; if (z < 8500.) ulos += keha(vn, ang) * ha * e * (uFogSun * .5 + .5); }
  gl_FragColor = vec4(ulos, A);
}` });
    this.b = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: VS, uniforms: { ...S, t: { value: null } }, fragmentShader: D + 'uniform sampler2D t; void main(){ float z = zz(vUv), w = 0.; vec4 s = vec4(0.); for (int x = -2; x <= 1; x++) for (int y = -2; y <= 1; y++) { vec2 u = vUv + (vec2(x, y) + .5) * px; float k = 1. / (.03 + abs(zz(u) - z) / z * 6.); s += texture2D(t, u) * k; w += k; } gl_FragColor = s / w; }' });
  }
  size(w, h) { this.a?.dispose(); this.c?.dispose(); const O = { type: THREE.HalfFloatType, depthBuffer: false }; this.a = new THREE.WebGLRenderTarget(w >> 1, h >> 1, O); this.c = new THREE.WebGLRenderTarget(w >> 1, h >> 1, O); }
  // palauttaa keilojen kuvan tai null
  piirra(post, cam, valo, t) {
    const S = valo?.sun, uusi = UUSI.kartat.includes(W.MAP.id), A = uusi && AIKA2[valo?.aika] || AIKA[valo?.aika]; if (!this.on || !A || !U.uVs.value || !U.uVk.value || !(S.intensity > .02) || U.uSun.value.y < .02) return null; const m = this.m.uniforms, e = cam.projectionMatrix.elements;
    m.dt.value = post.main.depthTexture; m.pr.value.set(1 / e[0], 1 / e[5], e[10], e[14]); m.px.value.set(1 / this.a.width, 1 / this.a.height); m.sm.value.copy(S.shadow.matrix); m.cw.value.copy(cam.matrixWorld); m.col.value.copy(S.color).multiplyScalar(S.intensity); m.o.value.set(A[0], A[1], A[2], valo.aika === 'yo' ? .32 : 1); m.time.value = t % 9000; m.ha.value = uusi && valo.aika === 'paiva' ? 1.2 : 0; const P = valo.pilvi; P ? m.pm.value.set(P[0], P[1], 0, 0) : m.pm.value.set(0, 0, 0, 0);
    post.pass(this.m, this.a); this.b.uniforms.t.value = this.a.texture; post.pass(this.b, this.c); return this.c.texture;
  }
}
