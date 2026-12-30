// Sovitushuone: varustevalikon oma tila, jossa hahmo näkyy aina selvästi. Ei riipu säästä, kellonajasta eikä siitä, missä pelaaja on.
import * as THREE from 'three';
import { std, U, ambient, isBare } from './shared.js';
import { clamp, damp, lerp, smooth, wrapPi } from './util.js';
// seisoma-asento, sukset jalassa ja sauvat käsissä (animaattorin ruutu tasaisella)
const POSE = [0, .8945, .0355, -.05, 0, 0, .9987, 0, 1.39, -.031, -.0771, 0, 0, .997, 0, 1.5406, -.0728, -.0667, 0, 0, .9978, -.295, 1.0911, .015, .295, 1.0911, .015, -.3, .8953, -.1563, .3, .8953, -.1563, -.015, -.7928, -.6093, .0148, -.7928, -.6093, -.164, .484, -.151, .164, .484, -.151, -.172, .128, .01, .172, .128, .01, -.172, .0125, 0, 0, 0, 0, 1, .172, .0125, 0, 0, 0, 0, 1, -.3011, .8318, -.205, .022, 0, -.0687, .9974, .3013, .8318, -.205, .022, 0, .0687, .9974, 0, 0, 0, 0];
// [katseen korkeus, näkyvä korkeus, näkyvä leveys, kulma, kallistus]
const VIEW = { who: [1.57, .62, .62, .3, .04], fits: [.93, 2.15, 1.25, .42, .1], jacket: [1.22, 1.15, 1.15, .42, .08], pants: [.62, 1.35, 1.0, .5, .06], ski: [.55, 1.75, 1.95, .75, .42], head: [1.6, .56, .56, .45, .06], tube: [1.56, .5, .5, .55, .02], lens: [1.62, .44, .44, .3, .02], frame: [1.62, .46, .46, .95, .04], pole: [.62, 1.35, 1.35, .5, .08], glove: [.86, .95, .95, .5, .12], pack: [1.25, 1.05, 1.0, 2.55, .1], boot: [.5, 1.06, 1.0, .55, .1], fit: [.62, 1.35, 1.0, .5, .06] };
export class Studio {
  constructor(renderer, q) { this.r = renderer; this.q = q; this.on = false; this.cam = new THREE.PerspectiveCamera(24, 1, .1, 40); this.F = new Float32Array(POSE); this.t = 0; this.v = null; this.zoom = 1; this.pitch = 0; }
  build() {
    if (this.scene) return; const S = this.scene = new THREE.Scene(), q = this.q; S.background = new THREE.Color('#2b3036');
    // saumaton taustakangas: lattia kaartuu seinäksi joka suuntaan
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(new THREE.Vector2(.001 + i * .62, 0)); for (let i = 1; i <= 16; i++) { const a = i / 16 * Math.PI / 2; pts.push(new THREE.Vector2(4.96 + Math.sin(a) * 2, 2 - Math.cos(a) * 2)); } pts.push(new THREE.Vector2(6.96, 6));
    const cyc = new THREE.Mesh(new THREE.LatheGeometry(pts, 72), std({ color: '#59626b', roughness: .96, side: THREE.DoubleSide }, { key: 'cyc', fColor: '{ float n = texture2D(uNoise, vWP.xz * .35 + vWP.y * .2).r; diffuseColor.rgb *= .9 + .2 * n; diffuseColor.rgb *= mix(1., .55, smoothstep(.4, 4.6, vWP.y)); }' })); cyc.position.y = -.07; cyc.receiveShadow = true; S.add(cyc);
    const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.15, .07, 96), std({ color: '#d9e2ea', roughness: .85 }, { key: 'cysn', fColor: '{ float n = texture2D(uNoise, vWP.xz * 1.6).r, m = texture2D(uNoise, vWP.xz * 6.).r; diffuseColor.rgb *= .84 + .16 * n + .08 * m; }', fNormal: '{ vec2 g = texture2D(uNoise, vWP.xz * 4.).gb - .5; normal = normalize(normal + (viewMatrix * vec4(g.x, 0., g.y, 0.)).xyz * .35); }' })); deck.position.y = -.035; deck.receiveShadow = deck.castShadow = true; S.add(deck);
    const key = this.key = new THREE.DirectionalLight('#fff3e2', 3.1); key.position.set(-2.6, 4.2, -3.4); key.target.position.set(0, .9, 0); key.castShadow = !q.bare; key.shadow.mapSize.set(q.low ? 1024 : 2048, q.low ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 1, far: 11 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; S.add(key, key.target);
    const rim = new THREE.DirectionalLight('#a9cfff', 2.2); rim.position.set(3.2, 3, 3.6); S.add(rim, rim.target); const fill = new THREE.DirectionalLight('#dfe9f2', .75); fill.position.set(3.4, 1.6, -3); S.add(fill, fill.target);
    const es = new THREE.Scene(); es.background = new THREE.Color('#59636d'); const pan = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff').multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); }; pan(5, 4, -6, 4, -6, 5); pan(3, 5, 7, 2, 3, 3); pan(7, 7, 0, 8, 0, 1.6);
    const pm = new THREE.PMREMGenerator(this.r); S.environment = pm.fromScene(es, .04).texture; S.environmentIntensity = .62; pm.dispose(); if (isBare()) { const h = new THREE.HemisphereLight('#fff', '#fff', 1); S.add(h); ambient(this.r, S.environment, .9, h); }
  }
  enter(parts) { this.build(); this.on = true; this.parts = parts; this.vis = parts.map(o => o.visible); this.home = parts.map(o => o.parent); this.scene.add(...parts); this.v = null; this.turn = 0; this.pitch = 0; this.zoom = 1; }
  leave() { if (!this.on) return; this.on = false; this.parts.forEach((o, i) => { this.home[i]?.add(o); o.visible = this.vis[i]; }); }
  // hengitys ja kevyt painonsiirto
  frame(dt) { this.t += dt; const F = this.F, t = this.t; F.set(POSE); const b = Math.sin(t * 1.7) * .0035, s = Math.sin(t * .55) * .007; F[0] += s; F[7] += s * 1.2; F[14] += s * 1.4; F[8] += b; F[15] += b; for (const i of [21, 24]) F[i] += s * 1.1; for (const i of [27, 30, 62, 69]) F[i] += s * .9; const y = .09 * Math.sin(t * .4) + .05 * Math.sin(t * .93); F[18] = Math.sin(y / 2); return F; }
  // rect = valikon vapaaksi jättämä alue [x, y, leveys, korkeus] pikseleinä
  aim(cat, turn, rect, dt) {
    const V = VIEW[cat] || VIEW.fits, c = this.cam, W = innerWidth, H = innerHeight; if (this.cat !== cat) { this.cat = cat; this.pitch = 0; this.zoom = 1; }
    // kapealla ruudulla kuvakulma levenee, jotta kamera ei mene taustakankaan taakse
    const T = Math.tan(Math.PI / 15), D0 = Math.max(V[1] / (2 * T) * H / rect[3], V[2] / (2 * T) * H / rect[2]) * this.zoom + .3, D = Math.min(D0, 5.6), w = [V[0], D, V[4] + this.pitch, V[3], T * D0 / D]; if (!this.v) this.v = [...w]; else for (let i = 0; i < 5; i++) this.v[i] = i === 3 ? this.v[3] + wrapPi(w[3] - this.v[3]) * (1 - Math.exp(-7 * dt)) : damp(this.v[i], w[i], 7, dt);
    const [y, d, p, a0] = this.v, a = Math.PI + a0 + turn, cy = Math.max(.12, y + Math.sin(p) * d); c.position.set(Math.sin(a) * Math.cos(p) * d, cy, Math.cos(a) * Math.cos(p) * d); c.lookAt(0, y, 0); c.fov = Math.atan(this.v[4]) * 360 / Math.PI; c.aspect = W / H; c.setViewOffset(W, H, W / 2 - (rect[0] + rect[2] / 2), H / 2 - (rect[1] + rect[3] / 2), W, H);
  }
  // muun pelin sumu, yö ja ruudun tehosteet pois kuvan ajaksi
  draw(post, t) {
    const f = post.fin.uniforms, zero = ['hurt', 'cold', 'night', 'fade', 'blur', 'drunk', 'flow', 'fear', 'hell', 'bar', 'flare'].filter(k => f[k]), keep = zero.map(k => f[k].value), s = f.sun.value.z, o = [U.uFogD.value, U.uMist.value.z, U.uNight.value, U.uStorm.value, U.uShade.value.getHex()], g = [f.sat.value, f.lo.value.getHex(), f.hi.value.getHex()];
    zero.forEach(k => { f[k].value = 0; }); f.sun.value.z = 0; U.uFogD.value = U.uMist.value.z = U.uNight.value = U.uStorm.value = 0; U.uShade.value.set('#8fa0b4'); post.grade([1.05, '#05070a', '#fffdf8'], 0); post.render(this.scene, this.cam, .8, t);
    zero.forEach((k, i) => { f[k].value = keep[i]; }); f.sun.value.z = s; [U.uFogD.value, U.uMist.value.z, U.uNight.value, U.uStorm.value] = o; U.uShade.value.setHex(o[4]); f.sat.value = g[0]; f.lo.value.setHex(g[1]); f.hi.value.setHex(g[2]);
  }
  // varjostimet valmiiksi taustalla, jotta valikko aukeaa heti
  async warm(parts, samoin, tauko) { this.build(); for (const o of [this.scene, ...parts]) { if (this.on) return; samoin(() => { try { this.r.compile(o, this.cam, this.scene); } catch { /* varjostimet käännetään avattaessa */ } }); await tauko(); } }
}
