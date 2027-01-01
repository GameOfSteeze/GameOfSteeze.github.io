// Laskijan fysiikka: 120 askelta sekunnissa, ei riipu ruudunpäivityksestä eikä grafiikasta.
import * as W from './world.js';
import { clamp, lerp, damp, smooth, wrapPi } from './util.js';

const VETO = .75; // kuinka vahvasti linja hakeutuu reilille (ennen v142:ta 1). Reililtä hypätessä apu on täysi, jotta reilille pääsee takaisin.
const G = 9.81, COM = .92, AIRG = W.AIRG, RAILFLIP = 1.1;     // hyppyrin ilmalento on napakampi kuin pelkkä painovoima, reililtä ponnistus ei
// Tornin vauhtimäki kulkee maaston yllä: DK on sen laskijan kansi, jota juuri lasketaan
let DK = null; const onDeck = (x, d) => DK && d > DK.d - 3 && d < DK.d1 && Math.abs(x - DK.x) < 4;
// Railo (world.js): RL = laskija voi pudota railoon, AL = laskija on juuri nyt railon pohjalla kannen alla
const NOLLA = []; let RL = false, AL = false; const onAla = (x, d) => RL && W.RAILO?.g > 0 && d < W.RAILO.d1 && d > W.railoA(x - W.RAILO.x) && (AL || W.railoAuki(x, d));
const WH = (x, d) => onDeck(x, d) ? DK.f(Math.max(d, DK.d)) : onAla(x, d) ? W.pohja(x, d) : W.height(x, d), WN = (x, d, o, e = .14) => { if (!onDeck(x, d)) { if (!onAla(x, d)) return W.normal(x, d, o, e); const a = (W.pohja(x + e, d) - W.pohja(x - e, d)) / (2 * e), b = (W.pohja(x, d + e) - W.pohja(x, d - e)) / (2 * e), l = 1 / Math.hypot(a, 1, b); o.x = -a * l; o.y = l; o.z = b * l; return o; } const g = (DK.f(d + .2) - DK.f(d - .2)) / .4, l = 1 / Math.hypot(g, 1); o.x = 0; o.y = l; o.z = g * l; return o; };
export class V3 { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; } set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { return this.set(v.x, v.y, v.z); } add(v, s = 1) { this.x += v.x * s; this.y += v.y * s; this.z += v.z * s; return this; } dot(v) { return this.x * v.x + this.y * v.y + this.z * v.z; } len() { return Math.hypot(this.x, this.y, this.z); } scale(s) { return this.set(this.x * s, this.y * s, this.z * s); } norm() { return this.scale(1 / (this.len() || 1)); } }
const cross = (a, b, o = new V3()) => o.set(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
export const qRot = (q, x, y, z, o = new V3()) => { const tx = 2 * (q.y * z - q.z * y), ty = 2 * (q.z * x - q.x * z), tz = 2 * (q.x * y - q.y * x); return o.set(x + q.w * tx + q.y * tz - q.z * ty, y + q.w * ty + q.z * tx - q.x * tz, z + q.w * tz + q.x * ty - q.y * tx); };
const qMul = (a, b) => ({ x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y, y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x, z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w, w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z });
const qAxis = (v, a) => { const s = Math.sin(a / 2), l = v.len() || 1; return { x: v.x / l * s, y: v.y / l * s, z: v.z / l * s, w: Math.cos(a / 2) }; };
const qNorm = q => { const l = 1 / Math.hypot(q.x, q.y, q.z, q.w); q.x *= l; q.y *= l; q.z *= l; q.w *= l; return q; };
export function qBasis(f, u) { // eteenpäin = -z
  const z = new V3(-f.x, -f.y, -f.z), x = cross(u, z).norm(), y = cross(z, x);
  const t = x.x + y.y + z.z; let q;
  if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = { w: s / 4, x: (y.z - z.y) / s, y: (z.x - x.z) / s, z: (x.y - y.x) / s }; }
  else if (x.x > y.y && x.x > z.z) { const s = Math.sqrt(1 + x.x - y.y - z.z) * 2; q = { w: (y.z - z.y) / s, x: s / 4, y: (y.x + x.y) / s, z: (z.x + x.z) / s }; }
  else if (y.y > z.z) { const s = Math.sqrt(1 + y.y - x.x - z.z) * 2; q = { w: (z.x - x.z) / s, x: (y.x + x.y) / s, y: s / 4, z: (z.y + y.z) / s }; }
  else { const s = Math.sqrt(1 + z.z - x.x - y.y) * 2; q = { w: (x.y - y.x) / s, x: (z.x + x.z) / s, y: (z.y + y.z) / s, z: s / 4 }; }
  return qNorm(q);
}
export const SPD = { cruise: .0122, tuck: .0077, mu: .05, pop: .8, popL: 2.5, spin: 5 };      // kitka ja ilmanvastus: vauhti riippuu mäen jyrkkyydestä. Kyykyssä keskirinteellä noin 55 km/h, jyrkimmissä noin 75 km/h
export const RUSH = { top: 16.5 };      // W:n hakkaaminen: luistelupotkut auttavat liikkeelle, mutta vauhdissa niistä on vain vähän hyötyä
export const TUNE = { rot: 1, spin: 1, flip: 1, pop: 1, grip: 1, assist: 1, gravity: 1 };

export class Rider {
  constructor() { this.pos = new V3(); this.vel = new V3(); this.com = new V3(); this.n = new V3(0, 1, 0); this.q = { x: 0, y: 0, z: 0, w: 1 }; this.events = []; this.spot = { x: 0, d: 2, yaw: 0 }; this.reset(); }
  reset(s = this.spot) { DK = this.deck = s.deck || null; RL = !!this.railo; AL = this.ala = !!s.ala;
    this.pos.set(s.x, WH(s.x, s.d), -s.d); this.vel.set(0, 0, 0); this.yaw = s.yaw || 0; this.mode = 'ground'; this.edge = 0; this.edgeV = 0; this.reb = 0; this.landE = 0; this.load = 0; this.loading = false; this.brake = 0; this.brakeSide = 1;
    this.tuck = 0; this.comp = 0; this.compV = 0; this.wind = 0; this.slip = 0; this.latG = 0; this.spinR = 0; this.flipR = 0; this.airT = 0; this.coyote = 0; this.steer = 0; this.crashT = 0; this.grab = null; this.grabT = 0; this.yawRate = 0; this.carve = 0; this.rail = null; this.landT = 9; this.fallen = false; this.rush = 0; this.rushT = 9; this.tapT = 9; this.wWas = false; this.bt = 0; this.btV = 0; this.bu = null; this.baseA = null;
    this.orient(); this.vel.copy(this.fwd).scale(s.v || 0); this.events.push({ t: 'reset' });
  }
  get airG() { return G * TUNE.gravity * (this.fromRail && !this.fromRail.kick ? 1.06 : AIRG); }
  // oma = realistinen tila: peli ei korjaa vauhtia, kiertoa, reililinjaa eikä alastuloa pelaajan puolesta
  get as() { return this.oma ? .08 : TUNE.assist; }
  get speed() { return this.vel.len(); }
  get d() { return -this.pos.z; }
  heading(o = new V3()) { return o.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  orient(dt) { // asento seuraa rinnettä pehmeästi, ei jokaista kokkaretta
    WN(this.pos.x, -this.pos.z, this.n, .5); if (!this.sn || !dt) this.sn = new V3().copy(this.n); else this.sn.add(new V3().copy(this.n).add(this.sn, -1), 1 - Math.exp(-11 * dt)).norm();
    const n = this.sn, f = this.heading(); f.add(n, -f.dot(n)).norm();
    this.q = qBasis(f, new V3().copy(n)); this.fwd = f; this.com.copy(this.pos).add(n, COM);
  }
  step(inp, dt) { this.railossa(); DK = this.deck; if (DK) { if (this.d > DK.d1 + .3 || this.mode === 'crash') DK = this.deck = null; else { const o = this.pos.x - DK.x; if (Math.abs(o) > DK.w) { this.pos.x = DK.x + Math.sign(o) * DK.w; this.vel.x *= -.2; this.yaw *= .9; } if (this.d < DK.d + .3 && this.vel.z > 0) { this.vel.scale(0); this.pos.z = -DK.d - .3; } } }
    this.inY = inp.y; this.inX = inp.x; if (this.offJ && this.time > this.offJ) this.offJ = 0; this.landT += dt; this.time = (this.time || 0) + dt; if (!inp.butter) this.taps(inp, dt); else this.wWas = inp.y > .6; if (this.mode !== 'ground') this.press(0, dt, 5.5); if (this.mode === 'rail' || this.mode === 'crash') this.bu = null;
    const st = clamp(inp.x, -1, 1); this.steer = damp(this.steer, st, 9, dt);
    if (this.mode === 'ground') this.ground(inp, dt); else if (this.mode === 'air') this.air(inp, dt); else if (this.mode === 'rail') this.onRail(inp, dt);
    else { this.crashT += dt; }
    const cT = this.mode === 'ground' && !this.bu ? .17 * smooth(.35, 1.4, Math.abs(this.latG)) : 0; this.compV += (-(this.comp - cT) * 130 - this.compV * 15) * dt; this.comp = clamp(this.comp + this.compV * dt, -.35, 1);
  }
  railossa() { RL = !!this.railo; const R = W.RAILO; if (!RL || !R) { AL = this.ala = false; return; } const x = this.pos.x, d = this.d;
    if (this.ala) { if (d >= R.d1 || d < R.d0 - 3 || !R.g) this.ala = false; else { const c = W.cx(d), m = W.railoL(d) - .7; if (Math.abs(x - c) > m) { const s = Math.sign(x - c), q = c + s * m - x; this.pos.x += q; this.com.x += q; if (this.vel.x * s > 0) this.vel.x *= -.25; } } }
    else if (R.g > 0 && this.mode !== 'rail' && d < R.d1 - 4 && d > W.railoA(x - R.x) && this.pos.y < W.height(x, d) - 1.3) { this.ala = true; this.events.push({ t: 'railo' }); }
    AL = this.ala; }
  // Nopeat W-painallukset ovat luistelupotkuja: jokainen lisää vauhtia, tauko päästää sen hiipumaan
  taps(inp, dt) { const w = inp.y > .6; this.tapT += dt; this.rushT += dt; if (w && !this.wWas) { if (this.tapT < .42 && !inp.pop) { this.rush = Math.min(1, this.rush + .4); this.rushT = 0; this.events.push({ t: 'push' }); } this.tapT = 0; } this.wWas = w; this.rush = Math.max(0, this.rush - dt * .8); }
  // Butter: paino siirtyy pehmeästi kärjille (+1) tai kannoille (-1). Jousi jää hieman jälkeen ja heilahtaa yli, siksi liike tuntuu joustavalta.
  press(goal, dt, w) { this.btV += ((goal - this.bt) * w * w - 2 * .5 * w * this.btV) * dt; this.bt = clamp(this.bt + this.btV * dt, -1.25, 1.25); }
  butter(inp, dt, sp) {
    const v = this.vel, goal = inp.butter && Math.abs(inp.y) > .3 && sp > 1.5 ? Math.sign(inp.y) : 0; this.press(goal, dt, goal ? 7.5 : 9);
    const rel = wrapPi(this.yaw - Math.atan2(-v.x, -v.z)); let b = this.bu; if (!b) { if (!goal) return false; b = this.bu = { k: goal, rel0: Math.round(rel / Math.PI) * Math.PI, rel, turn: 0, t: 0, two: false }; }
    if (goal && goal !== b.k) { b.k = goal; b.two = true; } b.t += dt; const P = Math.PI, x = goal ? clamp(inp.x, -1, 1) : 0, yr = this.yawRate;
    // A / D vääntää kierron käyntiin vähitellen. Ilman ohjausta suksi hakeutuu itse lähimpään suoraan asentoon.
    if (Math.abs(x) > .15) this.yawRate += (-x * 5.4 * TUNE.rot * Math.min(1, Math.abs(this.bt)) - yr) * (1 - Math.exp(-3.4 * dt));
    else { // pysähtymiskohta valitaan kerran vauhdin mukaan ja siihen valutaan pehmeästi
      const A = b.rel + b.turn, now = A + wrapPi(rel - A); if (b.to == null || (!goal && !b.out)) { b.to = Math.round((now + yr * .32) / P) * P; b.out = !goal; } const to = b.to - now;
      this.yawRate = clamp(yr + (to * (goal ? 12 : 30) - yr * (goal ? 4 : 8)) * dt, -7, 7); if (!goal && b.t > .15 && Math.abs(to) < .16 && Math.abs(yr) < 1.2 && Math.abs(this.bt) < .3) { this.endButter(); return false; } }
    if (goal) b.out = false; if (Math.abs(x) > .15) b.to = null;
    this.yaw += this.yawRate * dt; b.turn += this.yawRate * dt; const a = -this.steer * .22 * dt, c = Math.cos(a), s = Math.sin(a), vx = v.x; v.x = vx * c + v.z * s; v.z = v.z * c - vx * s; return true;
  }
  endButter() { const b = this.bu; this.bu = null; if (b) this.events.push({ t: 'butter', ...this.butterInfo(b), rot: Math.round(Math.abs(b.turn) / Math.PI) * 180, time: b.t, left: b.turn > 0 }); }
  butterInfo(b) { return { butter: b.two ? 'Nose to Tail' : b.k > 0 ? 'Nose' : 'Tail', sw: Math.cos(b.rel0) < -.4 }; }
  ground(inp, dt) {
    const v = this.vel, sp = v.len(), f = this.fwd, n = this.n, bu = this.butter(inp, dt, sp), iy = bu || inp.butter ? 0 : inp.y;
    const vf = v.dot(f), dir = vf >= 0 ? 1 : -1;              // dir -1 = switch
    this.switch = sp > 1.5 && dir < 0;
    // Lataus ja ponnistus
    if (inp.pop) { this.loading = true; this.load = Math.min(1, this.load + dt / .42); this.wind = damp(this.wind, inp.x, 7, dt); }
    const release = this.loading && !inp.pop;
    if (!inp.pop && !release) this.wind = damp(this.wind, 0, 8, dt);
    // Kanttaus: suksen sivuleikkaus määrää käännössäteen
    const steer = bu ? 0 : this.steer * (inp.pop ? .3 : 1);
    const want = steer * lerp(.45, 1.02, smooth(2, 13, sp));
    { // paino siirtyy kantilta kantille kuin jousi: suksi käy hetken litteänä ja kaarteen päästö antaa pienen potkun eteenpäin
      const e0 = Math.abs(this.edge); this.edgeV = (this.edgeV || 0) + ((want - this.edge) * 215 - (this.edgeV || 0) * 25) * dt; this.edge = clamp(this.edge + this.edgeV * dt, -1.12, 1.12);
      this.reb = damp(this.reb || 0, dt > 0 && !bu && sp > 7 && sp < 21 ? clamp((e0 - Math.abs(this.edge)) / dt, 0, 5) * smooth(.45, 1.3, Math.abs(this.latG)) : 0, 16, dt); }
    // kaarteen muisti: kova kanttaus juuri ennen huulta kaataa lähdön corkiksi. Lataus Spacella säilyttää sen.
    const cv = Math.abs(want) > .62 && sp > 7 ? Math.sign(want) : 0; if (cv) this.carve = damp(this.carve, cv, 4.5, dt); else if (!(inp.pop && inp.x * this.carve > .2)) this.carve = damp(this.carve, 0, 7, dt);
    const carve = sp * Math.sin(Math.abs(this.edge)) / 8.2 * Math.sign(this.edge), pivot = this.steer * (inp.pop ? .3 : 1) * 2.7 * Math.exp(-sp / 8.5);
    let yr = -(carve + pivot); const mx = 17 * TUNE.grip / Math.max(sp, 3); const ex = 1.6 * Math.exp(-sp / 8.5); yr = clamp(yr, -mx - ex, mx + ex);
    if (!bu) { this.yawRate = damp(this.yawRate, yr, 14, dt); this.yaw += this.yawRate * dt; }
    // Jarrutus: sukset poikittain
    const b = iy < -.3 && !inp.pop ? -iy : 0;
    if (b && this.brake < .05) this.brakeSide = this.steer > .1 ? -1 : this.steer < -.1 ? 1 : (this.brakeSide || 1);
    this.brake = damp(this.brake, b, 7, dt);
    this.tuck = damp(this.tuck, iy > .3 && !inp.pop ? iy : 0, 6, dt);
    // Voimat
    const h = this.heading(); h.add(n, -h.dot(n)).norm(); this.fwd = h;
    const r = cross(h, n), vl = v.dot(r); this.slip = vl;
    const g = G * TUNE.gravity; v.y -= g * dt;
    const powder = smooth(W.HALF - 2, W.HALF + 12, W.lat(this.pos.x, this.d)) * (1 - W.groomed(this.pos.x, this.d));
    const N = g * n.y;
    const es = Math.abs(Math.sin(this.edge)), slide = this.landT < .4 && this.landE > .22 ? lerp(.4, 1, this.landT / .4) : 1, grip = (9 + 16.5 * es) * slide * TUNE.grip * (1 - .35 * powder);
    if (bu) { if (sp > .5) v.add(v, -(.25 + 1.3 * Math.abs(vl) / sp) * dt / sp); } else v.add(r, -clamp(vl * lerp(8.5, 15, smooth(.12, .6, es)), -grip, grip) * dt);      // butterissa suksi liukuu poikittainkin, kantti ei pure
    const slow = Math.sqrt(W.MAP.pace || 1), drag = lerp(SPD.cruise * slow, SPD.tuck * (slow > 1 ? slow * 1.25 : 1), inp.pop ? 1 : this.tuck) * sp * sp + N * (lerp(.6, 1, smooth(2, 9, sp)) * SPD.mu + .05 * powder + .02 * Math.abs(this.edge)) + this.brake * 8.2 + (Math.abs(vl) > .6 && !bu ? .8 : 0);
    if (sp > .05) v.add(v, -Math.min(drag * dt / sp, 1));
    if (iy > .2 && !inp.pop && this.brake < .1) v.add(h, dir * inp.y * (3.4 * (1 - smooth(5, 12, sp)) + 11 * Math.max(0, h.y * dir) * (1 - smooth(3, 6, sp))) * dt);     // luisteluaskel ja sauvatyöntö, hiipuu vauhdin kasvaessa
    if (this.reb > .05 && this.brake < .1) { v.add(h, dir * Math.min(this.reb * .8, 2.4) * dt); this.compV -= this.reb * 1.1 * dt; }
    if (this.rush && this.brake < .1) { const top = RUSH.top / slow, boost = top > 20; v.add(h, dir * this.rush * (boost ? 15 * (1 - smooth(top - 5, top, sp)) : 5.5 * (1 - smooth(4, 10, sp)) + .9 * (1 - smooth(top - 3, top, sp))) * dt); }
    if (!bu && this.brake < .1 && dir * vf > 6) { let f = this.runIn(); if (this.oma && f && !f.mega && !f.cable && !this.deck) f = null; if ((f?.mega || f?.cable) && sp < f.v0) v.add(h, dir * clamp((f.v0 * f.v0 - sp * sp) / (2 * Math.max(4, f.lip - this.d)) * 1.15 + 9.81 * Math.max(0, h.y * dir), 0, 26) * dt); else if (f && sp < f.v0) v.add(h, dir * clamp((f.v0 * f.v0 - sp * sp) / (2 * Math.max(3, f.lip - this.d)) * 1.2 + 9.81 * Math.max(0, h.y * dir), 0, 9) * dt); else if (f && sp > f.v0 + 1) v.add(v, -(sp - f.v0 - 1) * 1.1 * dt / sp); }     // ylivauhti tasaantuu ennen huulta, ettei lento veny yli alastulon
    if (slow > 1 && !bu && sp > 13.5 && !this.runIn()) v.add(v, -(sp - 13.5) * .75 * dt / sp);      // tiukoissa mutkissa vauhti tasaantuu hyppyjen jälkeen
    if (iy > .2 || bu) { /* potku yllä */ } else if (!inp.pop && this.brake < .05 && sp < 12 && h.y * dir < -.06) v.add(h, dir * 1.6 * (1 - smooth(3, 8, sp)) * dt);      // alamäkeen lähtö irtoaa ilman potkujakin
    if (bu) { if (v.y > 0 && sp > 6 && W.onFeature(this.pos.x, this.d) > .05) v.add(v, g * v.y / sp * .97 * dt / sp); } else if (h.y * dir > 0 && sp > 6 && W.onFeature(this.pos.x, this.d) > .05) v.add(h, dir * g * h.y * .97 * dt);      // hyppyrin nokka ei syö vauhtia kohtuuttomasti
    if (this.deck && this.d < DK.d + 2.4 && iy <= 0 && sp < 2) { v.scale(0); } else if (sp < .5 && !inp.y && h.y > -.06) v.scale(1 - dt * 2);
    if (release) { this.pop(); return; }
    this.railGuide(dt);
    const px = this.pos.x, pz = this.pos.z;
    this.pos.add(v, dt);
    this.tunnel(dt);
    if (this.obstacle()) return;
    if (this.tryRail()) return;
    // Suksi on pitkä: se ylittää pienet kuopat eikä painu niihin. Ilmaan lähdetään vasta, kun maa oikeasti jää alle.
    const gh = this.snow(), on = new V3().copy(n), T = .17, ax = this.pos.x + v.x * T, ad = -(this.pos.z + v.z * T), fly = this.pos.y + v.y * T - .5 * g * AIRG * T * T - WH(ax, ad);
    const gap = this.pos.y - gh; WN(this.pos.x, -this.pos.z, n, fly > .3 ? .04 : .4);
    if (sp > 2 && fly > lerp(.2, .42, powder) && (gap > .03 || (gap > -.02 && v.dot(n) > 1.2) || (W.BIG && fly > .55 && Math.abs(this.d - W.BIG.d - 5) < 9))) { n.copy(on); this.takeoff(0); return; }
    this.pos.y = gh;
    const s0 = v.len(), vn = v.dot(n);
    v.add(n, -vn);
    const s1 = v.len(), kink = Math.abs(vn);
    if (s1 > .1 && kink < 3) v.scale(Math.min(s0 / s1, 1.02)); // sileä kaarre ei syö vauhtia
    if (kink > 10 && !this.flow && !this.iron) { this.crash('törmäys'); return; }
    this.compV += clamp(-vn, -1, 2.5) * 1.1;
    this.latG = damp(this.latG, -this.yawRate * sp / 9.81, 10, dt);
    if (Math.abs(this.pos.x) > 205 || this.d < -30) { v.x *= .9; this.yaw += wrapPi(-this.yaw + (this.pos.x > 0 ? .7 : -.7)) * dt * 2; }
    if (this.d > W.TAKA) v.scale(1 - 2.5 * dt); if (this.d > W.LEN) { if (!this.done) { this.done = true; this.events.push({ t: 'finish' }); } } else this.done = false;
    this.orient(dt);
  }
  snow() { // lumen pinta suksen matkalta: keskikohta tai kärjen ja kannan välinen silta, kumpi on ylempänä
    const x = this.pos.x, d = -this.pos.z, fx = this.fwd.x * .7, fd = -this.fwd.z * .7, c = WH(x, d), b = (WH(x + fx, d + fd) + WH(x - fx, d - fd)) / 2; return b > c ? Math.min(b, c + .09) : c;
  }
  railGuide(dt) { // lähestyttäessä linja hakeutuu reilin keskelle, ellei pelaaja käännä selvästi pois
    if (this.speed < 3 || this.brake > .3) return; const d = this.d; let best = null;
    for (const r of W.rails) { if (!!r.alla !== AL) continue; const a = r.d - d; if (a < -.5 || a > Math.max(13, this.speed * 1.2)) continue; const off = r.x - this.pos.x; if (Math.abs(off) < 1.7 * VETO && (!best || Math.abs(off) < Math.abs(best.off))) best = { a, off }; }
    if (!best || (this.vel.z > -2) || this.steer * Math.sign(best.off) < -.25) return;
    const t = Math.max(best.a / -this.vel.z, .18), k = 1 - Math.exp(-5 * VETO * this.as * dt); this.vel.x += (clamp(best.off / t * 1.6, -5 * VETO, 5 * VETO) - this.vel.x) * k;
    if (Math.abs(this.steer) < .3 && !this.bu) this.yaw += this.slipAngle(this.fwd, this.vel) * k;
  }
  // hyppyri, jonka vauhtimäessä ollaan ja jota kohti lasketaan
  runIn() { if (this.deck) return this.deck; const d = this.d, x = this.pos.x; for (const f of W.features) if (f.type === 'kicker' && d > f.d0 - (f.run || 34) && d < f.lip && Math.abs(x + this.vel.x / Math.max(3, -this.vel.z) * (f.lip - d) - f.x) < f.w / 2 + .6) return f; return null; }
  pop() {
    this.perfect = this.load > .6 && this.atLip(); const p = (SPD.pop + SPD.popL * this.load) * TUNE.pop * (this.perfect ? 1.08 : 1); const ld = this.load; if (this.hop > 0) this.vel.add(this.n, 3.4 * (.7 + .3 * ld));      // pomotaistelussa puomin lähellä ponnistus kantaa korkeammalle
   
    this.vel.add(this.n, p); this.compV -= 3; this.events.push({ t: 'pop', p: ld });
    this.takeoff(ld);
  }
  atLip() { // täydellinen lähtö: ponnistus osuu viimeisiin metreihin ennen hyppyrin huulta
    const d = this.d; if (this.deck) return DK.d1 - d < this.speed * .14; for (const f of W.features) if (f.type === 'kicker' && Math.abs(this.pos.x - f.x) < f.w / 2 + .5) { const a = f.lip - d; if (a > -this.speed * .15 && a < Math.max(1.2, this.speed * .14)) return true; } return false;
  }
  takeoff(ld) { this.fromDeck = !!this.deck;
    this.straight = 0; this.spinWas = false; this.spinTop = 0; this.takeQ = Math.min(1, .2 + .35 * ld + .4 * Math.abs(this.wind) + (this.perfect && ld ? .15 : 0) + Math.min(.2, Math.abs(this.yawRate) * .1));      // lähdön laatu: kierrevauhti otetaan lumesta, ilmassa sitä saa vain vähän lisää
    if (ld) { if (this.perfect) this.events.push({ t: 'perfect' }); } else this.perfect = false; this.swup = 0;
    this.mode = 'air'; this.airT = 0; this.takeSwitch = this.vel.dot(this.fwd) < -.4 * this.vel.len(); this.com.copy(this.pos).add(this.n, COM);
    this.takeDir = new V3(this.vel.x, 0, this.vel.z).norm(); this.takeRight = new V3(-this.takeDir.z, 0, this.takeDir.x);
    this.spinR = -this.wind * 3.4 * (.35 + .65 * ld) * TUNE.spin * TUNE.rot + this.yawRate * .25; this.cork = 0; this.corkDone = false; this.corkHold = this.inY > .25; this.preS = 0;
    this.c3 = 0; this.c3x = this.c3off = false; this.goalA = 0; this.relA = wrapPi(this.yaw - Math.atan2(-this.vel.x, -this.vel.z)); this.carved = Math.abs(this.carve) > .5 ? Math.sign(this.carve) : 0; this.carve = 0; this.flipR = 0; this.flipAxis = null; this.spinA = 0; this.flipA = 0; this.inv = 0; this.wasInv = false; this.rollMix = 0;
    this.coyote = ld ? 0 : .14; this.popped = ld; this.grab = null; this.grabs = {}; this.takePos = new V3().copy(this.pos); this.maxH = 0; this.predT = 0; this.aim = null; this.landN = null; this.fromRail = null;
    const bu = this.bu; this.baseA = null; if (bu) { // butterista ilmaan: taipunut suksi ponnauttaa ja kierto jatkuu samaan suuntaan
      this.vel.add(this.n, .9 * Math.min(1, Math.abs(this.bt))); this.spinR = clamp(this.yawRate * 1.05 - this.wind * 1.4 * ld, -8, 8); this.takeSwitch = Math.cos(bu.rel0) < -.4; this.baseA = bu.rel0; this.relA = bu.rel + bu.turn; this.popped = 1; this.coyote = 0; this.corkHold = Math.abs(this.inY) > .25; this.carved = 0; }
    this.events.push({ t: 'air' });
  }
  predict() { // mihin kohtaan ja mihin aikaan laskeudutaan
    const p = new V3().copy(this.com), v = new V3().copy(this.vel), h = 1 / 30; let t = 0;
    for (; t < 9; t += h) { v.y -= this.airG * h; if (v.y < -27) v.y += (-27 - v.y) * 1.6 * h; p.add(v, h); if (p.y - COM * .95 < WH(p.x, -p.z)) break; }
    this.landIn = t; this.landN = WN(p.x, -p.z, new V3(), .8); this.landV = v;
  }
  air(inp, dt) {
    const v = this.vel; this.airT += dt;
    if (this.loading) { if (!inp.pop) { if (this.coyote > 0 && this.airT < this.coyote) { this.perfect = this.load > .6 && this.atLip(); if (this.perfect) this.events.push({ t: 'perfect' }); v.add(this.n, (SPD.pop + SPD.popL * this.load) * TUNE.pop * .92); this.spinR = -this.wind * 3.4 * TUNE.spin * TUNE.rot; this.events.push({ t: 'pop', p: this.load }); } this.loading = false; this.load = 0; } else if (this.airT > .14) { this.loading = false; this.load = 0; } }
    if (!inp.pop) this.load = 0;
    v.y -= this.airG * dt; if (v.y < -27) v.y += (-27 - v.y) * Math.min(1, 1.6 * dt); const sp = v.len(); v.add(v, -.0012 * sp * dt);
    this.landIn -= dt; if ((this.predT -= dt) <= 0) { this.predict(); this.aim = this.railAim(); if (this.aim && this.cork && (this.corkN * Math.PI * 2 - Math.abs(this.flipA)) / Math.max(this.aim.t - .1, .05) > 8) this.aim = null; if (this.aim) this.landIn = Math.min(this.landIn, this.aim.t); this.predT = .06; }      // kesken oleva pyörähdys menee reilin edelle
    if (this.aim) { const a = this.aim, h = this.fromRail ? 1 : VETO, k = 1 - Math.exp(-6 * h * dt); v.x += clamp((a.vx - v.x) * k, -22 * h * dt, 22 * h * dt); v.y += a.lift * dt; }
    // Koura kiinni sukseen: tiiviimpi asento pyörii nopeammin (liikemäärämomentti säilyy)
    if (inp.grab && this.airT > .1) { if (this.grab !== inp.grab) { this.grab = inp.grab; this.grabT = 0; } this.grabT += dt; if (this.grabT > .22) this.grabs[this.grab] = (this.grabs[this.grab] || 0) + dt; } else { this.grab = null; this.grabT = 0; }
    const u2y = qRot(this.q, 0, 1, 0).y;
    if (Math.abs(inp.y) <= .25) this.corkHold = false;
    // Reilille hypätessä ja reililtä pompatessa voltti tai cork lähtee vain, kun se ehtii varmasti ympäri ennen reiliä tai lunta
    const rb = this.fromRail && !this.cork && !this.oma ? this.backOnRail() : null, byRail = !!this.aim || (!!this.fromRail && !this.fromRail.kick), room = Math.min(this.landIn || 0, rb ? rb.t : 9);
    const flipIn = Math.abs(inp.y) > .25 && !this.corkHold && (this.cork || !byRail || room > RAILFLIP) ? inp.y : 0; if (Math.abs(inp.x) <= .15 || this.cork && Math.abs(inp.y) <= .25 && this.corkT > .2) this.c3x = this.c3 && this.c3 < 2; if (this.c3 && this.c3x && Math.abs(inp.x) > .15 && this.airT > this.c3t + .15) this.c3 = 0;
    const spinIn = Math.abs(inp.x) > .15 && !this.c3 && !(this.fromRail && !this.fromRail.kick && this.landIn < .4 && this.airT > .15 && !this.aim) ? inp.x : 0;
    this.tuck = damp(this.tuck, this.grab || flipIn ? 1 : spinIn ? .45 : .12, 7, dt);
    const I = lerp(1, .8, this.tuck);
    const up = qRot(this.q, 0, 1, 0), near = smooth(.75, .2, this.landIn);
    // Switch-up: hyppy reililtä takaisin samalle reilille, puolikierros ajoitetaan valmiiksi ennen osumaa
    const back = flipIn ? null : rb;
    if (back && spinIn && (!this.swup || (!this.spinWas && Math.abs(this.swup) < 4 && back.t > .62))) this.swup -= Math.sign(spinIn) * Math.PI;      // toinen puolikas vaatii uuden painalluksen ja kunnon ilma-ajan
    this.spinWas = !!spinIn; if (this.fromRail && !back && this.straight && this.airT < .12 && !spinIn && !this.swup) { this.spinR = this.straight; this.straight = 0; }
    // Kierre kehon pituusakselin ympäri
    if (back) this.spinR = damp(this.spinR, clamp((this.swup - this.spinA) / Math.max(back.t - .12, .07), -13, 13), 24, dt);
    else if (spinIn) { const Q = this.fromRail || this.aim ? 1 : this.takeQ, long = lerp(1, .72, smooth(1.2, 3, this.airT + this.landIn)) + .3 * smooth(3, 3.8, this.airT + this.landIn); let t = -spinIn * (this.cork ? 3.4 : SPD.spin * long) * lerp(.52, 1, Q) * TUNE.spin * TUNE.rot / I, ac = (this.fromRail ? 14 : 8 * lerp(.4, 1, Q)) * dt;
      // reilille tullessa ja reililtä lähtiessä nappi pohjassa hakee 270 astetta, jos ilma-aika riittää
      const on = this.aim && this.aim.r.kind === 'tube' && !this.fromRail, off = this.fromRail && !this.cork && Math.abs(Math.sin(this.relA)) > .7; if ((on || off) && this.landIn > .2) { const w = (-Math.sign(spinIn) * Math.PI * 1.5 - this.spinA) / Math.max(this.landIn - .05, .1); if (w * -spinIn > 0 && Math.abs(w) < 10.5) { t = w; ac = 40 * dt; this.goalA = -Math.sign(spinIn) * Math.PI * 1.5; } } this.spinR += clamp(t - this.spinR, -ac, ac) * (this.popped || this.fromRail ? 1 : smooth(.08, .3, this.airT)); }
    else this.spinR *= Math.exp(-dt * (this.oma ? .55 : lerp(1.1, 3.5, near)));      // kierre jatkuu irrotuksenkin jälkeen, kuten oikeasti
    // Loppuasento: kierros viedään tasan puolikkaaseen juuri ennen alastuloa, joten laskeutuminen on siisti ja nimi oikein
    if (this.landIn >= .62) this.spinTop = 0; else if (!this.spinTop) this.spinTop = this.fromRail || this.aim ? 10.5 : Math.max(3.6, Math.abs(this.spinR) * 1.35);
    if (!back && !this.oma && this.landIn < .62 && Math.abs(this.spinR) > .8) {
      const off = this.aim && this.aim.r.kind === 'tube' ? Math.PI / 2 : 0, T = this.relA + this.spinA, k = Math.round((T + this.spinR * this.landIn * .85 - off) / Math.PI), go = this.goalA && spinIn ? this.goalA - this.spinA : k * Math.PI + off - T;
      this.spinR = damp(this.spinR, clamp(go / Math.max(this.landIn - .08, .07), -this.spinTop, this.spinTop), 14 * this.as, dt);
    }
    // Voltti ja cork: vartalon pituusakseli kiertää yhtä paikallaan pysyvää akselia, ja nopeus ajoitetaan niin, että
    // pyörähdys on valmis juuri ennen alastuloa. Corkissa akseli on vinossa, joten keho kaatuu kierteen puolelle.
    const left = (this.landIn || 0) - .2, edgeOff = this.carved && this.airT < .25 && !byRail;
    if (!this.cork && !this.corkDone && (flipIn || edgeOff && !this.oma) && left > (this.oma ? .3 : .56)) {
      const s = edgeOff && !(flipIn > 0) ? -this.carved : spinIn ? -Math.sign(spinIn) : Math.abs(this.spinR) > 1.2 ? Math.sign(this.spinR) : 0, k = flipIn > 0 ? -1 : 1, a = -s * .95 * k, c3 = s && k > 0 && inp.grab === 'safety', tilt = s ? c3 ? .8 : .55 : 0; if (c3) { this.c3 = 1; this.c3x = false; this.c3t = this.airT; }
      this.cork = k; this.corkN = 1; this.preS = s; this.corkT = 0; this.flipAxis = new V3().copy(this.takeRight).scale(Math.cos(a) * Math.cos(tilt)).add(this.takeDir, Math.sin(a) * Math.cos(tilt)).add(new V3(0, 1, 0), k * s * Math.sin(tilt)); this.rollMix = Math.abs(a);
    }
    this.carved = edgeOff ? this.carved : 0;
    // Uusi painallus valmiin pyörähdyksen jälkeen aloittaa seuraavan, kun se ehtii ympäri
    if (!this.cork && this.corkDone && flipIn && left > .7 && Math.sign(-flipIn) === Math.sign(this.flipA)) { this.cork = Math.sign(this.flipA); this.corkN = Math.round(Math.abs(this.flipA) / (Math.PI * 2)) + 1; }
    // Perus cork 3: safety mukana heti corkin alussa lukitsee yhteen rentoon, loivempaan kierrokseen. Uusi suunnan painallus vapauttaa kierteen.
    if (this.cork > 0 && this.preS && !this.c3 && !this.c3off && this.corkN === 1 && this.grab === 'safety' && Math.abs(this.flipA) < 1.5) { this.c3 = 1; this.c3x = false; this.c3t = this.airT; const s = this.preS, a = -s * .95, t = .8; this.flipAxis = new V3().copy(this.takeRight).scale(Math.cos(a) * Math.cos(t)).add(this.takeDir, Math.sin(a) * Math.cos(t)).add(new V3(0, 1, 0), s * Math.sin(t)); }
    if (this.c3) this.spinR = damp(this.spinR, clamp(-this.spinA / Math.max(this.landIn - .15, .15), -3, 3), 6, dt);
    if (this.cork) {
      const need = this.corkN * Math.PI * 2 - Math.abs(this.flipA); this.corkT = flipIn ? this.corkT + dt : 0;
      // S pohjassa yli puoli sekuntia tai uusi painallus kesken = toinen (ja kolmas) kierros, jos ilma-aika riittää. Napautus = yksi.
      if (!this.oma && flipIn && !this.c3 && (this.corkT > .38 || (!this.flipWas && this.airT > .25)) && this.corkN < (this.airT + this.landIn > 3.2 ? 5 : 3) && (need + Math.PI * 2) / Math.max(left - .05, .1) < lerp(5.6, 8, this.takeQ) * TUNE.flip) { this.corkN++; this.corkT = -.4; }
      let w = need > .02 ? clamp(need / Math.max(this.corkN > 1 ? left : this.perfect ? left - .1 : left, .1), 1.6, this.corkN > 1 ? 9 * TUNE.flip : 8) : 0; if (this.oma) { if (need < .12 && flipIn && !this.c3) this.corkN++; w = need > .02 ? lerp(4.4, 6.4, this.takeQ) * TUNE.flip * (flipIn ? 1 : this.grab ? .72 : .4) : 0; }      // tiukka asento pyörii, avattu hidastaa: ajoitus on pelaajan
      this.flipR = damp(this.flipR, w * this.cork, 9, dt); if (need <= .02) { this.cork = 0; this.flipR = 0; this.corkDone = this.corkHold = true; }
    } else this.flipR *= Math.exp(-dt * 4);
    this.flipWas = !!flipIn;
    let q = qMul(qAxis(up, this.spinR * dt), this.q);
    if (this.flipAxis) q = qMul(qAxis(this.flipAxis, this.flipR * dt), q);
    this.spinA += this.spinR * dt; this.flipA += this.flipR * dt;
    // Tasapainoapu: keho hakeutuu alastulorinteen suuntaan, kun ei olla pää alaspäin
    const u2 = qRot(q, 0, 1, 0), tgt = new V3(0, 1, 0).scale(1 - near).add(this.landN || new V3(0, 1, 0), near + .001).norm(), dotp = u2.dot(tgt);
    if (!flipIn && !this.cork && dotp > .15) {
      const ax = cross(u2, tgt), an = Math.acos(clamp(dotp, -1, 1));
      if (an > .004) { const k = (this.oma ? .5 : this.as) * lerp(3, 8, near); const da = an * (1 - Math.exp(-k * dt)); q = qMul(qAxis(ax, da), q); }
    }
    if ((!spinIn || this.landIn < .16) && !back && !this.cork && this.landIn < .8 && Math.abs(this.spinR) < 1.6 && dotp > .4) { // suksien suoristus juuri ennen alastuloa
      const f = qRot(q, 0, 0, -1), e = this.slipAngle(f, v); const as = this.oma && Math.abs(this.spinA) < .4 ? .7 : this.as; if (Math.abs(e) < .8 + .78 * as) { const da = e * (1 - Math.exp(-6.5 * as * dt)); q = qMul(qAxis(u2, da), q); this.spinA += da; }
    }
    this.q = qNorm(q);
    const uy = u2.y; if (uy < -.1 && !this.wasInv) { this.wasInv = true; this.inv++; } if (uy > .25) this.wasInv = false;
    // Reili vetää kevyesti puoleensa
    const vk = this.fromRail ? 1 : VETO, rl = this.nearRail(2.4 * vk, 2.6); if (rl && v.y < 2.5 && rl.s < rl.r.len - .5) { const vs = v.dot(rl.side); v.add(rl.side, clamp(rl.off * 60 - vs * 14, -34, 34) * vk * this.as * dt); if (Math.abs(rl.off) < 1 && rl.dy > .1 && !this.cork) v.y -= 13 * this.as * dt; } // vauhdissakin laskeudutaan reilille eikä sen yli
    this.com.add(v, dt); if (RL && !AL && W.RAILO?.g > 0) { const x = this.com.x, d = -this.com.z, e = d - W.railoB(x - W.RAILO.x, W.RAILO.g); if (e > 0 && e < 2.5) { const h = W.height(x, d); if (this.com.y < h + COM && this.com.y > h - .9) { this.com.y = h + COM + .01; if (v.y < -3) v.y = -3; } } }      // juuri ja juuri yli: reuna nostaa laskijan kannelle
    if (AL && !W.railoAuki(this.com.x, -this.com.z)) { const c = W.railoKatto(this.com.x, -this.com.z) - 1.1; if (this.com.y > c) { this.com.y = Math.max(c, W.pohja(this.com.x, -this.com.z) + COM); if (v.y > -.5) v.y = -.5; } } const u = qRot(this.q, 0, 1, 0);
    this.pos.copy(this.com).add(u, -COM); this.fwd = qRot(this.q, 0, 0, -1);
    const gh = WH(this.pos.x, -this.pos.z); this.maxH = Math.max(this.maxH, this.pos.y - gh);
    if (this.obstacle()) return;
    if (v.y < 2 && this.airT > .08 && u.y > .4 && this.tryRail()) return;
    const cg = this.com.y - WH(this.com.x, -this.com.z);
    if (RL && W.RAILO && this.airT < .4 && v.y > .22 * v.z + .5 && Math.abs(this.d - W.RAILO.d0 + 4) < 7) { if (this.pos.y < gh) { this.com.y += gh - this.pos.y; this.pos.y = gh; } return; }      // ponnistus railon hyppyriltä: nouseva laskija ei osu omaan hyppyriinsä
    if (this.pos.y <= gh || cg < .34) this.land(u, cg < .34 && this.pos.y > gh);
  }
  // Hissivaijeri on korkealla: hyppyristä lentorata nostetaan sen verran, että suksi tulee vaijerin päälle ylhäältä
  cableAim() {
    const v = this.vel, vd = -v.z, d = -this.com.z, y0 = this.com.y - COM, g = this.airG; if (vd < 5) return null; let best = null;
    if (this.time < this.offC) return null; for (const r of W.cables) { if (r === this.offR && this.time < this.offT || d < r.d - 40 || d > r.d1 - 6) continue; const own = this.fromRail && this.fromRail.name === r.name && !(this.time < this.offT); let top = -99, tt = 0, hit = null, p = null;
      for (let t = .06; t < 3; t += .06) { const D = d + vd * t; if (D > r.d1 - 2) break; if (D < r.d) continue; p = W.railAt(r, clamp((D - r.d) / (r.d1 - r.d)) * r.len, p || {}); const y = y0 + v.y * t - .5 * g * t * t - p.y; if (y > top) { top = y; tt = t; } if (top > .12 && y <= .02) { hit = { t, x: p.x }; break; } }
      if (!hit && top > -3.4 && top <= .12 && tt > .1) { p = W.railAt(r, clamp((d + vd * tt - r.d) / (r.d1 - r.d)) * r.len, {}); hit = { t: tt + .12, x: p.x, lift: Math.min(9, 2 * (.35 - top) / (tt * tt)) }; }
      if (!hit) continue; const m = hit.x - (this.com.x + v.x * hit.t); if (Math.abs(m) < (own ? 3 : 4.6) && (!best || Math.abs(m) < best.m)) best = { t: hit.t, m: Math.abs(m), vx: v.x + m / Math.max(hit.t, .18), lift: hit.lift || 0, r }; }
    return best;
  }
  railAim() { // lentorata lasketaan etukäteen: jos se osuu lähelle reiliä, linja ohjautuu reilin päälle
    const v = this.vel, vd = -v.z, d = -this.com.z, y0 = this.com.y - COM, g = this.airG, reach = (this.fromRail ? 3.6 : 2.8 * VETO) * Math.min(this.as, 1.3); let best = null; if (vd < 4 || this.as < .1) return null;
    if (this.railo && W.RATA && !this.offJ) { // junan katto: liikkuu, joten osuma lasketaan junan vauhdin mukaan
      const R = W.RATA, r = R.katto, T = R.t, p = {}, wish = -(this.steer || 0); if (T.k === 1 && d > r.d - 4 && d < r.d1 - 8 && this.airT > .04) for (let t = .05; t < 2.2; t += .05) { const D = d + vd * t; if (D > r.d1 - 4) break; const y = y0 + v.y * t - .5 * g * t * t, s = clamp((D - r.d) / (r.d1 - r.d)) * r.len; W.railAt(r, s, p); if (v.y - g * t > 0 || y > p.y) continue; const miss = p.y - y; if (miss > 1.5) break; const m = p.x - (this.com.x + v.x * t), S = W.rataS(D) - T.v * t; if (!W.junaKohdalla(S, -1) || Math.abs(m) > 12.5 || Math.abs(m) > 2.5 && Math.sign(m) === Math.sign(-this.inX || 0) && Math.abs(this.inX || 0) > .5) break; best = { t, m: Math.abs(m) * .3, vx: v.x + m / Math.max(t, .18) + p.tx / Math.max(.3, -p.tz) * vd * .0, lift: miss > .05 ? Math.min(9, 2 * (miss + .15) / (t * t)) : 0, r }; break; } }
    for (const r of W.rails) {
      if (!!r.alla !== AL || r === this.offR && this.time < this.offT || r.d1 < d + 1.5 || r.d - d > 60 || Math.abs(r.x - this.com.x) > 14) continue;
      const t0 = Math.max(0, (r.d + .4 - d) / vd), t1 = (r.d1 - 1 - d) / vd; let hit = null, lift = 0;
      for (let i = 0; i <= 14; i++) { const t = lerp(t0, t1, i / 14), y = y0 + v.y * t - .5 * g * t * t, p = W.railAt(r, clamp((d + vd * t - r.d) / (r.d1 - r.d)) * r.len, {}), dy = y - p.y;
        if (dy > 0) continue; if (!i) { if (t < .12 || dy < -1.6) break; lift = Math.min(7, 2 * (.2 - dy) / (t * t)); } hit = { t, x: p.x }; break; }
      if (!hit) continue; const m = hit.x - (this.com.x + v.x * hit.t); if (Math.abs(m) < reach && (!best || Math.abs(m) < best.m)) best = { t: hit.t, m: Math.abs(m), vx: v.x + m / Math.max(hit.t, .18), lift, r };
    }
    return best || this.cableAim();
  }
  backOnRail() { // osutaanko hypystä takaisin reilille, ja milloin
    const c = this.nearRail(.9, 4); if (!c) return null; const v = this.vel, p = c.p, l = Math.hypot(p.tx, p.tz), vh = Math.hypot(v.x, v.z), g = this.airG, vr = v.y - p.ty / l * vh;
    const t = (vr + Math.sqrt(Math.max(0, vr * vr + 2 * g * Math.max(c.dy, 0)))) / g; return c.s + vh / l * t < c.r.len - .6 ? { t, r: c.r } : null;
  }
  slipAngle(f, v) { // pienin kierto, jolla sukset osoittavat kulkusuuntaan (kumpi pää tahansa)
    const a = Math.atan2(-f.x, -f.z), b = Math.atan2(-v.x, -v.z); let e = wrapPi(b - a); if (e > Math.PI / 2) e -= Math.PI; else if (e < -Math.PI / 2) e += Math.PI; return e;
  }
  land(u, head) {
    const n = WN(this.pos.x, -this.pos.z, new V3(), .3), v = this.vel, vn = -v.dot(n), tilt = Math.acos(clamp(u.dot(n), -1, 1)), e = this.slipAngle(this.fwd, v), sp = v.len();
    const small = this.airT < .28;
    if (!small && !this.flow && !this.iron && (head || tilt > (this.oma ? .82 : .95) || (Math.abs(e) > (this.oma ? .85 : 1.05) && sp > 6) || vn > (this.d > W.BIG?.d && this.d < W.BIG.d + 220 || this.fromDeck || this.time < this.offC || AL ? 40 : this.kova && n.y > .97 ? this.oma ? 18 : 21 : this.oma ? 24 : 27))) { this.crash(tilt > (this.oma ? .82 : .95) || head ? 'asento' : vn > (this.oma ? 17.9 : 20.9) ? 'liian kova' : 'poikittain'); return; }
    const q = this.flow || this.iron ? 1 : clamp(1 - Math.max(0, tilt - .22) * 1.1 - Math.max(0, Math.abs(e) - .2) * 1.1 - Math.max(0, vn - 17) * .08);
    this.mode = 'ground'; this.pos.y = WH(this.pos.x, -this.pos.z);
    const f = this.fwd; this.yaw = Math.atan2(-f.x, -f.z); this.yawRate = 0; v.add(n, vn);
    this.compV += clamp(vn, 0, 12) * 1.4; this.edge = clamp(e * .6, -.5, .5); this.edgeV = 0; this.landE = small ? 0 : Math.abs(e); if (!small && q < .9) v.scale(lerp(.9, 1, q)); this.wind = 0; this.landT = 0; this.landVn = vn; this.grab = null; this.load = 0; this.loading = false;
    const pi = Math.PI, bu = this.bu, base = this.baseA != null ? this.baseA : this.fromRail ? Math.round(this.relA / (pi / 2)) * pi / 2 : Math.round(this.relA / pi) * pi, end = Math.round((this.relA + this.spinA) / pi) * pi, fl = Math.floor(Math.abs(this.flipA) / 6.283 + .32), turn = end - base + this.preS * fl * 2 * pi;
    this.events.push({ t: 'land', q, vn, small, air: this.airT, spin: turn, rot: Math.round(Math.abs(turn) / (pi / 2)) * 90, fl, swOut: Math.cos(end) < 0, flip: this.flipA, inv: this.inv, mix: this.rollMix, grabs: this.grabs, sw: this.takeSwitch, dist: Math.hypot(this.pos.x - this.takePos.x, this.pos.z - this.takePos.z), h: this.maxH, fromRail: this.fromRail, ...(bu && !small ? this.butterInfo(bu) : {}) });
    if (bu) { if (small) { bu.turn += this.spinA; bu.to = null; bu.out = false; this.yawRate = clamp(this.spinR, -5.5, 5.5); } else this.bu = null; } this.baseA = null;
    this.orient();
  }
  nearRail(rx, ry) {
    const d = -this.pos.z; let best = null;
    for (const L of [W.rails, W.cables, this.railo && W.RATA && W.RATA.t.k === 1 ? W.RATA.K : NOLLA]) for (const r of L) {
      if (!r.cable && !!r.alla !== AL || r === this.offR && this.time < this.offT || d < r.d - 3 || d > r.d1 + .3 || Math.abs(this.pos.x - r.x) > (r.cable && r.name !== 'Ilmarata' ? 5 : 26 + (r.cable || r.juna ? 90 : 0)) || r.cable && (this.mode !== 'air' || this.time < this.offC)) continue;
      const s = this.project(r), p = W.railAt(r, clamp(s, 0, r.len), {}), l = Math.hypot(p.tx, p.tz), side = new V3(-p.tz / l, 0, p.tx / l);
      const off = (p.x - this.pos.x) * side.x + (p.z - this.pos.z) * side.z, dy = this.pos.y - p.y;
      if (r.juna && (this.offJ || !W.junaKohdalla(W.rataS(-this.pos.z)))) continue;
      if (Math.abs(off) < (r.juna ? 1.5 : rx) && dy > -.5 && dy < ry && (!best || Math.abs(off) < Math.abs(best.off))) best = { r, s, p, side, off, dy };
    }
    return best;
  }
  project(r) { let bs = 0, bd = 1e9; for (let i = 1; i < r.pts.length; i++) { const a = r.pts[i - 1], b = r.pts[i], lx = b.x - a.x, lz = b.z - a.z, L2 = lx * lx + lz * lz; let t = ((this.pos.x - a.x) * lx + (this.pos.z - a.z) * lz) / L2; if (i > 1) t = Math.max(0, t); if (i < r.pts.length - 1) t = Math.min(1, t); const dx = a.x + lx * t - this.pos.x, dz = a.z + lz * t - this.pos.z, q = dx * dx + dz * dz; if (q < bd) { bd = q; bs = lerp(r.s[i - 1], r.s[i], t); } } return bs; }
  tryRail() {
    if (this.railCool > this.time) return false;
    const c = this.nearRail(.85, .16); if (!c || c.s < -.25 || c.s > c.r.len - .3 || c.dy < -.45) return false;
    const { r, p } = c, v = this.vel, vt = v.x * p.tx + v.y * p.ty + v.z * p.tz; if (vt < 1.5 || vt < v.len() * .6 && !r.juna) return false;
    const was = this.mode === 'air';
    this.railUp = was && this.fromRail?.name === r.name; this.mode = 'rail'; this.rail = r; this.railS = Math.max(0, c.s); this.railV = vt; this.railOff = -c.off; this.railDist = 0; this.railT = 0; this.railSpin = 0;
    const swing = was && this.goalA && Math.abs(this.goalA - this.spinA) < 2.8 ? this.goalA - this.spinA : 0, tyaw = Math.atan2(-p.tx, -p.tz); this.railYaw = wrapPi((was ? Math.atan2(-this.fwd.x, -this.fwd.z) : this.yaw) - tyaw); this.railYawR = was && !this.fromRail ? clamp(this.spinR * .25, -2.5, 2.5) : 0; this.railTgt = Math.round((this.railYaw + this.railYawR * .12) / (Math.PI / 2)) * Math.PI / 2; this.railKey = Math.abs(this.steer) > .3 ? Math.sign(this.steer) : 0; this.railLock = was && r.kind !== 'box';
    if (swing) this.railTgt = Math.round((this.railYaw + swing) / (Math.PI / 2)) * Math.PI / 2;      // kesken jäänyt 270 viedään loppuun reilin päällä
    this.railStep = Math.PI / 2; if (r.kind === 'tube') { // kapealla putkella liu'utaan aina poikittain: suksi ei pysy suorassa
      this.railStep = Math.PI; if (Math.abs(Math.cos(this.railTgt)) > .5) { const s = Math.sign(this.railYawR * 2 + this.railYaw - this.steer) || 1; this.railTgt += s * Math.PI / 2; this.railSpin = -s * Math.PI / 2; }
    }
    // Nimeä varten: paljonko käännyttiin lähtöasennosta siihen asentoon, johon sukset reilillä asettuvat
    const pi = Math.PI, T = was ? this.relA + this.spinA : this.railYaw, step = this.railUp || (was && this.fromRail) ? pi / 2 : pi, base = was ? Math.round(this.relA / step) * step : Math.round(T / pi) * pi, end = T + wrapPi(this.railYaw - T) + this.railTgt - this.railYaw, on = Math.round(Math.abs(end - base) / (pi / 2)) * 90, fl = was ? Math.floor(Math.abs(this.flipA) / 6.283 + .32) : 0;
    this.railY0 = this.railTgt; this.railOn = on + (this.preS && fl ? 360 * fl : 0);
    this.compV += clamp(-v.y, 0, 5) * 1.2; this.load = 0; this.loading = false; this.grab = null; this.railMaxSide = 0; this.sideT = 0; this.sideK = 0;
    this.events.push({ t: 'rail', name: r.name, vn: Math.max(0, -v.y), on: this.railOn, fl, back: this.flipA > 0, up: this.railUp, hop: was && !!this.fromRail, sw: Math.cos(base) < -.5, side: Math.abs(Math.sin(this.railTgt)) > .7, box: r.kind === 'box', grabs: was ? this.grabs : null }); return true;
  }
  onRail(inp, dt) {
    const r = this.rail, p = W.railAt(r, this.railS, {}); this.railT += dt;
    this.railV += (-G * p.ty * (r.kick ? .35 : 1) - .5 - .005 * this.railV * this.railV) * dt; if (this.railV < 1) this.railV = 1;
    if (r.juna) this.railV = damp(this.railV, W.RATA.t.v + (inp.y > .3 ? 5 : inp.y < -.3 ? -4 : 1.2), 1.6, dt);      // katolla liikutaan junan mukana, eteenpäin nojaamalla pääsee veturia kohti
    this.railS += this.railV * dt; this.railDist += this.railV * dt;
    if (inp.pop) { this.loading = true; this.load = Math.min(1, this.load + dt / .35); this.wind = damp(this.wind, inp.x, 7, dt); }
    { const k = Math.abs(inp.x) > .6 ? Math.sign(inp.x) : 0; this.sideT = k && k === this.sideK ? this.sideT + dt : 0; this.sideK = k; if (this.sideT > .05) { this.sideGo = k; this.sideE = this.time + .5; } }
    const si = inp.pop ? 0 : inp.x;
    // Yksi painallus = yksi kääntö, johon sukset lukittuvat. Nappi on nostettava ennen seuraavaa, joten reilillä ei jäädä pyörimään.
    const k = Math.abs(si) > .4 ? Math.sign(si) : 0;
    if (r.kind === 'box' && k && !this.railLock) { // leveällä boksilla suksi liukuu joka suuntaan: nappi pohjassa pyörii, irrotus pysäyttää lähimpään asentoon
      this.railYawR = damp(this.railYawR, -k * 5.2 * TUNE.rot, 9, dt); this.railTgt = Math.round((this.railYaw + this.railYawR * .16) / (Math.PI / 2)) * Math.PI / 2; this.railYawR -= ((this.railTgt - this.railYaw) * 130 - this.railYawR * 20) * dt;
    }
    if (!k) this.railLock = false; if (r.kind !== 'box' && k && k !== this.railKey && !this.railLock && Math.abs(this.railTgt - this.railYaw) < .5) this.railTgt -= k * this.railStep;
    if (!k || !this.railLock) this.railKey = k; this.railYawR += ((this.railTgt - this.railYaw) * 130 - this.railYawR * 20) * dt;
    this.railYaw += this.railYawR * dt; this.railSpin += this.railYawR * dt; this.railMaxSide = Math.max(this.railMaxSide, Math.abs(Math.sin(this.railYaw)));
    this.railOff = damp(this.railOff, 0, r.juna ? 3 : 9, dt);
    const end = this.railS >= r.len || r.juna && this.railT > .2 && !W.junaKohdalla(W.rataS(-this.pos.z), .5), a = W.railAt(r, Math.min(this.railS, r.len), {});
    const t = new V3(a.tx, a.ty, a.tz), up = new V3(0, 1, 0); up.add(t, -up.dot(t)).norm(); const side = cross(t, up);
    this.pos.set(a.x, a.y, a.z).add(side, this.railOff); this.onCable = r.cable ? this.pos : null; this.vel.copy(t).scale(this.railV); this.n.copy(up);
    this.yaw = Math.atan2(-t.x, -t.z) + this.railYaw; const f = this.heading(); f.add(up, -f.dot(up)).norm(); this.fwd = f; this.q = qBasis(f, up); this.com.copy(this.pos).add(up, COM); this.slip = 0; this.edge = damp(this.edge, 0, 8, dt); this.brake = 0; this.latG = 0;
    const rel = this.loading && !inp.pop;
    if (rel || end) {
      const info = { t: 'railEnd', name: r.name, dist: this.railDist, full: this.railS > r.len * .9, side: this.railMaxSide > .8, on: this.railOn, up: this.railUp, kick: r.kick, turn: Math.round((this.railYaw - this.railY0) / (Math.PI / 2)) * 90 };
      const ld = rel ? this.load : 0; this.yawRate = 0; this.events.push(info);
      if (rel) { this.vel.add(up, (2.3 + 1.9 * ld) * TUNE.pop); this.events.push({ t: 'pop', p: ld, rail: 1 }); if (r.cable) { // hissivaijerilta jokainen hyppy vie pois: nuolen suuntaan, ja ilman nuolta rinteen puolelle
        const k = Math.abs(inp.x) > .2 ? Math.sign(inp.x) : this.time < this.sideE ? this.sideGo : Math.sign(W.cx(this.d + 30) - this.pos.x) || 1; this.sideE = 0; this.vel.add(side, k * 5); this.offC = this.time + 4; } }
      else this.vel.y += .35;
      { const f = Math.hypot(this.vel.x, this.vel.z), y0 = -W.slopeOf(this.d) * f, mx = r.kick ? 3 : 1.7; if (r.juna) { this.offJ = !rel || this.railS > r.len - 30 ? this.time + 3 : 0; if (this.d > W.RATA.a + 30) { const X = W.cx(this.d + 26); this.vel.x = (X - W.cx(this.d)) / 26 * Math.abs(this.vel.z) * .6 + clamp((X - this.pos.x) * .5, -9, 9); } } else if (!r.cable) this.vel.y = Math.min(this.vel.y, y0 + mx + (rel ? 1.6 + 1.4 * ld : 0)); }     // reilin pää ei viskaa taivaalle: nousu rajataan rinteeseen nähden
      this.perfect = !!(r.kick && rel && this.railS > r.len - this.railV * .2);
      if (r.kick && (end || this.perfect)) { this.vel.y += r.kick * .55; this.events.push({ t: 'cannon', kick: r.kick }); }
      this.railCool = this.time + .25; const w = this.railYaw; this.takeoff(ld); this.fromRail = info; this.corkHold = Math.abs(this.inY) > .25; this.coyote = 0;
      if (!ld) this.spinR = 0; if (Math.abs(Math.sin(w)) > .5 && !inp.x) this.straight = Math.sign(Math.sin(w)) * (Math.cos(w) > -.35 ? -4 : 4);     // poikittain tultaessa oiotaan lähimpään suuntaan, ensisijaisesti etuperin
      this.rail = null; this.loading = false; this.load = 0;
    }
  }
  tunnel(dt) { // luolan ja talon seinät ohjaavat keskelle: seinään ei kaadu, ja suuaukolle pääsee helposti
    const x = this.pos.x, d = this.d; for (const t of W.tunnels) { if (d < t.d - 13 || d > t.d + t.L + .6) continue; const o = x - t.x, a = Math.abs(o), h = t.w / 2;
      if (d < t.d - .2) { if (this.vel.z < -2 && a > h - .6 && a < h + t.th + .6) { const to = Math.sign(o) * (a < h + .9 ? h - .8 : h + t.th + .9) - o, T = Math.max((t.d - .6 - d) / -this.vel.z, .1); this.vel.x += (clamp(to / T * 1.4, -9, 9) - this.vel.x) * (1 - Math.exp(-12 * dt)); } continue; }
      if (a < h + .3 && a > h - .55) { this.pos.x = t.x + Math.sign(o) * (h - .55); if (this.vel.x * o > 0) this.vel.x *= -.15; } else if (a >= h + .3 && a < h + t.th + .3) { this.pos.x = t.x + Math.sign(o) * (h + t.th + .3); if (this.vel.x * o < 0) this.vel.x *= -.15; } } }
  // Este ei pysäytä eikä kaada: vauhti kääntyy pinnan suuntaan, suorassa osumassa alamäen puolelle
  obstacle() {
    const g = this.mode === 'ground', c = W.pushOut(this.pos.x, this.pos.y, -this.pos.z) || W.kanOsuma(this.pos.x, this.pos.y, -this.pos.z) || (this.railo && W.RATA ? W.junaOsuma(this.pos.x, this.pos.y, -this.pos.z) : null) || (g ? W.railSide(this.pos.x, this.pos.y, -this.pos.z) : null); if (!c) return false;
    if (this.flow && this.smash?.(c.o)) return false;     // vedon aikana este räjähtää, ja vauhti jatkuu läpi
    const v = this.vel, nx = c.nx, nz = -c.nd, mx = c.x - this.pos.x, mz = -c.d - this.pos.z; this.pos.x += mx; this.pos.z += mz; if (!g) { this.com.x += mx; this.com.z += mz; }
    const vn = -(v.x * nx + v.z * nz); if (vn <= 0) return false; const sp = Math.hypot(v.x, v.z), a0 = Math.atan2(-v.x, -v.z), k = vn / sp; let tx = v.x + nx * vn, tz = v.z + nz * vn, tl = Math.hypot(tx, tz);
    if (sp < 1.2) { v.x = tx; v.z = tz; return false; }
    if (tl < sp * .3) { tx = -nz; tz = nx; tl = 1; const w = Math.abs(tz) > .25 ? -tz : tx * (this.steer || 0) + 1e-3 * (tx * (W.cx(-this.pos.z) - this.pos.x)); if (w < 0) { tx = -tx; tz = -tz; } }
    const keep = sp * (1 - .3 * k * k * k), out = Math.min(1.6, vn * .16); v.x = tx / tl * keep + nx * out; v.z = tz / tl * keep + nz * out;
    const da = wrapPi(Math.atan2(-v.x, -v.z) - a0); if (g) this.yaw += da; else { this.q = qNorm(qMul(qAxis(new V3(0, 1, 0), da), this.q)); this.takeDir = new V3(v.x, 0, v.z).norm(); this.takeRight = new V3(-this.takeDir.z, 0, this.takeDir.x); this.fwd = qRot(this.q, 0, 0, -1); }
    if (this.kova && vn > 9.5 && !this.flow && !this.iron && this.mode !== 'crash') { this.crash('törmäys', c.o); return true; }      // iskun voima ratkaisee: kova suora osuma kaataa
    if (vn > 1.5 && !(this.hitT > this.time)) { this.hitT = this.time + .3; this.events.push({ t: 'brush', v: vn, o: c.o }); } return false;
  }
  // räjähdys heittää ilmaan, ei kaada
  blast(n, k) { if (this.mode === 'crash' || this.mode === 'lift' || this.mode === 'walk') return; const v = this.vel; if (this.mode === 'rail') { this.rail = null; this.fromRail = null; this.railCool = this.time + .6; } v.x += n.x * 5 * k; v.z += n.z * 5 * k; v.y = Math.max(v.y, 0) + 4 + 9 * k; this.loading = false; this.load = 0; this.bu = null; if (this.mode !== 'air') this.takeoff(0); }
  crash(why, o) { if (this.mode === 'crash') return; this.mode = 'crash'; this.crashT = 0; this.grab = null; this.loading = false; this.load = 0; this.rail = null; this.events.push({ t: 'crash', why, o, v: this.vel.len() }); }
}
