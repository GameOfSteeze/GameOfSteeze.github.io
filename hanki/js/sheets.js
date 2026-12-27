// Aaltopelti: oikea poimutettu muoto pystyyn (xy-taso) tai lappeelleen (flat: aallot x-suuntaan, pituus z)
import * as THREE from 'three';
export function sheets(w, h, a = .03, flat = false, pitch = .25) {
  const n = Math.round(w / pitch), P = [], N = [], I = [], prof = [[0, 0], [.28, 0], [.4, 1], [.78, 1], [.9, 0]]; const X = []; for (let i = 0; i < n; i++) for (const [u, v] of prof) X.push([-w / 2 + (i + u) * w / n, v * a]); X.push([w / 2, 0]);
  for (let i = 0; i < X.length - 1; i++) { const [x0, z0] = X[i], [x1, z1] = X[i + 1], l = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / l, nz = (x1 - x0) / l, k = P.length / 3; for (const [x, z] of [[x0, z0], [x1, z1]]) for (const y of [-h / 2, h / 2]) { P.push(x, y, z); N.push(nx, 0, nz); } I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); const q = g.toNonIndexed(); return flat ? q.rotateX(Math.PI / 2).rotateY(Math.PI / 2) : q;
}
