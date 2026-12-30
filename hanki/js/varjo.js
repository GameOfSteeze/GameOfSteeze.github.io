// Varjojen välimuisti: kivien, puiden ja talojen varjot piirretään talteen kerran, ja joka ruudulla lisätään vain liikkuvat (laskija, muut, hissit).
// Kuva on sama kuin ennen, mutta varjojen työ putoaa murto-osaan. Talletus uusitaan, kun varjoalue siirtyy tai jokin paikallaan ollut muuttuu.
import * as THREE from 'three';
const C = new THREE.Sphere(), D = new THREE.Vector3(), A = new THREE.Vector3();
const STAT = 1 << 30, DYN = 1 << 29;
export class Varjo {
  constructor(r) {
    this.r = r; this.on = true; this.L = []; this.seen = new WeakMap(); this.age = 99; this.dirty = true; this.count = [0, 0]; this.key = ''; this.n = 0;
    const m = r.shadowMap; this.orig = m.render; m.render = (l, s, c) => this.render(l, s, c);
  }
  bind(scene, sun) { this.scene = scene; this.sun = sun; }
  // muutokset kootaan neljännessekunnin ajalta yhteen uusintaan: puiden ja kivien tarkkuuden vaihtoa varjossa ei huomaa
  soft(now) { this.due ??= now + .25; }
  // vaikuttaako esine varjoalueeseen: etäisyys valon suuntaisesta akselista
  near(o) { if (o.isInstancedMesh) return true; const g = o.geometry; if (!g?.attributes?.position) return false; if (!g.boundingSphere) g.computeBoundingSphere(); C.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); D.subVectors(C.center, this.sun.target.position); const k = D.dot(A.subVectors(this.sun.position, this.sun.target.position).normalize()); return Math.sqrt(Math.max(0, D.lengthSq() - k * k)) < this.sun.shadow.camera.right * 1.45 + C.radius; }
  // kuka heittää varjon ja liikkuuko se: muutos verrataan edelliseen ruutuun
  scan(now) {
    if (++this.age > 6) { this.age = 0; const L = this.L = []; let n = 0; this.scene.traverseVisible(o => { if (o.castShadow) { L.push(o); if (!o.isSkinnedMesh && !this.seen.get(o)?.dyn && this.near(o)) n += o.id * 1.37 + 1; } }); if (Math.abs(n - this.n) > .5) this.soft(now); this.n = n; }
    let dyn = 0; for (const o of this.L) {
      let s = this.seen.get(o); const e = o.matrixWorld.elements, i = o.isInstancedMesh, h = i ? o.instanceMatrix.version + o.count * 1e4 : e[0] + e[5] * 3 + e[8] * 7 + e[4] * 11, vis = o.visible && !!(o.layers.mask & 1);
      if (!s) { this.seen.set(o, s = { x: e[12], y: e[13], z: e[14], h, vis, at: -9, dyn: !!o.isSkinnedMesh }); if (!s.dyn && this.near(o)) this.soft(now); }
      else if (!s.dyn || !o.isSkinnedMesh) { const ch = s.h !== h || s.x !== e[12] || s.y !== e[13] || s.z !== e[14];
        if (ch) { s.x = e[12]; s.y = e[13]; s.z = e[14]; s.h = h; if (!s.dyn) { if (this.near(o)) this.soft(now); if (now - s.at < .3) s.dyn = true; } s.at = now; } else if (s.dyn && now - s.at > 2) { s.dyn = false; this.soft(now); }
        if (vis !== s.vis) { s.vis = vis; if (!s.dyn && this.near(o)) this.soft(now); } }
      if (s.dyn) dyn++; const b = o.layers.mask & 1 ? s.dyn ? DYN : STAT : 0; o.layers.mask = (o.layers.mask & ~(STAT | DYN)) | b;
    } this.dyn = dyn;
  }
  blit(a, b) { const r = this.r, gl = r.getContext(), P = r.properties, st = r.state, w = a.width, h = a.height; st.bindFramebuffer(gl.READ_FRAMEBUFFER, P.get(a).__webglFramebuffer); st.bindFramebuffer(gl.DRAW_FRAMEBUFFER, P.get(b).__webglFramebuffer); gl.disable(gl.SCISSOR_TEST); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); st.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
  render(lights, scene, cam) {
    const r = this.r, m = r.shadowMap, call = L => this.orig.call(m, L, scene, cam); if (!m.enabled || !lights.length || !m.autoUpdate && !m.needsUpdate) return;
    const sun = this.sun; if (!this.on || scene !== this.scene || !lights.includes(sun) || !sun.shadow.map) { if (!this.on) this.dirty = true; if (sun) sun.shadow.camera.layers.mask = 1; return call(lights); }
    const now = performance.now() / 1000; this.scan(now); const sh = sun.shadow, p = sun.position, q = sun.target.position, key = [p.x, p.y, p.z, q.x, q.z, sh.mapSize.x, sh.camera.right, sh.map.texture.id].join(), full = this.dirty || this.due <= now || key !== this.key, others = lights.filter(l => l !== sun); let K = this.C;
    if (!K || K.width !== sh.map.width) { this.C?.depthTexture.dispose(); this.C?.dispose(); K = this.C = new THREE.WebGLRenderTarget(sh.map.width, sh.map.height); K.depthTexture = new THREE.DepthTexture(K.width, K.height, THREE.UnsignedIntType); K.depthTexture.format = THREE.DepthFormat; r.initRenderTarget(K); }
    const auto = m.autoUpdate, clear = r.clear; try {
      m.autoUpdate = true;
      if (full) { this.count[0]++; sh.camera.layers.mask = STAT; call([sun]); this.blit(sh.map, K); this.key = key; this.dirty = false; this.due = undefined; }
      this.count[1]++; sh.camera.layers.mask = DYN; r.clear = () => this.blit(K, sh.map); call([sun]);
    } finally { r.clear = clear; sh.camera.layers.mask = 1; m.autoUpdate = auto; }
    if (others.length) { m.needsUpdate = true; call(others); } m.needsUpdate = false;
  }
}
