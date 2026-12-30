// Istujat helikopterissa: asento koneen koordinaatistossa ja sen siirto maailmaan.
import * as THREE from 'three';
import { Walker } from './rest.js';
import { PLACES, FLOOR } from './chopper.js';
import { turn } from './net.js';
// kiinteät istujat: asento koneen omassa koordinaatistossa
export const SITS = PLACES.map(([x, z, yaw]) => { const w = new Walker(x, z, yaw); w.y = FLOOR; w.sit = w.sitT = 1; w.t = x * 9 + z * 3; return w; });
export const REF = (() => { const f = SITS[0].pose(.001); return { p: new THREE.Vector3(f[0], f[1], f[2]), q: new THREE.Quaternion(f[3], f[4], f[5], f[6]).invert() }; })();
export function seatPose(k, pos, quat, out, dt = 0) { const w = SITS[k] || SITS[0]; out.set(w.pose(dt)); return turn(out, quat, pos); }
