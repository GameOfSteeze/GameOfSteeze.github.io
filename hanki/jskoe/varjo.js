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
const STAT = 1 << 30, DYN = 1 << 29, KAUKO = 1 << 28, KR = 330;
export class Varjo {
  constructor(r, soft) {
    this.pehmea = !!soft; if (soft) asenna();
    this.r = r; this.on = true; this.L = []; this.seen = new WeakMap(); this.age = 99; this.dirty = true; this.count = [0, 0]; this.key = ''; this.n = 0;
    const m = r.shadowMap; this.orig = m.render; m.render = (l, s, c) => this.render(l, s, c);
  }
  bind(scene, sun) {
    this.scene = scene; this.sun = sun; if (!this.pehmea) return; const mk = () => { const l = new THREE.DirectionalLight(); l.castShadow = true; return l; }; this.st = mk(); this.ka = mk(); this.at = new THREE.Vector3(1e9, 0, 0);
    const b = scene.onAfterRender; scene.onAfterRender = (...x) => { b.apply(scene, x); U.uVo.value = 0; };
  }
  aim(l, p, t) { l.position.copy(p); l.target.position.copy(t); l.updateMatrixWorld(true); l.target.updateMatrixWorld(true); }
  // koko näkymän kartta: metsät, kivet, talot ja maasto. Uusitaan noin 60 metrin välein
  far(sun, call, now) {
    const l = this.ka, sh = l.shadow, S = sun.shadow, t = sun.target.position, d = A.subVectors(sun.position, t).normalize(), k = d.x * 9 + d.y * 5 + d.z; if (this.fk === k && this.at.distanceToSquared(t) < (this.harva ? 32400 : 3600) && now - this.ft < 25 && !this.farDirty) return; const sz = S.mapSize.x >= 6000 ? 6144 : 4096;
    if (sh.mapSize.x !== sz || !sh.map) { sh.mapSize.set(sz, sz); Object.assign(sh.camera, { left: -KR, right: KR, top: KR, bottom: -KR, near: 1, far: 1300 }); sh.camera.updateProjectionMatrix(); sh.map?.dispose(); sh.map = null; }
    this.fk = k; this.ft = now; this.farDirty = false; this.at.copy(t); D.copy(t); D.z -= KR * .62; const st = KR * 2 / sz; M.lookAt(d, D2.set(0, 0, 0), UP); M2.copy(M).transpose(); D.applyMatrix4(M2); D.x = Math.round(D.x / st) * st; D.y = Math.round(D.y / st) * st; D.applyMatrix4(M); this.aim(l, D2.copy(D).addScaledVector(d, 640), D);
    const X = [], Y = []; this.scene.traverseVisible(o => { if (o.layers.mask & STAT) { o.layers.mask |= KAUKO; Y.push(o); } else if (o.userData.kauko && o.layers.mask & 1) { o.layers.mask |= KAUKO; Y.push(o); if (!o.castShadow) { o.castShadow = true; X.push(o); } } });
    sh.camera.layers.mask = KAUKO; call([l]); for (const o of X) o.castShadow = false; for (const o of Y) o.layers.mask &= ~KAUKO; this.nf = (this.nf || 0) + 1;
  }
  soften(sun, cam, call, full, key, now) {
    const m = this.r.shadowMap, S = sun.shadow, l = this.st, sh = l.shadow; m.autoUpdate = true;
    if (full) {
      this.count[0]++; if (sh.mapSize.x !== S.mapSize.x || sh.camera.right !== S.camera.right) { sh.mapSize.copy(S.mapSize); Object.assign(sh.camera, { left: S.camera.left, right: S.camera.right, top: S.camera.top, bottom: S.camera.bottom, near: S.camera.near, far: S.camera.far }); sh.camera.updateProjectionMatrix(); sh.map?.dispose(); sh.map = null; } this.aim(l, sun.position, sun.target.position); sh.camera.layers.mask = STAT; call([l]);
      if (!this.K || this.K.width !== sh.map.width) { this.K?.depthTexture.dispose(); this.K?.dispose(); this.K = this.rt(sh.map.width); } this.blit(sh.map, this.K); this.key = key; this.dirty = false; this.due = undefined;
    }
    this.far(sun, call, now); this.count[1]++; S.camera.layers.mask = DYN; call([sun]);
    U.uVs.value = sh.map.depthTexture; U.uVr.value = this.K.depthTexture; U.uVk.value = this.ka.shadow.map.depthTexture; U.uVm.value.set(S.camera.right * 2, S.camera.far - S.camera.near, .02, 1.1); M.multiplyMatrices(this.ka.shadow.matrix, M2.copy(S.matrix).invert()); const e = M.elements; U.uVA.value.set(e[0], e[5], e[10]); U.uVB.value.set(e[12], e[13], e[14]);
  }
  rt(w) { const K = new THREE.WebGLRenderTarget(w, w); K.depthTexture = new THREE.DepthTexture(w, w, THREE.UnsignedIntType); K.depthTexture.format = THREE.DepthFormat; K.depthTexture.minFilter = K.depthTexture.magFilter = THREE.NearestFilter; this.r.initRenderTarget(K); return K; }
  // muutokset kootaan neljännessekunnin ajalta yhteen uusintaan: puiden ja kivien tarkkuuden vaihtoa varjossa ei huomaa
  soft(now) { this.due ??= now + .25; }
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
    const now = performance.now() / 1000; if (this.vajaa) { this.vajaa = false; this.farDirty = true; this.soft(now); } this.scan(now); const sh = sun.shadow, p = sun.position, q = sun.target.position, key = [p.x, p.y, p.z, q.x, q.z, sh.mapSize.x, sh.camera.right, sh.map.texture.id].join(), full = this.dirty || this.due <= now || key !== this.key, others = lights.filter(l => l !== sun); 
    if (this.pehmea) { const auto = m.autoUpdate; try { this.soften(sun, cam, call, full, key, now); } finally { sh.camera.layers.mask = 1; m.autoUpdate = auto; } if (others.length) { m.needsUpdate = true; call(others); } m.needsUpdate = false; U.uVo.value = 1; return; }
    let K = this.C;
    if (!K || K.width !== sh.map.width) { this.C?.depthTexture.dispose(); this.C?.dispose(); K = this.C = new THREE.WebGLRenderTarget(sh.map.width, sh.map.height); K.depthTexture = new THREE.DepthTexture(K.width, K.height, THREE.UnsignedIntType); K.depthTexture.format = THREE.DepthFormat; r.initRenderTarget(K); }
    const auto = m.autoUpdate, clear = r.clear; try {
      m.autoUpdate = true;
      if (full) { this.count[0]++; sh.camera.layers.mask = STAT; call([sun]); this.blit(sh.map, K); this.key = key; this.dirty = false; this.due = undefined; }
      this.count[1]++; sh.camera.layers.mask = DYN; r.clear = () => this.blit(K, sh.map); call([sun]);
    } finally { r.clear = clear; sh.camera.layers.mask = 1; m.autoUpdate = auto; }
    if (others.length) { m.needsUpdate = true; call(others); } m.needsUpdate = false;
  }
}
