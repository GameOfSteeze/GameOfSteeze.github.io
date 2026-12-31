// Alkuruudun hahmo: leveämmät hartiat, kapeammat lasit, pyöreämpi kypärä ja isommat kädet. Pelissä muodot pysyvät ennallaan.
import * as THREE from 'three';
import { smooth } from './util.js';
import { REST as R, HART } from './body.js';

// nostaa ja leventää hartioita: w = kuinka paljon piste seuraa rintakehää
export const hartia = (P, i, x, y, w) => { const k = w * smooth(1.10, 1.34, y); P[i] += Math.sign(x) * HART.ulos * k * smooth(.05, .2, Math.abs(x)); P[i + 1] += HART.ylos * k * smooth(.08, .2, Math.abs(x)); };
// hihansuu kapenee ranteeseen: X, Y = piste lepoasennossa, k = kerroin hihan akselin ympäri
export const hiha = (P, i, X, Y) => { const s = Math.sign(X) || 1, a = (X * s - .215 - Y + 1.405) * .7071, k = 1 - .34 * smooth(.3, .5, a); if (a < .3 || X * s < .3) return; const x = P[i] * s - R.sh.x, y = P[i + 1] - R.sh.y, l = (x - y) * .7071, q = (x + y) * .7071 * k; P[i] = s * (R.sh.x + (l + q) * .7071); P[i + 1] = R.sh.y + (q - l) * .7071; P[i + 2] = .01 + (P[i + 2] - .01) * k; };
const kasi = s => [(R.wr.x + .03) * s, R.wr.y - .05, R.wr.z];
const TEE = {
  jacket(P, g) { const ru = g.attributes.ruu?.array; if (ru) for (let i = 0; i < P.length; i += 3) hiha(P, i, ru[i], ru[i + 1]); const si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, m = /h$/.test(g.userData.nimi) ? 2 : 3; for (let i = 0; i < P.length; i += 3) { let w = 0; for (let k = 0; k < 4; k++) if (si[i / 3 * 4 + k] < m) w += sw[i / 3 * 4 + k] / 255; if (w) hartia(P, i, P[i], P[i + 1], w); } },
  helmet(P) { for (let i = 0; i < P.length; i += 3) P[i] *= 1.035 + .035 * smooth(1.70, 1.76, P[i + 1]); },      // päälaki pyöreämmäksi
  glove(P) { const K = [kasi(-1), kasi(1)]; for (let i = 0; i < P.length; i += 3) { const c = K[P[i] > 0 ? 1 : 0]; for (let k = 0; k < 3; k++) P[i + k] = c[k] + (P[i + k] - c[k]) * 1.13; } },
  lasit(P) { for (let i = 0; i < P.length; i += 3) P[i] *= .94; },
};
TEE.frame = TEE.lens = TEE.lasit;
const memo = new WeakMap(), alku = new WeakMap();
const muoto = (g, n) => { let v = memo.get(g); if (v) return v; v = new THREE.BufferGeometry(); for (const k in g.attributes) v.setAttribute(k, g.attributes[k]); const p = g.attributes.position.clone(), nr = g.attributes.normal; TEE[n](p.array, g); v.setAttribute('position', p); if (nr) v.setAttribute('normal', nr); v.setIndex(g.index); v.morphAttributes = g.morphAttributes; v.morphTargetsRelative = g.morphTargetsRelative; v.groups = g.groups; v.userData = { ...g.userData }; v.boundingSphere = g.boundingSphere; memo.set(g, v); alku.set(v, g); return v; };
// ladattu vaate vaihtuu alkuruudun muotoon ja takaisin
export function alkuMuoto(body, on) {
  if (!on && !body.alku) return; body.alku = on;
  for (const n of ['jacket', 'helmet', 'frame', 'lens', 'glove']) { const m = body.mesh[n], g = m.geometry, o = alku.get(g); if (on && !o && g.userData.nimi) m.geometry = muoto(g, n); else if (!on && o) m.geometry = o; }
  body.hart = on && alku.has(body.mesh.jacket.geometry) ? 1 : 0;
}
