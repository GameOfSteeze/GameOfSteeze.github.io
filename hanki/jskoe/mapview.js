// Kartta: oikea rinne kuvattuna dronella ylhäältä. Klikkaus siirtää, rulla zoomaa, raahaus liikuttaa.
import { storeOf } from './goods.js';
import * as THREE from 'three';
import * as W from './world.js';
import { mapCards, markWho } from './ui.js';
import { clamp } from './util.js';

const $ = s => document.querySelector(s), PITCH = 1.06, V = new THREE.Vector3();
export class MapView {
  constructor(ui, h) {
    this.ui = ui; this.h = h; this.cv = $('#mapc'); this.cx = this.cv.getContext('2d'); this.hot = null; this.open = false; this.cam = new THREE.PerspectiveCamera(30, 1, 4, 14000); this.c = 300; this.x = 0; this.dist = 500; this.focus = { x: 0, y: 0, z: 0 };
    const xy = e => { const r = this.cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, P = new Map(); let moved = 0, pinch = 0;
    this.cv.addEventListener('pointerdown', e => { P.set(e.pointerId, xy(e)); moved = P.size > 1 ? 99 : 0; pinch = 0; this.cv.setPointerCapture(e.pointerId); });
    this.cv.addEventListener('pointermove', e => { const a = xy(e), o = P.get(e.pointerId); if (!o) { this.hot = this.pick(...a); return; } P.set(e.pointerId, a); if (P.size === 2) { const [u, v] = [...P.values()], l = Math.hypot(u[0] - v[0], u[1] - v[1]); if (pinch) this.zoom(pinch / l); pinch = l; return; } const dx = a[0] - o[0], dy = a[1] - o[1]; moved += Math.hypot(dx, dy); if (moved > 6) { const k = this.mpp(); this.pan(this.tall ? -dy * k : -dx * k, this.tall ? -dx * k : dy * k); this.hot = null; } });
    const up = e => { const o = P.get(e.pointerId); P.delete(e.pointerId); if (!o || moved > 6 || e.type === 'pointercancel') return; const p = this.pick(...xy(e)); if (!p) return; this.go(p); }; this.cv.addEventListener('pointerup', up); this.cv.addEventListener('pointercancel', up); this.cv.addEventListener('pointerleave', () => { this.hot = null; });
    this.cv.addEventListener('wheel', e => { e.preventDefault(); const a = xy(e), p = this.pick(...a, true); if (p) { const f = clamp(e.deltaY, -120, 120) * (e.deltaY > 0 ? .0032 : .0018); if (f < 0) this.pan((p.d - this.c) * -f * 1.2, (p.x - W.cx(this.c) - this.x) * -f * 1.2); this.zoom(1 + f); } }, { passive: false });
    addEventListener('keydown', e => { if (!this.open) return; const s = { KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0], KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1] }[e.code]; if (s) { this.pan(s[0] * this.dist * .12, s[1] * this.dist * .03); e.preventDefault(); } });
    // napit: huipulle yhdellä painalluksella, koko rinne näkyviin, lähemmäs ja kauemmas
    const z = this.z = document.createElement('div'); z.className = 'mapz'; this.zb = [['top', () => { this.show(false); h.goto(3, W.cx(3)); }], ['all', () => this.whole()], ['+', () => this.zoom(.6)], ['\u2212', () => this.zoom(1.7)]].map(([k, f]) => { const b = document.createElement('button'); b.dataset.k = k; b.onclick = f; z.append(b); return b; }); $('#map').append(z);
    addEventListener('keydown', e => { if (this.open && ['+', '-'].includes(e.key)) this.zoom(e.key === '+' ? .7 : 1.45); });
    addEventListener('resize', () => { if (this.open) this.layout(); });
  }
  mpp() { return 2 * this.dist * Math.tan(this.cam.fov * Math.PI / 360) / this.H; }
  pan(d, x) { const m = Math.min(W.LEN / 2, this.dist / this.max * W.LEN * .4); this.c = clamp(this.c + d, m, W.LEN - m * .8); this.x = clamp(this.x + x, -60, 60); }
  // ohjain: tatti siirtää, ruudun keskellä on kohta, johon A vie
  pad(p, dt) { if (!p.cur) { const k = this.dist * dt * .9; if (p.lx || p.ly) this.pan(this.tall ? -p.ly * k : p.lx * k, this.tall ? p.lx * k * .5 : -p.ly * k * .5); if (p.rt - p.lt) this.zoom(1 - (p.rt - p.lt) * dt * 1.2); if (p.used) this.hot = this.pick(this.w / 2, this.H / 2); if (p.down(0) && this.hot) { const h = this.hot; p.mute = true; this.go(h); } } }
  // ravintola ja paikat aukeavat, kun niiden ohi on itse laskenut
  shut(p) { return p.d > (this.h.far ? Math.max(12, this.h.far()) : 1e9); }
  go(p) { if (this.shut(p)) { this.h.deny(); return; } this.show(false); this.h.goto(p.d, p.x); }
  whole() { this.dist = this.dist > this.max * .97 ? this.near0 : this.max; this.pan(0, 0); }
  zoom(k) { this.dist = clamp(this.dist * k, 60, this.max); this.pan(0, 0); }
  show(on, r) {
    this.open = on; $('#map').hidden = !on; document.body.classList.toggle('mapping', on); if (!on) return; if (r) { this.me = { x: r.x, d: r.d, yaw: r.yaw }; this.c = r.d + 60; this.x = 0; }
    $('#mapn').textContent = W.MAP.name; $('#maph').textContent = this.ui.t(this.ui.isTouch ? 'maptouch' : 'maphint'); const x = $('#mapx'); x.textContent = this.ui.t('close'); x.onclick = () => this.h.close();
    mapCards($('#maps'), W.MAP.id, this.ui.o.lang, id => { if (id === W.MAP.id) this.h.close(); else { if (this.ui.story && !this.ui.story.open(id)) return this.ui.story.locked(id, i => { this.show(false); if (i !== W.MAP.id) this.h.load(i); }); this.show(false); this.h.load(id); } }, this.ui.story); markWho($('#maps'), this.ui.net, this.ui.o);
    const fi = this.ui.o.lang === 'fi'; for (const b of this.zb) { const k = b.dataset.k; b.textContent = k === 'top' ? (fi ? 'Huipulle' : 'To the top') : k === 'all' ? (fi ? 'Koko rinne' : 'Whole slope') : k; if (k === '+') b.ariaLabel = fi ? 'Lähemmäs' : 'Closer'; if (k === '\u2212') b.ariaLabel = fi ? 'Kauemmas' : 'Further'; } this.layout(true);
  }
  layout(fit) {
    const r = this.cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.H = r.height; this.cv.width = r.width * k; this.cv.height = r.height * k; this.k = k; this.tall = r.height > r.width; this.cam.aspect = r.width / r.height;
    const across = this.tall ? 1 : r.width / r.height, t = Math.tan(this.cam.fov * Math.PI / 360) * across; this.max = (W.LEN * .5 + 60) / t; this.near0 = Math.min(this.max, 210 / t); if (fit) this.dist = this.near0; this.pan(0, 0); this.aim();
  }
  // kamera seisoo rinteen sivulla korkealla ja kallistuu niin, että rinne kulkee kuvassa suoraan
  aim() {
    const c = this.cam, dA = clamp(this.c - 150, 0, W.LEN), dB = clamp(this.c + 150, 0, W.LEN), y0 = W.height(W.cx(dA), dA), y1 = W.height(W.cx(dB), dB), sl = (y0 - y1) / Math.max(1, clamp(this.c + 150, 0, W.LEN) - clamp(this.c - 150, 0, W.LEN)), th = Math.atan(sl), s = V.set(0, -Math.sin(th), -Math.cos(th)).clone(), n = new THREE.Vector3(0, Math.cos(th), -Math.sin(th)), sx = new THREE.Vector3(1, 0, 0);
    const f = this.focus; f.x = W.cx(this.c) + this.x; f.z = -this.c; f.y = W.height(W.clampX(f.x, this.c, 0), this.c); let fw, right; if (this.tall) { fw = n.clone().multiplyScalar(-Math.sin(PITCH + .12)).addScaledVector(s, Math.cos(PITCH + .12)); right = sx.clone().multiplyScalar(-1); fw = n.clone().multiplyScalar(-Math.sin(PITCH + .12)).addScaledVector(s, -Math.cos(PITCH + .12)); } else { fw = n.clone().multiplyScalar(-Math.sin(PITCH)).addScaledVector(sx, -Math.cos(PITCH)); right = s; }
    const up = right.clone().cross(fw), m = new THREE.Matrix4().makeBasis(right, up, fw.clone().multiplyScalar(-1)); c.quaternion.setFromRotationMatrix(m); c.position.set(f.x, f.y, f.z).addScaledVector(fw, -this.dist); c.near = this.dist * .2; c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  }
  frame() { this.aim(); this.draw(); }
  to(x, d, h = .4) { V.set(x, W.height(x, d) + h, -d).project(this.cam); return [(V.x * .5 + .5) * this.w, (.5 - V.y * .5) * this.H]; }
  ground(px, py) { const o = this.cam.position, v = new THREE.Vector3(px / this.w * 2 - 1, 1 - py / this.H * 2, .5).unproject(this.cam).sub(o).normalize(); let a = 0; const st = this.dist * .02; for (let t = this.dist * .5; t < this.dist * 2.5; t += st) { const y = o.y + v.y * t; if (y < W.height(o.x + v.x * t, -(o.z + v.z * t))) { let lo = t - st, hi = t; for (let i = 0; i < 14; i++) { a = (lo + hi) / 2; if (o.y + v.y * a < W.height(o.x + v.x * a, -(o.z + v.z * a))) hi = a; else lo = a; } return { x: o.x + v.x * a, d: -(o.z + v.z * a) }; } } return null; }
  marks() { const L = W.LODGE, S = W.SHOP, T = W.STORE, D = T && storeOf(W.MAP.id); return [{ name: this.ui.t('rest'), x: L.x, d: L.d, gx: W.cx(W.LEN - 12) + L.s * 9, gd: W.LEN - 12, red: 1 }, { name: this.ui.t('gshop'), x: S.x, d: S.d, gx: W.clampX(S.x, S.d - 34, 5), gd: S.d - 34 }, ...(D ? [{ name: D[this.ui.o.lang], x: T.x, d: T.d, gx: W.clampX(T.x, T.d - 34, 5), gd: T.d - 34 }] : [])]; }
  spots() { if (this.sk !== W.MAP.id) { this.sk = W.MAP.id; this.sp = [...W.features.filter(f => f.type === 'kicker' || f.type === 'cliff' || (f.type === 'stairs' && f.name)).map(f => ({ name: f.name, x: W.fx(f, f.d0), X: f.x - W.fx(f, f.d0), a: f.d0, b: f.lip, w: f.w, H: f.Hk || f.H || 3, run: 45 })), ...W.tunnels.map(t => ({ name: t.name, x: t.x, X: 0, a: t.d, b: t.d + t.L, w: t.w, H: 4.6, run: 28 })), ...W.rails.map(r => ({ rail: r, name: r.name, x: r.x, a: r.d, b: r.d + (r.raw.at(-1)[0] || 0), X: r.raw.at(-1)[2] || 0, col: r.col, run: Math.max(26, (r.run || 0) + 6) }))]; } return this.sp; }
  pick(px, py, raw) {
    const p = this.ground(px, py); if (raw) return p; for (const m of this.marks()) { const [a, b] = this.to(m.x, m.d, 6); if (Math.hypot(px - a, py - b) < 30) return { x: m.gx, d: m.gd, m }; } let best = null, bd = this.ui.isTouch ? 26 : 15; for (const s of this.spots()) { for (let i = 0; i <= 6; i++) { const [a, b] = this.to(s.x + (s.X || 0) * i / 6, s.a + (s.b - s.a) * i / 6, s.rail ? 1 : (s.H || 0) * i / 12), l = Math.hypot(px - a, py - b); if (l < bd) { bd = l; best = s; } } }
    if (best) return { x: W.clampX(best.x + W.cx(best.a - best.run) - W.cx(best.a), best.a - best.run), d: Math.max(3, best.a - best.run), s: best }; return p && { x: W.clampX(p.x, p.d), d: clamp(p.d, 3, W.LEN - 30) };
  }
  draw() {
    if (!this.open) return; const c = this.cx, k = this.k; c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, this.w, this.H); const boxes = [], F = '"Archivo Narrow","Arial Narrow",sans-serif';
    const text = (t, x, y, must) => { const w = c.measureText(t).width; if (x < -w || x > this.w + w || y < 0 || y > this.H + 20) return; const X = clamp(x - w / 2, 10, this.w - w - 10), Y = clamp(y, 24, this.H - 12), b = [X - 8, Y - 18, X + w + 8, Y + 7]; if (!must && boxes.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return; boxes.push(b); c.fillStyle = must ? '#c80d15' : '#101214c8'; c.fillRect(b[0], b[1], b[2] - b[0], b[3] - b[1]); c.fillStyle = '#fff'; c.fillText(t, X, Y); };
    c.lineCap = c.lineJoin = 'round'; const line = s => { c.beginPath(); s.rail.raw.forEach((p, i) => { const [a, b] = this.to(s.x + p[2], s.a + p[0], 1.2 + 0); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.stroke(); };
    // laskematon osa on himmeä, ja raja näkyy viivana
    const fd = this.h.far ? this.h.far() : 1e9; if (fd < W.LEN) { const D = Math.max(12, fd), E = [-1, 1].map(s => this.to(W.wx(s * 260, D), D)), Z = [1, -1].map(s => this.to(W.wx(s * 260, W.LEN + 60), W.LEN + 60)); c.fillStyle = '#0b0d1773'; c.beginPath(); [...E, ...Z].forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.closePath(); c.fill(); const e = [-1, 1].map(s => this.to(W.wx(s * (W.HALF + 6), D), D)); c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(...e[0]); c.lineTo(...e[1]); c.stroke(); c.setLineDash([]); }
    const h = this.hot && !this.shut(this.hot) ? this.hot : null; if (h?.s) { c.strokeStyle = '#fff'; c.lineWidth = 6; if (h.s.rail) line(h.s); else { const w = h.s.w / 2; c.lineWidth = 3; c.beginPath(); [[-w, h.s.a], [w, h.s.a], [w + h.s.X, h.s.b], [-w + h.s.X, h.s.b]].forEach(([x, d], i) => { const [a, b] = this.to(h.s.x + x, d); i ? c.lineTo(a, b) : c.moveTo(a, b); }); c.closePath(); c.stroke(); } }
    for (const o of this.others || []) { const [a, b] = this.to(o.x, o.d); c.font = '600 17px "Archivo Narrow", sans-serif'; const w = c.measureText(o.name).width; c.fillStyle = o.col; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 8, 0, 7); c.stroke(); c.fill(); c.fillStyle = '#141416d9'; c.fillRect(a + 14, b - 13, w + 14, 26); c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(o.name, a + 21, b + 1); boxes.push([a - 10, b - 14, a + 30 + w, b + 14]); }
    if (this.me) { const [a, b] = this.to(this.me.x, this.me.d), [e, f] = this.to(this.me.x - Math.sin(this.me.yaw) * 6, this.me.d + Math.cos(this.me.yaw) * 6); c.save(); c.translate(a, b); c.rotate(Math.atan2(f - b, e - a) + Math.PI / 2); c.fillStyle = '#c80d15'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -15); c.lineTo(10, 11); c.lineTo(0, 6); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill(); c.restore(); boxes.push([a - 12, b - 12, a + 12, b + 12]); }
    c.font = `600 19px ${F}`; for (const m of this.marks()) { const [a, b] = this.to(m.x, m.d, 6), w = c.measureText(m.name).width; if (a < 0 || a > this.w) continue; const X = clamp(a, w / 2 + 14, this.w - w / 2 - 14); boxes.push([X - w / 2 - 10, b - 17, X + w / 2 + 10, b + 15]); c.fillStyle = m.red ? '#c80d15' : '#101214e6'; c.fillRect(X - w / 2 - 10, b - 16, w + 20, 30); if (h?.m?.name === m.name) { c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(X - w / 2 - 10, b - 16, w + 20, 30); } c.fillStyle = '#fff'; c.fillText(m.name, X - w / 2, b + 6); }
    c.font = `600 16px ${F}`; for (const s of this.spots().filter(s => !s.rail).sort((a, b) => b.H - a.H)) { if (h?.s === s) continue; const [a, b] = this.to(s.x, s.b, s.H), [, e] = this.to(W.wx(s.x > W.cx(s.b) ? W.HALF + 4 : -W.HALF - 4, s.b), s.b); text(s.name, a, this.tall ? b + 4 : e); }
    if (h) { const [a, b] = this.to(h.x, h.d); c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 9, 0, 7); c.stroke(); if (h.s) { const [e, f] = this.to(h.s.x, h.s.a); c.setLineDash([3, 7]); c.beginPath(); c.moveTo(a, b); c.lineTo(e, f); c.stroke(); c.setLineDash([]); c.font = `600 20px ${F}`; text(h.s.name, e, f - 26, true); } }
  }
}
