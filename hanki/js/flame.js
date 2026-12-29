// Tuli: tilavuutena laskettu liekki, hehkuvat kipinät ja savu. Liekki on oikeasti kolmiulotteinen, joten sitä voi kiertää.
import * as THREE from 'three';
import { U } from './shared.js';
const VS = 'varying vec3 vp, vo; uniform vec3 size; void main(){ vp = position; vo = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const FS = n => `varying vec3 vp, vo; uniform vec3 size; uniform float t, k, seed; uniform sampler2D n;
float n3(vec3 p){ float i = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); vec2 o = vec2(.371, .737); return mix(texture2D(n, p.xy * .11 + i * o).r, texture2D(n, p.xy * .11 + (i + 1.) * o).r, f); }
// lämpötila pisteessä: kapenee ylöspäin, kielekkeet irtoavat kärjestä
float heat(vec3 p){ float y = p.y; vec3 q = p; float sw = (n3(vec3(p.x * 1.3 + seed, y * 1.4 - t * 1.5, p.z * 1.3)) - .5) * y * 1.5; q.x += sw; q.z += (n3(vec3(p.z * 1.7 + 9., y * 1.6 - t * 1.7, p.x + seed)) - .5) * y * 1.2;
  float a = n3(vec3(q.x * 3.1 + seed, y * 2.3 - t * 2.6, q.z * 2.4)), b = n3(vec3(q.x * 7.5, y * 5. - t * 4.6, q.z * 5. + seed)), c = n3(vec3(q.x * 1.5 + 4., seed, q.z * 1.5 + t * .35));
  float r = length(vec2(q.x, q.z * 1.12)), tall = .42 + .75 * c; float body = 1. - smoothstep(.0, 1., r / mix(1.04, .24, smoothstep(0., tall, y) * .92)); return body * 1.12 + (a - .5) * 2.1 + (b - .5) * .95 - y * (.72 / tall) + .06; }
void main(){ vec3 rd = normalize(vp - vo), s = size, o = vo / s, d = rd / s; o.y = o.y; vec3 a = (vec3(-1., 0., -1.) - o) / d, b = (vec3(1., 1., 1.) - o) / d, mn = min(a, b), mx = max(a, b); float t0 = max(max(max(mn.x, mn.y), mn.z), 0.), t1 = min(min(mx.x, mx.y), mx.z); if (t1 <= t0) discard;
  float N = ${n}., st = (t1 - t0) / N, j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); vec3 col = vec3(0.); float tr = 1., len = st * 2.1 / max(s.x, .2) * max(s.x, .2);
  for (float i = 0.; i < N; i++) { vec3 p = o + d * (t0 + (i + j) * st); float h = heat(p) * k; if (h > .0) { float e = smoothstep(.0, .75, h) * smoothstep(1., .72, p.y) * smoothstep(0., .05, p.y); vec3 c = mix(vec3(.9, .09, .008), vec3(1.6, .46, .05), smoothstep(.05, .42, h)); c = mix(c, vec3(2.1, 1.12, .26), smoothstep(.5, 1.25, h)); c += vec3(.05, .12, .6) * smoothstep(.16, .0, p.y) * .35; float q = e * st / s.x * 1.0; col += tr * c * q * 2.5; tr *= exp(-q * 2.3); } }
  if (tr > .995) discard; gl_FragColor = vec4(col, (1. - tr) * .55); }`;
const G = new THREE.BoxGeometry(2, 1, 2).translate(0, .5, 0);
// w, h, d metreinä; origo tulen pohjassa
export function fire({ w = 1, h = 1, d = w, sparks = 26, low = false, smoke = 0 } = {}) {
  const g = new THREE.Group(), geo = G.clone().scale(w / 2, h, d / 2), un = { t: U.uTime, n: U.uNoise, k: { value: 1 }, seed: { value: Math.random() * 40 }, size: { value: new THREE.Vector3(w / 2, h, d / 2) } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: un, vertexShader: VS, fragmentShader: FS(low ? 11 : 22), transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.renderOrder = 5; g.add(m);
  const n = sparks + smoke, pg = new THREE.BufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([Math.random(), Math.random(), Math.random(), i < sparks ? 0 : 1], i * 4); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); pg.setAttribute('a', new THREE.BufferAttribute(a, 4));
  const pm = new THREE.ShaderMaterial({ uniforms: { ...un, px: { value: innerHeight } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'attribute vec4 a; uniform float t, k, px; uniform vec3 size; varying float l, s; void main(){ s = a.w; float sp = mix(.42 + a.y * .5, .16, s), u = fract(t * sp + a.x * 7.); l = u; vec3 p = vec3((a.y - .5) * size.x * 1.3, size.y * mix(.12 + u * (1. + a.z), .75 + u * 2.6, s), (a.z - .5) * size.z * 1.3); float w = t * 2.3 + a.x * 40.; p.x += sin(w + u * 7.) * .09 * u + s * u * .5; p.z += cos(w * 1.2 + u * 5.) * .08 * u; vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = px / -v.z * mix(.0085 * (1. - u * .6) * k, .28 + u * .9, s); }',
    fragmentShader: 'varying float l, s; void main(){ vec2 q = gl_PointCoord - .5; float r = length(q) * 2.; if (r > 1.) discard; if (s > .5) { float al = pow(max(1. - r, 0.), 1.6) * .1 * smoothstep(0., .15, l) * (1. - l); gl_FragColor = vec4(vec3(.05, .048, .05) * al, al); } else { float e = smoothstep(1., .1, r) * (1. - l) ; gl_FragColor = vec4(vec3(4.5, 1.5, .3) * e, e * .4); } }' });
  const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 6; g.add(pts); g.userData.k = un.k; return g;
}
