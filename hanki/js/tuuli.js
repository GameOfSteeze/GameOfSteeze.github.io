// Yhteinen tuuli: sama puuska kulkee rinteen poikki kuusissa, kirsikoissa, männyissä ja lyhdyissä, joten kaikki nojaa samaan aikaan samaan suuntaan.
import { U } from './shared.js';
export const TUULI = `uniform float uPuh; vec2 tuuli(vec2 o, float hh, float ph){ vec2 w = vec2(.93, .37); float g = .5 + .5 * sin(uTime * .8 - dot(o, w) * .06 + 1.7 * sin(uTime * .23)); g *= g; float a = mix(.3, 1.05, uStorm); return (w * (g * .8 + .2 + (.12 + .3 * g) * sin(uTime * 2.1 + ph * 6.3)) + vec2(-w.y, w.x) * .16 * sin(uTime * 1.6 + ph * 9.)) * a * uPuh * hh * hh; }\n`;
// kokonainen puu: runko taipuu korkeuden mukaan, oksat keinuvat ulkoreunalta eniten. Pelkkä paikan funktio, joten runko, kukat ja varjo pysyvät yhdessä.
export const HUOJU_PAA = 'uniform float uTime, uStorm;\n' + TUULI;
export const huoju = (H = 9, k = 1, r = .09) => `{ vec2 o = instanceMatrix[3].xz; float ph = fract(sin(dot(floor(o * 2.), vec2(12.99, 78.23))) * 43758.5), R = length(position.xz), hh = position.y / ${H.toFixed(1)}, aa = atan(position.z, position.x + .0001); vec2 tw = tuuli(o, min(hh, 1.4), ph) * ${k.toFixed(2)}; mat3 iM = mat3(instanceMatrix);
  float g = .5 + .5 * sin(uTime * .8 - dot(o, vec2(.93, .37)) * .06 + 1.7 * sin(uTime * .23)), ke = smoothstep(.8, 5., R) * (.35 + 1.1 * g + 1.6 * uStorm); transformed += (vec3(tw.x, -.12 * dot(tw, tw), tw.y) * iM) / dot(iM[1], iM[1]);
  transformed.y += ke * ${r.toFixed(3)} * (sin(uTime * 1.7 + ph * 20. + 2. * sin(aa * 2.)) + .5 * sin(uTime * 2.9 + R * .9 + ph * 9.)); transformed.xz += ke * ${(r * .7).toFixed(3)} * vec2(sin(uTime * 1.9 + position.y * .6 + ph * 15.), cos(uTime * 1.5 + position.y * .7 + ph * 11.)); }`;
// varjo samaan tahtiin
export const huojuvaVarjo = (m, vPos, key) => { m.onBeforeCompile = s => { s.uniforms.uTime = U.uTime; s.uniforms.uStorm = U.uStorm; s.uniforms.uPuh = U.uPuh; s.vertexShader = s.vertexShader.replace('void main() {', HUOJU_PAA + 'void main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n' + vPos + '\n#endif'); }; m.customProgramCacheKey = () => key; return m; };
// heiluri ripustuspisteestä (y = 0): keinuu itsekseen ja painuu puuskassa. k = suurin kulma noin
// kulma vaakatasossa paikassa o
export const kulma = (k = 1) => `float ph = o.x * 1.7 + o.y * .9, g = .5 + .5 * sin(uTime * .8 - dot(o, vec2(.93, .37)) * .06 + 1.7 * sin(uTime * .23)); g *= g; vec2 an = (vec2(.93, .37) * (.1 * g + (.06 + .11 * g) * sin(uTime * 2.3 + ph)) + vec2(-.37, .93) * (.05 + .07 * g) * sin(uTime * 1.9 + ph * 1.7)) * ${k.toFixed(2)} * (1. + 1.1 * uStorm);`;
export const keinu = (k = 1) => `{ vec2 o = instanceMatrix[3].xz; ${kulma(k)} mat3 iM = mat3(instanceMatrix); vec3 la = (vec3(an.x, 0., an.y) * iM) / dot(iM[1], iM[1]) * length(iM[1]); vec3 wa = vec3(-la.z, 0., la.x), c1 = cross(wa, transformed); transformed += c1 + .5 * cross(wa, c1); }`;

// sama heilahdus mille tahansa materiaalille: kopio, joka liikkuu. ala = ripustuspisteen korkeus mallin omissa mitoissa
export const roikkuu = (ala, k = 1) => `transformed.y -= ${ala.toFixed(4)}; ${keinu(k)} transformed.y += ${ala.toFixed(4)};`;
export function tuuleen(mat, vPos, key) {
  const m = mat.clone(), K = mat.customProgramCacheKey(), on = /tuuli\(/.test(vPos); m.userData = { ...mat.userData };
  m.onBeforeCompile = (s, r) => { mat.onBeforeCompile(s, r); Object.assign(s.uniforms, { uTime: U.uTime, uStorm: U.uStorm, uPuh: U.uPuh }); const v = s.vertexShader; s.vertexShader = (/uniform [^;]*\buTime\b/.test(v) ? '' : 'uniform float uTime;\n') + (/uniform [^;]*\buStorm\b/.test(v) ? '' : 'uniform float uStorm;\n') + (on ? TUULI : '') + v.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n' + vPos + '\n#endif'); };
  m.fog = false; m.customProgramCacheKey = () => K + '|' + key; return m;
}
