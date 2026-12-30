// Kaukaisten mallien kevennys. Isot yhdistetyt mallit pilkotaan paloiksi, jotta ruudun ulkopuolella oleva osa jää piirtämättä,
// ja jokainen pala saa kevyempiä versioita, joiden ero alkuperäiseen on alle pikselin sillä etäisyydellä, jolla ne näytetään.
import * as THREE from 'three';
const ERR = [.018, .06, .17], DIST = [38, 110, 300];   // suurin sallittu muodon virhe metreinä ja etäisyys, josta alkaen versio on käytössä
const C0 = new THREE.Vector3(); let work = null, seq = 0; const wait = new Map();
const worker = () => { if (work === false) return null; if (!work) try { work = new Worker(new URL('./lodwork.js', import.meta.url), { type: 'module' }); work.onmessage = e => { const f = wait.get(e.data.id); wait.delete(e.data.id); if (e.data.out) f?.(e.data.out); }; work.onerror = () => { work = false; wait.clear(); }; } catch { work = false; } return work || null; };
// kevennetyt indeksit samoille pisteille
function simplify(g, levels, done) {
  const W = worker(); if (!W) return; const P = g.attributes.position, N = g.attributes.normal, src = g.index.array, map = new Map(), idx = new Uint32Array(src.length); for (let i = 0; i < src.length; i++) { let k = map.get(src[i]); if (k === undefined) map.set(src[i], k = map.size); idx[i] = k; }
  const back = new Uint32Array(map.size), pos = new Float32Array(map.size * 3), nor = N ? new Float32Array(map.size * 3) : null; for (const [a, b] of map) { back[b] = a; pos[b * 3] = P.getX(a); pos[b * 3 + 1] = P.getY(a); pos[b * 3 + 2] = P.getZ(a); if (N) { nor[b * 3] = N.getX(a); nor[b * 3 + 1] = N.getY(a); nor[b * 3 + 2] = N.getZ(a); } }
  const id = ++seq; wait.set(id, out => done(out.map(I => { const o = P.count > 65535 ? new Uint32Array(I.length) : new Uint16Array(I.length); for (let i = 0; i < I.length; i++) o[i] = back[I[i]]; return o; }))); W.postMessage({ id, idx, pos, nor, levels }, [idx.buffer, pos.buffer, ...(nor ? [nor.buffer] : [])]);
}
const share = (g, I) => { const n = new THREE.BufferGeometry(); for (const k in g.attributes) n.setAttribute(k, g.attributes[k]); n.setIndex(new THREE.BufferAttribute(I, 1)); n.boundingBox = g.boundingBox; n.boundingSphere = g.boundingSphere; n.userData = g.userData; return n; };
const lv = (k = 1, w = .02) => ERR.map((e, i) => [e * k, w * k * (i + 1), i ? ['Permissive', 'Prune'] : ['Prune']]);

export class Lod {
  constructor(root, q, wide) {
    this.L = []; this.k = q.low ? 1.7 : q.fit ? 1.3 : 1; const T = []; root.updateMatrixWorld(true); if (wide) { for (const o of [...root.children]) if (o.isMesh && !o.isBatchedMesh && !o.isNippu && o.geometry.index && (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere.radius > 700)) this.cut(o, true); return; }
    root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh || o.isNippu || o.children.length || Object.hasOwn(o, 'onBeforeRender') || !o.geometry?.index || Array.isArray(o.material) || o.geometry.groups.length || o.geometry.morphAttributes.position) return; const n = o.geometry.index.count / 3; if (n < 1500) return; T.push(o); });
    for (const o of T) this.cut(o);
  }
  // pilkkoo mallin rinteen suunnassa paloiksi
  cut(o, wide) {
    const g = o.geometry, I = g.index.array, P = g.attributes.position, n = I.length / 3; if (!g.boundingSphere) g.computeBoundingSphere(); const R = g.boundingSphere.radius; if (o.material.transparent && n < 6000) return;
    if (!wide && (R < 70 || n < 7000 || !o.frustumCulled)) { this.put(o, g); return; }
    const C = wide ? R / 4 : 60, B = new Map(); for (let i = 0; i < n; i++) { const a = I[i * 3], b = I[i * 3 + 1], c = I[i * 3 + 2], z = Math.floor((P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3 / C), x = wide ? Math.floor((P.getX(a) + P.getX(b) + P.getX(c)) / 3 / C) : 0, k = z * 1000 + x; let e = B.get(k); if (!e) B.set(k, e = { z, t: [] }); e.t.push(a, b, c); }
    // pienet vierekkäiset palat yhteen, ettei piirtokutsuja tule turhaan
    const L = [...B.values()]; if (!wide) { L.sort((a, b) => a.z - b.z); for (let i = 0; i < L.length - 1;) { const a = L[i], b = L[i + 1]; a.e ??= a.z; if ((b.z - a.z) * C <= 180 && a.t.length + b.t.length < 18000) { const t = a.t; for (const v of b.t) t.push(v); a.e = b.z; L.splice(i + 1, 1); } else i++; } }
    if (L.length < 2) { if (!wide) this.put(o, g); return; }
    const bb = new THREE.Box3(), v = new THREE.Vector3(), T = P.count > 65535 ? Uint32Array : Uint16Array; for (const e of L) { const s = share(g, new T(e.t)); bb.makeEmpty(); for (const i of e.t) bb.expandByPoint(v.fromBufferAttribute(P, i)); s.boundingBox = bb.clone(); s.boundingSphere = bb.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(s, o.material); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.customDepthMaterial = o.customDepthMaterial; m.matrixAutoUpdate = false; m.layers.mask = o.layers.mask; o.add(m); m.updateMatrixWorld(true); if (!wide) this.put(m, s); }
    o.geometry = new THREE.BufferGeometry(); o.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -1e6, 0), 0); o.geometry.boundingBox = new THREE.Box3(new THREE.Vector3(0, -1e6, 0), new THREE.Vector3(0, -1e6, 0)); o.castShadow = o.receiveShadow = false; o.userData.lod = true;
  }
  put(m, g) { if (!g.boundingSphere) g.computeBoundingSphere(); const e = { m, G: [g], c: g.boundingSphere.center, r: g.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis(), l: 0, i: g.index }; this.L.push(e); const s = m.matrixWorld.getMaxScaleOnAxis() || 1; simplify(g, lv(1 / s), O => { if (this.dead) return; let n = g.index.count; for (const I of O) { if (I.length < n * .82 && I.length > 0) { e.G.push(share(g, I)); n = I.length; } else e.G.push(e.G[e.G.length - 1]); } }); }
  update(p, zoom = 1) { const k = this.k * zoom; for (const e of this.L) { if (e.G.length < 2) continue; const m = e.m; if (e.G[0].index !== e.i) { if (e.l) { m.geometry = e.G[0]; e.l = 0; } continue; } if (m.geometry !== e.G[e.l]) continue; C0.copy(e.c).applyMatrix4(m.matrixWorld); const d = (C0.distanceTo(p) - e.r) * k, h = 1.07; let l = 0; while (l < 3 && d > DIST[l] * (e.l > l ? 1 / h : h)) l++; if (l !== e.l) { e.l = l; m.geometry = e.G[l]; } } }
  // räjäytys ja kopiointi tarvitsevat täydet mallit
  full() { for (const e of this.L) if (e.l) { e.m.geometry = e.G[0]; e.l = 0; } }
  dispose() { this.dead = true; for (const e of this.L) for (const g of new Set(e.G)) g.dispose(); this.L.length = 0; }
}

// Kevennetty kopiosarja (kivet, lumikasat): samat pisteet, kaksi kevyempää versiota
export function lighter(g, errs, done) { simplify(g, errs.map((e, i) => [e, .03, i ? ['Permissive', 'Prune'] : ['Prune']]), O => done(O.map(I => share(g, I)))); }
export function weld(g) { const P = g.attributes.position, K = Object.keys(g.attributes), M = new Map(), I = [], keep = []; for (let i = 0; i < P.count; i++) { let k = ''; for (const n of K) { const a = g.attributes[n]; for (let j = 0; j < a.itemSize; j++) k += Math.round(a.array[i * a.itemSize + j] * 1e4) + ','; } let v = M.get(k); if (v === undefined) { M.set(k, v = keep.length); keep.push(i); } I.push(v); } const o = new THREE.BufferGeometry(); for (const n of K) { const a = g.attributes[n], z = a.itemSize, A = new a.array.constructor(keep.length * z); keep.forEach((s, i) => { for (let j = 0; j < z; j++) A[i * z + j] = a.array[s * z + j]; }); o.setAttribute(n, new THREE.BufferAttribute(A, z, a.normalized)); } o.setIndex(I); return o; }

// Hahmot: sama luuranko, vähemmän kolmioita kun hahmo on kaukana
const BODY = new WeakMap(), BE = [.004, .011, .03], BD = [9, 26, 70];
export function bodyLod(meshes, d) {
  for (const m of meshes) { let g = m.geometry; if (!g) continue; const base = g.userData.lodOf || g; let e = BODY.get(base); if (!e) { if (!base.index || base.index.count < 3000) { BODY.set(base, { no: true }); continue; } BODY.set(base, e = { G: [base] }); const id = base; simplify(base, BE.map((x, i) => [x, .004 * (i + 1), i ? ['Permissive', 'Prune'] : ['Prune']]), O => { for (const I of O) { const s = share(id, I); s.userData = { ...id.userData, lodOf: id }; e.G.push(s); } }); }
    if (e.no || e.G.length < 4) continue; let l = 0; while (l < 3 && d > BD[l]) l++; if (g !== e.G[l]) m.geometry = e.G[l]; }
}

// Monistettu malli (tuolit, liput, bambu): jokainen kappale piirretään etäisyyden mukaan täytenä tai kevyenä. G = valmiit kevyet mallit tai virheet metreinä
export class Jako {
  constructor(o, inst, G, D, max = 1e9) {
    this.o = o; this.D = D; this.max = max; this.n = o.count; this.src = new Float32Array(o.instanceMatrix.array); this.F = [o]; this.at = null; const add = L => { if (!o.parent?.parent) return; L.forEach((g, i) => { const f = inst(g, o.material, this.n, o.castShadow && !i); f.count = 0; f.customDepthMaterial = o.customDepthMaterial; f.renderOrder = o.renderOrder; this.F.push(f); }); this.at = null; };
    if (typeof G[0] !== 'number') queueMicrotask(() => add(G)); else { let g = o.geometry; if (!g.index) { const w = weld(g); g.dispose(); g = o.geometry = w; } queueMicrotask(() => lighter(g, G, add)); }
  }
  set(i, m) { m.toArray(this.src, i * 16); this.live = true; }
  update(p) {
    if (!p) return; const a = this.at; if (!this.live && a && Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) < 3) return; this.at = { x: p.x, y: p.y, z: p.z }; const F = this.F, S = this.src, D = this.D, c = [0, 0, 0, 0];
    for (let i = 0; i < this.n; i++) { const k = i * 16, d = Math.hypot(S[k + 12] - p.x, S[k + 13] - p.y, S[k + 14] - p.z); if (d > this.max) continue; let l = 0; while (l < F.length - 1 && d > D[l]) l++; const T = F[l].instanceMatrix.array, j = c[l]++ * 16; for (let q = 0; q < 16; q++) T[j + q] = S[k + q]; }
    F.forEach((f, l) => { f.count = c[l]; f.visible = c[l] > 0; f.instanceMatrix.needsUpdate = true; });
  }
}
