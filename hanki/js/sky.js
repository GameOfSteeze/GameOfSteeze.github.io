// Taivas, valaistus ja neljä vuorokaudenaikaa.
import * as THREE from 'three';
import { U, ambient } from './shared.js';
import * as W from './world.js';
import { SATU, UUSI } from './tyylit.js';
const C = h => new THREE.Color(h);
// gr: [kylläisyys, varjojen sävy, valojen sävy]
export const TIMES = {
  aamu:  { el: 6, az: -20, sun: '#ff9f78', si: 4, amb: .8, top: '#1d3a94', mid: '#8a70c4', hor: '#ff9f98', glow: '#ffa06a', cloud: '#ffc2bc', cloudD: '#6a58a4', fog: '#c79ad0', fogS: '#ffb08a', fd: .00008, mist: [-150, 34, .006], night: 0, exp: .84, cov: .5, shade: '#6f70f0', size: 1.6, glit: 1.4, flare: .9, gr: [1.14, '#0a0620', '#fff7f0'] },
  paiva: { el: 17.5, az: 12, sun: '#fff6e8', si: 5.2, amb: .84, top: '#0a3f96', mid: '#2f7fd2', hor: '#9ed4f6', glow: '#fff2cf', cloud: '#ffffff', cloudD: '#9dbfe4', fog: '#8cc0ea', fogS: '#f6f2e2', fd: .00004, mist: [-330, 60, .0003], night: 0, exp: .82, cov: .66, shade: '#8fa6cc', bn: '#f1ece4', bk: .62, ed: .5, halo: 1, size: 1.25, glit: 2.6, flare: .65, gr: [1.05, '#02050b', '#fffbf2'] },
  ilta:  { el: 3.4, az: 9, sun: '#ff9a5c', si: 4.4, amb: .95, top: '#1f2470', mid: '#8a4a8c', hor: '#ff7430', glow: '#ff8a2c', cloud: '#ff7a48', cloudD: '#57306e', fog: '#96608c', fogS: '#ff7a30', fd: .0001, mist: [-380, 60, .0008], night: 0, exp: .86, cov: .4, shade: '#5c5cf0', size: 5.2, glit: 1.6, flare: 1.1, gr: [1.06, '#0a0420', '#fffaf4'] },
  sumu:  { el: 34, az: 24, sun: '#c4d6f2', si: .85, amb: .95, top: '#2c3e58', mid: '#4b6482', hor: '#6e89a4', glow: '#a9bccd', cloud: '#8198b2', cloudD: '#2d3d54', fog: '#566f8e', fogS: '#70879f', fd: .0062, mist: [-300, 160, .001], night: .34, storm: 1, exp: .92, cov: .33, shade: '#5676b4', gr: [1.08, '#02060e', '#f4f9ff'] },
  yo:    { el: 26, az: 150, sun: '#8fa9e0', si: .22, amb: .1, top: '#03060f', mid: '#081225', hor: '#142338', glow: '#8ea6cc', cloud: '#26344f', cloudD: '#0d1526', fog: '#0d182b', fogS: '#17263e', fd: .00012, mist: [-330, 80, .0008], night: 1, exp: .98, cov: .62, shade: '#2c477c', gr: [1.12, '#060814', '#ffffff'] },
};
// Luolissa valo tulee katon aukoista: sama tunnelma joka päivä, yöllä vain jää, kiteet ja lyhdyt hehkuvat
const CAVE = {
  jaa: { el: 66, az: 24, sun: '#bfe6ff', si: .8, amb: .55, top: '#4f9fd0', mid: '#1c5f96', hor: '#0f3f6c', glow: '#bfe8ff', cloud: '#7fc4ea', cloudD: '#1b5d92', fog: '#1d5d8e', fogS: '#3d8fc0', fd: .0021, mist: [-900, 60, .0001], night: .45, exp: .98, cov: .5, shade: '#3f8fd8', glit: 1.8, gr: [1.1, '#010a16', '#f6fbff'], k: 1, flare: 0, cave: 2 },
  kide: { el: 64, az: -26, sun: '#f0e8ff', si: .75, amb: .45, top: '#8a7ab8', mid: '#3a2f48', hor: '#241c30', glow: '#ffdcb0', cloud: '#a08ab0', cloudD: '#3a3048', fog: '#2c2238', fogS: '#5a4356', fd: .0019, mist: [-900, 60, .0001], night: .55, exp: 1.02, cov: .5, shade: '#6a58a8', glit: 1.8, gr: [1.16, '#0a0514', '#fbf8ff'], k: .9, flare: 0, cave: 2 },
};
for (const c of Object.values(CAVE)) c.yo = { ...c, si: c.si * .22, amb: c.amb * .42, night: .9, k: .3, fd: c.fd * .8 };
export const timeOf = n => { const c = CAVE[W.MAP.look.cave]; return c ? TIMES[n].night > .5 ? c.yo : c : { ...TIMES[n], ...SATU[n], ...(UUSI.kartat.includes(W.MAP.id) ? UUSI[n] : {}), ...UUSI.kohta[W.MAP.id]?.[n] }; };
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
export class Sky {
  constructor(scene, renderer, q) {
    this.scene = scene; this.r = renderer;
    // hajavalon sävy koskee vain ulkomaailmaa: sisätilat ja valikot piirretään omina näkyminään ilman sitä
    scene.onBeforeRender = () => { U.uRevo.value = this.revo; U.uAmbA.value.set(...this.A); U.uAmbB.value.set(...this.B); const l = W.MAP.luola; if (l) U.uLuo.value.set(l[0], l[1], W.floorY(l[0]), W.floorY(l[1])); else if (W.MAP.ranni) U.uLuo.value.set(W.MAP.ranni[1], W.MAP.ranni[0], 0, 0); else U.uLuo.value.set(0, -1, 0, 0); }; scene.onAfterRender = () => { U.uRevo.value = 0; U.uAmbA.value.set(1, 1, 1); U.uAmbB.value.set(1, 1, 1); U.uLuo.value.set(0, -1, 0, 0); };
    this.u = { top: { value: C('#fff') }, mid: { value: C('#fff') }, hor: { value: C('#fff') }, glow: { value: C('#fff') }, cloud: { value: C('#fff') }, cloudD: { value: C('#fff') }, cov: { value: .5 }, sunDisc: { value: 1 }, size: { value: 1 }, halo: { value: 0 }, aur: { value: 1 }, uSun: U.uSun, uTime: U.uTime, uNight: U.uNight, uNoise: U.uNoise, env: { value: 0 }, envD: { value: 0 }, uStorm: U.uStorm, uHp: U.uHp, snow: { value: C('#fff') } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `#define RN ${q.bare ? 10 : q.low || q.fit ? 16 : 32}
      varying vec3 v; uniform vec3 top, mid, hor, glow, cloud, cloudD, uSun, snow; uniform float cov, uTime, uNight, uStorm, env, envD, sunDisc, size, halo, aur, uHp; uniform sampler2D uNoise;
      float cl(vec2 p){ return texture2D(uNoise, p).r * .56 + texture2D(uNoise, p * 2.13 + .31).r * .27 + texture2D(uNoise, p * 5.1 + .7).r * .12 + texture2D(uNoise, p * 13. + .1).r * .05; }
      void main(){ vec3 d = normalize(v); float h = d.y, s = max(dot(d, uSun), 0.);
        vec3 c = mix(hor, mid, smoothstep(-.02, .22, h)); c = mix(c, top, smoothstep(.12, .85, h));
        float low = 1. - smoothstep(0., .4, h);
        c += glow * (pow(s, 6.) * .22 * low + pow(s, 40.) * .4 + pow(s, 500.) * 1.6) * (1. - uNight * .8);
        float ang = acos(min(s, 1.)), sr = .0118 * size; vec3 disc = glow * smoothstep(sr * 1.12, sr * .9, ang) * (size > 3. ? 3.4 * (.7 + .3 * smoothstep(-sr, sr, h - uSun.y)) : 30.) * sunDisc;
        if (uNight > .8) { vec3 rx = normalize(cross(uSun, vec3(0., 1., 0.))), ry = cross(rx, uSun); float R = .034; vec2 m = vec2(dot(d, rx), dot(d, ry)) / R; float r = length(m), z = sqrt(max(0., 1. - r * r)), ma = texture2D(uNoise, m * .11 + .37).r * .65 + texture2D(uNoise, m * .31 + .1).r * .35, cr = texture2D(uNoise, m * .9 + .6).r; float su = mix(1., .46, smoothstep(.46, .6, ma)) * (.88 + .24 * cr) * (.72 + .28 * z);
          c += vec3(.62, .74, 1.) * (exp(-ang * 26.) * .5 + exp(-ang * 7.) * .16 + .05 * exp(-ang * 2.6)) * sunDisc; c = mix(c, vec3(1., .97, .9) * su * 3.1, smoothstep(1.03, .97, r) * step(0., dot(d, uSun)) * sunDisc); }
        else if (size <= 3.) c += disc; else c = mix(c, disc, smoothstep(sr * 1.12, sr * .9, ang) * sunDisc) + glow * .5 * exp(-ang * 7.) * sunDisc;
        // jääkiteiden halo: 22 asteen rengas, sivuauringot ja valopilari
        if (halo > .01 && env < .5) { float q = (ang - .384) / .02; vec3 rb = vec3(exp(-pow(q + .45, 2.)), exp(-pow(q, 2.)), exp(-pow(q - .55, 2.))); float outr = smoothstep(.384, .40, ang) * exp(-(ang - .384) * 6.) * .1; c += (rb * vec3(1.1, .95, .85) * .2 + outr) * halo * smoothstep(-.02, .06, h);
          vec2 hd = normalize(d.xz), hs = normalize(uSun.xz); float az = acos(clamp(dot(hd, hs), -1., 1.)) * cos(asin(uSun.y)), dy = h - uSun.y; float t = (az - .392) / .022; vec3 dog = vec3(exp(-pow(t + .5, 2.)), exp(-pow(t, 2.)), exp(-pow(t - .6, 2.))) + .45 * smoothstep(0., 1., t) * exp(-max(t, 0.) * .5); c += dog * exp(-pow(dy / .022, 2.)) * 1.25 * halo; c += glow * exp(-pow(dy / .006, 2.)) * exp(-az * 1.6) * .1 * halo; c += glow * exp(-pow(az / .012, 2.)) * exp(-abs(dy) * 7.) * .3 * halo; }
        if (uNight > .01 && uStorm < .5 && h > 0.) {
          vec3 g = floor(d * 210.); float r = fract(sin(dot(g, vec3(12.99, 78.23, 37.7))) * 43758.5); vec3 f = fract(d * 210.) - .5;
          c += vec3(.8, .9, 1.) * step(.9945, r) * smoothstep(.3, 0., length(f)) * uNight * (r - .994) * 260. * smoothstep(0., .2, h);
          // revontulet: valoverhot kerros kerrokselta, vihreä helma, yläosa turkoosista violettiin ja pinkkiin
          if (aur > .01 && h > .02) { float dth = .5 + .8 * (fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) - .5), sm = 0.; vec3 au = vec3(0.);
            for (int i = 0; i < RN; i++) { float k = (float(i) + dth) / float(RN), al = 1. + k * k * 1.5 + k * .5; vec2 p = d.xz * al / (h + .16);
              float w1 = texture2D(uNoise, p * .021 + vec2(uTime * .0006, .2)).r - .5, w2 = texture2D(uNoise, p * .06 + vec2(.4, uTime * .0011)).r - .5; vec2 q = vec2(dot(p, vec2(.86, .5)), dot(p, vec2(-.5, .86))); float y = q.y + w1 * 7. + w2 * 2.1;
              float e1 = exp(-abs(y + 2.7) * 7.5), e2 = exp(-abs(y + 5.3 + w2 * 2.) * 5.) * .8, e3 = exp(-abs(y - .4 + w1 * 3.) * 6.) * .6, ry = .35 + 1.3 * smoothstep(.32, .72, texture2D(uNoise, vec2(q.x * .33 + w1 * 2.2 + uTime * .0022, .37 + w2 * .02)).r);
              float pa = smoothstep(.3, .62, texture2D(uNoise, p * .013 + vec2(uTime * .0011, .73)).r), br = (e1 + e2 + e3) * ry * (.25 + pa) * exp(-k * 2.1) * smoothstep(0., .07, k);
              vec3 cc = mix(vec3(1., .16, .5), vec3(.05, 1., .42), smoothstep(.0, .13, k)); cc = mix(cc, vec3(.05, .78, .95), smoothstep(.2, .45, k + w1 * .3)); cc = mix(cc, vec3(.52, .16, 1.), smoothstep(.38, .68, k + w2 * .3)); cc = mix(cc, vec3(1., .14, .62), smoothstep(.7, 1., k)); au += cc * br; }
            c += au / float(RN) * 1.55 * aur * uNight * smoothstep(.02, .16, h) * (1. - .55 * smoothstep(.55, 1., h)); }
        }
        float kp = sunDisc < .5 ? 1. : smoothstep(max(sr, uNight * .034) * 1.6, max(sr, uNight * .034) * 1.6 + .11, ang);
        // yläpilvet: jäiset untuvat, jotka venyvät tuulen suuntaan ja hehkuvat auringon ympärillä
        if (h > .02 && uStorm < .5) { vec2 q = d.xz / (h + .22) * .05; q = vec2(q.x * .8 + q.y * .6, q.y * .8 - q.x * .6) + vec2(uTime * .00012, 0.); float w0 = texture2D(uNoise, q * .7).r - .5, st = texture2D(uNoise, vec2(q.x * .35, q.y * 2.6 + w0 * .16)).r * .5 + texture2D(uNoise, vec2(q.x * 1.1 + .3, q.y * 9. + w0 * .4)).r * .3 + texture2D(uNoise, vec2(q.x * 3. + .7, q.y * 23. + w0 * .8)).r * .2, mk = smoothstep(.4, .68, texture2D(uNoise, q * .43 + .57).r); float ci = smoothstep(.42, .7, st) * mk * smoothstep(.03, .2, h);
          c = mix(c, mix(cloud, glow, .35 * pow(s, 3.)) * (1. - .8 * uNight) + glow * pow(s, 10.) * .5 * (1. - uNight), ci * .42 * kp); }
        if (h > .012) { vec2 p = d.xz / (h + .16) * .055 + vec2(uTime * mix(.00035, .006, uStorm), 0.); p.x *= .62; float a = cl(p), b = cl(p + uSun.xz * .012 + vec2(0., .004));
          float dt = texture2D(uNoise, p * 31.).r * .5 + texture2D(uNoise, p * 67. + .4).r * .5 - .5, m = smoothstep(cov, cov + .085, a + dt * .035) * smoothstep(.012, .14, h), th = smoothstep(cov, cov + .2, a), l = clamp(.6 + (a - b) * 8. + s * .25 + dt * .28 - th * .38, 0., 1.);
          vec3 cc = mix(cloudD, cloud, l) + glow * (pow(s, 14.) * .5 + pow(s, 5.) * 1.5 * m * (1. - m) * 2.) * (1. - uNight); m *= kp; c = mix(c, cc, m * .95); if (uStorm > .5) { float dk = cl(p * .6 + uTime * .002); c = mix(c * (.55 + .9 * dk), c, .15); if (uHp > .5) { float az = dot(normalize(d.xz), normalize(uSun.xz)), ra = smoothstep(.34, .6, cl(p * vec2(.5, 1.6) + .21)) * exp(-pow((h - .13) / .1, 2.)); c += glow * (ra * pow(max(az, 0.), 9.) * 1.5 + pow(s, 40.) * .5 + pow(s, 260.) * 1.6); } } }
        if (env > .5) { c = mix(c, vec3(dot(c, vec3(.25, .6, .15))) * vec3(.97, 1., 1.06), envD); if (h < 0.) c = snow; }
        gl_FragColor = vec4(c, 1.); }` });
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), this.mat); m.frustumCulled = false; m.renderOrder = 900; scene.add(m);   // viimeisenä: raskas taivas lasketaan vain siihen, missä se näkyy
    this.mesh = m;
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = !q.bare; if (q.bare) { this.hemi = new THREE.HemisphereLight('#fff', '#fff', 1); scene.add(this.hemi); } this.setShadow(q); this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .05; this.sun.shadow.radius = q.shadow >= 4096 ? 2.6 : 1.8; scene.add(this.sun, this.sun.target);
    this.pm = new THREE.PMREMGenerator(renderer); this.envS = new THREE.Scene(); const e = new THREE.Mesh(m.geometry, Object.assign(this.mat.clone(), { uniforms: this.u, depthTest: false })); e.frustumCulled = false; this.envS.add(e);
  }
  wide(on) { if (!!this.isW === on) return; this.isW = on; if (on) this.q0 ??= { shadow: this.sm, shadowR: this.sr }; this.setShadow(on ? { shadow: Math.max(2048, this.q0.shadow), shadowR: 260 } : this.q0); this.sun.shadow.normalBias = on ? .4 : this.nb ?? .05; }
  setShadow(q) { const s = this.sun.shadow, r = q.shadowR; s.mapSize.set(q.shadow, q.shadow); Object.assign(s.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r > 200 ? 900 : 420 }); s.camera.updateProjectionMatrix(); if (s.map) { s.map.dispose(); s.map = null; } this.sr = r; this.sm = q.shadow; }
  set(name) {
    const t = timeOf(name); this.A = t.A || [1, 1, 1]; this.B = t.B || [1, 1, 1]; this.u.aur.value = t.aur ?? 1; this.name = name; U.uCaveK && (U.uCaveK.value = t.cave || (W.MAP.luola ? 1 : 0), U.uCaveN.value = t.k ?? 1); this.t = t; const u = this.u;
    for (const k of ['top', 'mid', 'hor', 'glow', 'cloud', 'cloudD']) u[k].value.set(t[k]); u.cov.value = t.cov; U.uNight.value = t.night; U.uStorm.value = t.storm || 0; u.sunDisc.value = t.storm ? 0 : 1; u.size.value = t.size || 1; u.halo.value = t.halo || 0; U.uGlit.value = t.glit || 1; this.revo = t.storm || t.cave ? 0 : t.night === 1 ? (t.revo ?? 1) : 0;
    const e = t.el * Math.PI / 180, a = t.az * Math.PI / 180; U.uSun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
    U.uFogCol.value.set(t.fog); U.uFogSun.value.set(t.fogS); U.uFogD.value = t.fd; U.uMist.value.set(...t.mist, t.repe ? .58 : 0); U.uShade.value.set(t.shade);
    U.uHp.value = UUSI.kartat.includes(W.MAP.id) ? 1 : 0; U.uSunC.value.set(t.sun).multiplyScalar(Math.min(1.5, .1 * t.si) + .12); U.uSkyC.value.set(t.fog).multiplyScalar(t.night > .5 ? .5 : .75); U.uLyK.value = UUSI.kartat.includes(W.MAP.id) ? { aamu: .6, paiva: .03, ilta: 1.15, sumu: 1.3, yo: .35 }[name] : 0; U.uNeK.value = U.uLyK.value > 0 && (W.MAP.neon || W.MAP.jaa) ? { aamu: .55, paiva: .08, ilta: 1, sumu: 1.25, yo: 1 }[name] : 0; this.sun.shadow.intensity = 1 - .15 * (t.night || 0); this.sun.shadow.bias = t.el < 10 ? -.0011 : -.0004; this.nb = t.el < 10 ? .16 : .05; if (!this.isW) this.sun.shadow.normalBias = this.nb; this.sun.color.set(t.sun); this.sun.intensity = t.si; this.r.toneMappingExposure = t.exp * (name === 'yo' && W.MAP.id === 'neulat' ? .82 : 1);
    u.snow.value.set(t.mid).lerp(C('#fff'), .25).multiplyScalar(t.night === 1 ? 1 : .75); if (t.bn) u.snow.value.set(t.bn).multiplyScalar(t.bk); u.envD.value = t.ed || 0; u.env.value = 1; u.sunDisc.value = 0;
    this.re = t.repe ? ['sun', 'hor', 'glow', 'fogS'].map(k => [new THREE.Color(t[k]), new THREE.Color(t.repe[k])]) : null; this.rv = -1;
    if (this.rt) this.rt.dispose(); this.rt = this.pm.fromScene(this.envS, .04); this.scene.environment = this.rt.texture; this.scene.environmentIntensity = t.amb * (t.night === 1 ? 3 : 1); u.env.value = 0; u.sunDisc.value = t.storm ? 0 : 1; if (this.hemi) ambient(this.r, this.rt.texture, this.scene.environmentIntensity, this.hemi);
  }
  // Myrskyn pilvi repeää noin 40 s välein: aurinko, taivaanranta ja usva lämpenevät hetkeksi ja sulkeutuvat taas siniseen
  repeama(time, pakko) {
    if (!this.re) return; const s = .5 + .5 * Math.sin(time * .157 - .9), a = pakko ?? Math.min(1, Math.max(0, (s - .62) / .3)), v = a * a * (3 - 2 * a); if (Math.abs(v - this.rv) < .002) return; this.rv = v; const R = this.re, u = this.u, t = this.t;
    this.sun.color.copy(R[0][0]).lerp(R[0][1], Math.min(1, v * 1.6)); this.sun.intensity = t.si + (t.repe.si - t.si) * v; u.hor.value.copy(R[1][0]).lerp(R[1][1], v); u.glow.value.copy(R[2][0]).lerp(R[2][1], v).multiplyScalar(.35 + .65 * v); U.uFogSun.value.copy(R[3][0]).lerp(R[3][1], v);
  }
  // Varjoalue seuraa laskijaa hyppäyksittäin (noin 9 m välein, valmiiksi menosuuntaan), jotta paikallaan olevien varjot voi pitää tallessa.
  // Keskikohta osuu aina varjokartan tekselille valon omassa suunnassa, joten reunat eivät väreile siirtymässä
  update(p) {
    const s = U.uSun.value, st = this.sr * 2 / this.sm, W = this.isW, w = V1.set(p.x, p.y, p.z - this.sr * (W ? 0 : .4)), c = this.vc ??= new THREE.Vector3(1e9, 0, 0), k = s.x * 9 + s.y * 5 + s.z + this.sr + this.sm;
    if (!W && this.vk === k && c.distanceToSquared(w) < (this.harva ? 3600 : 81)) return; const m = V2.subVectors(w, this.vw ??= new THREE.Vector3()); this.vw.copy(w); if (!W && m.lengthSq() < 400) w.addScaledVector(m.normalize(), this.harva ? 0 : 7); this.vk = k; c.copy(w);
    M1.lookAt(s, V2.set(0, 0, 0), UP); M2.copy(M1).transpose(); w.applyMatrix4(M2); w.x = Math.round(w.x / st) * st; w.y = Math.round(w.y / st) * st; w.applyMatrix4(M1);
    this.sun.target.position.copy(w); this.sun.position.copy(w).addScaledVector(s, W ? 380 : 200);
  }
}
