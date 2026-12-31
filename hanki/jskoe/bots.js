// Tekoälylaskijat: samat fysiikat ja asennot kuin pelaajalla, ohjaajana yksinkertainen lentäjä, joka valitsee hyppyreitä ja reilejä.
import * as W from './world.js';
import { Rider } from './physics.js';
import { Animator } from './anim.js';
import { readAir } from './tricks.js';
import { ride } from './lift.js';
import { clamp } from './util.js';

const NAMES = ['Vainu', 'Samppa', 'Rekku', 'Rolle', 'Kaja', 'Toma', 'Halti', 'Valpas', 'Rex', 'Kalle Kantti', 'Henna Huuli', 'Sami Switch', 'Riku Reili', 'Anni Ilmava', 'Toni Truikkari', 'Ville Vauhko', 'Eero Edge', 'Niko Nosebutter', 'Saara Slaidi', 'Jussi Jarru'];
export const MAXBOTS = NAMES.length;
// 0 rauhallinen, 1 perustemput, 2 corkit, 3 tuplat ja triplat; kevyellä laadulla katto on matalampi
let TOP = 3; export const botTop = n => { TOP = n; };
// paikat rinteessä pelaajaan nähden: hajallaan edessä ja takana
const SPOTS = [38, -26, 95, -62, 150, 12, 68, -95, 122, -12, 178, 52, -44, 108, 26, -78, 82, 165, -110, 136];
const LOOKS = [[3, 0, 9, 0, 3], [21, 8, 20, 13, 3], [10, 14, 21, 17, 3], [18, 10, 1, 12, 3], [7, 1, 0, 16, 3], [1, 1, 8, 10, 3], [11, 6, 7, 5, 3], [5, 8, 5, 11, 3], [15, 5, 17, 3, 2], [22, 9, 17, 2, 3], [4, 4, 14, 7, 3], [20, 0, 1, 15, 3], [13, 13, 19, 18, 2], [17, 9, 9, 17, 3], [14, 2, 5, 1, 3], [16, 10, 2, 6, 3], [6, 5, 4, 4, 3], [2, 5, 15, 3, 2], [24, 15, 13, 16, 2], [19, 7, 16, 9, 3], [0, 14, 9, 14, 3], [8, 6, 4, 2, 3], [12, 8, 3, 4, 3]];
const GRABS = ['mute', 'safety', 'japan', 'tail', 'blunt'], pick = a => a[Math.floor(Math.random() * a.length)];
export const seat = (r, s) => { // laskija hissin kohtaan s
  const p = ride.at(clamp(s, 0, ride.L), {}), f = ride.foot, c = Math.cos(p.yaw), q = Math.sin(p.yaw), fy = f.y * Math.cos(p.pitch) - f.z * Math.sin(p.pitch); r.pos.x = p.x + f.x * c + f.z * q; r.pos.z = p.z - f.x * q + f.z * c; r.pos.y = p.y + fy; r.yaw = p.yaw;
  const h = p.yaw / 2, k = ride.kind === 'ankkuri' ? p.pitch / 2 : 0; r.q = { x: Math.sin(k) * Math.cos(h), y: Math.sin(h) * Math.cos(k), z: -Math.sin(h) * Math.sin(k), w: Math.cos(h) * Math.cos(k) }; r.com.x = r.pos.x; r.com.y = r.pos.y + .95; r.com.z = r.pos.z;
};
export class Bot {
  constructor(i) {
    this.i = i; this.name = NAMES[i % NAMES.length]; this.at = SPOTS[i % SPOTS.length]; this.gone = 0; this.look = Object.fromEntries(['jacket', 'pants', 'ski', 'head', 'fit'].map((k, j) => [k, LOOKS[i % LOOKS.length][j]])); this.look.who = [0, 1, 0, 0, 2, 0, 3, 0, 0, 1][i % 10]; this.r = new Rider(); this.an = new Animator(); this.inp = { x: 0, y: 0, pop: false, grab: null, butter: false };
    this.flags = 0; this.fx = 0; this.vx = this.vz = 0; this.best = 0; this.trick = ''; this.trickT = -1e9; this.on = false; this.s = 0; this.out = null; this.wild = [3, 1, 2, 0, 3, 1, 2, 0, 1, 3][i % 10]; this.jib = [.25, .75, .5, .15, .6, .4][i % 6]; this.safe = 3; this.side = i % 2 ? 1 : -1;
  }
  get map() { return W.MAP.id; }
  spawn(d, off) { d = clamp(d, 3, W.LEN - 30); let x = W.clampX(W.cx(d) + off, d, 4); for (let i = 0; i < 30 && (W.obstacles.some(o => Math.hypot(o.x - x, o.d - d) < o.r + 2) || W.onFeature(x, d) > .1); i++) { d = Math.max(3, d - 2); x = W.clampX(W.cx(d) + off, d, 4); } this.r.reset({ x, d, yaw: W.yawAt(d), v: d > 10 ? 10 : 0 }); this.r.events.length = 0; this.an.reset(); this.job = null; this.safe = 2; this.wait = d < 10 ? .3 + this.i * .7 : 0; }
  // seuraava paikka: jokin edessä oleva hyppyri tai reili, johon ehtii kääntyä
  // joka toinen laskija valitsee metsäreitin, muut hyppylinjan
  haara() { if (!W.haarat.length) return -1; const d = this.r.d, k = W.haaraNyt(d, 14); if (k < 0) return -1; if (d < W.haarat[k].a + 6) return (this.i + k) % 2 ? k : -1; return Math.abs(this.r.pos.x - W.hx(k, d)) < Math.abs(this.r.pos.x - W.cx(d)) ? k : -1; }
  plan() {
    const r = this.r, L = []; for (const f of W.features) if (f.type === 'kicker' && !f.cable && !f.name.startsWith('Junaan')) L.push({ x: f.x + (f.two ? 2 : 0), d: f.lip, kick: 1, f }); for (const q of W.rails) if (!q.alla) L.push({ x: q.x, d: q.d - .3, q });
    const hb = this.haara(); const C = L.filter(j => { if (hb >= 0) { if (j.d > W.haarat[hb].a && j.d < W.haarat[hb].b && Math.abs(j.x - W.hx(hb, j.d)) > 5) return false; } else if (W.haarat.length && W.haarassa(j.x, j.d)) return false; if (W.MAP.paths && Math.abs(j.x - W.pathX(this.i % 3, j.d)[0]) > 3) return false; const a = j.d - r.d; return a > (j.kick ? j.f.Lk + 14 : 20) && a < 130 && Math.abs(hb >= 0 ? j.x - W.hx(hb, j.d) - (r.pos.x - W.hx(hb, r.d)) : j.x - W.cx(j.d) - (r.pos.x - W.cx(r.d))) < a * .34; }); if (!C.length) { this.job = null; return; }
    C.sort((a, b) => a.d - b.d); const N = C.filter(c => c.d < C[0].d + 45), want = Math.random() < this.jib ? N.filter(c => c.q) : N.filter(c => c.kick); this.job = pick(want.length ? want : N); this.trick = this.trick || ''; const lv = Math.min(TOP, this.wild); this.move = lv < 1 ? pick([0, 4, 1]) : lv < 2 ? pick([0, 1, 1, 2, 3]) : pick([5, 5, 6, lv > 2 ? 5 : 3]); this.long = lv > 2 ? .35 : .9; this.rel = 1 + Math.random() * .7 + (Math.random() < .05 ? 1.2 : 0); this.grab = pick(GRABS);
  }
  drive(me) {
    const r = this.r, i = this.inp; i.x = i.y = 0; i.pop = false; i.grab = null;
    if (r.mode === 'ground') {
      if (!this.job || this.job.d < r.d + .3) this.plan(); const j = this.job, look = r.d + 14, ahead = r.d - me.d; let tx = W.cx(look) + this.side * (4 + this.i * 2.6 % 14), dd = 14;
      if (W.MAP.paths) { const k = this.i % 3, L2 = r.d + clamp(r.speed * .8, 6, 13), near = j && j.d - r.d < 46 && Math.abs(j.x - r.pos.x) < Math.max(1.5, (j.d - r.d) * .16); if (near) { tx = j.x; dd = Math.max(8, (j.d - r.d) * .6); } else { tx = W.pathX(k, L2)[0]; dd = L2 - r.d; if (j && j.d - r.d < 46) this.job = null; }
        const u = { x: 0, a: 99 }; for (const o of W.obstacles) { const a = o.d - r.d; if (a > .5 && a < 11 && a < u.a && r.pos.y < o.y + o.h && Math.abs(o.x - r.pos.x - r.vel.x / Math.max(4, -r.vel.z) * a) < 1.05) { u.a = a; u.x = o.x - r.pos.x - r.vel.x / Math.max(4, -r.vel.z) * a; } } if (u.a < 99 && !(near && j.d - r.d < 14)) { tx = r.pos.x - (Math.sign(u.x) || 1) * 2.4; dd = 5; } }
      const zz = !W.MAP.paths && W.MAP.zones.find(z => r.d < z.d0 + z.L - 14 && r.d > z.d0 - 14 && (!j || j.d > z.d0 + 20)); if (zz) tx = W.cx(look) - Math.sign(zz.X) * (zz.type === 'gully' ? 0 : 16 * this.side); else if (!W.MAP.paths && j && !(j.d - r.d > 60 && W.MAP.zones.some(z => z.d0 > r.d && z.d0 < j.d))) { tx = j.x; dd = Math.max(8, (j.d - r.d) * .55); }
      { const k = this.haara(), L3 = r.d + clamp(r.speed * .9, 7, 13); if (k >= 0 && L3 < W.haarat[k].b && !(j && j.d - r.d < 26)) { tx = W.hx(k, Math.max(L3, W.haarat[k].a + 1)); dd = L3 - r.d; } }
      const px = me.x - r.pos.x, pd = me.d - r.d; if (pd > .5 && pd < 9 && Math.abs(px) < 3.2 && !(j && j.d - r.d < 16)) tx = r.pos.x - (Math.sign(px) || 1) * 6;      // väistää edessä olevaa pelaajaa; takaa tulevaa ei näe
      i.x = r.switch ? 0 : clamp((Math.atan2(tx - r.pos.x, dd) + r.yaw) * 3, -1, 1);
      if (j?.kick && j.d - r.d < .45 * r.speed && Math.abs(j.x - r.pos.x) < 4) { i.pop = j.d - r.d > r.speed * (.02 + Math.random() * .03); if (this.move === 1 || this.move === 3 || this.move > 4) i.x = this.side; }
      const off = ahead - this.at, lim = off > 45 ? 6 : off > 18 ? 11 : W.MAP.paths && !(j && Math.abs(j.x - r.pos.x) < 3 && j.kick) ? 13 : 21; if (r.speed > lim && !(j && j.d - r.d < 34)) i.y = -1; else if (r.speed < 9 || off < -10) i.y = 1; if (this.wait > 0) i.y = -1;
    } else if (r.mode === 'air' && r.landIn + r.airT > 1.1 && !r.fromRail) { const m = this.move; if ((m === 1 || m === 3) && Math.abs(r.spinA) < this.rel * 3.4) i.x = this.side; if ((m === 2 || m === 3) && Math.abs(r.flipA) < this.rel * 3.1) i.y = -1; if (m === 0 || m === 4) i.grab = this.grab; if (m > 4) { const more = r.landIn > this.long; if (more || r.cork) i.y = m === 6 ? 1 : -1; if (more) i.x = this.side; if (this.long > .5 && Math.abs(r.flipA) > 5.6) i.y = 0; if (r.airT > .3 && r.landIn > .3) i.grab = this.grab; } }
  }
  // oma paikka hajalleen pelaajan ympärille; jos kohta olisi rinteen ulkopuolella, toiselle puolelle
  scatter(me) { let a = this.at + (Math.random() - .5) * 24; if (me.d + a < 6) a = Math.abs(a) + 20; if (me.d + a > W.LEN - 40) a = -Math.abs(a) * .8 - 15; this.spawn(clamp(me.d + a, 4 + this.i * 1.5, W.LEN - 34 - this.i * 2), this.side * (2 + this.i * 3.1 % 15)); this.wait = 0; }
  // me = pelaajan paikka, lift = pelaajan matka hississä tai null. Palauttaa tehdyn tempun.
  step(dt, me, lift) {
    const r = this.r; this.safe = Math.max(0, this.safe - dt); let done = null;
    if (lift != null) { if (r.mode !== 'lift') { r.reset({ x: 0, d: W.LEN, yaw: Math.PI, v: 0 }); r.mode = 'lift'; r.sit = ride.sit; r.bar = ride.kind === 'ankkuri'; this.an.reset(); this.gap = this.i === 0 ? .1 : (this.i % 2 ? 1 : -1) * (9 + 9 * Math.floor((this.i - 1) / 2)); } this.s = clamp(lift + this.gap, 0, ride.L); seat(r, this.s); this.flags = 2; this.vx = this.vz = 0; return null; }
    if (r.mode === 'lift') this.scatter(me);
    if (r.mode === 'crash' && r.crashT > 2.6) { const c = this.an.center, d = clamp(c && isFinite(c.z) ? -c.z : r.d, 3, W.LEN - 40), x = c && isFinite(c.x) ? c.x : r.pos.x; r.reset({ x: W.clampX(x, d, 5), d, yaw: W.yawAt(d), v: 5 }); this.job = null; this.safe = 2; }
    if ((me.d - r.d > 160 && me.d < W.LEN - 20) || r.d - me.d > 225) this.scatter(me); else if (r.d > W.LEN + 14 && r.speed > 2) r.vel.scale(Math.exp(-3 * dt));
    this.wait = Math.max(0, this.wait - dt); this.drive(me); const n = Math.max(1, Math.ceil(dt * 120)); { const R = W.RAILO; if (R?.g > 0 && r.mode === 'ground' && r.d > R.d0 - 1.2 && r.d < R.d0 + R.g) { // avoin railo: botti hyppää aina yli
      const s = R.d0 + R.g + 3 - r.d, h = Math.max(9, -r.vel.z), t = s / h; r.takeoff(0); r.vel.z = -h; r.vel.y = (W.height(r.pos.x, r.d + s) - r.pos.y) / t + 5.1 * t; } }
    for (let k = 0; k < n; k++) r.step(this.inp, dt / n);
    if (!isFinite(r.pos.x + r.pos.y + r.pos.z)) this.spawn(me.d - 30, this.side * 5);
    for (const e of r.events) { if (e.t === 'land' && !e.small) { const t = readAir(e); if (t.full) done = [t.full, Math.round(t.pts * (.6 + .5 * e.q) / 10) * 10]; } else if (e.t === 'railEnd') done = [e.name || 'Reili', 150]; else if (e.t === 'crash') this.job = null; } r.events.length = 0;
    this.flags = (r.mode === 'crash' ? 1 : 0) | (r.mode === 'ground' ? 4 : 0) | (this.safe ? 16 : 0); this.vx = r.vel.x; this.vz = r.vel.z; this.fx = r.mode === 'ground' ? Math.min(.5, Math.abs(r.edge) * .3 + r.brake * .5) : 0; return done;
  }
  hit(vx, vz) { const r = this.r; if (r.mode === 'crash' || r.mode === 'lift') return; r.vel.x += vx * .55; r.vel.z += vz * .55; r.crash('törmäys'); }
  pose(dt) { this.out = this.an.pose(this.r, dt, this.inp); }
  sample() { return this.on ? this.out : null; }
}
