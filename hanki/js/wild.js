// Villi meno: ampuminen, ruumiit, poliisi ja armeija, helikopterit, El Silbón, känni ja flow.
import * as THREE from 'three';
import * as W from './world.js';
import { std, canvasTex, U } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { Bot } from './bots.js';
import { Rider, TUNE, RUSH } from './physics.js';
import { Animator, applyFrame, ik } from './anim.js';
import { REST as R, LEN, mir } from './body.js';
import { faceSync } from './rest.js';
import { Silbon } from './silbon.js';
import { GUNS, gunMesh, Blasts, Tracers } from './guns.js';
import { ITEMS, itemMesh } from './items.js';
import { clamp, lerp, damp, smooth, wrapPi, noise } from './util.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), rnd = (a = 1) => (Math.random() - .5) * 2 * a, Y = V(0, 1, 0);
const TX = { fi: { cop: 'Poliisi', army: 'Sotilas', shot: 'ampui sinut', busted: 'PIDÄTETTY', dead: 'KUOLIT', police: 'Poliisi on perässäsi', armyc: 'Armeija tulee', heli: 'Helikopteri', lost: 'Poliisit luovuttivat', run: 'Pakomatka', best: 'ennätys', drunk: 'Olet kännissä', sober: 'Selvisit', flow: 'FLOW STATE', down: 'Laskut alkavat', silbon: 'El Silbón kuuli tilauksesi', kind: 'lempeys ei ikinä lopu', kill: 'Osuma', helid: 'Helikopteri alas', got: 'mukana', keys: 'Hiiri: tähtää ja ammu', keyst: 'Tuli-nappi ampuu', usehint: 'Klikkaa hiirellä: käytä', usehint_t: 'Paina Käytä', sw: 'vaihda', away: '0: pois' },
  en: { cop: 'Police', army: 'Soldier', shot: 'shot you', busted: 'BUSTED', dead: 'YOU DIED', police: 'The police are after you', armyc: 'The army is coming', heli: 'Helicopter', lost: 'The police gave up', run: 'On the run', best: 'best', drunk: 'You are drunk', sober: 'You sobered up', flow: 'FLOW STATE', down: 'The comedown begins', silbon: 'El Silbón heard your order', kind: 'the kindness never ends', kill: 'Hit', helid: 'Helicopter down', got: 'picked up', keys: 'Mouse: aim and shoot', keyst: 'The fire button shoots', usehint: 'Click to use', usehint_t: 'Press Use', sw: 'switch', away: '0: put away' } };

// Virkavalta laskee samalla fysiikalla kuin muutkin, mutta ajaa sinua takaa.
class Cop extends Bot {
  constructor(i, army) { super(i); this.uni = army ? 'army' : 'cop'; this.army = army; this.name = ''; this.look = { uni: this.uni, ski: army ? 12 : 1, jacket: 0, pants: 0, head: 0, fit: 1 }; this.hp = army ? 80 : 40; this.gun = army ? 2 : 1; this.shootT = 2 + Math.random() * 3; this.burst = 0; this.off = rnd(3); this.out2 = 0; }
  chase(dt, me) {
    const r = this.r, i = this.inp, gap = me.d - r.d, dx = me.x - r.pos.x; this.safe = Math.max(0, this.safe - dt); i.x = i.y = 0; i.pop = false; i.grab = null;
    if (r.mode === 'crash' && r.crashT > 2.2) { const c = this.an.center, d = clamp(c ? -c.z : r.d, 3, W.LEN - 12); r.reset({ x: W.clampX(c ? c.x : r.pos.x, d, 4), d, yaw: W.yawAt(d), v: 7 }); this.safe = 1; }
    if (gap > 75 || gap < -95 || Math.abs(dx) > 70) { const front = Math.random() < .3 && me.d < W.LEN - 160; this.spawn(clamp(me.d + (front ? 70 : -38 - Math.random() * 18), 3, W.LEN - 30), rnd(9)); this.wait = 0; this.hold = front; }
    if (this.hold && gap > -14) this.hold = false;
    if (r.mode === 'ground') {
      const far = Math.hypot(gap, dx), lead = clamp(far / 16, .1, 1.1), tx = me.x + me.vx * lead + this.off * smooth(4, 16, far), td = me.d + me.vd * lead, dd = Math.max(td - r.d, Math.abs(tx - r.pos.x) * .5 + 2); let ax = tx - r.pos.x, u = 99, side = 0;
      for (const o of W.obstacles) { const a = o.d - r.d; if (a > .5 && a < 12 && a < u && r.pos.y < o.y + o.h) { const e = o.x - r.pos.x - r.vel.x / Math.max(4, -r.vel.z) * a; if (Math.abs(e) < o.r + .8) { u = a; side = -(Math.sign(e) || 1) * (o.r + 1.8); } } } if (side) ax = side;
      i.x = clamp((Math.atan2(ax, side ? 5 : dd) + r.yaw) * 3, -1, 1); const sp = r.speed, want = this.hold ? 2 : clamp(me.v + clamp(gap * .22, -9, 3.2 + (this.lv || 1) * .45), 3, 26); if (sp > want + 1) i.y = -1; if (sp > .5) r.vel.scale(1 + clamp(want - sp, -7, 7) * 1.3 * dt / Math.max(sp, 3)); else if (want > 3) i.y = 1;
    }
    const n = Math.max(1, Math.ceil(dt * 120)); for (let k = 0; k < n; k++) r.step(i, dt / n); if (!isFinite(r.pos.x + r.pos.y + r.pos.z)) this.spawn(me.d - 30, 4); r.events.length = 0;
    this.flags = (r.mode === 'crash' ? 1 : 0) | (r.mode === 'ground' ? 4 : 0) | 16 | this.gun << 5; this.vx = r.vel.x; this.vz = r.vel.z; this.fx = r.mode === 'ground' ? .25 : 0;
  }
}

// Helikopteri: kiertää laskijan yllä, valaisee ja ampuu sarjoja
let HM; const heliGeo = () => HM ||= (() => {
  const cap = new THREE.SphereGeometry(1, 26, 18), body = cap.clone().scale(1.05, 1.1, 2.1), nose = cap.clone().scale(.9, .72, .9).translate(0, .16, -1.35), boom = new THREE.CylinderGeometry(.34, .14, 4.4, 14).rotateX(Math.PI / 2).translate(0, .35, 3.6);
  const dark = [box(.12, 1.5, .8, 0, 1.0, 5.6, 0, -.35), box(1.7, .07, .5, 0, .45, 5.2), cyl(.13, .17, .7, 0, 1.35, .1), box(.7, .4, 1.6, 0, 1.12, .3), ...[-1, 1].flatMap(s => [new THREE.CylinderGeometry(.05, .05, 3.4, 8).rotateX(Math.PI / 2).translate(s * .95, -1.55, 0), box(.07, .75, .07, s * .85, -1.2, -.8), box(.07, .75, .07, s * .85, -1.2, .8), box(.9, .08, .34, s * 1.3, -.35, .1), new THREE.CylinderGeometry(.16, .16, 1.1, 12).rotateX(Math.PI / 2).translate(s * 1.75, -.42, 0)])];
  return { hull: mergeGeo([body, boom]), glass: nose, dark: mergeGeo(dark), rotor: mergeGeo([box(9.4, .03, .26), box(.26, .03, 9.4), cyl(.16, .16, .16, 0, 0, 0, 12)]), tail: mergeGeo([box(.03, 1.5, .12), box(.03, .12, 1.5)]) };
})();
class Heli {
  constructor(i, me) {
    const g = heliGeo(), o = this.o = new THREE.Group(), add = (x, m, sh = true) => { const k = new THREE.Mesh(x, m); k.castShadow = sh; o.add(k); return k; }; this.i = i; this.hp = 420; add(g.hull, std({ color: '#3d4630', roughness: .5, metalness: .3 }, { key: 'heli', fColor: 'diffuseColor.rgb *= .7 + .6 * smoothstep(.42, .56, texture2D(uNoise, vWP.xy * .0 + vec2(vWN.x + vWN.y * .7, vWN.z) * .8).r);' })); add(g.glass, std({ color: '#0c1418', roughness: .06, metalness: .8 }, { key: 'gun' })); add(g.dark, std({ color: '#1b1e1b', roughness: .6, metalness: .3 }, { key: 'gun' })); this.rot = add(g.rotor, std({ color: '#121314', roughness: .5 }, { key: 'gun' })); this.rot.position.y = 1.72; this.tail = add(g.tail, std({ color: '#121314', roughness: .5 }, { key: 'gun' })); this.tail.position.set(.2, 1.25, 5.8);
    this.beam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1, 28, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: .05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); this.pos = V(me.x + rnd(50), me.y + 60, me.z - 120); this.v = V(); this.t = Math.random() * 9; this.fire = 3; this.b = 0; this.yaw = 0; this.dead = 0;
  }
}

export const uniform = (() => { const L = {}; return kind => L[kind] ||= canvasTex(1024, 236, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 210px "Archivo Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = kind === 'cop' ? 'POLIISI' : 'ARMEIJA', k = 980 / c.measureText(s).width; c.scale(k, 1); c.fillText(s, w / 2 / k, h / 2 + 10); }); })();
export class Wild {
  constructor(o) {
    Object.assign(this, o); this.bag = this.store.get('inv', null) || this.store.get('guns', []).filter(i => GUNS[i]).map(i => ['g' + i, 1]); this.bag = Array.from({ length: 9 }, (_, i) => { const b = this.bag[i]; return b && (ITEMS[b[0]] || GUNS[+b[0].slice(1)]) ? b : null; }); this.gun = 0; this.item = null; this.useT = 0; this.cool = 0; this.kick = 0; this.root = new THREE.Group(); this.fx = new Blasts(this.q.low ? 140 : 280); this.tr = new Tracers(); this.root.add(this.fx.mesh, this.tr.mesh); this.scene.add(this.root);
    this.dead = []; this.cops = []; this.helis = []; this.rockets = []; this.held = new Map(); this.hp = 100; this.hurtT = 9; this.heat = 0; this.drunk = 0; this.flow = 0; this.hang = 0; this.hurt = 0; this.runT = 0; this.kills = 0; this.mx = innerWidth / 2; this.my = innerHeight / 2; this.trig = false; this.dir = V(0, 0, -1); this.out = 0; this.silbon = null; this.fear = 0; this.serial = 0; this.lvl = 0; this.end = null; this.trail = []; this.wake = 0;
    this.el = document.getElementById('wild'); const mk = c => { const e = document.createElement('div'); e.className = c; this.el.append(e); return e; }; this.hG = mk('inv'); this.hH = mk('wh'); this.hH.innerHTML = '<i></i>'; this.hW = mk('ww'); this.hX = mk('wx'); this.hB = mk('wb');
  }
  t(k) { return TX[this.opt.lang][k]; }
  wallT(o, d) { const B = this.rest.B; return Math.min(((d.x > 0 ? B[1] - .1 : B[0] + .1) - o.x) / (d.x || 1e-6), ((d.z > 0 ? B[3] - .1 : B[2] + .1) - o.z) / (d.z || 1e-6), d.y < 0 ? -o.y / d.y : 99); }
  // --- Aseet ---
  get own() { const L = this.bag; return { has: i => L.some(b => b?.[0] === 'g' + i), get size() { return L.filter(b => b?.[0][0] === 'g').length; }, delete: i => this.lose('g' + i, 9) }; }
  give(i, quiet) { if (!this.own.has(i)) this.put('g' + i); if (this.gun !== i) this.take(i); if (!quiet) this.ui.toast(GUNS[i][this.opt.lang] + ' ' + this.t('got')); }
  // reppu: yhdeksän paikkaa, tavarat pysyvät omissa numeroissaan
  put(id, max = 5) { const b = this.bag.find(b => b?.[0] === id); if (b) { if (b[1] >= max || id[0] === 'g') return false; b[1]++; } else { const k = this.bag.indexOf(null); if (k < 0) return false; this.bag[k] = [id, 1]; } this.keepBag(); return true; }
  lose(id, n = 1) { const k = this.bag.findIndex(b => b?.[0] === id); if (k < 0) return; this.bag[k][1] -= n; if (this.bag[k][1] <= 0) { this.bag[k] = null; if (this.item === id || 'g' + this.gun === id) this.grab(null); } this.keepBag(); }
  count(id) { return this.bag.find(b => b?.[0] === id)?.[1] || 0; }
  keepBag() { this.store.set('inv', this.bag); this.hud(); }
  grab(id) { this.item = id && ITEMS[id] ? id : null; this.gun = id && id[0] === 'g' ? +id.slice(1) : 0; this.cool = .25; this.useT = 0; this.trig = false; this.hud(); document.body.classList.toggle('armed', !!this.gun); document.body.classList.toggle('holding', !!this.item); this.ui.fireText?.(this.item ? 'use' : 'fire'); }
  pick(n) { const b = this.bag[n - 1]; if (this.useT > 0) return; if (!b) { this.grab(null); return; } this.grab(b[0] === (this.item || 'g' + this.gun) ? null : b[0]); }
  take(i) { if (i && !this.own.has(i)) return; this.grab(!i || this.gun === i ? null : 'g' + i); }
  // juominen ja nuuskaaminen: käsi nousee kasvoille, vaikutus tulee puolivälissä
  use() { if (!this.item || this.useT > 0) return; this.useT = 1.15; this.used = false; }
  useStep(dt, F) {
    if (this.useT > 0) { this.useT -= dt; if (!this.used && this.useT < .5) { this.used = true; const id = this.item; if (ITEMS[id].w) this.drink(ITEMS[id].w); else this.sniff(); this.lose(id); if (!this.item) { this.useT = 0; return; } } }
    const cq = Q().set(F[10], F[11], F[12], F[13]).normalize(), hq = Q().set(F[17], F[18], F[19], F[20]).normalize(), N = V(F[7], F[8], F[9]), H = V(F[14], F[15], F[16]), S = mir(R.sh, 1).sub(R.neck).applyQuaternion(cq).add(N), u = this.useT > 0 ? smooth(1.15, .85, this.useT) * smooth(0, .22, this.useT) : 0, rest = V(.24, -.33, -.3).applyQuaternion(cq).add(N), up = V(.075, -.05, -.17).applyQuaternion(hq).add(H), a = rest.lerp(up, u), E = V(), P = V();
    ik(S, a, LEN.ua, LEN.fa, V(.6, -.8, .1).applyQuaternion(cq), E, P); const w = (n, a) => { F[n] = a.x; F[n + 1] = a.y; F[n + 2] = a.z; }, d = V(-.25, .35, -1).applyQuaternion(cq).normalize(); w(24, E); w(30, P); w(36, d); const q = Q().setFromUnitVectors(V(0, -1, 0), V(0, -1, 0).applyQuaternion(cq)); F[75] = q.x; F[76] = q.y; F[77] = q.z; F[78] = q.w; w(72, P.clone().addScaledVector(d, .08)); this.tip = u;
  }
  get armed() { return this.gun > 0; }
  hud() {
    const l = this.opt.lang, sel = this.item || (this.gun ? 'g' + this.gun : ''); this.hG.textContent = ''; const row = document.createElement('div'), last = Math.max(4, this.bag.findLastIndex(Boolean));
    const nm = id => (ITEMS[id] || GUNS[+id.slice(1)])[l], cap = document.createElement('b'); cap.textContent = sel ? nm(sel) : ''; const tip = document.createElement('span'); tip.textContent = sel ? this.t(this.item ? this.ui.isTouch ? 'usehint_t' : 'usehint' : this.ui.isTouch ? 'keyst' : 'keys') : ''; if (sel) this.hG.append(cap, tip);
    for (let i = 0; i <= last; i++) { const b = this.bag[i], e = document.createElement('button'); e.className = 'slot' + (b ? '' : ' none') + (b && b[0] === sel ? ' on' : ''); const n = document.createElement('i'); n.textContent = i + 1; e.append(n); if (b) { const im = new Image(); im.src = this.icon(b[0]); im.alt = nm(b[0]); e.append(im); e.title = nm(b[0]); if (b[1] > 1) { const c = document.createElement('u'); c.textContent = b[1]; e.append(c); } } e.addEventListener('pointerdown', x => { x.stopPropagation(); x.preventDefault(); this.pick(i + 1); }); row.append(e); } this.hG.append(row);
  }
  // kuvakkeet kuvataan oikeista malleista
  icon(id) {
    const C = this.icons ||= {}; if (C[id]) return C[id]; const w = 160, h = 120, r = this.renderer, sc = new THREE.Scene(), o = id[0] === 'g' ? gunMesh(+id.slice(1)) : itemMesh(id), B = new THREE.Box3().setFromObject(o), c = B.getCenter(V()), s = B.getSize(V()), gun = id[0] === 'g', cam = new THREE.OrthographicCamera(), k = gun ? Math.max(s.z / 1.18, s.y * 1.2) * .56 : Math.max(s.y, s.x) * .62; Object.assign(cam, { left: -k * w / h, right: k * w / h, top: k, bottom: -k, near: .01, far: 10 }); cam.position.copy(c).add(gun ? V(-3, .7, .5) : V(.7, .8, 2.4)); cam.lookAt(c); cam.updateProjectionMatrix(); if (gun) { const e = Math.max(s.z, s.y * 1.5) * .42; Object.assign(cam, { left: -e * w / h, right: e * w / h, top: e, bottom: -e }); cam.updateProjectionMatrix(); }
    sc.add(o, new THREE.HemisphereLight('#ffffff', '#5a6470', 2.6)); const L = new THREE.DirectionalLight('#fff', 4); L.position.copy(cam.position).add(V(0, 3, 1)); L.target = o; sc.add(L); sc.environment = this.scene.environment; const t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), T = r.getRenderTarget(), fd = U.uFogD.value, mz = U.uMist.value.z, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(); U.uFogD.value = 0; U.uMist.value.z = 0; r.setClearColor(0, 0); r.setRenderTarget(t); r.clear(); r.render(sc, cam); const D = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t, 0, 0, w, h, D); r.setRenderTarget(T); r.setClearColor(cc, ca); U.uFogD.value = fd; U.uMist.value.z = mz; t.dispose();
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'), im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = ((h - 1 - y) * w + x) * 4, b = (y * w + x) * 4, al = D[a + 3] / 255 || 1; for (let j = 0; j < 3; j++) im.data[b + j] = 255 * Math.pow(Math.min(1, D[a + j] / 255 / al), .45); im.data[b + 3] = D[a + 3]; } g.putImageData(im, 0, 0); return C[id] = cv.toDataURL();
  }
  // pitelee asetta: sama kaikille hahmoille
  hold(key, F, body, gear, id, poles = true) {
    let h = this.held.get(key); if (h && h.id !== id) { h.o.removeFromParent(); this.held.delete(key); h = null; if (poles) gear.poles.forEach(p => { p.visible = true; }); } if (!id || !GUNS[id]) return null;
    if (!h) { h = { id, o: gunMesh(id) }; this.held.set(key, h); } const par = body.group.parent; if (h.o.parent !== par) par.add(h.o); gear.poles[1].visible = false; if (GUNS[id].two) gear.poles[0].visible = false;
    const d = V(F[36], F[37], F[38]); if (d.lengthSq() < .1) d.set(0, 0, -1); h.o.position.copy(gear.poles[1].position); h.o.up.set(0, 1, 0); h.o.lookAt(h.o.position.clone().sub(d)); h.o.translateZ(key === 'me' ? this.kick * .07 : 0); return h.o;
  }
  holdItem(id, F, body, gear, inn) {
    let h = this.inHand; if (h && h.id !== id) { h.o.removeFromParent(); this.inHand = h = null; if (!inn) gear.poles.forEach(p => { p.visible = true; }); } if (!id) return; this.letGo('me'); if (!h) h = this.inHand = { id, o: itemMesh(id) };
    const par = body.group.parent; if (h.o.parent !== par) par.add(h.o); gear.poles[1].visible = false; const q = Q().set(F[10], F[11], F[12], F[13]).normalize(), yaw = Math.atan2(2 * (q.y * q.w + q.x * q.z), 1 - 2 * (q.x * q.x + q.y * q.y)); h.o.position.copy(gear.poles[1].position); h.o.rotation.set((ITEMS[id].w ? 1.25 : .5) * (this.tip || 0), yaw, 0, 'YXZ');
  }
  letGo(key, gear) { const h = this.held.get(key); if (h) { h.o.removeFromParent(); this.held.delete(key); if (gear) gear.poles.forEach(p => { p.visible = true; }); } }
  // kädet aseelle: tähtää suuntaan d
  arms(F, d, id) {
    const g = GUNS[id], N = V(F[7], F[8], F[9]), cq = Q().set(F[10], F[11], F[12], F[13]).normalize(), sh = s => mir(R.sh, s).sub(R.neck).applyQuaternion(cq).add(N), side = V().crossVectors(d, Y).normalize(), up = V().crossVectors(side, d), k = this.kick, w = (n, i, a) => { F[n + i * 3] = a.x; F[n + i * 3 + 1] = a.y; F[n + i * 3 + 2] = a.z; }, qw = (n, q) => { F[n] = q.x; F[n + 1] = q.y; F[n + 2] = q.z; F[n + 3] = q.w; };
    const S = sh(1), a = g.low ? S.clone().addScaledVector(d, .2).addScaledVector(up, -.34).addScaledVector(side, -.02) : g.two ? S.clone().addScaledVector(d, .24 - k * .05).addScaledVector(up, g.up ? .02 : -.05).addScaledVector(side, -.07) : S.clone().addScaledVector(d, .47 - k * .06).addScaledVector(up, .02 + k * .06).addScaledVector(side, -.08), E = V(), P = V();
    ik(S, a, LEN.ua, LEN.fa, side.clone().multiplyScalar(.6).addScaledVector(up, -.8), E, P); w(21, 1, E); w(27, 1, P); w(33, 1, d); qw(75, Q().setFromUnitVectors(V(0, -1, 0), up.clone().negate())); const grip = P.clone().addScaledVector(d, .08); w(72, 0, grip);
    if (g.two) { const L = sh(-1), t = grip.clone().addScaledVector(d, g.two - .06).addScaledVector(up, g.low ? .2 : .02).addScaledVector(side, -.03); ik(L, t, LEN.ua, LEN.fa, side.clone().multiplyScalar(-.5).addScaledVector(up, -.9), E, P); const h = t.clone().sub(E).normalize(); w(21, 0, E); w(27, 0, P); w(33, 0, h); qw(68, Q().setFromUnitVectors(V(0, -1, 0), side.clone())); w(65, 0, P); }
  }
  targets() {
    const L = [], inn = this.inn(); const add = (p, r, hit, o = {}) => L.push({ p, r, hit, ...o });
    if (inn) { for (const g of this.rest.people()) if (!g.dead) add(V(g.w.x, lerp(1.15, .85, g.w.sit), g.w.z), .42, (d, v) => this.rest.kill(g, v, this)); if (this.silbon?.inn) add(this.silbon.o.position.clone().add(V(0, 1.5, 0)), .5, () => this.silbon.shot(), { ghost: 1 }); for (const b of this.bots()) if (b.walk && !b.gone && b.out) add(V(b.out[0], b.out[1] + .25, b.out[2]), .42, (d, v) => this.rest.kill(b, v, this)); return L; }
    for (const b of this.bots()) if (b.on && !b.gone && b.out) add(V(b.out[0], b.out[1] + .2, b.out[2]), .6, (d, v) => this.killBot(b, v));
    for (const c of this.cops) if (c.out && !c.gone) add(V(c.out[0], c.out[1] + .2, c.out[2]), .6, (d, v) => { c.hp -= d; if (c.hp <= 0) this.killCop(c, v); });
    for (const p of this.net.peers.values()) if (p.on && p.map === W.MAP.id && !(p.flags & 11)) add(V(p.out[0], p.out[1] + .2, p.out[2]), .55, () => { if ((p.shotT || 0) < performance.now()) { p.shotT = performance.now() + 1500; this.net.hit(p, 2); } });
    for (const h of this.helis) if (!h.dead) add(h.pos.clone(), 2.3, (d) => { h.hp -= d; if (h.hp <= 0) { h.dead = .001; this.ui.toast(this.t('helid')); this.fx.boom(h.pos, 1.1); this.snd.boom(.8); this.heat += 6; this.score(2500, this.t('helid')); } });
    if (this.silbon && !this.silbon.inn) add(this.silbon.o.position.clone().add(V(0, 1.5, 0)), .6, () => this.silbon.shot(), { ghost: 1 }); return L;
  }
  aim(cam, auto) { // hiiren kohta tai puhelimella lähin maali edessä
    const o = cam.position.clone(), d = V(this.mx / innerWidth * 2 - 1, 1 - this.my / innerHeight * 2, .5).unproject(cam).sub(o).normalize(), me = V(this.me[14], this.me[15], this.me[16]), L = this.L = this.targets(); let best = null, bs = 1; const mt = me.clone().sub(o).dot(d);
    for (const t of L) { const v = t.p.clone().sub(o), l = v.dot(d); if (l < mt + .8) continue; const a = v.length(), off = Math.sqrt(Math.max(0, a * a - l * l)), lim = auto ? a * .3 : t.r + a * .022 + .25, s = off / lim * (auto ? 1 + a * .01 : 1); if (off < lim && s < bs) { bs = s; best = t; } }
    if (best) return best.p.clone(); let t = Math.max(3, mt), st = 1; if (this.inn()) return o.addScaledVector(d, Math.max(mt + 1, this.wallT(o, d)));
    for (; t < 420; t += st, st *= 1.04) { const p = o.clone().addScaledVector(d, t); if (p.y < W.height(p.x, -p.z)) break; } return o.addScaledVector(d, t);
  }
  hitScan(o, d, range, dmg, who) {
    let best = null, bt = range; for (const t of this.L) { const v = t.p.clone().sub(o), l = v.dot(d); if (l < 0 || l > bt) continue; const off = Math.sqrt(Math.max(0, v.lengthSq() - l * l)); if (off < t.r) { bt = l; best = t; } }
    if (!this.inn()) { for (let t = 1, st = .6; t < bt; t += st, st = Math.min(5, st * 1.08)) if (o.y + d.y * t < W.height(o.x + d.x * t, -(o.z + d.z * t))) { bt = t; best = null; break; } } else { const m = this.wallT(o, d); if (m < bt) { bt = m; best = null; } }
    const p = o.clone().addScaledVector(d, bt); if (best) { best.hit(dmg, d); for (let i = 0; i < 4; i++) this.fx.add(best.p, [rnd(2) + d.x * 2, 1 + Math.random() * 2, rnd(2) + d.z * 2], .25, .35, 2, .8); this.hX.classList.remove('on'); void this.hX.offsetWidth; if (who) this.hX.classList.add('on'); } else if (bt < range - 1) this.puff(p); return p;
  }
  puff(p) { for (let i = 0; i < 3; i++) this.fx.add(p, [rnd(1.6), 1.5 + Math.random() * 3, rnd(1.6)], .3, .5, this.inn() ? 1 : 2, .8, 1.8, 2, -5); }
  shoot() {
    const g = GUNS[this.gun], m = this.held.get('me')?.o; if (!m) return; this.cool = g.rate; this.kick = 1; const d = this.dir, o = m.position.clone().addScaledVector(d, g.muz).add(V(0, .06, 0)); this.snd.shot(g.snd); this.fx.add(o, [d.x * 3, d.y * 3, d.z * 3], g.rocket ? .7 : .34, .07, 0, 1, .6); if (Math.random() < .5 || g.pellets) this.fx.add(o, [d.x * 2, .6, d.z * 2], .2, .6, 1, .3, 3);
    if (this.gunHeat && !this.inn()) this.heat = Math.max(this.heat, .01);
    if (g.rocket) { const k = new THREE.Mesh(mergeGeo([new THREE.CylinderGeometry(.045, .045, .5, 12).rotateX(Math.PI / 2), new THREE.ConeGeometry(.045, .16, 12).rotateX(-Math.PI / 2).translate(0, 0, -.33), box(.22, .01, .1, 0, 0, .22), box(.01, .22, .1, 0, 0, .22)]), std({ color: '#4d5a34', roughness: .5 }, { key: 'gun' })); k.position.copy(o); k.lookAt(o.clone().sub(d)); this.root.add(k); this.rockets.push({ o: k, d: d.clone(), t: 0, back: false }); for (let i = 0; i < 6; i++) this.fx.add(o.clone().addScaledVector(d, -1.4), [-d.x * 7 + rnd(1), rnd(1), -d.z * 7 + rnd(1)], .5, .9, 1, .6, 2.5); return; }
    for (let i = 0; i < (g.pellets || 1); i++) { const e = d.clone().add(V(rnd(g.spread), rnd(g.spread), rnd(g.spread))).normalize(), p = this.hitScan(o, e, g.range || 420, g.dmg, true); if (i < 5) this.tr.add(o, p, g.pellets ? .014 : .022); }
  }
  explode(p, R0 = 7) {
    this.fx.boom(p, this.inn() ? .5 : 1); const l = Math.hypot(p.x - this.me[0], p.z - this.me[2]); this.snd.boom(clamp(1.2 - l / 160, .15, 1)); this.shake(clamp(1.4 - l / 40, 0, 1.2)); if (this.inn()) R0 = 3.4;
    for (const t of this.targets()) { const a = t.p.clone().sub(p), L = a.length(); if (L < R0 + t.r) t.hit(500, a.normalize().multiplyScalar(2.2 * (1.3 - L / (R0 + 4))).add(V(0, 1.2, 0))); } for (const c of this.dead) if (c.r && c.t > .5) { const q = c.an.rag?.p[0]; if (q && q.distanceTo(p) < R0) { c.t = 0; c.an.rag.v.forEach(v => v.add(q.clone().sub(p).normalize().multiplyScalar(6)).add(V(rnd(2), 6, rnd(2)))); } }
    if (l < R0 * .7 && !this.inn()) this.damage(45);
  }
  // --- Kuolema ja ruumiit ---
  body(p, vel, force, inn) { // siirtää hahmon ruumiiksi: räsynukke putoaa, liukuu ja jää rinteeseen
    const c = this.crew.m.get(p); if (!c) return false; this.crew.m.delete(p); c.tag.remove(); this.letGo(p, c.gear); if (inn) { const an = new Animator(), r = { mode: 'crash', vel: { x: vel.x * force, y: 1.2, z: vel.z * force } }; an.flat = 0; an.load(p.out); this.dead.push({ an, r, c, t: 0, inn: true }); p.out = null; return true; } const r = p.r, live = r.mode !== 'crash'; r.vel.x += vel.x * force; r.vel.y += vel.y * force * .5 + 1.5; r.vel.z += vel.z * force; if (live) { r.mode = 'ground'; r.crash('ammuttu'); } else p.an.rag?.v.forEach(v => v.add(V(vel.x * force, 3, vel.z * force)));
    this.dead.push({ an: p.an, r, c, t: 0 }); p.r = new Rider(); p.an = new Animator(); p.out = null; p.on = false; while (this.dead.length > (this.q.low ? 8 : 26)) this.crew.free(this.dead.shift().c); return true;
  }
  killBot(b, v) { if (b.gone || !this.body(b, v, 4.5)) return; b.gone = 5 + Math.random() * 6; b.best = 0; this.kills++; this.score(150, this.t('kill')); this.crime(8); this.snd.thud(); }
  killCop(c, v) { if (c.gone) return; if (!this.body(c, v, 4.5)) return; c.gone = 1; this.cops.splice(this.cops.indexOf(c), 1); this.wake = 4; this.kills++; this.score(c.army ? 500 : 300, this.t(c.uni)); this.heat += 3; this.snd.thud(); }
  crime(n = 8) { this.crimes = (this.crimes || 0) + 1; if (this.crimes > 2 || this.heat > 0) this.heat = Math.max(this.heat + 1, .1); this.trouble = Math.max(this.trouble || 0, n); }
  sweep() { this.dead = this.dead.filter(c => !c.inn || (this.crew.free(c.c), false)); }
  clear() { for (const c of this.dead) this.crew.free(c.c); this.dead.length = 0; this.calm(); for (const k of this.rockets) k.o.removeFromParent(); this.rockets.length = 0; this.away(); }
  calm() { for (const c of [...this.cops]) this.crew.drop(c); this.cops.length = 0; for (const h of this.helis) { h.o.removeFromParent(); h.beam.removeFromParent(); } this.helis.length = 0; this.heat = 0; this.crimes = 0; this.lvl = 0; this.runT = 0; this.snd.siren(0); this.snd.rotor(0); }
  away() { if (this.silbon) { this.silbon.o.removeFromParent(); this.silbon = null; this.snd.whistle(0); } }
  damage(n) { if (this.end || this.hp <= 0) return; this.hp -= n; this.hurtT = 0; this.hurt = Math.min(1, this.hurt + .35 + n * .01); this.snd.thud(); if (this.hp <= 0) { this.hp = 0; if (this.r.mode !== 'crash') this.r.crash('ammuttu'); this.over('dead'); } }
  over(k) { if (this.end) return; const s = Math.round(this.runT), b = Math.max(s, this.store.get('run', 0)); this.store.set('run', b); this.end = { k, t: k === 'kind' ? 4.2 : 3.4 }; const T = n => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; this.hB.innerHTML = ''; const a = document.createElement('b'), c = document.createElement('span'); a.textContent = this.t(k); if (k !== 'kind') c.textContent = `${this.t('run')} ${T(s)}   ${this.t('best')} ${T(b)}`; this.hB.className = 'wb on ' + k; this.hB.append(a, c); }
  shotBy(p) { if (this.end) return; const a = this.r; if (this.inn() || a.mode === 'crash') return; a.crash('ammuttu'); this.hurt = 1; this.snd.thud(); this.ui.toast(p.name + ' ' + this.t('shot')); }
  // Angel shot: vihellys alkaa heti, viheltäjä tulee perässä
  summon() { if (this.silbon) return; const r = this.r; this.silbon = new Silbon(this, { x: r.pos.x, d: r.d }); this.silbon.o.visible = false; this.snd.whistle(1); this.ui.toast(this.t('silbon')); }
  // --- Känni ja flow ---
  drink(n) { const o = this.drunk; this.drunk = Math.min(1, this.drunk + n); if (o < .35 && this.drunk >= .35) this.ui.toast(this.t('drunk')); }
  sniff() { this.flow = 75; this.hang = 0; this.trouble = 60; this.ui.trick(this.t('flow'), 0, ''); this.snd.boom(.35); }
  get wanted() { return this.drunk > .45 || this.flow > 0 || (this.trouble || 0) > 0; }
  input(i, dt, time) { // känni ohjaa omiaan
    const a = smooth(.2, .9, this.drunk); if (a <= 0 || this.end) return; const r = this.r; i.x = clamp(i.x * (1 - a * .25) + a * (1.15 * noise(time * .8, 3) + .75 * noise(time * 2.1, 7)), -1, 1); if (r.mode === 'ground' && noise(time * .45, 21) > .34) i.y = clamp(i.y + a * .9 * Math.sign(noise(time * .3, 5)), -1, 1);
    if (r.mode === 'air' && !r.fromRail) { this.wob = this.wob ?? Math.floor(Math.random() * 6); const w = this.wob; if (a > .3) { if (w === 0) i.y = -1; if (w === 1) i.y = 1; if (w === 2) i.x = 1; if (w === 3) i.x = -1; if (w > 3) i.grab = ['tail', 'mute'][w - 4]; } } else this.wob = null;
  }
  tune(on) { const f = this.flow > 0; if (on) { this.keep = [TUNE.spin, TUNE.flip, TUNE.pop, TUNE.gravity, TUNE.assist, TUNE.rot, RUSH.top]; if (f) { TUNE.spin *= 1.55; TUNE.flip *= 1.6; TUNE.pop *= 1.7; TUNE.gravity *= .86; TUNE.assist = 2; TUNE.rot *= 1.25; RUSH.top = 29; this.r.rush = Math.max(this.r.rush, .55); } else if (this.hang > 0) { TUNE.pop *= .75; TUNE.spin *= .8; } this.r.flow = f; } else { [TUNE.spin, TUNE.flip, TUNE.pop, TUNE.gravity, TUNE.assist, TUNE.rot, RUSH.top] = this.keep; } }
  // --- Takaa-ajo ---
  hunt(dt, me) {
    const live = !this.end; this.trouble = Math.max(0, (this.trouble || 0) - dt); if (this.wanted && !this.heat) { this.wake = (this.warm = (this.warm || 0) + dt) > 5 ? 0 : 1; if (this.warm > 5) this.heat = .1; } else this.warm = 0;
    if (!this.heat) return; if (live) { this.heat += dt; this.runT += dt; } const lv = Math.min(10, 1 + Math.floor(this.heat / 15)); if (lv !== this.lvl) { if (!this.lvl) { this.ui.toast(this.t('police')); this.snd.tick(); } if (lv === 5 && this.lvl < 5) this.ui.toast(this.t('armyc')); if (lv === 6 && this.lvl < 6) this.ui.toast(this.t('heli')); this.lvl = lv; }
    const cap = this.q.low ? 4 : 9, n = this.lift() ? 0 : Math.min(cap, 1 + lv), H = lv < 6 ? 0 : lv < 8 ? 1 : this.q.low ? 1 : 2; this.wake = Math.max(0, this.wake - dt); if (this.cops.length < n && !this.wake && live) { const c = new Cop(this.serial++ % 16, lv >= 5 && Math.random() < .3 + lv * .07); c.spawn(clamp(me.d - 40 - Math.random() * 24, 3, W.LEN - 30), rnd(10)); c.wait = 0; this.cops.push(c); this.crew.wear(c); this.wake = .8; }
    while (this.helis.length < H) { const h = new Heli(this.helis.length, { x: me.x, y: this.r.pos.y, z: -me.d }); this.scene.add(h.o, h.beam); this.helis.push(h); }
    if (this.lift()) for (const c of [...this.cops]) { this.crew.drop(c); this.cops.length = 0; }
    let near = 99; for (const c of this.cops) { c.lv = lv; c.chase(dt, me); c.on = true; const dx = c.r.pos.x - this.r.pos.x, dz = c.r.pos.z - this.r.pos.z, dy = c.r.pos.y - this.r.pos.y, l = Math.hypot(dx, dz); near = Math.min(near, l); if (l < 200) { c.pose(Math.min(dt, .04)); const F = c.out; if (c.r.mode !== 'crash' && F) { const d = V(me.x - F[7], this.me[8] - F[8], -me.d - F[9]).normalize(); c.aimD ||= d.clone(); c.aimD.lerp(d, 1 - Math.exp(-6 * dt)).normalize(); const k = this.kick; this.kick = c.kick || 0; this.arms(F, c.aimD, c.gun); this.kick = k; c.kick = Math.max(0, (c.kick || 0) - dt * 8); c.flags |= c.gun << 5; } else c.flags &= 31; }
      if (!live) continue; if (l < 1.45 && Math.abs(dy) < 1.4 && !c.safe && this.r.mode !== 'air' && !this.safe()) { if (this.r.mode !== 'crash') { this.r.vel.x -= dx * 2; this.r.crash('pidätys'); } this.over('busted'); }
      if ((c.army || lv >= 3) && l < 70 && c.r.mode !== 'crash' && (c.shootT -= dt) < 0) { c.shootT = c.army ? .12 : .4; if (++c.burst > (c.army ? 5 : 2)) { c.burst = 0; c.shootT = 1.8 + Math.random() * 2.5; } c.kick = 1; const o = V(c.out[30], c.out[31], c.out[32]).addScaledVector(c.aimD, .6); this.foeShot(o, l, c.army ? 7 : 6, .4); } }
    for (let i = this.helis.length - 1; i >= 0; i--) this.fly(this.helis[i], dt, me, live, i); this.snd.siren(clamp(1 - near / 70) * .8); const hl = this.helis.reduce((m, h) => Math.min(m, h.pos.distanceTo(this.r.com)), 200); this.snd.rotor(clamp(1.15 - hl / 120));
  }
  foeShot(o, l, dmg, acc) { const sp = this.r.speed, p = clamp(acc - l * .004 - sp * .009, .05, .5), hit = Math.random() < p, c = this.r.com, e = hit ? V(c.x, c.y, c.z) : V(c.x + rnd(3), 0, c.z + rnd(3) - sp * .1); if (!hit) e.y = W.height(e.x, -e.z); this.tr.add(o, e, .028); this.fx.add(o, [0, 0, 0], .3, .06, 0, 1, .5); this.snd.shot([260, 60, .1, clamp(.45 - l / 260, .06, .4), 2200]); if (hit) this.damage(dmg); else this.puff(e); }
  fly(h, dt, me, live, i) {
    const o = h.o; h.t += dt; h.rot.rotation.y += 34 * dt; h.tail.rotation.x += 40 * dt; if (h.dead) { h.dead += dt; h.v.y -= 9 * dt; h.pos.addScaledVector(h.v, dt); h.yaw += 5 * dt; o.position.copy(h.pos); o.rotation.set(.5, h.yaw, .4 * Math.sin(h.t * 5)); h.beam.visible = false; if (Math.random() < dt * 50) this.fx.add(h.pos, [rnd(1), 2, rnd(1)], 1.4, 1.8, Math.random() < .3 ? 0 : 1, .8, 2); if (h.pos.y < W.height(h.pos.x, -h.pos.z) + 1) { this.explode(h.pos.clone(), 9); o.removeFromParent(); h.beam.removeFromParent(); this.helis.splice(i, 1); this.heat += 0; } return; }
    const a = h.t * .32 + h.i * 3, tx = me.x + Math.sin(a) * 17 + (h.i ? 14 : -8), td = me.d + 20 + Math.cos(a * 1.3) * 13 + me.vd * .7, ty = Math.max(W.height(tx, td), this.r.pos.y - 14) + 17 + 3 * Math.sin(h.t * .6) + h.i * 5, w = V(tx, ty, -td).sub(h.pos).multiplyScalar(1.3); w.clampLength(0, 42); h.v.lerp(w, 1 - Math.exp(-1.6 * dt)); h.pos.addScaledVector(h.v, dt); const g = W.height(h.pos.x, -h.pos.z) + 7; if (h.pos.y < g) h.pos.y = damp(h.pos.y, g, 6, dt);
    const c = this.r.com, f = V(c.x, c.y, c.z).sub(h.pos), l = f.length(); h.yaw += wrapPi(Math.atan2(-f.x, -f.z) - h.yaw) * (1 - Math.exp(-2.4 * dt)); o.position.copy(h.pos); o.rotation.order = 'YXZ'; o.rotation.set(-.12 - clamp(-(h.v.x * -Math.sin(h.yaw) + h.v.z * -Math.cos(h.yaw)) * -.008, -.25, .25), h.yaw, .05 * Math.sin(h.t)); h.beam.position.copy(h.pos).add(V(0, -.7, 0)); h.beam.quaternion.setFromUnitVectors(V(0, -1, 0), f.clone().normalize()); h.beam.scale.set(1, l + 2, 1); h.beam.material.opacity = U.uNight.value ? .07 : .018;
    if (live && l < 90 && (h.fire -= dt) < 0) { h.fire = .1; if (++h.b > 9) { h.b = 0; h.fire = 2.3 + Math.random() * 1.6; } this.foeShot(h.pos.clone().add(V(rnd(1.6), -.5, 0)).addScaledVector(f, 2 / l), l * .6, 5, .2); }
  }
  // --- Joka ruutu ---
  update(dt, F, body, gear, cam, state) {
    const inn = this.inn(), play = state === 'play', r = this.r, L = this.lift(); this.me = F; const root = inn ? this.rest.scene : this.scene; if (root && this.root.parent !== root) root.add(this.root); this.kick = Math.max(0, this.kick - dt * 9); this.cool -= dt;
    if (this.end && play) { this.end.t -= dt; if (this.end.t < 1.2 && !this.end.cut) { this.end.cut = true; const k = this.end.k; this.hp = 100; this.drunk = this.flow = this.hang = 0; this.trouble = 0; if (k === 'kind') this.away(); this.calm(); this.reset(); } if (this.end.t <= 0) { this.end = null; this.hB.className = 'wb'; } }
    this.hurtT += dt; if (this.hurtT > 4 && this.hp > 0) this.hp = Math.min(100, this.hp + dt * 14); this.hurt = Math.max(0, this.hurt - dt * 1.6);
    if (play) { this.drunk = Math.max(0, this.drunk - dt / 150); if (this.flow > 0 && (this.flow -= dt) <= 0) { this.flow = 0; this.hang = 25; this.ui.toast(this.t('down')); } this.hang = Math.max(0, this.hang - dt); if (inn) { this.heat = Math.max(0, this.heat - dt * 3); if (!this.heat && this.lvl) { this.calm(); this.trouble = 0; this.ui.toast(this.t('lost')); } } }
    // aseen pito ja tuli
    const can = play && this.gun && r.mode !== 'crash' && !L && !this.end && (!inn || this.rest.canAim()); if (can) { const p = this.aim(cam, this.ui.isTouch || this.padAim), s = V(F[7], F[8], F[9]); this.dir.lerp(p.sub(s).normalize(), 1 - Math.exp(-22 * dt)).normalize(); this.arms(F, this.dir, this.gun); applyFrame(F, body, gear); }
    const sip = play && this.item && r.mode !== 'crash' && !L && !this.end && (!inn || this.rest.canAim()); if (sip) { if (this.trig) { this.use(); this.trig = false; } this.useStep(dt, F); applyFrame(F, body, gear); } this.holdItem(sip ? this.item : null, F, body, gear, inn);
    const show = can || (play && this.gun && !inn && !L && r.mode !== 'crash'); if (!sip) this.hold('me', F, body, gear, show ? this.gun : 0, !inn && !L); if (can && this.trig && this.cool <= 0 && this.held.get('me')) { this.shoot(); if (!GUNS[this.gun].auto) this.trig = false; }
    for (let i = this.rockets.length - 1; i >= 0; i--) { const k = this.rockets[i], n = 3; k.t += dt; let hit = k.t > 5; for (let s = 0; s < n && !hit; s++) { k.o.position.addScaledVector(k.d, 62 * dt / n); const p = k.o.position; if (inn ? this.wallT(p, k.d) < .15 : p.y < W.height(p.x, -p.z)) hit = true; else for (const t of this.targets()) if (!t.ghost && t.p.distanceTo(p) < t.r + .7) { hit = true; break; } } this.fx.add(k.o.position, [rnd(.6), rnd(.6), rnd(.6)], .4, 1, 1, .5, 2.5); this.fx.add(k.o.position, [0, 0, 0], .5, .08, 0); if (hit) { k.o.removeFromParent(); this.rockets.splice(i, 1); this.explode(k.o.position.clone()); } }
    // ruumiit asettuvat ja jäävät
    for (const c of this.dead) { const p = c.an.rag?.p[0] || c.at; if (c.t < 5 && play) { c.t += dt; const G = c.an.pose(c.r, dt, {}); c.c.gear.loose = true; applyFrame(G, c.c.body, c.c.gear); if (c.t >= 5) { c.at = c.an.rag.p[0].clone(); } } if (c.inn) { faceSync(c.c.body); continue; } if (p) { const l = p.distanceTo(cam.position); c.c.all.visible = !inn && l < 260; const near = l < 40; if (near !== c.near) { c.near = near; c.c.all.traverse(o => { if (o.isMesh) o.castShadow = near; }); } } }
    const me = { x: r.pos.x, d: r.d, v: r.speed, vx: r.vel.x, vd: -r.vel.z }; if (play && !inn) this.hunt(dt, me); else { this.snd.siren(0); this.snd.rotor(0); for (const c of this.cops) c.on = !inn && !!c.out; }
    for (const [p, c] of this.crew.m) { const id = p.on && c.all.visible && !(p.flags & 11) ? p.flags >> 5 : 0; if (id || this.held.has(p)) this.hold(p, p.out || F, c.body, c.gear, id); } for (const k of this.held.keys()) if (k !== 'me' && !this.crew.m.has(k)) this.letGo(k);
    if (this.silbon && play && !this.end) { this.silbon.near = 0; this.silbon.step(dt, this, me); }
    { const k = this.silbon && play && this.silbon.o.visible ? this.end?.k === 'kind' ? 1 : this.silbon.near || 0 : 0; this.fear += (k - this.fear) * Math.min(1, dt * 2.5); if (k > 0 || this.fear > .02) this.snd.dread?.(play ? this.fear : 0); else if (this.fear) { this.fear = 0; this.snd.dread?.(0); } }
    // supersonic: hehku, vana ja paineaalto
    const f = this.flow > 0 ? Math.min(1, this.flow / 4) : 0; this.glow = damp(this.glow || 0, f, 3, dt); if (f && play && !inn && r.speed > 4) { for (const s of [51, 58]) this.fx.add({ x: F[s] - r.vel.x * .02, y: F[s + 1] + .05, z: F[s + 2] - r.vel.z * .02 }, [r.vel.x * .12 + rnd(.4), .3, r.vel.z * .12 + rnd(.4)], .16 + Math.random() * .16, .4, 0, .3, 1.1); } const sonic = f && r.speed > 23; if (sonic && !this.sonic) { this.snd.boom(.6); this.shake(.5); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; this.fx.add({ x: F[0] + Math.cos(a), y: F[1] + Math.sin(a), z: F[2] }, [Math.cos(a) * 14 + r.vel.x, Math.sin(a) * 14, r.vel.z], .8, .6, 2, .8, 2.5); } } this.sonic = sonic;
    this.fx.update(play ? dt : 0); this.tr.update(play ? dt : 0);
    const H = this.hp < 100 || this.lvl ? 1 : 0; this.hH.hidden = !H; this.hH.firstChild.style.transform = `scaleX(${this.hp / 100})`; const s = this.lvl ? `${this.t(this.lvl >= 5 ? 'army' : 'cop')}|${Math.min(10, this.lvl)}` : ''; if (s !== this.ws) { this.ws = s; this.hW.textContent = ''; if (s) { const b = document.createElement('b'); b.textContent = this.lvl >= 5 ? { fi: 'Armeija', en: 'Army' }[this.opt.lang] : this.t('cop'); this.hW.append(b); for (let i = 0; i < 10; i++) { const e = document.createElement('i'); if (i < this.lvl) e.className = 'on'; this.hW.append(e); } } }
  }
}
export { Cop, TX };
