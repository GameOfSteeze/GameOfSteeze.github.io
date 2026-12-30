// Asekauppias: seisoo tiskin takana, katsoo asiakasta ja nyökkää, kun kauppa syntyy.
import * as THREE from 'three';
import * as W from './world.js';
import { makeBody, makeSkis } from './body.js';
import { STYLES } from './ui.js';
import { applyFrame } from './anim.js';
import { Walker, faceOn, faceSync } from './rest.js';
import { load } from './avatar.js';
import { clamp, wrapPi } from './util.js';
const WHO = { kaira: 3, neulat: 8, betoni: 5, kirsikka: 1, vuono: 6, jatti: 10, jaaluola: 7, kristalli: 9, metsa: 4 };
export class Keeper {
  // at: paikka, korkeus, etäisyys tiskistä, kasvo ja asu; oletuksena asekauppias
  constructor(scene, q, base, dress, at) { Object.assign(this, { scene, q, base, dress, at }); this.id = null; }
  build() {
    const body = this.body = makeBody(this.q, this.base), gear = this.gear = makeSkis(STYLES.ski[1].c, true), g = this.g = new THREE.Group(); g.add(body.group, ...gear.skis, ...gear.poles); for (const o of [...gear.skis, ...gear.poles]) o.visible = false; this.scene.add(g); this.w = new Walker();
  }
  paikka() { return this.at?.() || { S: W.SHOP, y: W.shopY(), o: .45, who: WHO[W.MAP.id] || 2, look: { ski: 1, jacket: 1, pants: 1, head: 0, fit: 1 } }; }
  pue(A) { this.id = W.MAP.id; faceOn(this.body, 0, false); this.dress(this.body, this.gear, A.look); faceOn(this.body, A.who); }
  // valmiiksi latausruudun takana, ettei kaupan ohi laskiessa nyi
  async valmis() { const A = this.paikka(); if (!A.S) return; await Promise.race([load('g' + A.who).catch(() => 0), new Promise(f => setTimeout(f, 4000))]); if (!this.g) this.build(); this.pue(A); this.g.visible = false; }
  sold() { if (this.w) this.w.bite = 1.1; }
  update(dt, me) {
    const A = this.paikka(), S = A.S, on = Math.hypot(me.x - S.x, me.z + S.d) < 70; if (this.g) this.g.visible = on; if (!on) return; if (!this.g) this.build();
    if (this.id !== W.MAP.id) this.pue(A);
    const w = this.w, f = -S.s; w.x = S.x + f * A.o; w.z = -S.d; w.y = A.y; w.gy = null; w.v = 0; const face = f > 0 ? -Math.PI / 2 : Math.PI / 2, a = Math.atan2(-(me.x - w.x), -(me.z - w.z)), dd = clamp(wrapPi(a - face), -1.2, 1.2); w.yaw = face + dd * .45; w.look = clamp(wrapPi(a - w.yaw), -.9, .9);
    applyFrame(w.pose(dt), this.body, this.gear); faceSync(this.body);
  }
}
