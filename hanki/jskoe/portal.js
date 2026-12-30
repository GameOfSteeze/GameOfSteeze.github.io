// Pomotaistelun portaali rinteen alapäässä: heittää laskijan vauhdissa takaisin huipulle, jotta taistelu ei lopu kesken.
import * as THREE from 'three';
import * as W from './world.js';
import { std, U } from './shared.js';
import { mergeGeo } from './props.js';
import { noise } from './util.js';

export const GATE_D = 30;   // metriä ennen rinteen loppua
export class Portal {
  constructor(scene) { this.scene = scene; this.o = null; this.id = ''; }
  build() {
    this.drop(); const d = W.LEN - GATE_D, w = W.hw(d) + 5, H = 15, x = W.cx(d), y = Math.min(W.height(x - w, d), W.height(x, d), W.height(x + w, d)), o = this.o = new THREE.Group(), g = []; o.position.set(x, y, -d);
    // kaari: teräviä kiviä kahdessa kerroksessa
    const N = 34; for (let i = 0; i <= N; i++) for (const l of [0, 1]) { const a = Math.PI * i / N, n = noise(i * 2.7, l * 9 + 3), n2 = noise(i * 5.1, l * 4 + 8), L = (2.4 + 8 * Math.abs(n) * Math.abs(n2) + 2.2 * Math.abs(n)) * (l ? 1.5 : 1), c = new THREE.ConeGeometry(1 + .35 * n2, L, 7, 3), p = c.attributes.position; for (let k = 0; k < p.count; k++) { const q = 1 + .3 * noise(p.getX(k) * 2 + i * 3, p.getY(k) * 1.3 + p.getZ(k) * 2); p.setX(k, p.getX(k) * q); p.setZ(k, p.getZ(k) * q); } c.translate(0, L / 2 - 1, 0).rotateZ(a - Math.PI / 2 + .3 * n2).rotateX(l ? .35 : -.2).translate(Math.cos(a) * (w + .4), Math.sin(a) * H - .5, l ? -1.2 : .5); g.push(c.toNonIndexed()); }
    const rock = mergeGeo(g); rock.computeVertexNormals(); const R = new THREE.Mesh(rock, std({ color: '#17151b', roughness: .8 }, { key: 'portaali', fEmis: '{ float a = texture2D(uNoise, vWP.xy * .11 + vWP.z * .07).r; totalEmissiveRadiance += vec3(2.6, .16, .05) * smoothstep(.03, .0, abs(a - .5)) * (.6 + .4 * sin(uTime * 3.)); }' })); R.castShadow = true; o.add(R);
    // pyörre
    const m = this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uNoise: U.uNoise, t: U.uTime }, vertexShader: 'varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec2 q; uniform sampler2D uNoise; uniform float t; void main(){ vec2 p = vec2(q.x, q.y); float r = length(p), a = atan(p.y, p.x); if (r > 1.) discard; float s = a + 2.6 / (r + .22) + t * .9; vec2 u = vec2(cos(s), sin(s)) * r; float n = texture2D(uNoise, u * .55 + t * .02).r, n2 = texture2D(uNoise, u * 1.5 - t * .05).r, f = smoothstep(.42, .78, n * .7 + n2 * .4); vec3 c = mix(vec3(.004, .002, .006), vec3(.85, .05, .02), f * smoothstep(.05, .75, r)); c += vec3(3., .34, .07) * pow(f, 5.) * smoothstep(.25, .95, r); c += vec3(3., .35, .1) * smoothstep(.12, .0, abs(r - .97)) * (.5 + n); gl_FragColor = vec4(c, .97); }' });
    const v = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, H * 2), m); o.add(v); this.id = W.MAP.id; this.scene.add(o);
  }
  show(on) { if (!on) { if (this.o) this.o.visible = false; return; } if (this.id !== W.MAP.id || !this.o) this.build(); this.o.visible = true; }
  sparks(wild, r) { const o = this.o.position, w = W.hw(-o.z) + 5; for (let i = 0; i < 2; i++) { const a = Math.random() * Math.PI; wild.fx.add(new THREE.Vector3(o.x + Math.cos(a) * w, o.y + Math.sin(a) * 15, o.z + .6), [-Math.cos(a) * 5, -Math.sin(a) * 4, 2 + Math.random() * 4], .7, .8, i ? 0 : 1, .8, 1.2); } }
  drop() { if (!this.o) return; this.o.removeFromParent(); this.o.traverse(k => { k.geometry?.dispose(); k.material?.dispose?.(); }); this.o = null; this.id = ''; }
}
