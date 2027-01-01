// Valokuvatut huoneet ikkunoiden takana (Poly Haven, CC0): kuva heijastetaan huoneen seiniin, joten näkymä liikkuu oikein katsojan mukana.
import * as THREE from 'three';
const tyhja = () => { const t = new THREE.DataTexture(new Uint8Array([120, 88, 58, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export const uH = { uHK: { value: tyhja() }, uHA: { value: tyhja() } }; let haettu = false;
export function haeHuoneet() { if (haettu) return; haettu = true; for (const [u, f] of [['uHK', 'huone_k'], ['uHA', 'huone_a']]) new THREE.TextureLoader().load(`tex/${f}.webp`, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const v = uH[u].value; uH[u].value = t; v.dispose(); }); }
// ro = kohta ikkunassa (x keskeltä, y lattiasta, 0), rd = katse (z sisään), b = (puolileveys, korkeus, syvyys), px = pikselin koko metreinä
export const HUONE = `uniform sampler2D uHK, uHA;
vec3 huone(int laji, float id, vec3 ro, vec3 rd, vec3 b, float px, out vec3 p){ vec3 r = vec3(abs(rd.x) < .001 ? .001 : rd.x, abs(rd.y) < .001 ? .001 : rd.y, rd.z), t3 = vec3(((r.x < 0. ? -b.x : b.x) - ro.x) / r.x, ((r.y < 0. ? 0. : b.y) - ro.y) / r.y, b.z / r.z); p = ro + rd * min(t3.x, min(t3.y, t3.z)); vec3 q = p - vec3(0., b.y * .5, .06); float L = length(q); q /= max(L, .01);
  vec2 uv = vec2(atan(q.x, max(q.z, .0)) / 3.14159 + .5, clamp((asin(clamp(q.y, -1., 1.)) * 57.2958 + 50.) / 90., 0., 1.)); uv.x = id > 7.5 ? 1. - uv.x : uv.x; id = mod(id, 8.); float lod = log2(max(px * 330. / max(L, .8), .001)); vec2 n = laji == 0 ? vec2(2., 4.) : vec2(4., 2.); if (laji == 1) lod -= 1.; lod = clamp(lod, 0., 5.);
  vec2 s = vec2(mod(id, n.x), n.y - 1. - floor(id / n.x)); vec2 e = vec2(.006) * exp2(lod); uv = clamp(uv, e, 1. - e); uv = (s + uv) / n; vec3 c = (laji == 0 ? textureLod(uHK, uv, lod) : textureLod(uHA, uv, lod)).rgb; float l = dot(c, vec3(.3, .6, .1)); return mix(vec3(l), c, .82) * mix(.55, 1.25, smoothstep(.0, .55, l)) / (1. + .55 * l); }
`;
