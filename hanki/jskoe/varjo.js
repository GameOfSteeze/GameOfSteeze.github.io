// Varjojen välimuisti: kivien, puiden ja talojen varjot piirretään talteen kerran, ja joka ruudulla lisätään vain liikkuvat (laskija, muut, hissit).
// Kuva on sama kuin ennen, mutta varjojen työ putoaa murto-osaan. Talletus uusitaan, kun varjoalue siirtyy tai jokin paikallaan ollut muuttuu.
import * as THREE from 'three';
import { U } from './shared.js';
import { PIENI } from './nippu.js';
// Pehmeä tila (Keskitaso, Korkea, Ultra): kolme varjokarttaa. Liikkuvat omassaan joka ruudulla, paikallaan olevat lähellä (uVs, syvyys uVr) ja
// koko näkymä kaukana (uVk). Varjon reuna on terävä siinä, missä se koskettaa esinettä, ja pehmenee etäisyyden mukaan kuten oikeassa auringonvalossa.
Object.assign(U, { uVo: { value: 0 }, uVs: { value: null }, uVr: { value: null }, uVk: { value: null }, uVA: { value: new THREE.Vector3(1, 1, 1) }, uVB: { value: new THREE.Vector3() }, uVm: { value: new THREE.Vector4(160, 420, .02, 1) } });
const FN = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
uniform float uVo; uniform highp sampler2DShadow uVs, uVk; uniform highp sampler2D uVr; uniform vec3 uVA, uVB; uniform vec4 uVm;   // uVm: alueen leveys m, syvyys m, puolivarjon kasvu, suurin säde m
const vec2 VP[12] = vec2[12](vec2(-.326,-.406), vec2(-.840,-.074), vec2(-.696,.457), vec2(-.203,.621), vec2(.962,-.195), vec2(.473,-.480), vec2(.519,.767), vec2(.185,-.893), vec2(.507,.064), vec2(.896,.412), vec2(-.322,-.933), vec2(-.792,-.598));
float pehmea(vec4 c4, float inten) {
  if (uVo < .5) return 1.; vec3 c = c4.xyz / c4.w, dx = dFdx(c), dy = dFdy(c); if (c.z >= 1.) return 1.;
  float det = dx.x * dy.y - dx.y * dy.x; vec2 g = abs(det) > 1e-14 ? vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det : vec2(0.); g = clamp(g, -vec2(7.) * uVm.x / uVm.y, vec2(7.) * uVm.x / uVm.y);   // pinnan kaltevuus valon suunnassa: leveä suodin ei varjosta pintaa itseään
  vec2 q = abs(c.xy - .5) * 2.; float w = smoothstep(.86, .98, max(q.x, q.y)), tex = 1. / uVm.x, nearS = 1., farS = 1., rad = .5; vec3 f = c * uVA + uVB;
  if (w < 1.) { float zs = 0., n = 0., R = uVm.w * .8 * tex; for (int i = 0; i < 12; i += 2) { vec2 o = VP[i] * R; float z = textureLod(uVr, c.xy + o, 0.).r, d = c.z + dot(o, g) - z - .0016; if (d > 0.) { zs += d; n += 1.; } } { float d = c.z - textureLod(uVr, c.xy, 0.).r - .0012; if (d > 0.) { zs += d; n += 1.; } }
    rad = n > 0. ? clamp(zs / n * uVm.y * uVm.z, .05, uVm.w) : .05;
    float wide = smoothstep(.3, .55, rad); if (wide < 1.) { float a = 0., k = min(rad, .5) * tex; for (int i = 0; i < 12; i++) { vec2 o = VP[i] * k; a += textureLod(uVs, vec3(c.xy + o, c.z + dot(o, g) - .0007 - .05 * tex * length(g)), 0.); } nearS = a / 12.; }
    w = max(w, wide); }
  if (w > 0.) { vec2 e = abs(f.xy - .5) * 2.; float ed = smoothstep(.9, .99, max(e.x, e.y)); if (ed < 1. && f.z < 1.) { float a = 0., k = max(rad, .22) * tex * uVA.x; vec2 gf = g * uVA.z / uVA.x; for (int i = 0; i < 12; i++) { vec2 o = VP[i] * k; a += textureLod(uVk, vec3(f.xy + o, f.z + dot(o, gf) - .0012), 0.); } farS = mix(a / 12., 1., ed); } }
  return mix(1., mix(nearS, farS, w), inten);
}
#endif
`;
const asenna = () => { const S = THREE.ShaderChunk; if (S.varjoOn != null) return; S.varjoOn = ''; S.shadowmap_pars_fragment += FN;
  S.lights_fragment_begin = S.lights_fragment_begin.replace(/(directionalLightShadow\.shadowRadius, vDirectionalShadowCoord\[ i \] \) : 1\.0;)/, '$1\n#if UNROLLED_LOOP_INDEX == 0\nif (directLight.visible && receiveShadow) directLight.color *= pehmea(vDirectionalShadowCoord[ 0 ], directionalLightShadow.shadowIntensity);\n#endif');
  if (!S.lights_fragment_begin.includes('pehmea(')) throw new Error('varjot: three.js muuttui'); THREE.Material.prototype.onBeforeCompile = function (s) { for (const k of ['uVo', 'uVs', 'uVr', 'uVk', 'uVA', 'uVB', 'uVm']) s.uniforms[k] = U[k]; }; };
const C = new THREE.Sphere(), D = new THREE.Vector3(), D2 = new THREE.Vector3(), A = new THREE.Vector3(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
const STAT = 1 << 30, DYN = 1 << 29, JAKO = 1 << 28, KR = 330;
export class Varjo {
  constructor(r, soft) {
    this.pehmea = !!soft; if (soft) asenna();
    this.r = r; this.on = true; this.L = []; this.seen = new WeakMap(); this.age = 99; this.dirty = true; this.count = [0, 0]; this.key = ''; this.n = 0; this.nf = 0; this.osia = 8;
    const m = r.shadowMap; this.orig = m.render; m.render = (l, s, c) => this.render(l, s, c);
  }
  bind(scene, sun) {
    this.scene = scene; this.sun = sun; const mk = () => { const l = new THREE.DirectionalLight(); l.castShadow = true; return l; }; this.P = new THREE.Vector3(); this.T = new THREE.Vector3(1e9, 0, 0); this.st = mk(); this.st2 = mk(); if (!this.pehmea) return; this.ka = mk(); this.ka2 = mk(); this.at = new THREE.Vector3(1e9, 0, 0);
    const b = scene.onAfterRender; scene.onAfterRender = (...x) => { b.apply(scene, x); U.uVo.value = 0; };
  }
  aim(l, p, t) { l.position.copy(p); l.target.position.copy(t); l.updateMatrixWorld(true); l.target.updateMatrixWorld(true); }
  // Uusinta jaetaan usealle ruudulle: varjot piirretään osissa piilossa olevaan karttaan, joka vaihdetaan käyttöön vasta valmiina. Näin yksikään ruutu ei
  // joudu piirtämään koko aluetta kerralla (se näkyi nykäyksenä 2-3 kertaa sekunnissa).
  kartta(l, w, cam) { const sh = l.shadow; sh.mapSize.set(w, w); Object.assign(sh.camera, cam); sh.camera.updateProjectionMatrix(); sh.map?.depthTexture?.dispose(); sh.map?.dispose(); const m = sh.map = new THREE.WebGLRenderTarget(w, w, { format: THREE.RedFormat }), d = m.depthTexture = new THREE.DepthTexture(w, w, THREE.UnsignedIntType); d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; }
  // Metsät samaan osaan ja maasto samaan osaan: niiden tarkkuustaso voi vaihtua kesken työn, eikä puu saa kadota väliin
  jaa(L) {
    const G = new Map(); let all = 0; for (const o of L) { const g = o.geometry; let n = 0; if (o.isNippu) { for (const e of o.O) if (e.on) n += e.n; } else n = (g?.index ? g.index.count : g?.attributes?.position?.count || 0) * (o.isInstancedMesh ? o.count : 1); n = n / 3 + 400; all += n; const k = o.isInstancedMesh ? 'i' : o.isNippu ? /^maasto/.test(o.name) ? 'm' : 'n' + o.parent?.id : 'o'; let b = G.get(k); if (!b) G.set(k, b = { n: 0, L: [] }); b.n += n; b.L.push([o, n]); }
    const max = Math.min(Math.max(all / this.osia, 2e5), 1.2e6), R = []; let c = null, m = 0; const add = (os, n) => { if (!c || m && m + n > max) { R.push(c = []); m = 0; } c.push(...os); m += n; };
    for (const [k, b] of G) if (b.n <= max || k === 'i' || k === 'm') add(b.L.map(x => x[0]), b.n); else for (const [o, n] of b.L) add([o], n); if (!R.length) R.push([]); return R;
  }
  osa(j, call) {
    const r = this.r, clear = r.clear, l = j.l, L = j.R[j.i], Y = [], X = []; for (const o of L) if (o.layers.mask & STAT || j.kauko && o.userData.kauko && o.layers.mask & 1) { o.layers.mask |= JAKO; Y.push(o); if (!o.castShadow) { o.castShadow = true; X.push(o); } }
    l.shadow.camera.layers.mask = JAKO; if (j.i) r.clear = () => { }; try { call([l]); } finally { r.clear = clear; for (const o of Y) o.layers.mask &= ~JAKO; for (const o of X) o.castShadow = false; } return ++j.i >= j.R.length;
  }
  // koko näkymän kartta: metsät, kivet, talot ja maasto. Uusitaan noin 60 metrin välein
  far(call, now, T, vapaa) {
    const S = this.sun.shadow, d = A.subVectors(this.sun.position, this.sun.target.position).normalize(), k = Math.round((d.x * 9 + d.y * 5 + d.z) * 1e4), sz = S.mapSize.x >= 6000 ? 6144 : 4096, q = this.at.distanceToSquared(T), heti = this.fk !== k || !this.ka.shadow.map || this.ka.shadow.mapSize.x !== sz || q > 4e4;
    if (heti) this.fj = null; if (!this.fj) { if (!heti && q < (this.harva ? 32400 : 3600) && now - this.ft < 25 && !this.farDirty) return; const l = this.ka2; if (!l.shadow.map || l.shadow.mapSize.x !== sz) this.kartta(l, sz, { left: -KR, right: KR, top: KR, bottom: -KR, near: 1, far: 1300 });
      this.fk = k; this.ft = now; this.farDirty = false; this.at.copy(T); D.copy(T); D.z -= KR * .62; const st = KR * 2 / sz; M.lookAt(d, D2.set(0, 0, 0), UP); M2.copy(M).transpose(); D.applyMatrix4(M2); D.x = Math.round(D.x / st) * st; D.y = Math.round(D.y / st) * st; D.applyMatrix4(M); this.aim(l, D2.copy(D).addScaledVector(d, 640), D);
      const L = []; this.scene.traverseVisible(o => { if (o.layers.mask & STAT || o.userData.kauko && o.layers.mask & 1) L.push(o); }); this.fj = { l, i: 0, R: this.jaa(L), kauko: true }; }
    if (heti) while (!this.osa(this.fj, call)); else if (!vapaa || !this.osa(this.fj, call)) return; this.fj = null; [this.ka, this.ka2] = [this.ka2, this.ka]; this.nf++;
  }
  // lähialueen paikallaan olevat. Palauttaa true, kun uusi kartta otettiin käyttöön tällä ruudulla; this.P ja this.T kertovat, mihin käytössä oleva kartta osuu
  lahi(call, now) {
    const sun = this.sun, S = sun.shadow, c = S.camera, p = sun.position, t = sun.target.position, w = S.mapSize.x, k = [Math.round((p.x - t.x) * 100), Math.round((p.y - t.y) * 100), Math.round((p.z - t.z) * 100), w, c.right, c.far, S.map.texture.id].join(), R = (c.right * .95) ** 2, j0 = this.job;
    const heti = this.dirty || k !== this.key || (j0 ? j0.T : this.T).distanceToSquared(t) > R || !this.K; if (heti) this.job = null;
    if (!this.job) { if (!heti && this.T.equals(t) && !(this.due <= now)) return false; const l = this.st2; if (!l.shadow.map || l.shadow.mapSize.x !== w || l.shadow.camera.right !== c.right || l.shadow.camera.far !== c.far) this.kartta(l, w, { left: c.left, right: c.right, top: c.top, bottom: c.bottom, near: c.near, far: c.far });
      l.shadow.bias = S.bias; l.shadow.normalBias = S.normalBias; this.aim(l, p, t); this.due = undefined; this.dirty = false; this.key = k; this.job = { l, i: 0, R: this.jaa(this.L.filter(o => o.layers.mask & STAT)), P: p.clone(), T: t.clone() }; }
    const j = this.job; if (heti) while (!this.osa(j, call)); else if (!this.osa(j, call)) return false;
    this.job = null; this.P.copy(j.P); this.T.copy(j.T); [this.st, this.st2] = [this.st2, this.st]; if (!this.K || this.K.width !== w) { this.K?.depthTexture.dispose(); this.K?.dispose(); this.K = this.rt(w); } this.blit(this.st.shadow.map, this.K); this.count[0]++; this.uusittu = now; return true;
  }
  rt(w) { const K = new THREE.WebGLRenderTarget(w, w, { format: THREE.RedFormat }); K.depthTexture = new THREE.DepthTexture(w, w, THREE.UnsignedIntType); K.depthTexture.format = THREE.DepthFormat; K.depthTexture.minFilter = K.depthTexture.magFilter = THREE.NearestFilter; this.r.initRenderTarget(K); return K; }
  // muutokset kootaan yhteen uusintaan: puiden ja kivien tarkkuuden vaihtoa varjossa ei huomaa
  soft(now) { this.due ??= Math.max(now + .25, (this.uusittu || 0) + .6); }
  // vaikuttaako esine varjoalueeseen: etäisyys valon suuntaisesta akselista
  near(o) { if (o.isInstancedMesh || o.isNippu) return true; const g = o.geometry; if (!g?.attributes?.position) return false; if (!g.boundingSphere) g.computeBoundingSphere(); C.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); D.subVectors(C.center, this.sun.target.position); const k = D.dot(A.subVectors(this.sun.position, this.sun.target.position).normalize()); return Math.sqrt(Math.max(0, D.lengthSq() - k * k)) < this.sun.shadow.camera.right * 1.45 + C.radius; }
  // kuka heittää varjon ja liikkuuko se: muutos verrataan edelliseen ruutuun
  scan(now) {
    if (++this.age > 6) { this.age = 0; const L = this.L = []; let n = 0; this.scene.traverseVisible(o => { if (o.castShadow && !o.userData.nippu?.isNippu) { L.push(o); if (!o.isSkinnedMesh && !this.seen.get(o)?.dyn && this.near(o)) n += o.id * 1.37 + 1; } }); if (Math.abs(n - this.n) > .5) this.soft(now); this.n = n; }
    let dyn = 0; for (const o of this.L) {
      let s = this.seen.get(o); const e = o.matrixWorld.elements, i = o.isInstancedMesh, h = i ? o.instanceMatrix.version + o.count * 1e4 : o.isNippu ? o.userData.sig : e[0] + e[5] * 3 + e[8] * 7 + e[4] * 11, vis = o.visible && !!(o.layers.mask & 1);
      if (!s) { this.seen.set(o, s = { x: e[12], y: e[13], z: e[14], h, vis, at: -9, dyn: !!o.isSkinnedMesh }); if (!s.dyn && this.near(o)) this.soft(now); }
      else if (!s.dyn || !o.isSkinnedMesh) { const ch = s.h !== h || s.x !== e[12] || s.y !== e[13] || s.z !== e[14];
        if (ch) { s.x = e[12]; s.y = e[13]; s.z = e[14]; s.h = h; if (!s.dyn) { if (this.near(o)) this.soft(now); if (now - s.at < .3) s.dyn = true; } s.at = now; } else if (s.dyn && now - s.at > 2) { s.dyn = false; this.soft(now); }
        if (vis !== s.vis) { s.vis = vis; if (!s.dyn && this.near(o)) this.soft(now); } }
      if (s.dyn) dyn++; const b = o.layers.mask & 1 ? s.dyn ? DYN : STAT : 0; o.layers.mask = (o.layers.mask & ~(STAT | DYN)) | b;
    } this.dyn = dyn;
  }
  blit(a, b) { const r = this.r, gl = r.getContext(), P = r.properties, st = r.state, w = a.width, h = a.height; st.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(a).__webglFramebuffer); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(b).__webglFramebuffer); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
  render(lights, scene, cam) {
    PIENI.on = false;
    const r = this.r, m = r.shadowMap, call = L => { const o = r.ohitettu; this.orig.call(m, L, scene, cam); if (r.ohitettu !== o) this.vajaa = true; }; if (!m.enabled || !lights.length) return; if (!m.autoUpdate && !m.needsUpdate) { if (this.pehmea && this.on && this.K && scene === this.scene) U.uVo.value = 1; return; }
    const sun = this.sun; if (!this.on || scene !== this.scene || !lights.includes(sun) || !sun.shadow.map) { if (!this.on) this.dirty = true; if (sun) sun.shadow.camera.layers.mask = 1; return call(lights); }
    const now = performance.now() / 1000; if (this.vajaa) { this.vajaa = false; this.farDirty = true; this.soft(now); } this.scan(now); const S = sun.shadow, others = lights.filter(l => l !== sun), auto = m.autoUpdate, clear = r.clear, p = sun.position.clone(), t = sun.target.position.clone(); m.autoUpdate = true;
    try {
      this.lahi(call, now); if (this.pehmea) this.far(call, now, t, !this.job);
      this.aim(sun, this.P, this.T); this.count[1]++; S.camera.layers.mask = DYN; if (!this.pehmea) r.clear = () => this.blit(this.K, S.map); call([sun]);
      if (this.pehmea) { U.uVs.value = this.st.shadow.map.depthTexture; U.uVr.value = this.K.depthTexture; U.uVk.value = this.ka.shadow.map.depthTexture; U.uVm.value.set(S.camera.right * 2, S.camera.far - S.camera.near, .02, 1.1); M.multiplyMatrices(this.ka.shadow.matrix, M2.copy(S.matrix).invert()); const e = M.elements; U.uVA.value.set(e[0], e[5], e[10]); U.uVB.value.set(e[12], e[13], e[14]); U.uVo.value = 1; }
    } finally { r.clear = clear; S.camera.layers.mask = 1; m.autoUpdate = auto; sun.position.copy(p); sun.target.position.copy(t); }
    if (others.length) { m.needsUpdate = true; call(others); } m.needsUpdate = false;
  }
}
