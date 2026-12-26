// El Silbón: Venezuelan tasankojen viheltäjä. Pitkä laiha hahmo, leveä hattu ja luusäkki.
// Vihellys kuuluu kovaa, kun hän on kaukana, ja hiljaa, kun hän on lähellä.
import * as THREE from 'three';
import * as W from './world.js';
import { std } from './shared.js';
import { mergeGeo, box } from './props.js';
import { clamp, damp, wrapPi, noise } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const limb = (r0, r1, l) => new THREE.CylinderGeometry(r0, r1, l, 10).translate(0, -l / 2, 0);
export class Silbon {
  constructor(wild, me) {
    const cloth = std({ color: '#2a231c', roughness: .96, side: THREE.DoubleSide }, { key: 'silb', fColor: 'diffuseColor.rgb *= .45 + .9 * texture2D(uNoise, (vWP.xy + vWP.zz) * 1.7).r;' }), straw = std({ color: '#6b5636', roughness: .95, side: THREE.DoubleSide }, { key: 'silb' }), skin = std({ color: '#6d6a5e', roughness: .85 }, { key: 'silb' }), sack = std({ color: '#7d6b4c', roughness: 1 }, { key: 'silb' }), bone = std({ color: '#d8cfb8', roughness: .6 }, { key: 'gun' }), eye = std({ color: '#000', emissive: '#ffe9b0', emissiveIntensity: 3 }, { key: 'gun' });
    const o = this.o = new THREE.Group(), add = (g, m, to = o) => { const k = new THREE.Mesh(g, m); k.castShadow = true; to.add(k); return k; };
    const T = this.top = new THREE.Group(); T.position.y = 1.36; o.add(T); // vartalo kumartuu eteen
    { const g = new THREE.CylinderGeometry(.13, .27, 1.05, 22, 8, true).translate(0, .2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), y = p.getY(i), k = 1 + .13 * Math.sin(a * 7) * clamp(.5 - y); p.setXYZ(i, p.getX(i) * k, y - (y < -.3 ? .07 * Math.abs(Math.sin(a * 5.5)) : 0), p.getZ(i) * k * .72); } g.computeVertexNormals(); add(g, cloth, T); }
    add(mergeGeo([new THREE.SphereGeometry(.15, 18, 12).scale(1.25, .55, .72).translate(0, .72, 0), new THREE.CylinderGeometry(.04, .05, .2, 10).translate(0, .84, -.02)]), cloth, T);
    const H = this.head = new THREE.Group(); H.position.set(0, .98, -.04); T.add(H); { const g = new THREE.SphereGeometry(.1, 20, 16).scale(.8, 1.35, .9); add(g, skin, H); add(mergeGeo([-1, 1].map(s => new THREE.SphereGeometry(.0085, 8, 6).translate(s * .032, .02, -.086))), eye, H); add(new THREE.TorusGeometry(.013, .007, 8, 14).translate(0, -.065, -.08), cloth, H); }
    { const b = new THREE.CircleGeometry(.43, 40, 0, 6.2832).rotateX(-Math.PI / 2), g = new THREE.RingGeometry(.08, .43, 44, 6).rotateX(-Math.PI / 2), p = g.attributes.position; b.dispose(); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, -.05 * r * r * 5 + .035 * Math.sin(Math.atan2(z, x) * 3) * r); } g.computeVertexNormals(); add(mergeGeo([g, new THREE.CylinderGeometry(.075, .112, .17, 24, 3).translate(0, .08, 0)]), straw, H).position.set(0, .075, 0); }
    const mk = (x, y, r0, r1, l1, l2, m, to) => { const a = new THREE.Group(), b = new THREE.Group(); a.position.set(x, y, 0); add(limb(r0, r1, l1), m, a); b.position.y = -l1; add(limb(r1, r1 * .7, l2), m, b); a.add(b); to.add(a); return [a, b]; };
    this.legs = [-1, 1].map(s => mk(s * .1, 1.36, .068, .046, .68, .68, cloth, o)); this.arms = [-1, 1].map(s => mk(s * .19, .7, .042, .032, .52, .56, cloth, T)); this.legs.forEach(([, b]) => add(box(.09, .06, .25, 0, -.68, -.06), cloth, b)); this.arms.forEach(([, b]) => { const g = []; for (let i = 0; i < 4; i++) g.push(new THREE.CylinderGeometry(.008, .004, .19, 6).translate((i - 1.5) * .019, -.66, 0)); g.push(box(.075, .09, .025, 0, -.57, 0)); add(mergeGeo(g), skin, b); });
    { const g = new THREE.SphereGeometry(.3, 22, 16).scale(.85, 1.15, .7), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .22 * noise(x * 7 + 3, y * 7 + z * 5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); const S = this.sack = add(g, sack, T); S.position.set(.1, .36, .3); const b = []; for (let i = 0; i < 7; i++) { const c = new THREE.CapsuleGeometry(.014, .24, 4, 8), e = [-1, 1].map(s => new THREE.SphereGeometry(.024, 8, 6).translate(0, s * .13, 0)); for (const q of [c, ...e]) b.push(q.rotateZ((i - 3) * .2).rotateX(i % 2 * .5 - .2).translate((i - 3) * .045, .36, (i % 3 - 1) * .05)); } add(mergeGeo(b), bone, S); }
    this.whT = 1; this.ph = 0; this.stun = 0; this.yaw = 0; this.v = 0; this.inn = wild.inn(); this.wc = false; this.hide = 2.5; this.pos = V(); this.wait = 0; o.visible = false; this.appear(wild, me);
  }
  appear(wild, me) { this.inn = wild.inn(); const R = wild.rest; if (this.inn) { this.wc = !!R.wc; const e = R.wc ? [R.me.x + (R.me.x > R.WC.x ? -1.7 : 1.7), R.me.z] : R.me.x > -2 ? [-7.4, 2.3] : [2.5, 5.7]; this.pos.set(e[0], 0, e[1]); R.scene.add(this.o); } else { const d = clamp(me.d - 46, -20, W.LEN + 10); this.pos.set(W.clampX(me.x + (Math.random() - .5) * 8, Math.max(2, d), 3), 0, -d); this.pos.y = W.height(this.pos.x, d); wild.scene.add(this.o); } this.o.visible = true; }
  shot() { this.stun = Math.min(1.6, this.stun + .5); }
  step(dt, wild, me) {
    const o = this.o, inn = wild.inn(), R = wild.rest; if (this.hide > 0) { this.hide -= dt; if (this.inn === inn && o.visible && this.hide > 1.4) o.visible = false; if (this.hide <= 0) this.appear(wild, me); }
    if (inn !== this.inn || (inn && !!R.wc !== this.wc)) { this.wait += dt; o.visible = false; if (this.wait > 2.2) { this.wait = 0; this.appear(wild, me); } this.sing(dt, wild, 25); return; } this.wait = 0; if (this.hide > 0) { this.sing(dt, wild, 25); return; }
    const p = this.pos, r = wild.r, tx = inn ? R.me.x : r.pos.x, tz = inn ? R.me.z : r.pos.z, dx = tx - p.x, dz = tz - p.z, L = Math.hypot(dx, dz) || .01; if (wild.lift()) { this.sing(dt, wild, L); return; }
    this.stun = Math.max(0, this.stun - dt); if (!inn && L > 170) this.appear(wild, me);
    // sisällä hitaampi kuin sinä, rinteessä hieman nopeampi
    const want = this.stun ? 0 : inn ? 1.45 : Math.max(5.5, Math.hypot(me.vx, me.vd) * 1.05 + 1.3); this.v = damp(this.v, want, this.stun ? 9 : 2.5, dt); const s = Math.min(L, this.v * dt); p.x += dx / L * s; p.z += dz / L * s; p.y = inn ? 0 : W.height(p.x, -p.z);
    this.yaw += wrapPi(Math.atan2(-dx, -dz) - this.yaw) * (1 - Math.exp(-7 * dt)); o.position.copy(p); o.rotation.y = this.yaw; const stride = inn ? .55 : 1.5; this.ph += this.v / stride * dt * 1.55; const c = Math.sin(this.ph), sw = inn ? .42 : .95; this.legs.forEach(([a, b], i) => { const q = Math.sin(this.ph + i * Math.PI); a.rotation.x = q * sw; b.rotation.x = -Math.max(0, Math.cos(this.ph + i * Math.PI)) * sw * 1.3 - .05; }); const reach = clamp(1.4 - L / 7);
    this.arms.forEach(([a, b], i) => { const q = Math.sin(this.ph + (1 - i) * Math.PI); a.rotation.x = q * sw * .6 * (1 - reach) + reach * 1.45; a.rotation.z = (i ? 1 : -1) * .09; b.rotation.x = .25 + reach * .15; }); this.top.rotation.x = -(inn ? .13 : .5) - .15 * reach; this.top.rotation.z = c * .05; this.head.rotation.x = (inn ? 0 : .38) + .1 * reach; this.head.rotation.z = .16 * Math.sin(this.ph * .23); o.position.y += Math.abs(Math.cos(this.ph)) * (inn ? .02 : .13) - (inn ? 0 : .1);
    this.sing(dt, wild, L); const up = inn ? 0 : r.pos.y - p.y; if (L < (inn ? .75 : 1.35) && up < 2.3 && !this.stun) { wild.over('kind'); wild.snd.whisper(wild.t('kind')); if (r.mode !== 'crash' && !inn) r.crash('silbon'); }
  }
  sing(dt, wild, L) { this.whT -= dt; if (this.whT < 0) { this.whT = 5.2 + Math.random() * 2.5; wild.snd.whistle(clamp(.12 + L / 45, .1, 1)); } }
}
