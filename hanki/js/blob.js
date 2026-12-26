// Kevyen tilan varjot: pehmeä tumma läiskä jokaisen hahmon alla kertoo korkeuden ilman varjokarttaa.
import * as THREE from 'three';
import * as W from './world.js';
import { canvasTex, U } from './shared.js';
const UP = new THREE.Vector3(0, 1, 0), N = 36;
export class Blobs {
  constructor() {
    const t = canvasTex(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(52,66,128,.93)'); g.addColorStop(.5, 'rgba(52,66,128,.8)'); g.addColorStop(1, 'rgba(52,66,128,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N); this.m.frustumCulled = false; this.m.count = 0; this.o = new THREE.Object3D(); this.n = new THREE.Vector3(); this.v = { x: 0, y: 0, z: 0 };
  }
  // L = asentotaulukot (lantio ensin), inn = sisällä tasaisella lattialla
  update(L, scene, inn, cam) {
    const m = this.m; if (m.parent !== scene) scene.add(m); let k = 0;
    for (const F of L) { if (!F || k >= N) continue; const x = F[0], z = F[2]; if (Math.hypot(x - cam.x, z - cam.z) > 70) continue; const y = inn ? .012 : W.height(x, -z) + .03, h = Math.max(0, F[1] - y - .8), s = 1.25 + Math.min(3, h * .22), o = this.o; o.position.set(x, y, z); if (inn) o.quaternion.identity(); else { const a = W.normal(x, -z, this.v, .5); o.quaternion.setFromUnitVectors(UP, this.n.set(a.x, a.y, a.z)); } o.scale.set(s, 1, s); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); }
    m.material.color.set(inn ? '#2a1c14' : '#ffffff').multiplyScalar(inn ? 1 : 1 - .85 * U.uNight.value); m.count = k; m.instanceMatrix.needsUpdate = true;
  }
}
