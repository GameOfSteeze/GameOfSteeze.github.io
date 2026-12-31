// Maaston verkko tarkkuustasoineen ja lumen, latu-uran ja kallion varjostus.
import { Nippu, Niput } from './nippu.js';
import { marks } from './landmarks.js';
import { sites } from './sites.js';
import * as THREE from 'three';
import { Lod } from './lod.js';
import * as W from './world.js';
import { std, U, ROCK_FN } from './shared.js';
import { vuoriverkko } from './vuoret.js';
import { vuoripinta, vuoriaurinko } from './vuoripinta.js';
import { smooth, clamp } from './util.js';

// Ohi ajavan junan ikkunoiden valo lumella: kaksi janaa hännästä veturiin, ikkunat raidoittavat valoa lähellä
export const JUNA = `vec3 junavalo(vec3 p, vec3 n){ vec3 a = uJuA - uJuB, b = uJuB - uJuC, m = p - vec3(0., 1.6, 0.); float ta = clamp(dot(m - uJuB, a) / dot(a, a), 0., 1.), tb = clamp(dot(m - uJuC, b) / dot(b, b), 0., 1.); vec3 qa = uJuB + a * ta - m, qb = uJuC + b * tb - m; float da = dot(qa, qa), db = dot(qb, qb); vec3 q = da < db ? qa : qb; float r2 = min(da, db); if (r2 > 260.) return vec3(0.); float s = da < db ? ta * length(a) : tb * length(b), w = mix(1., .55 + .9 * smoothstep(-.35, .5, sin(s * 3.79)), smoothstep(90., 9., r2)); return vec3(1., .5, .17) * max(dot(n, normalize(q)) * .8 + .2, 0.) * w * smoothstep(260., 60., r2) * smoothstep(2.2, 5.5, r2) / (3.5 + r2) * 17.; }`;
// Neon ja jäälyhdyt: värilliset lamput 7 metrin lokeroissa (rivi 0 = paikka ja teho, rivi 1 = väri, rivi 2 = rinteen keskilinja, puolileveys, korkeus ja kaarre)
export const NEON = `vec3 neon(vec3 p, vec3 n){ vec3 s = vec3(0.); float k = floor(-p.z / 7.); for (int j = -2; j <= 2; j++) { int i = int(k) + j; if (i < 0 || i > 255) continue; vec4 a = texelFetch(uNeT, ivec2(i, 0), 0); if (a.w <= 0.) continue; vec3 L = a.xyz - p; float r2 = dot(L, L); if (r2 > 260.) continue; vec3 l = L / sqrt(r2); s += texelFetch(uNeT, ivec2(i, 1), 0).rgb * a.w * max(dot(n, l) * .8 + .2, 0.) / (3. + r2) * smoothstep(260., 60., r2); } return s * uNeK; }`;
// Jään peilikuva: valot venyvät pystyjuoviksi, talojen ikkunat ja katonreunat lasketaan kadun seinätasoista
const JAAHEIJ = `vec4 raitio(vec3 p){ float u = -p.z / 7. - .5, i = floor(u); vec4 a = texelFetch(uNeT, ivec2(int(clamp(i, 0., 255.)), 2), 0), b = texelFetch(uNeT, ivec2(int(clamp(i + 1., 0., 255.)), 2), 0); return mix(a, b, u - i); }
  float juova(vec3 D, vec3 R, float r){ vec2 h = normalize(R.xz); float x = dot(normalize(D.xz), vec2(-h.y, h.x)), dv = D.y / r - R.y; return dot(D.xz, h) < 0. ? 0. : exp(-x * x * 520.) * exp(-dv * dv * 11.); }
  vec4 jaaHeij(vec3 p, vec3 V, vec3 N){ vec3 R = reflect(V, N); R.y = abs(R.y) + .02; vec4 q = raitio(p); vec3 s = vec3(0.); float d = -p.z;
    float k = floor((d - 12.) / 14. + .5); for (int j = -1; j <= 4; j++) { float i = k + float(j); if (i < 0. || i > 127.) continue; vec3 D = texelFetch(uLyT, ivec2(int(i), 0), 0).xyz - p; if (D.y < -50.) continue; float r = length(D); s += vec3(1., .43, .11) * uLyK * juova(D, R, r) * 5. / (1. + .012 * r * r); }
    k = floor(d / 7.); for (int j = -1; j <= 7; j++) { int i = int(k) + j; if (i < 0 || i > 255) continue; vec4 a = texelFetch(uNeT, ivec2(i, 0), 0); if (a.w <= 0.) continue; vec3 D = a.xyz - p; float r = length(D); s += texelFetch(uNeT, ivec2(i, 1), 0).rgb * uNeK * juova(D, R, r) * min(a.w, 9.) * .42 / (1. + .008 * r * r); }
    // seinätaso: ikkunarivit, kivimuuri ja katonreuna
    float la = p.x - q.x, Rl = R.x + q.w * R.z, w = q.y + 5.5, occ = 0.; if (abs(Rl) > .02) { float t = (sign(Rl) * w - la) / Rl, dd = -t * R.z, h = t * R.y + .24 * dd, wd = d + dd, bl = .1 + min(.35, t * .012); if (t > 0. && t < 90.) { occ = smoothstep(16., 10., h) * smoothstep(90., 50., t); vec2 g = vec2(wd / 2.7, (h - 1.2) / 2.9), c = floor(g), f = fract(g) - .5; float on = step(.38, fract(sin(dot(c, vec2(12.99, 78.23)) + sign(Rl) * 3.) * 43758.5)), wi = smoothstep(.26 + bl, .26 - bl, abs(f.x)) * smoothstep(.34 + bl, .34 - bl, abs(f.y)); s += vec3(1., .5, .17) * on * wi * smoothstep(1., 3., h) * occ * (.12 + .75 * uNight + .5 * min(uLyK, 1.)) / (1. + .01 * t); } }
    return vec4(s, occ); }`;
export const LYHTY = `vec3 lyhty(vec3 p, vec3 n){ float s = 0., k = floor((-p.z - 12.) / 14. + .5); for (int j = -1; j <= 1; j++) { float i = k + float(j); if (i < 0. || i > 127.) continue; vec3 L = texelFetch(uLyT, ivec2(int(i), 0), 0).xyz - p; float r2 = dot(L, L); if (r2 > 190.) continue; vec3 l = L / sqrt(r2); s += max(dot(n, l) * .85 + .15, 0.) / (1.5 + r2) * smoothstep(190., 40., r2) * (1. + .1 * sin(uTime * 9. + i * 2.) * sin(uTime * 5.3 + i)); } return vec3(1., .43, .11) * s * 38. * uLyK; }`;
export const SPOTS = {};
export const SNOW_F = {
  key: 'snow', vHead: 'attribute vec4 aux; varying vec4 vAux;', vPos: 'vAux = aux;',
  fHead: ROCK_FN + `// kokonaisluvuilla: sini isoista luvuista pyöristyy näytönohjaimella muutamaan arvoon, ja kimallus asettuu raidoiksi
  // repeävän railon aukko (world.js railoA, railoB): sama sahalaita kuin fysiikassa
  uniform vec4 uRA, uRB; float saha(float v) { return abs(fract(v) - .5) * 4. - 1.; } float railoZ(float u) { return 1.1 * saha(u / 7.3 + .2) + .5 * saha(u / 2.9 + .6); }
  bool railossa(vec3 p) { if (uRA.w < .5) return false; float u = p.x - uRA.x, d = -p.z; if (abs(u) > 20. || d < uRA.y - 4. || d > uRB.x) return false; float l = 1. - smoothstep(11., 20., abs(u)); if (uRA.z > 0. && d > uRA.y + railoZ(u) * l * smoothstep(2.4, 5., abs(u - uRB.w)) && d < uRA.y + uRA.z * l + railoZ(u + 31.) * l) return true; return d > uRB.x - 4.1 && abs(u) < uRB.z && p.y < uRB.y; }
  float glitH(vec2 c) { uvec2 v = uvec2(ivec2(c)) * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; return float(v.x >> 8u) / 16777216.; }
  uniform sampler2D uCaveT; uniform float uCaveK, uCaveN; uniform float uStorm, uGlit, uWood, uHp; uniform highp sampler2D uLyT; uniform float uJuK; uniform vec3 uJuA, uJuB, uJuC;
  // rinteen lyhdyt: lämmin valo osuu lumen omiin muotoihin, liekki lepattaa
  ${LYHTY}
  uniform highp sampler2D uNeT; uniform vec4 uKan; uniform float uNeK; float gIce;
  ${NEON}
  ${JAAHEIJ}
${JUNA} varying vec4 vAux;
#define GX (vAux.x * (1. - mix(.94, .6, uHp) * uStorm))
 uniform sampler2D uVuoP, uVuoA, uVuoS; uniform float uVuoK; float gV, gVl, gVo, gVs, gVm, gFd; vec3 gN, gSc; float gRock, gSp;
  // jyrkällä seinällä kuvio luetaan seinän suunnasta, jottei se veny ylhäältä katsottuna
  vec4 sT(sampler2D t, vec3 p, vec3 n, float s, float o) { vec4 y = texture2D(t, p.xz * s + o); float k = smoothstep(.8, .62, n.y); if (k < .01) return y; vec2 w = pow(abs(n.xz), vec2(3.)); w /= w.x + w.y; vec4 a = texture2D(t, p.zy * s + o), b = texture2D(t, p.xy * s + o); return mix(y, vec4(a.r * w.x + b.r * w.y, .5 + (b.g - .5) * w.y - (a.b - .5) * w.x * sign(n.x) * .6, .5 + (a.g - .5) * w.x - (b.b - .5) * w.y * sign(n.z) * .6, a.a * w.x + b.a * w.y), k); }
  // sama kuvio ei toistu ruudukkona: paikallinen satunnainen siirto, kahden siirron väli häivytetään
  vec4 sV(sampler2D t, vec3 p, vec3 n, float s, float o) { vec2 u = p.xz * s + o; if (n.y < .8) return sT(t, p, n, s, o); float k = texture2D(uNoise, u * .11 + p.xz * .013).r * 11., i = floor(k), f = k - i; vec2 dx = dFdx(u), dy = dFdy(u); vec4 a = textureGrad(t, u + sin(vec2(3., 7.) * i) * 7.3, dx, dy), b = textureGrad(t, u + sin(vec2(3., 7.) * (i + 1.)) * 7.3, dx, dy); return mix(a, b, smoothstep(.2, .8, f - .1 * dot(a - b, vec4(1.)))); }
  vec3 lampLight(vec3 p, vec3 n){ vec3 s = vec3(0.); float d = -p.z, k = floor((d - 36.) / ${W.LAMP_GAP}. + .5);
    for (int j = -2; j <= 2; j++) { float i = k + float(j); if (i < 0. || i > 23.) continue;
      vec3 L = vec3(uLX[int(i)], 0., -(36. + i * ${W.LAMP_GAP}.)) - vec3(p.x, 0., p.z); L.y = 9.5 - (L.z) * -.24; float r2 = dot(L, L); vec3 l = L / sqrt(r2);
      float cone = smoothstep(.12, .62, l.y); s += uLampCol * max(dot(n, l), 0.) * cone * 84. / (r2 + 75.) * (1. - smoothstep(16., 40., sqrt(r2))); }
    return s; }`,
  fColor: `if (railossa(vWP)) discard; {
    vec3 wn = normalize(vWN); float dist = length(vWP - cameraPosition); gV = 0.; gVl = 1.; gVo = 1.; gVs = 1.; gVm = 0.; gFd = 0.; if (uVuoK > .5) { vec2 vu = (vec2(vWP.x, -vWP.z) + vec2(7680., 3840.)) / 15360.; vec2 vq = vec2(mix(vu.x, 1. - vu.x, uVuoM.x), vu.y); vec4 va = texture2D(uVuoA, vq); gV = smoothstep(.08, .4, va.g); if (gV > .002) { vec3 vp = texture2D(uVuoP, vq).rgb; gVl = vp.b; gVm = va.b * gV; gVo = mix(1., va.r, gV); gVs = mix(1., texture2D(uVuoS, (vu * 1024. + .5) / 1025.).r, gV); vec2 vn = vp.rg * 2. - 1.; vec3 vm = vec3(vn.x * (1. - 2. * uVuoM.x), sqrt(max(.02, 1. - dot(vn, vn))), vn.y); if (vWP.y > -250.) vm.xz *= uVuoM.y; wn = normalize(mix(wn, vm, gV)); } }
    float rh, rt, rh2, rt2; vec3 r1 = triN(uRock, vWP, wn, .021, rh, rt), r2 = triN(uRock, vWP, wn, .16, rh2, rt2);
    float rh3, rt3; vec3 r0 = triN(uRock, vWP, wn, .0042, rh3, rt3); float nz = texture2D(uNoise, vWP.xz * .011).r, nz2 = texture2D(uNoise, vWP.xz * .07).r; if (uHp > .5 && wn.y < .8) { nz = sT(uNoise, vWP, wn, .011, 0.).r; nz2 = sT(uNoise, vWP, wn, .07, 0.).r; }   // jyrkänteellä kuvio luetaan seinän suunnasta, jotta lumi ei veny kammaksi
    vec3 bS = pow(abs(wn), vec3(4.)); bS /= bS.x + bS.y + bS.z; float rS = texture2D(uRock, vWP.zy * vec2(.0075, .0032), 2.6).r * bS.x + texture2D(uRock, vWP.xz * .0055, 2.6).r * bS.y + texture2D(uRock, vWP.xy * vec2(.0075, .0032), 2.6).r * bS.z; float steep = 1. - wn.y; float th = .31 - (rS - .5) * .75 + (nz - .5) * .2 + (nz2 - .5) * .1 - (rh - .5) * .1 * (1. - .6 * smoothstep(300., 2500., dist));
    gRock = smoothstep(th, th + .055 + dist * .00003, steep) * (1. - vAux.x) * smoothstep(${W.HALF + 5}., ${W.HALF + 18}., abs(vAux.w) + max(0., -vWP.z - 1540.) + max(0., vWP.z));
    gRock = max(gRock, smoothstep(.25, .6, -vAux.z + (nz2 - .5) * .5) * smoothstep(.36, .52, steep + (nz2 - .5) * .16));
    if (gV > .002) gRock = mix(gRock, smoothstep(.44, .56, 1. - gVl + (rS - .5) * mix(.8, .3, uHp) + (rh3 - .5) * mix(.55, .4, uHp) + (nz2 - .5) * .12 + (rh - .5) * .4 * (1. - smoothstep(700., 3200., dist))), gV);
    // lumi
    vec3 n = wn; vec4 a = texture2D(uNoise, vWP.xz * .19), b = sT(uNoise, vWP, wn, .83, .3), c = texture2D(uNoise, vWP.xz * .037); if (uHp > .5 && wn.y < .8) { a = sT(uNoise, vWP, wn, .19, 0.); c = sT(uNoise, vWP, wn, .037, 0.); }
    float near = 1. - smoothstep(20., 90., dist), loose = 1. - GX;
    n.xz -= ((c.gb - .5) * mix(.16, .5, loose) + (a.gb - .5) * mix(.1, .34, loose) * (1. - smoothstep(60., 260., dist)) + (b.gb - .5) * mix(.16, .3, loose) * near);
    // valokuvattu lumipinta: rakeet ja painaumat läheltä, tuulen muovaama hanki kauempaa
    vec4 s1 = sV(uSnow, vWP, wn, .5, 0.), s2 = sV(uSnow, vWP, wn, .137, .3); float kv = smoothstep(.38, .64, texture2D(uNoise, vWP.xz * .0173 + .6).r * .7 + nz2 * .3); float s3 = texture2D(uSnow, vWP.xz * .0125 + s2.r * .02).a, nr1 = 1. - smoothstep(9., 40., dist); n.xz += (s1.gb - .5) * mix(.45, mix(.38, 1., kv), loose) * nr1 + (s2.gb - .5) * mix(.2, mix(.95, .4, kv), loose) * (1. - smoothstep(35., 150., dist));
    // tuulen pakkaama lumi vuorilla
    n += (r0 * .75 * smoothstep(120., 500., dist) + r1 * .4 * smoothstep(50., 160., dist) * (1. - smoothstep(700., 2200., dist))) * loose;
    n.xz *= 1. - .42 * uHp * uStorm * (1. - smoothstep(25., 70., dist));
    // rinnekoneen ura
    float lane = (vAux.w + (nz - .5) * 2.) / 5.4, li = floor(lane), lf = fract(lane); float hsh = fract(sin(li * 91.7) * 437.5);
    float px = vAux.w + vWP.z * (hsh - .5) * .03 + (a.r - .5) * .05, fr = mix(52.4, 60., uHp); float fade = (1. - smoothstep(mix(16., 13., uHp), mix(70., 62., uHp), dist)) * GX; fade *= 1. - smoothstep(.45, 1.5, fwidth(px) * fr * .5);
    float worn = smoothstep(.36, .62, texture2D(uNoise, vWP.xz * vec2(.05, .013)).r); fade *= mix(1., .45, worn); if (uHp > .5) { float pu = texture2D(uNoise, vWP.xz * vec2(.021, .034) + .3).r * .6 + texture2D(uNoise, vWP.xz * vec2(.11, .16)).r * .4; fade *= mix(.95, .3, smoothstep(.46, .62, pu)); }
    float cd = cos(px * fr); n.x -= cd * .46 * fade; float gf = (1. - smoothstep(60., 220., dist)) * GX;
    float br = vWP.z * .9 + hsh * 7., bn = floor(br); n.z += (fract(sin(bn * 12.9 + li * 3.1) * 437.) - .5) * .05 * fade;   // jyrsimen rytmi
    float sd0 = (lf - .5) * 5.4, seam = exp(-27.04 * sd0 * sd0), cr = texture2D(uNoise, vWP.xz * vec2(1.1, .5)).r; n.x -= sd0 * 5.2 * seam * .42 * gf * (.8 + .4 * cr); n.xz -= (b.gb - .5) * seam * .5 * gf;
    float band = sin(px * 6.98) * .5 + .5; n.x -= cos(px * 6.98) * .035 * gf; float lt = (mod(li, 2.) < .5 ? 1. : -1.) * .03 + (hsh - .5) * .03;
    // suksien jäljet: parit, jotka kaartelevat rinnettä alas
    float trk = 0., tg = 0.; for (int j = 0; j < 4; j++) { float fj = float(j), o = -15. + fj * 9.6 + sin(vWP.z * .017 + fj * 2.) * 4., f0 = .085 + fj * .017, am = 2.1 + sin(fj * 4.) * .9, w0 = vAux.w - o - am * sin(vWP.z * f0 + fj * 1.7); float on = smoothstep(.4, .5, texture2D(uNoise, vec2(vWP.z * .0022 + fj * .31, .17 + fj * .23)).r); for (int k = 0; k < 2; k++) { float u = (w0 - (k == 0 ? -.17 : .17)) * 13.; float e = exp(-u * u) * on; trk += e; tg += u * e; } }
    float tf = (1. - smoothstep(25., 85., dist)) * GX * step(abs(vAux.y), .1); trk = min(trk, 1.) * tf; n.x += tg * .55 * tf;
    // kallio
    vec3 rn = wn; rn += (r0 * 2.1 * smoothstep(60., 400., dist) + r1 * 2.3 * (1. - .6 * smoothstep(300., 1400., dist)) + r2 * 1.1 * (1. - smoothstep(30., 180., dist)));
    gN = normalize(mix(n, rn, gRock));
    vec3 snow = vec3(.875, .9, .94) * (.965 + .05 * a.r + .055 * fade * (cd * .0 + sin(px * fr)) + (lt + .018 * (band - .5)) * gf - .08 * trk - .05 * seam * gf);
    snow *= 1. + (s1.r - .5) * .16 * nr1 + (s2.r - .5) * .14 * loose + (s3 - .5) * .2 * mix(.25, 1., loose) * (1. - smoothstep(300., 1400., dist)); snow *= 1. + (kv - .5) * .07 * loose; snow = mix(snow, snow * vec3(.93, .955, 1.), loose * .6);
    vec3 rock = mix(uRkA * 8., uRkB * 3.6, clamp(mix(rt, .25 + .5 * rt3, .6 * smoothstep(220., 900., dist)) * 1.1 + (rh2 - .5) * .7 * (1. - smoothstep(60., 300., dist)), 0., 1.)) * (.2 + .85 * rh + .42 * rh3) * mix(1., .75 + .45 * rh2, 1. - smoothstep(40., 220., dist)); { float ys = vWP.y + (nz - .5) * 46. + (nz2 - .5) * 7., st = texture2D(uNoise, vec2(ys * .013, .37)).r, st2 = texture2D(uNoise, vec2(ys * .06, .71)).r; rock *= .62 + .55 * st + .3 * st2; rock = mix(rock, rock * vec3(1.16, 1., .84), smoothstep(.52, .62, st)); rock *= .72 + .28 * smoothstep(.18, .5, rh); }
    if (dist < 70. && gRock > .01) { float rh5, rt5; vec3 r5 = triN(uRock, vWP, wn, .47, rh5, rt5); float nk = 1. - smoothstep(20., 70., dist); rock *= mix(1., (.38 + 1.05 * rh5) * .86, nk); gN = normalize(gN + r5 * 1.7 * nk * gRock); }
    rock *= .88 * mix(.42, 1.12, smoothstep(.25, .95, gVo));
    if (vAux.z < -.02) rock *= mix(1., .24, min(1., -vAux.z)); if (uLuo.y > 0. && uLuo.x > uLuo.y) rock = mix(rock, vec3(.12, .42, .66) * (.5 + 1. * nz), smoothstep(uLuo.y - 14., uLuo.y, -vWP.z) * smoothstep(uLuo.x + 26., uLuo.x + 12., -vWP.z) * smoothstep(120., 95., abs(vWP.x))); diffuseColor.rgb = mix(snow, rock, gRock);
    // kaukainen metsä: tummat rinteet, joilla lumi pilkottaa puiden välistä
    if (uWood > .01) { float fz = texture2D(uNoise, vWP.xz * .0021).r * .6 + texture2D(uNoise, vWP.xz * .0093).r * .4, fd = smoothstep(.44, .53, fz + (uWood - .6) * .25) * smoothstep(230., 420., dist) * loose * (1. - gRock) * (1. - smoothstep(.45, .6, steep)); vec4 t1 = texture2D(uNoise, vWP.xz * .061), t2 = texture2D(uNoise, vWP.xz * .23); float cw = smoothstep(.34, .62, t1.r * .55 + t2.r * .45); vec3 fc = mix(vec3(.05, .075, .08), vec3(.3, .36, .42), cw * .45); diffuseColor.rgb = mix(diffuseColor.rgb, fc, fd * .95); gN = normalize(gN + vec3(t2.g - .5, 0., t2.b - .5) * 2.2 * fd); }
    if (gVm > .01) { vec4 t1 = texture2D(uNoise, vWP.xz * .0093), t2 = texture2D(uNoise, vWP.xz * .061), t3 = texture2D(uNoise, vWP.xz * .23); float dn = 1. - smoothstep(700., 3000., dist), fd = smoothstep(.36, .56, gVm + (t1.r - .5) * .5 + (t2.r - .5) * .9 * mix(.5, 1., dn)); float cw = smoothstep(.36, .66, t2.r * .5 + t3.r * .5); vec3 fc = mix(vec3(.016, .04, .036), vec3(.3, .4, .46), cw * mix(.1, .34, dn)); diffuseColor.rgb = mix(diffuseColor.rgb, fc, fd * .94); gRock = max(gRock, fd); gFd = fd; gN = normalize(gN + vec3(t3.g - .5, 0., t3.b - .5) * 2.4 * fd * dn + vec3(t2.g - .5, 0., t2.b - .5) * 1.6 * fd); }
    // betoniportaat: askelmat ja lumi kulmissa
    if (vAux.z > .01) { float sd = fract(-vWP.z / .7), st = smoothstep(.0, .07, sd) * (1. - smoothstep(.93, 1., sd)); vec3 cc = vec3(.24, .25, .26) * (.8 + .4 * a.r) * mix(.35, 1., st); cc = mix(cc, snow, smoothstep(.72, .9, texture2D(uNoise, vWP.xz * vec2(.21, .5)).r + .3 * sd) * .9); float cm = smoothstep(.35, .65, vAux.z); diffuseColor.rgb = mix(diffuseColor.rgb, cc, cm); gN = normalize(mix(gN, vec3(0., 1., mix(-.7, .25, st)), cm * .6)); }
    // hyppyrin nokan väriviiva, ruiskutettu ja kulunut
    float pn = texture2D(uNoise, vWP.xz * 1.7).r * .6 + texture2D(uNoise, vWP.xz * 6.).r * .4; diffuseColor.rgb = mix(diffuseColor.rgb, vAux.y > 0. ? vec3(.93, .33, .05) : vec3(.02, .3, .72), smoothstep(.25, .6, abs(vAux.y) - pn * .55) * .85);
    // jää: kanaali lähes kokonaan, neonkadulla jäätyneitä lätäköitä. Lumi on ajautunut reunoille ja kieluiksi.
    gIce = 0.; { float d = -vWP.z; bool kn = uKan.y > 0. && d > uKan.x && d < uKan.y, nk = uKan.w > 0. && d > uKan.z && d < uKan.w; if (kn || nk) { vec4 q = raitio(vWP); float l = abs(vWP.x - q.x) / q.y, n1 = texture2D(uNoise, vWP.xz * vec2(.05, .021)).r, n2 = texture2D(uNoise, vWP.xz * vec2(.31, .13)).r, n3 = texture2D(uNoise, vWP.xz * 1.3).r;
      float m = n1 * .6 + n2 * .28 + n3 * .12, m2 = texture2D(uNoise, vWP.xz * vec2(.031, .0095) + .37).r * .85 + n2 * .11 + n3 * .04; gIce = kn ? smoothstep(uKan.x, uKan.x + 9., d) * smoothstep(uKan.y, uKan.y - 9., d) * smoothstep(.62, .53, m + .26 * smoothstep(.62, 1., l)) : smoothstep(uKan.z, uKan.z + 8., d) * (d < uKan.y ? smoothstep(uKan.x, uKan.x - 9., d) : smoothstep(uKan.y, uKan.y + 8., d)) * smoothstep(uKan.w, uKan.w - 8., d) * smoothstep(.465, .405, m2 + .2 * smoothstep(.6, 1., l)); gIce *= smoothstep(1.02, .95, l) * smoothstep(.9, .945, wn.y) * smoothstep(.62, .3, vWP.y - q.z) * step(abs(vAux.y), .1);
      if (gIce > .01) { vec2 c = vWP.xz * .13; vec4 k1 = texture2D(uNoise, c), k2 = texture2D(uNoise, vWP.xz * .037 + .3); float cr = exp(-abs(k1.r - .5) * 90.) * smoothstep(.45, .6, k2.g) + .6 * exp(-abs(k2.b - .5) * 260.), bu = smoothstep(.66, .74, texture2D(uNoise, vWP.xz * .9).r) * smoothstep(.5, .6, k1.g), ra = smoothstep(.55, .75, texture2D(uNoise, vWP.xz * vec2(3.1, .17)).r) * .5;
        vec3 ic = mix(vec3(.018, .06, .085), vec3(.05, .17, .2), k2.r * .7 + k1.b * .3); ic = mix(ic, vec3(.5, .66, .72), clamp(cr * .55 + bu * .3 + ra * .16, 0., .8)); diffuseColor.rgb = mix(diffuseColor.rgb, ic, gIce); gN = normalize(mix(gN, wn + vec3(k1.g - .5, 0., k1.b - .5) * .045 + vec3(texture2D(uNoise, vWP.xz * .55).g - .5, 0., texture2D(uNoise, vWP.xz * .55).b - .5) * .03, gIce)); } } }
    gSp = 0.; gSc = vec3(1.); if (dist < 80. && gIce < .5 && gRock < .9 && uSun.y > -.02) { vec3 vd = normalize(cameraPosition - vWP); float lv = max(0., log2(dist / 5.)), l0 = floor(lv), lk = lv - l0;
      float gK = uLuo.y > uLuo.x && -vWP.z > uLuo.x + 6. && -vWP.z < uLuo.y - 6. ? 1.7 : uGlit;
      // jokaisella rakeella on oma kallistus: se välähtää vain, kun se peilaa auringon silmään. Vastavaloon kimallus tihenee itsestään auringon sillaksi.
      vec3 hv = normalize(uSun + vd); vec2 hs = hv.xz / max(hv.y, .08) - gN.xz / max(gN.y, .3) * .8; float hl = length(hs); hs *= min(1., 1.1 / max(hl, .001));
      for (int i = 0; i < 2; i++) for (int k = 0; k < (dist < 15. ? 2 : 1); k++) { float sc = (k == 0 ? 120. : 67.) / exp2(l0 + float(i)); vec2 q = vWP.xz * sc + float(k) * 37.3, cell = floor(q); float h1 = glitH(cell), h2 = fract(h1 * 517.3), h3 = fract(h1 * 91.7), h4 = fract(h1 * 1733.1); vec2 o = fract(q) - .5 - (vec2(h3, fract(h1 * 37.1)) - .5) * .5;
        vec2 ft = vec2(h2 + h4 - 1., h3 + fract(h1 * 263.9) - 1.) * .85; float g = smoothstep(.085, .03, length(ft - hs)) * smoothstep(.5, .12, length(o)) * (i == 0 ? 1. - lk : lk); gSp += g * (.6 + 5. * h4 * h4 * h4); gSc = mix(gSc, .55 + .9 * clamp(abs(fract(h3 * 7. + vec3(0., .67, .33)) * 6. - 3.) - 1., 0., 1.), step(.01, g) * .35); }
      gSp *= gK * (1. - .7 * uNight) * (1. - gRock) * (1. - smoothstep(40., 80., dist)); }
  }`,
  fNormal: 'normal = normalize((viewMatrix * vec4(gN, 0.)).xyz);',
  fRough: 'roughnessFactor = mix(mix(.78, .92, gRock), .13, gIce);',
  fEmis: 'if (uNeK > .01 && -vWP.z > uKan.z - 12. && uKan.w > 0.) totalEmissiveRadiance += diffuseColor.rgb * neon(vWP, gN); if (uJuK > .5) totalEmissiveRadiance += diffuseColor.rgb * junavalo(vWP, gN) * (.35 + .65 * uNight + .3 * uStorm); if (uLyK > .01) totalEmissiveRadiance += diffuseColor.rgb * lyhty(vWP, gN); if (uCaveK > .5) totalEmissiveRadiance += diffuseColor.rgb * texture2D(uCaveT, vec2((vWP.x + 128.) / 256., (100. - vWP.z) / 1600.)).rgb * (.45 + .55 * gN.y) * uCaveN * (uCaveK > 1.5 ? .5 : 1.); if (uCaveK > 1.5) diffuseColor.rgb *= .46; if (uNight > .01) totalEmissiveRadiance += diffuseColor.rgb * (lampLight(vWP, gN) * .5 + vec3(.5, .7, 1.15) * uFill * (.6 + .4 * gN.y)) * uNight;',
  fOut: `if (gIce > .01) { vec3 vd = normalize(vWP - cameraPosition); float fr = .1 + .9 * pow(1. - clamp(dot(-vd, gN), 0., 1.), 3.); vec4 h = jaaHeij(vWP, vd, gN); outgoingLight = mix(outgoingLight, outgoingLight * (1. - .5 * fr) + reflectedLight.indirectSpecular * (2.2 * (1. - .8 * h.a) - 1.) + h.rgb * fr * 2.2, gIce); }
  { if (gV > .002) { outgoingLight -= (reflectedLight.directSpecular * (1. - gLu) + reflectedLight.indirectSpecular * (1. - .5 * gLu)) * max(gFd * .95, gRock * .5); outgoingLight -= reflectedLight.directDiffuse * (1. - gVs) * (1. - gLu) + reflectedLight.indirectDiffuse * (1. - .76 * gLu) * (1. - gVo) * .75; { vec3 ls = normalize(vec3(uSun.x, .7, uSun.z)); outgoingLight += reflectedLight.indirectDiffuse * (1. - .76 * gLu) * gVo * gV * gRock * (clamp(.35 + 1.5 * dot(gN, ls), .25, 2.1) - 1.) * .8; } outgoingLight = max(outgoingLight, vec3(0.)); } float lum = dot(reflectedLight.directDiffuse, vec3(.33)) * gVs * (1. - gLu) + dot(gKat, vec3(.42)); outgoingLight += gSc * gSp * (lum + .7 * dot(gKat, vec3(.42))) * 11.;
    // valo siroaa lumessa: varjon raja saa kylmän sävyn
    outgoingLight += uShade * .055 * (1. - gRock) * (1. - uNight) * (1. - smoothstep(.0, .5, lum));
    // vastavaloon katsottaessa valo kulkee lumirakeiden läpi: varjopuoli ja harjat hehkuvat kylmänsinisinä, kuopat syvenevät
    { vec3 vd = normalize(vWP - cameraPosition), wn = normalize(vWN); float nl = dot(gN, uSun), nd = 1. - smoothstep(12., 70., length(vWP - cameraPosition)), wr = smoothstep(-.35, .12, nl) * (1. - smoothstep(.12, .5, nl)); outgoingLight += diffuseColor.rgb * vec3(.42, .62, 1.) * wr * (.05 + .16 * pow(max(dot(vd, uSun), 0.), 3.)) * (1. - gRock) * (1. - uNight) * (1. - gLu) * smoothstep(-.02, .2, uSun.y);
      float cv = sT(uSnow, vWP, wn, .5, 0.).r - .5 + (sT(uSnow, vWP, wn, 1.9, 0.).r - .5) * .7;
      // hajavalolla on suunta: taivas valaisee aukeaman puolelta, kuopat ja takapinnat jäävät syvemmiksi. Näin muodot näkyvät myös varjossa ja yöllä.
      vec3 ls = normalize(vec3(uSun.x, .55, uSun.z) + vec3(0., 0., .001)); float dl = dot(gN, ls) - dot(wn, ls), mc = sT(uSnow, vWP, wn, .137, .3).r - .5 + (texture2D(uNoise, vWP.xz * .06).r - .5) * .8, sf = clamp(1. + 1.5 * dl + mc * .42 * (1. - smoothstep(90., 420., length(vWP - cameraPosition))), .45, 1.7), sk = 1. - smoothstep(.02, .45, lum);
      vec3 am = reflectedLight.indirectDiffuse * (1. - .76 * gLu), tn = mix(vec3(.84, .88, 1.05), vec3(1.2, 1.13, 1.02), smoothstep(.6, 1.4, sf)); float al = dot(am, vec3(.25, .6, .15)); outgoingLight += (1. - gRock) * (mix(am, vec3(al) * vec3(.93, .99, 1.12), .62 * sk) * (1. + .14 * sk) * mix(vec3(1.), sf * tn, .35 + .65 * sk) - am); outgoingLight *= 1. + cv * .3 * nd * (1. - gRock) * mix(vec3(1.), vec3(1.12, 1., .86), .8); }
    /*K*/{ // auringon vana hangella: rakeet peilaavat matalaa valoa, ja vastavalossa pinta hehkuu läpi
      vec3 vd = normalize(vWP - cameraPosition); float ds = length(vWP - cameraPosition), nl = max(dot(gN, uSun), 0.), sh = smoothstep(.0, .5, lum / (nl + .12)) * (1. - gRock) * (1. - gLu) * smoothstep(-.01, .06, uSun.y); vec4 gr = texture2D(uNoise, vWP.xz * 1.7), g2 = texture2D(uNoise, vWP.xz * .31); vec3 gm = normalize(gN + vec3(gr.g - .5, 0., gr.b - .5) * .5 * (1. - smoothstep(30., 160., ds)) + vec3(g2.g - .5, 0., g2.b - .5) * .35), hv = normalize(uSun - vd);
      float nh = max(dot(gm, hv), 0.), fr = .03 + .97 * pow(max(1. - max(dot(hv, uSun), 0.), 0.), 5.); outgoingLight += uFogSun * sh * ((pow(nh, 46.) * 7. + pow(nh, 14.) * 2.2) * fr * (.35 + 1.3 * smoothstep(.35, .75, gr.r)) * (1. - .75 * uNight) + pow(max(dot(vd, uSun), 0.), 10.) * .16 * (.6 + .8 * gr.r) * (1. - uNight));
      { float tw = dot(normalize(vd.xz + 1e-4), normalize(uSun.xz)); outgoingLight *= mix(vec3(1.), mix(vec3(.8, .87, 1.0), mix(vec3(.97, .93, .89), vec3(1.1, 1.07, 1.03), smoothstep(.17, .3, uSun.y)), smoothstep(-.7, .95, tw)), (1. - gRock) * (1. - uNight) * (1. - uStorm) * (1. - gLu)); }
      // pilvien varjot vaeltavat kaukaisilla rinteillä
      if (ds > 140. && uStorm < .5) { float cs = smoothstep(.47, .6, texture2D(uNoise, vWP.xz * .00031 + vec2(uTime * .0011, uTime * .0004)).r * .75 + texture2D(uNoise, vWP.xz * .0011 + uTime * .0013).r * .25) * smoothstep(140., 520., ds) * (1. - uNight); outgoingLight -= reflectedLight.directDiffuse * .62 * cs * gVs * (1. - gLu); }
      // tyynelläkin säällä tuulenpuuskat kuljettavat ohutta lumivirtaa pintaa pitkin
      if (uStorm < .5 && ds < 420.) { float gu = (1. - gLu) * smoothstep(.5, .66, texture2D(uNoise, vec2((vWP.x - uTime * 5.) * .0045, vWP.z * .006 + uTime * .004)).r); if (gu > .01) { float w1 = texture2D(uNoise, vec2((vWP.x - uTime * 6.) * .021 + vWP.z * .008, vWP.z * .11)).r, w2 = texture2D(uNoise, vec2((vWP.x - uTime * 9.) * .075, vWP.z * .42 + w1 * .8)).r; float dr = smoothstep(.47, .72, w1 * .58 + w2 * .42) * gu * (1. - .7 * gRock) * smoothstep(1.5, 6., ds) * (1. - smoothstep(260., 420., ds)); outgoingLight = mix(outgoingLight, mix(uFogCol, uFogSun, .35 + .4 * pow(max(dot(vd, uSun), 0.), 3.)) * (1. - .55 * uNight) * mix(.45, 1., smoothstep(.03, .4, lum)), dr * mix(.16, .5, smoothstep(.03, .4, lum))); } } }/*k*/
    // tuuli kuljettaa lunta pinnan yli
    if (uStorm > .01) { float w1 = texture2D(uNoise, vec2((vWP.x - uTime * 13.) * .016 + vWP.z * .006, vWP.z * .085)).r, w2 = texture2D(uNoise, vec2((vWP.x - uTime * 21.) * .05, vWP.z * .31 + w1)).r; if (uHp < .5) outgoingLight = mix(outgoingLight, uFogCol * 1.35, smoothstep(.42, .72, w1 * .62 + w2 * .38) * .75 * uStorm); else { vec3 vd = normalize(vWP - cameraPosition); float ds = length(vWP - cameraPosition), w3 = texture2D(uNoise, vec2((vWP.x - uTime * 26.) * .13, vWP.z * .74 + w2 * 1.4)).r, pu = smoothstep(.36, .62, texture2D(uNoise, vec2((vWP.x - uTime * 9.) * .0062, vWP.z * .011 + uTime * .01)).r), v = w1 * .5 + w2 * .3 + w3 * .2; float dr = smoothstep(.43, .66, v) * mix(.35, 1., pu) * smoothstep(1., 9., ds); outgoingLight = mix(outgoingLight, mix(uFogCol * 1.15, uFogSun * 1.25, .25 + .75 * pow(max(dot(vd, uSun), 0.), 2.5)) * (.8 + .5 * smoothstep(.5, .7, v)), dr * mix(.42, .66, smoothstep(10., 90., ds)) * uStorm); } } }`,
};
// Puhelin ja kannettava: sama lumi, mutta kallio lasketaan vain siellä missä sitä voi olla, yhdestä suunnasta kolmen sijaan
export const LITE = (() => {
  const S = { ...SNOW_F, key: 'snowL', matte: true, fOut: SNOW_F.fOut.replace(/\/\*K\*\/[^]*?\/\*k\*\//, '') }, sw = (k, a, b) => { if (!S[k].includes(a)) throw new Error('lumi: ' + a.slice(0, 40)); S[k] = S[k].replace(a, b); };
  S.fHead = S.fHead.replace(ROCK_FN, `uniform vec3 uRkA, uRkB; uniform float uFill; vec3 gB; float gD;
  vec3 triN(sampler2D t, vec3 p, vec3 n, float s, out float h, out float tone){ float l = log2(max(gD * s * 2.2, 1.)); vec4 X; vec3 r = vec3(0.);
    if (gB.x > gB.y && gB.x > gB.z) { X = textureLod(t, p.zy * s, l); r.zy = X.gb - .5; } else if (gB.y > gB.z) { X = textureLod(t, p.xz * s, l); r.xz = X.gb - .5; } else { X = textureLod(t, p.xy * s, l); r.xy = X.gb - .5; } h = X.r; tone = X.a; return r; }`);
  sw('fColor', 'float rh, rt, rh2, rt2; vec3 r1 = triN(uRock, vWP, wn, .021, rh, rt), r2 = triN(uRock, vWP, wn, .16, rh2, rt2);\n    float rh3, rt3; vec3 r0 = triN(uRock, vWP, wn, .0042, rh3, rt3); float nz = texture2D(uNoise, vWP.xz * .011).r, nz2 = texture2D(uNoise, vWP.xz * .07).r;',
    'float nz = texture2D(uNoise, vWP.xz * .011).r, nz2 = texture2D(uNoise, vWP.xz * .07).r; float rh = .5, rt = .5, rh2 = .5, rt2 = .5, rh3 = .5, rt3 = .5, rS = .5; vec3 r0 = vec3(0.), r1 = vec3(0.), r2 = vec3(0.); gD = dist; bool rk = vAux.x < .995 || abs(vAux.z) > .001; if (rk) { gB = pow(abs(wn), vec3(2.)) + (nz2 - .5) * vec3(.3, 0., -.3); r1 = triN(uRock, vWP, wn, .021, rh, rt); r0 = triN(uRock, vWP, wn, .0042, rh3, rt3); if (dist < 300.) r2 = triN(uRock, vWP, wn, .16, rh2, rt2); rS = textureLod(uRock, gB.x > gB.y && gB.x > gB.z ? vWP.zy * vec2(.0075, .0032) : gB.y > gB.z ? vWP.xz * .0055 : vWP.xy * vec2(.0075, .0032), 3.4).r; }');
  sw('fColor', 'vec3 bS = pow(abs(wn), vec3(4.)); bS /= bS.x + bS.y + bS.z; float rS = texture2D(uRock, vWP.zy * vec2(.0075, .0032), 2.6).r * bS.x + texture2D(uRock, vWP.xz * .0055, 2.6).r * bS.y + texture2D(uRock, vWP.xy * vec2(.0075, .0032), 2.6).r * bS.z; ', '');
  sw('fColor', 'float trk = 0., tg = 0.; for (int j', 'float trk = 0., tg = 0.; if (dist < 85. && GX > .01) for (int j'); sw('fColor', 'texture2D(uNoise, vec2(vWP.z * .0022', 'textureLod(uNoise, vec2(vWP.z * .0022'); sw('fColor', '.17 + fj * .23)).r)', '.17 + fj * .23), 0.).r)');
  sw('fColor', 'if (dist < 70. && gRock', 'if (rk && dist < 50. && gRock');
  return S;
})();
// Kevyt tila: lumi, rinnekoneen ura ja kallio muutamalla kuvahaulla
export const BARE = {
  key: 'snowB', vHead: SNOW_F.vHead, vPos: SNOW_F.vPos,
  fHead: SNOW_F.fHead.replace('int j = -2; j <= 2', 'int j = -1; j <= 1'),
  fColor: `if (railossa(vWP)) discard; { vec3 wn = normalize(vWN); float dist = length(vWP - cameraPosition); gV = 0.; gVl = 1.; gVo = 1.; gVs = 1.; gVm = 0.; gFd = 0.; if (uVuoK > .5) { vec2 vu = (vec2(vWP.x, -vWP.z) + vec2(7680., 3840.)) / 15360.; vec2 vq = vec2(mix(vu.x, 1. - vu.x, uVuoM.x), vu.y); vec4 va = texture2D(uVuoA, vq); gV = smoothstep(.08, .4, va.g); if (gV > .002) { vec3 vp = texture2D(uVuoP, vq).rgb; gVl = vp.b; gVm = va.b * gV; gVo = mix(1., va.r, gV); gVs = mix(1., texture2D(uVuoS, (vu * 1024. + .5) / 1025.).r, gV); vec2 vn = vp.rg * 2. - 1.; vec3 vm = vec3(vn.x * (1. - 2. * uVuoM.x), sqrt(max(.02, 1. - dot(vn, vn))), vn.y); if (vWP.y > -250.) vm.xz *= uVuoM.y; wn = normalize(mix(wn, vm, gV)); } } float nz = texture2D(uNoise, vWP.xz * .011).r; vec4 a = texture2D(uNoise, vWP.xz * .19); float loose = 1. - GX, near = 1. - smoothstep(40., 200., dist);
    gRock = 0.; vec3 rock = vec3(0.), rn = vec3(0.); if (vAux.x < .995 || abs(vAux.z) > .001) { float rh, rt, rs, r2; rn = triN(uRock, vWP, wn, dist < 90. ? .11 : .021, rh, rt); vec4 bn = texture2D(uNoise, vec2(vWP.x + vWP.z * .6, vWP.y * 1.3 + vWP.z * .4) * .017); rs = .5 + (bn.r - .5) * .8; r2 = bn.r; float steep = 1. - wn.y, th = .31 - (rs - .5) * .6 + (nz - .5) * .25;
      gRock = smoothstep(th, th + .06, steep) * loose * smoothstep(${W.HALF + 5}., ${W.HALF + 18}., abs(vAux.w) + max(0., -vWP.z - 1540.) + max(0., vWP.z)); gRock = max(gRock, smoothstep(.25, .6, -vAux.z + (nz - .5) * .5) * smoothstep(.36, .52, steep));
      rock = mix(uRkA * 8., uRkB * 3.6, clamp(mix(rt, r2, .5) * 1.1, 0., 1.)) * (.25 + 1.1 * rh) * (vAux.z < -.02 ? mix(1., .3, min(1., -vAux.z)) : 1.); }
    if (gV > .002) gRock = mix(gRock, smoothstep(.4, .6, 1. - gVl), gV);
    vec3 n = wn; n.xz -= (a.gb - .5) * mix(.1, .34, loose) * near; float px = vAux.w + (a.r - .5) * .05, fd = (1. - smoothstep(10., 45., dist)) * GX, gf = (1. - smoothstep(60., 220., dist)) * GX; n.x -= cos(px * 26.2) * .3 * fd + cos(px * 6.98) * .04 * gf;
    float lf = fract((vAux.w + nz * 2.) / 5.4) - .5; n.x -= lf * 28. * exp(-lf * lf * 790.) * .4 * gf;
    gN = normalize(mix(n, wn + rn * 1.8, gRock)); vec3 snow = vec3(.875, .9, .94) * (.965 + .05 * a.r + .03 * fd * sin(px * 26.2)); if (uLuo.y > 0. && uLuo.x > uLuo.y) rock = mix(rock, vec3(.12, .42, .66) * (.5 + 1. * nz), smoothstep(uLuo.y - 14., uLuo.y, -vWP.z) * smoothstep(uLuo.x + 26., uLuo.x + 12., -vWP.z) * smoothstep(120., 95., abs(vWP.x))); diffuseColor.rgb = mix(snow, rock, gRock);
    if (gVm > .01) { float fd = smoothstep(.36, .56, gVm + (a.r - .5) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.04, .065, .07), vec3(.26, .32, .38), a.r * .5), fd * .92); gRock = max(gRock, fd); gFd = fd; }
    if (vAux.z > .01) { float sd = fract(-vWP.z / .7); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.24, .25, .26) * mix(.35, 1., smoothstep(0., .07, sd)), smoothstep(.35, .65, vAux.z)); }
    diffuseColor.rgb = mix(diffuseColor.rgb, vAux.y > 0. ? vec3(.93, .33, .05) : vec3(.02, .3, .72), smoothstep(.25, .6, abs(vAux.y) - a.r * .4) * .85); gIce = 0.; if (uKan.y > 0. && -vWP.z > uKan.x && -vWP.z < uKan.y && abs(vAux.w) < 23. && wn.y > .93) { gIce = smoothstep(.55, .45, nz * .6 + a.r * .4); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .3, .36) + .1 * a.g, gIce); } }`,
  fNormal: SNOW_F.fNormal, fEmis: SNOW_F.fEmis, fOut: 'if (gV > .002) { outgoingLight -= (reflectedLight.directSpecular * (1. - gLu) + reflectedLight.indirectSpecular * (1. - .5 * gLu)) * max(gFd * .95, gRock * .5); outgoingLight -= reflectedLight.directDiffuse * (1. - gVs) * (1. - gLu) + reflectedLight.indirectDiffuse * (1. - .76 * gLu) * (1. - gVo) * .75; { vec3 ls = normalize(vec3(uSun.x, .7, uSun.z)); outgoingLight += reflectedLight.indirectDiffuse * (1. - .76 * gLu) * gVo * gV * gRock * (clamp(.35 + 1.5 * dot(gN, ls), .25, 2.1) - 1.) * .8; } outgoingLight = max(outgoingLight, vec3(0.)); } outgoingLight += uShade * .055 * (1. - gRock) * (1. - uNight) * (1. - smoothstep(.0, .5, dot(reflectedLight.directDiffuse, vec3(.33))));',
};
export function makeTerrain(scene, q) {
  // paikat, joissa seisoo jotain, lasketaan ennen vapaalaskun muotoja, jotta ne pysyvät erillään
  const MK = marks(), ST = sites(MK); SPOTS.MK = MK; SPOTS.ST = ST; W.offroad([...MK, ...ST.map(b => ({ x: b.x, d: b.d, w: 9, a: 12, b: 12 }))]);
  const mat = std({ roughness: .8, metalness: 0 }, q.bare ? BARE : q.fit ? LITE : SNOW_F); const group = new THREE.Group(); scene.add(group);
  const v = { x: 0, y: 0, z: 0 };
  // yleinen ruudukko: [x0,x1] × [d0,d1], askel s, helma reunoille
  // sama ruudukko pienissä erissä: laskun aikana uusi pala valmistuu usean ruudun kuluessa eikä pysäytä peliä
  const patchGeo = (...a) => { const g = patchGen(...a); let v; while (!(v = g.next()).done); return v.value; };
  function* patchGen(x0, d0, nx, nd, s, fn, skirt, skip) {
    const N = (nx + 1) * (nd + 1), per = 2 * (nx + nd), pos = new Float32Array((N + per) * 3), nor = new Float32Array((N + per) * 3), aux = new Float32Array((N + per) * 4), idx = [];
    const hs = new Float32Array((nx + 3) * (nd + 3)); for (let j = -1; j <= nd + 1; j++) { for (let i = -1; i <= nx + 1; i++) hs[(j + 1) * (nx + 3) + i + 1] = fn(x0 + i * s, d0 + j * s); yield; }
    for (let j = 0; j <= nd; j++) { yield; for (let i = 0; i <= nx; i++) {
      const k = (j * (nx + 1) + i) * 3, x = x0 + i * s, d = d0 + j * s, c = (j + 1) * (nx + 3) + i + 1;
      pos[k] = x; pos[k + 1] = hs[c]; pos[k + 2] = -d;
      const gx = (hs[c + 1] - hs[c - 1]) / (2 * s), gd = (hs[c + nx + 3] - hs[c - nx - 3]) / (2 * s), l = 1 / Math.hypot(gx, 1, gd); nor[k] = -gx * l; nor[k + 1] = l; nor[k + 2] = gd * l;
      const A = (j * (nx + 1) + i) * 4, ax = W.lat(x, d); aux[A + 3] = x - W.cx(d) + (W.MAP.rosot && ax > W.HALF + 1 ? Math.sign(x - W.cx(d)) * 34 * smooth(W.HALF + 1, W.HALF + 9, ax) : 0); if (ax < 44 && d > -20 && d < W.LEN + 60) {
        const f = W.onFeature(x, d); let g = (1 - smooth(W.HALF - 4, W.HALF + 1, ax)) * smooth(.8, .93, l) * smooth(.5, -.5, W.glade(x, d)); aux[A] = g;
        let p = 0; for (const q of W.features) if (q.type === 'kicker' || q.type === 'lip') { const t = d - q.lip; const bl = ['nousu', 'hip', 'tyrkky', 'pudotus'].includes(q.style) ? -1 : 1, X = Math.abs(x - q.x); if (t > (q.style === 'tyrkky' ? -3.2 : -1.1) && t <= .01 && X < q.w / 2 + .3) p = bl; else if ((q.style === 'iso' || q.mega) && t > -9 && t < 0 && Math.abs(X - q.w * .3) < .3) p = .8; else if (q.two && t > -6 && t < 0 && Math.abs(x - q.x + 1.8) < .4) p = -.9; else if (Math.abs(t - q.T) < .8 && Math.abs(x - q.x) < q.w / 2 + 1.5) p = .72; } else if (q.steps) { const t = d - q.d0 - q.up; if (t > 2 && t < q.flat + q.run + .3 && Math.abs(x - W.fx(q, d)) < q.w / 2) aux[A + 2] = 1; } else if (q.type === 'cliff' && d > q.d0 - 1 && d < q.lip + 5 && Math.abs(x - W.fx(q, d)) < q.w / 2 + 5) aux[A + 2] = -smooth(.88, .72, l) * smooth(.6, .85, (d - q.d0) / q.up); aux[A + 1] = p; if (W.BIG) { const t = d - W.BIG.d; if (t > .5 && t < 40) { aux[A + 2] = -smooth(.8, .55, l) * smooth(.5, 2.5, t); aux[A] *= smooth(.55, .8, l); } }
      }
    } }
    for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { if (skip && skip(x0 + (i + .5) * s, d0 + (j + .5) * s)) continue; const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1; if ((i + j) & 1) idx.push(a, b, c, b, e, c); else idx.push(a, b, e, a, e, c); }
    if (skirt) { const ring = []; for (let i = 0; i < nx; i++) ring.push(i); for (let j = 0; j < nd; j++) ring.push(j * (nx + 1) + nx); for (let i = nx; i > 0; i--) ring.push(nd * (nx + 1) + i); for (let j = nd; j > 0; j--) ring.push(j * (nx + 1));
      ring.forEach((a, k) => { const o = (N + k) * 3; for (let c = 0; c < 3; c++) { pos[o + c] = pos[a * 3 + c]; nor[o + c] = nor[a * 3 + c]; } for (let c = 0; c < 4; c++) aux[(N + k) * 4 + c] = aux[a * 4 + c]; pos[o + 1] -= skirt; const b = ring[(k + 1) % per], a2 = N + k, b2 = N + (k + 1) % per; idx.push(a, a2, b, b, a2, b2); }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aux', new THREE.BufferAttribute(aux, 4)); g.setIndex(idx); g.computeBoundingSphere(); return g;
  }
  const add = (g, cast) => { const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = !!cast; m.matrixAutoUpdate = false; m.renderOrder = q.bare ? 0 : 1; group.add(m); return m; };
  const S = 32, X0 = -128, X1 = 128, D0 = -96, D1 = 1696, chunks = [];
  for (let x = X0; x < X1; x += S) for (let d = D0; d < D1; d += S) chunks.push({ x, d, cx: x + S / 2, cd: d + S / 2, core: Math.abs(x + S / 2) < 100, lod: [null, null, null], cur: -1 });
  const steps = [.5, 2, 4];
  // maaston ruudut nippuina: yksi piirtokutsu tarkkuutta kohti
  const nq = l => S / steps[l], nvOf = l => (nq(l) + 1) ** 2 + 4 * nq(l), niOf = l => (nq(l) ** 2 * 2 + 8 * nq(l)) * 3, slots0 = Math.min(chunks.length, (Math.ceil((2 * (q.lod0 + 120)) / S) + 3) * 8), slotN = [slots0, chunks.length, chunks.length], NI = [], free = [[], [], []];
  const nip = l => { if (NI[l]) return NI[l]; const N = NI[l] = new Nippu(mat, { position: [3, Float32Array], normal: [3, Float32Array], aux: [4, Float32Array] }, nvOf(l) * slotN[l], niOf(l) * slotN[l]); N.castShadow = N.receiveShadow = true; N.renderOrder = q.bare ? 0 : 1; N.lajittele = true; N.name = 'maasto' + l; group.add(N); for (let k = 0; k < slotN[l]; k++) free[l].push(N.lisaa({ on: false, n: 0, c: new THREE.Vector3(), r: 0, v: k * nvOf(l), i: k * niOf(l), s: k * niOf(l) * 4, uusi: true })); free[l].reverse(); return N; };
  const ruutu = (g, l) => { const N = nip(l), P = g.attributes.position.count, I = g.index.count, o = P === nvOf(l) && I === niOf(l) ? free[l].pop() : null; if (!o) return add(g, true); N.pisteet(g, o.v); if (o.uusi) { N.jarjestys(g.index.array, I, o.i, o.v); o.uusi = false; } o.n = I; o.c.copy(g.boundingSphere.center); o.r = g.boundingSphere.radius; g.dispose(); return { set visible(v) { o.on = v; }, get visible() { return o.on; }, pois() { o.on = false; o.n = 0; free[l].push(o); } }; };
  const job = (c, l, t1) => { if (c.job?.l !== l) c.job = { l, g: patchGen(c.x, c.d, S / steps[l], S / steps[l], steps[l], W.height, .6 + steps[l] * .5) }; for (;;) { const v = c.job.g.next(); if (v.done) { c.lod[l] = ruutu(v.value, l); c.lod[l].visible = false; c.job = null; return true; } if (performance.now() > t1) return false; } };
  const need = (c, l) => c.lod[l] || (c.job = null, c.lod[l] = ruutu(patchGeo(c.x, c.d, S / steps[l], S / steps[l], steps[l], W.height, .6 + steps[l] * .5), l));
  if (q.bare) { // kaukaiset ruudut yhdellä piirtokutsulla: säästää suoritinta
    const G = chunks.map(c => patchGeo(c.x, c.d, S / 4, S / 4, 4, W.height, 2.6)), nv = G.reduce((a, g) => a + g.attributes.position.count, 0), ni = G.reduce((a, g) => a + g.index.count, 0), B = new THREE.BatchedMesh(chunks.length, nv, ni, mat), I = new THREE.Matrix4(); B.sortObjects = false; B.matrixAutoUpdate = false;
    chunks.forEach((c, i) => { const id = B.addInstance(B.addGeometry(G[i])); B.setMatrixAt(id, I); c.lod[2] = { set visible(v) { B.setVisibleAt(id, v); } }; G[i].dispose(); }); group.add(B);
  } else for (const c of chunks) { need(c, 2); }
  const inA = (x, d) => x > X0 && x < X1 && d > D0 && d < D1, B = [-912, 912, -768, 2448], inB = (x, d) => x > B[0] + 48 && x < B[1] - 48 && d > B[2] + 48 && d < B[3] - 48;
  if (W.MAP.look.cave) ; else if (q.low) add(patchGeo(B[0], B[2], 114, 201, 16, W.height, 60, inA)); else add(patchGeo(B[0], B[2], 228, 402, 8, W.height, 60, inA)); if (W.MAP.tetonit) { const t = vuoriverkko(q.bare ? 3 : q.low || q.fit ? 1.6 : 1.1, B, inB), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(t.nor, 3)); g.setAttribute('aux', new THREE.BufferAttribute(t.aux, 4)); g.setIndex(t.idx); g.computeBoundingSphere(); add(g); }
  else if (!W.MAP.look.cave) add(patchGeo(-7680, -3840, q.bare ? 160 : 320, q.bare ? 147 : 294, q.bare ? 96 : 48, (x, d) => W.macroRaw(x, d, 5), 0, inB));
  vuoripinta(!!W.MAP.tetonit, W.MAP.vuoret); if (!q.bare) { new Lod(group, q, true); new Niput(group); }
  const L0 = q.lod0, L1 = q.lod1; let queue = [];
  return {
    mat, group, dispose() { scene.remove(group); group.traverse(o => o.geometry?.dispose()); },
    update(px, pd, budget = 2, all) {
      vuoriaurinko();
      let made = 0; const slow = budget <= 2 && !all, t1 = performance.now() + 2; let open = true; const list = chunks.map(c => { const dx = Math.max(Math.abs(px - c.cx) - S / 2, 0), dd = Math.max(Math.abs(pd + 14 - c.cd) - S / 2, 0); c.dist = Math.hypot(dx, dd); return c; }).filter(c => c.dist < (all || L1) + 40).sort((a, b) => a.dist - b.dist);
      for (const c of list) { const w = all ? (c.core && c.dist < all ? 1 : 2) : c.dist < L0 ? 0 : c.dist < L1 ? 1 : 2; c.want = w; if (!c.lod[w]) { if (slow ? open && (open = job(c, w, t1)) : made < budget) { if (!slow) need(c, w); made++; } else c.want = c.lod[1] ? 1 : 2; } }
      for (const c of chunks) { const w = c.want ?? 2; if (w !== c.cur) { c.lod.forEach((m, i) => { if (m) m.visible = i === w; }); c.cur = w; } if (c.dist > L0 + 120 && c.lod[0]) { const m = c.lod[0]; if (m.pois) m.pois(); else { group.remove(m); m.geometry.dispose(); } c.lod[0] = null; } c.want = 2; }
      return made;
    }
  };
}
