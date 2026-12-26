// Asekauppias: seisoo tiskin takana, katsoo asiakasta ja nyökkää, kun kauppa syntyy.
import * as THREE from 'three';
import * as W from './world.js';
import { makeBody, makeSkis } from './body.js';
import { STYLES } from './ui.js';
import { applyFrame } from './anim.js';
import { Walker, faceOn, faceSync } from './rest.js';
import { clamp, wrapPi } from './util.js';
const WHO = { kaira: 3, neulat: 8, betoni: 5, kirsikka: 1, vuono: 6, jatti: 10, metsa: 4 };
export class Keeper {
  constructor(scene, q, base, dress) { Object.assign(this, { scene, q, base, dress }); this.id = null; }
  build() {
    const body = this.body = makeBody(this.q, this.base), gear = this.gear = makeSkis(STYLES.ski[1].c, true), g = this.g = new THREE.Group(); g.add(body.group, ...gear.skis, ...gear.poles); for (const o of [...gear.skis, ...gear.poles]) o.visible = false; this.scene.add(g); this.w = new Walker();
  }
  sold() { if (this.w) this.w.bite = 1.1; }
  update(dt, me) {
    const S = W.SHOP, on = Math.hypot(me.x - S.x, me.z + S.d) < 70; if (this.g) this.g.visible = on; if (!on) return; if (!this.g) this.build();
    if (this.id !== W.MAP.id) { this.id = W.MAP.id; faceOn(this.body, 0, false); this.dress(this.body, this.gear, { ski: 1, jacket: 10, pants: 10, head: 0, fit: 1 }); faceOn(this.body, WHO[this.id] || 2); }
    const w = this.w, f = -S.s; w.x = S.x + f * .45; w.z = -S.d; w.y = W.shopY(); w.gy = null; w.v = 0; const face = f > 0 ? -Math.PI / 2 : Math.PI / 2, a = Math.atan2(-(me.x - w.x), -(me.z - w.z)), dd = clamp(wrapPi(a - face), -1.2, 1.2); w.yaw = face + dd * .45; w.look = clamp(wrapPi(a - w.yaw), -.9, .9);
    applyFrame(w.pose(dt), this.body, this.gear); faceSync(this.body);
  }
}
