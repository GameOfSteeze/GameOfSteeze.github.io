// Vuorten pintakartat näytönohjaimelle: suunta ja lumi (P), taivaan näkyvyys ja raja (A) sekä auringon varjo (S).
import * as THREE from 'three';
import { U } from './shared.js';
import { VN, vuoriH, vuorivarjo } from './vuoret.js';
const one = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
U.uVuoP.value = one(128, 128, 255); U.uVuoA.value = one(255, 0, 0);
const D = new Uint8Array(VN * VN).fill(255), S = new THREE.DataTexture(D, VN, VN, THREE.RedFormat); S.unpackAlignment = 1; S.minFilter = S.magFilter = THREE.LinearFilter; S.needsUpdate = true; U.uVuoS.value = S;
let on = false, usva = 0, sun = [9, 9, 9], pyydetty = false;
export function vuoripinta(k, m) {
  on = k && !!vuoriH(); U.uVuoM.value.set(m ? m[0] : 0, m ? m[1] : 1); U.uVuoK.value = on ? 1 : 0; sun[0] = 9; usva ||= U.uHaze.value; U.uHaze.value = usva * (on ? .9 : 1); if (!on || pyydetty) return; pyydetty = true;
  const L = new THREE.TextureLoader(), lataa = (n, u) => L.load(new URL(`../maps/${n}.webp`, import.meta.url).href, t => { t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; u.value = t; });
  lataa('tetonit_p', U.uVuoP); lataa('tetonit_a', U.uVuoA);
}
export function vuoriaurinko() { if (!on) return; const s = U.uSun.value; if (Math.abs(s.x - sun[0]) + Math.abs(s.y - sun[1]) + Math.abs(s.z - sun[2]) < .004) return; sun = [s.x, s.y, s.z]; vuorivarjo(s.x, s.y, -s.z, D); S.needsUpdate = true; }
