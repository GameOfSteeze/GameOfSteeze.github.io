// Yksi yhteinen tapa piirtää monta samanlaista esinettä (puut, pensaat, penkit, kivet, liput, tuolit): läheltä tarkkana, kaukaa kevyempänä.
// Mikään ei vaihdu eikä ilmesty kerralla: tasot menevät rajalla limittäin ja kuvapisteet siirtyvät vähitellen tasolta toiselle, ja uloin raja häipyy pois samoin.
import * as THREE from 'three';
import { U } from './shared.js';
const MV = 5.5;   // listat päivitetään parin metrin välein: näin paljon ennen rajaa esine on jo mukana
U.uKar ||= { value: 1 };   // kaukorajan kerroin: laskee ja nousee liukuen, kun kone säätää kuormaa
// haalistuva kopio materiaalista. hv = [ilmestyy a, b, häipyy a, b] yksikköinä, joissa matka on jaettu luvulla k0 + k1 * esineen koko
export function haivyta(mat, hv, hk) {
  const m = mat.clone(), u1 = { value: hv }, u2 = { value: hk }, K = mat.customProgramCacheKey(); m.userData = { ...mat.userData, h0: mat };
  m.onBeforeCompile = (s, r) => { mat.onBeforeCompile(s, r); s.uniforms.uHv = u1; s.uniforms.uHk = u2; s.uniforms.uPuu = U.uPuu; s.uniforms.uKar = U.uKar;
    s.vertexShader = s.vertexShader.replace('void main() {', `uniform vec4 uHv, uHk, uPuu; uniform float uKar; varying vec2 vHv;
void main() { vHv = vec2(1., 0.);
#ifdef USE_INSTANCING
  if (uPuu.z > .5) { float he = distance(instanceMatrix[3].xz, uPuu.xy) / (uHk.x + uHk.y * length(instanceMatrix[1].xyz)), hk = uHk.z > .5 ? uKar : 1.; vHv = vec2(uHv.y > 0. ? smoothstep(uHv.x, uHv.y, he) : 1., smoothstep(uHv.z * hk, uHv.w * hk, he)); }
#endif`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec2 vHv;
void main() { if (vHv.x < 1. || vHv.y > 0.) { float hh = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (hh >= vHv.x || hh < vHv.y) discard; }`); };
  m.customProgramCacheKey = () => K + '|haive'; return m;
}
// list: [{ x, z, s, M, cut }], tasot: InstancedMesh-listat tarkimmasta kevyimpään, R: kunkin tason ulkoraja, k: [k0, k1], jolla matka jaetaan
// kova: heikoin taso, jossa ei häivytetä. karsi: uloin raja seuraa koneen kuormaa. elava: paikat muuttuvat joka ruudulla
export class Sarja {
  constructor(list, tasot, { R, k = [1, 0], f = .17, kauko = .3, karsi = false, kova = false, elava = false }) { Object.assign(this, { list, R, k, f, kauko, karsi, kova, elava, at: [1e9, 0, 1], T: [], B: [] }); tasot.forEach(t => this.lisaa(t)); }
  // uusi kevyempi taso (myös myöhemmin taustalta valmistuva)
  lisaa(L) { const t = { L, v: new THREE.Vector4(0, 0, 1e6, 2e6), k: new THREE.Vector4(this.k[0], this.k[1], 0, 0) }; this.T.push(t); for (const o of L) { o.userData.m0 = o.material; if (!this.kova) o.material = haivyta(o.material, t.v, t.k); } this.rajat(); }
  rajat() { const n = this.T.length, R = this.R, f = this.f; this.T.forEach((t, i) => { const v = i === n - 1, r = R[v ? R.length - 1 : i], a = i ? this.B[i - 1] : [0, 0], b = this.B[i] = this.kova ? [r, r] : v ? [r * (1 - this.kauko), r] : [r * (1 - f), r * (1 + f)]; t.v.set(a[0], a[1], b[0], b[1]); t.k.z = v && this.karsi ? 1 : 0; }); this.at[0] = 1e9; }
  // kaikki: karttanäkymä, kaikki näkyviin kevyimmällä tasolla
  update(p, kaikki = false) {
    const K = this.karsi ? U.uKar.value : 1, a = this.at, T = this.T, n = T.length; if (!this.elava && kaikki === this.ka && Math.hypot(p.x - a[0], p.z - a[1]) < 3 && Math.abs(K - a[2]) < .01) return; if (kaikki !== !!this.ka) { this.rajat(); if (kaikki) T[n - 1].v.set(0, 0, 1e6, 2e6); } a[0] = p.x; a[1] = p.z; a[2] = K; this.ka = kaikki;
    const c = new Array(n).fill(0), [k0, k1] = this.k, B = this.B, pz = p.z - (this.kova ? 0 : 8), put = (i, M) => { for (const o of T[i].L) o.setMatrixAt(c[i], M); c[i]++; };
    for (const e of this.list) { if (e.cut) continue; const s = k0 + k1 * (e.s || 1), D = Math.hypot(e.x - p.x, e.z - pz), d = D / s, m = this.kova ? 0 : MV / s; if (kaikki) { if (D < 1500) put(n - 1, e.M); continue; }
      for (let i = 0; i < n; i++) { if (i && d < B[i - 1][0] - m) break; if (d > B[i][1] * (i === n - 1 ? K : 1) + m) continue; put(i, e.M); if (this.kova) break; } }
    T.forEach((t, i) => { for (const o of t.L) { o.count = c[i]; o.visible = c[i] > 0; o.instanceMatrix.needsUpdate = true; } });
  }
}
