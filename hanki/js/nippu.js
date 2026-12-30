// Niput: monta paikallaan olevaa mallia yhdellä piirtokutsulla (WEBGL_multi_draw). Kuva on sama kuin erikseen piirrettynä, mutta suoritin tekee murto-osan työstä.
// Mallit pysyvät näkymässä entisillä paikoillaan pelilogiikkaa varten (näkyvyys, kevennys, räjäytys), vain piirto kulkee nipun kautta.
import * as THREE from 'three';
const F = new THREE.Frustum(), M = new THREE.Matrix4(), S = new THREE.Sphere(), ALL = [];
export class Nippu extends THREE.Mesh {
  // att: { nimi: [pituus, taulukon tyyppi, normalized] }
  constructor(mat, att, nv, ni) {
    const g = new THREE.BufferGeometry(); for (const k in att) { const [z, T, n] = att[k]; g.setAttribute(k, new THREE.BufferAttribute(new T(nv * z), z, n)); } g.setIndex(new THREE.BufferAttribute(new Uint32Array(ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1e6, -1e6, -1e6), new THREE.Vector3(1e6, 1e6, 1e6));
    super(g, mat); this.isNippu = true; this.nv = nv; this.ni = ni; this.v = 0; this.i = 0; this.O = []; this.A = Object.keys(att); this.matrixAutoUpdate = false; this.frustumCulled = false; this.userData.nippu = true; this.userData.sig = 0; this._multiDrawStarts = new Int32Array(8); this._multiDrawCounts = new Int32Array(8); this._multiDrawCount = 0; this.lajittele = false;
    this.onBeforeRender = (r, s, c) => this.karsi(c); this.onBeforeShadow = (r, o, c, sc) => this.karsi(sc);
  }
  raycast() { }
  paikka(nv, ni) { if (this.v + nv > this.nv || this.i + ni > this.ni) return null; const p = { v: this.v, i: this.i }; this.v += nv; this.i += ni; return p; }
  pisteet(g, v) { for (const k of this.A) { const a = this.geometry.attributes[k], b = g.attributes[k], z = a.itemSize; a.array.set(b.array.length === b.count * z ? b.array : b.array.subarray(0, b.count * z), v * z); a.addUpdateRange(v * z, b.count * z); a.needsUpdate = true; } }
  jarjestys(I, n, i, v) { const a = this.geometry.index, D = a.array; if (I) for (let k = 0; k < n; k++) D[i + k] = I[k] + v; else for (let k = 0; k < n; k++) D[i + k] = k + v; a.addUpdateRange(i, n); a.needsUpdate = true; }
  // o: { on, c: Vector3, r, s: alku tavuina, n: indeksejä }
  lisaa(o) { this.O.push(o); if (this.O.length > this._multiDrawStarts.length) { const N = this.O.length * 2; this._multiDrawStarts = new Int32Array(N); this._multiDrawCounts = new Int32Array(N); } return o; }
  karsi(cam) {
    const A = this._multiDrawStarts, B = this._multiDrawCounts; let n = 0; if (Nippu.kaikki) { for (const o of this.O) if (o.n) { A[n] = o.s; B[n++] = o.n; } this._multiDrawCount = n; return; }
    F.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const P = F.planes;
    let L = this.O; if (this.lajittele && cam.isPerspectiveCamera) { const e = cam.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; for (const o of L) o.d = o.on ? (o.c.x - x) ** 2 + (o.c.y - y) ** 2 + (o.c.z - z) ** 2 : 1e12; L = this.J ||= []; if (L.length !== this.O.length) { L.length = 0; L.push(...this.O); } L.sort((a, b) => a.d - b.d); }
    next: for (const o of L) { if (!o.on || !o.n) continue; const c = o.c, r = -o.r; for (let k = 0; k < 6; k++) { const p = P[k], q = p.normal; if (q.x * c.x + q.y * c.y + q.z * c.z + p.constant < r) continue next; } A[n] = o.s; B[n++] = o.n; }
    this._multiDrawCount = n;
  }
}
Nippu.kaikki = false;
// Alle parin pikselin kokoiset esineet jäävät piirtämättä: silmä ei erota niitä, mutta jokainen maksaisi oman kutsunsa. Valot ja hehkut piirretään aina.
export const PIENI = { on: false, k: 0, x: 0, y: 0, z: 0, px: 1.1, n: 0 }; const HEHKU = /lamp|lit|glow|valo|neon|tuli|mals/;
export const pienet = (cam, h) => { const e = cam.matrixWorld.elements; PIENI.x = e[12]; PIENI.y = e[13]; PIENI.z = e[14]; PIENI.k = cam.projectionMatrix.elements[5] * h * .5 / PIENI.px; PIENI.on = !Nippu.kaikki; };
THREE.Frustum.prototype.intersectsObject = function (o) {
  let b; if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); b = o.boundingSphere; } else { const g = o.geometry; if (g.boundingSphere === null) g.computeBoundingSphere(); b = g.boundingSphere; } S.copy(b).applyMatrix4(o.matrixWorld);
  if (PIENI.on && S.radius < 1 && o.isMesh && !o.isInstancedMesh && !o.children.length) { const c = S.center, r = S.radius * PIENI.k; if (r * r < (c.x - PIENI.x) ** 2 + (c.y - PIENI.y) ** 2 + (c.z - PIENI.z) ** 2) { const m = o.material; if (m.isMeshStandardMaterial && !m.transparent) { let h = m.userData.hehku; if (h === undefined) h = m.userData.hehku = HEHKU.test(m.customProgramCacheKey?.() || ''); if (!h) return false; } } }
  return this.intersectsSphere(S);
};
const laji = g => { let s = ''; for (const k of Object.keys(g.attributes).sort()) { const a = g.attributes[k]; if (!a.isBufferAttribute || a.isInstancedBufferAttribute || a.gpuType && a.gpuType !== THREE.FloatType) return null; s += k + a.itemSize + a.array.constructor.name + (a.normalized ? 'n' : '') + ';'; } return s; };
// Kokoaa ryhmän paikallaan olevat mallit nippuihin materiaalin, varjon ja sijainnin mukaan
export class Niput {
  constructor(root) {
    this.L = []; const B = new Map(); root.updateMatrixWorld(true);
    root.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.isNippu || Array.isArray(o.material) || !o.frustumCulled || o.layers.mask !== 1 || o.userData.lod || o.userData.kauko || Object.hasOwn(o, 'onBeforeRender') || Object.hasOwn(o, 'onAfterRender') || Object.hasOwn(o, 'onBeforeShadow')) return; const g = o.geometry, m = o.material; if (!g?.attributes?.position?.count || g.isInstancedBufferGeometry || Object.keys(g.morphAttributes).length || g.drawRange.start || g.drawRange.count !== Infinity || m.transparent || !m.visible || o.customDistanceMaterial) return;
      const l = laji(g); if (!l) return; const e = o.matrixWorld.elements, k = [m.id, o.castShadow, o.receiveShadow, o.renderOrder, o.customDepthMaterial?.id, l, e.map(v => Math.round(v * 1e4)).join()].join('|'); let b = B.get(k); if (!b) B.set(k, b = []); b.push(o);
    });
    for (const b of B.values()) { if (b.length < 2) continue; const G = new Set(b.map(o => o.geometry.attributes.position)), a = b[0]; let nv = 0, ni = 0; for (const p of G) nv += p.count; for (const o of b) { const n = o.geometry.index?.count ?? o.geometry.attributes.position.count; ni += Math.ceil(n * (n > 1400 ? 2.6 : 1)); }
      const att = {}; for (const k in a.geometry.attributes) { const t = a.geometry.attributes[k]; att[k] = [t.itemSize, t.array.constructor, t.normalized]; }
      const N = new Nippu(a.material, att, nv, ni); N.castShadow = a.castShadow; N.receiveShadow = a.receiveShadow; N.renderOrder = a.renderOrder; N.customDepthMaterial = a.customDepthMaterial; N.matrix.copy(a.matrixWorld); N.matrix.decompose(N.position, N.quaternion, N.scale); N.vb = new Map(); N.name = 'nippu'; root.add(N); if (root.matrixWorld.determinant() !== 1 || root.matrixWorld.elements[12] || root.matrixWorld.elements[13] || root.matrixWorld.elements[14]) N.matrix.premultiply(root.matrixWorld.clone().invert()); N.updateMatrixWorld(true);
      for (const o of b) { const g = o.geometry, P = g.attributes.position; let v = N.vb.get(P); if (v === undefined) { v = N.v; N.v += P.count; N.pisteet(g, v); N.vb.set(P, v); } if (!g.boundingSphere) g.computeBoundingSphere(); const s = S.copy(g.boundingSphere).applyMatrix4(o.matrixWorld), up = []; for (let q = o.parent; q && q !== root; q = q.parent) up.push(q);
        const e = { m: o, N, P, pv: P.version, v, up, R: new Map(), c: s.center.clone(), r: s.radius, on: false, s: 0, n: 0, x: o.matrixWorld.elements.slice(), I: null }; if (!this.osa(e, g)) continue; o.layers.mask = 0; o.userData.nippu = N; N.lisaa(e); this.L.push(e); } }
    this.sync();
  }
  osa(e, g) { const I = g.index, k = I || e.P; let r = e.R.get(k); if (!r) { const n = I ? I.count : e.P.count, N = e.N; if (N.i + n > N.ni) return false; r = { s: N.i * 4, n, ver: k.version }; N.jarjestys(I?.array, n, N.i, e.v); N.i += n; e.R.set(k, r); } if (r.ver !== k.version) return false; e.s = r.s; e.n = r.n; e.I = k; return true; }
  irti(e) { e.on = false; e.n = 0; e.m.layers.mask = 1; e.m.userData.nippu = null; const O = e.N.O; O.splice(O.indexOf(e), 1); if (e.N.J) e.N.J.length = 0; e.N.userData.sig += .77; this.L.splice(this.L.indexOf(e), 1); }
  // kerran ruudussa: näkyvyys, kevennystaso ja muutokset. Liikkumaan lähtenyt tai muutettu malli irtoaa nipusta ja piirtyy taas itse
  sync() {
    const L = this.L; for (let i = L.length - 1; i >= 0; i--) { const e = L[i], m = e.m, g = m.geometry; let on = m.visible; for (let k = 0; on && k < e.up.length; k++) on = e.up[k].visible; if (on !== e.on) { e.on = on; e.N.userData.sig += on ? m.id * .37 : -m.id * .37; }
      const a = m.matrixWorld.elements, b = e.x; if (a[12] !== b[12] || a[13] !== b[13] || a[14] !== b[14] || a[0] !== b[0] || a[5] !== b[5] || a[6] !== b[6] || a[8] !== b[8] || m.material !== e.N.material || !m.parent || g.attributes.position !== e.P || e.P.version !== e.pv) { this.irti(e); continue; }
      const I = g.index || e.P; if ((I !== e.I || I.version !== e.R.get(I).ver) && !this.osa(e, g)) this.irti(e); }
  }
}
