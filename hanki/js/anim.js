// Asento syntyy fysiikasta: painopiste, kanttaus, kierre ja iskut liikuttavat kehoa. Kaatuessa vartalo on räsynukke.
import { taivuta } from './kangas.js';
import * as THREE from 'three';
import * as W from './world.js';
import { GRABS } from './grabs.js';
import { strap, SKI } from './hihna.js';
import { SHJ, REST as R, LEN, mir, boneOrg, NB } from './body.js';
import { clamp, lerp, smooth, damp, wrapPi, noise } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), X = V(1), Y = V(0, 1), Z = V(0, 0, 1);
const MB = new THREE.Matrix4();
const aa = (ax, a) => Q().setFromAxisAngle(ax, a);
export const FR = 7 + 7 + 7 + 6 * 5 + 28 + 4;    // yhden tallennetun ruudun koko
// Kaksiosainen raaja (käsi tai jalka)
export function ik(a, t, l1, l2, pole, mid, end) {
  const d = V().subVectors(t, a); let L = d.length(); const mx = (l1 + l2) * .998, mn = Math.abs(l1 - l2) + .06; d.divideScalar(L || 1); L = clamp(L, mn, mx);
  const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = pole.clone().addScaledVector(d, -pole.dot(d)); if (p.lengthSq() < 1e-6) p.set(0, 0, 1); p.normalize();
  mid.copy(a).addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c)); end.copy(a).addScaledVector(d, L);
}
// Seisoma-asento nivelkulmista: polvi koukistuu, sääri nojaa monon kieltä vasten, ja selkä kallistuu juuri sen verran, että paino on keskellä jalkaa. Kulmat luettu oikean parkkilaskijan videosta.
const KN = [[0, .2, .14], [.3, .6, .27], [.5, .95, .35], [.75, 1.45, .42], [1.05, 2.0, .47]];
export function seiso(cr, o = {}) { let i = 0; while (i < 3 && cr > KN[i + 1][0]) i++; const [a, k0, f0] = KN[i], [b, k1, f1] = KN[i + 1], u = clamp((cr - a) / (b - a)), kn = lerp(k0, k1, u), fi = lerp(f0, f1, u), th = kn - fi, kz = .012 - LEN.sh * Math.sin(fi); o.h = .115 + LEN.sh * Math.cos(fi) + LEN.th * Math.cos(th); o.z = kz + LEN.th * Math.sin(th); o.p = Math.asin(clamp((.6 * o.z + .28 * (kz + o.z) / 2 + .12 * kz * .5 + .045) / .216, .04, .7)); return o; }
const ST = {};
export class Animator {
  constructor() { this.reset(); }
  reset() {
    this.s = { cr: .3, lean: 0, pitch: .4, twist: 0, look: 0, stance: .15, brake: 0, bx: 0, pit: 0, grab: 0, side: 0, cross: 0, sw: 0, sk: 0, flexF: 0, flexB: 0, lead: 0, hipL: 0, air: 0, sus: 0, bt: 0, bs: 0 }; this.vs = {}; this.sy = undefined;
    this.hand = [V(-.4, 1, -.3), V(.4, 1, -.3)]; this.hv = [V(), V()]; this.pd = [V(0, -1, .4), V(0, -1, .4)]; this.t = 0; this.out = new Float32Array(FR); this.gside = 1; this.foot = 1; this.lastG = 'safety'; this.rag = null; this.pv = V();
    this.j = { pelvis: V(), pq: Q(), neck: V(), cq: Q(), head: V(), hq: Q(), el: [V(), V()], wr: [V(), V()], hd: [V(), V()], kn: [V(), V()], an: [V(), V()], sp: [V(), V()], sq: [Q(), Q()], pp: [V(), V()], pq2: [Q(), Q()], flex: [0, 0, 0, 0] };
  }
  // Sauva (jana otteesta kärkeen) työnnetään ulos reisistä, lahkeista ja monoista. Väistö kääntää sauvaa otteen ympäri ulkosivun kautta, joten se lepää kangasta vasten.
  osu(i, wd, chQ, bq, sd) { const j = this.j, P = j.pp[i], LP = .97, ul = V(sd, 0, 0).applyQuaternion(j.pq), taka = V(0, 0, 1).applyQuaternion(j.pq), c = V(), a = V(), b = V(), n = V(); let any = false;
    for (let it = 0; it < 7; it++) { let m = 0; for (let l = 0; l < 2; l++) { const e = l ? 1 : -1, hp = j.pelvis.clone().add(mir(R.hip, e).sub(R.pelvis).applyQuaternion(j.pq)); for (const [A, B, ra, rb] of [[hp, j.kn[l], .165, .15], [j.kn[l], j.an[l], .15, .165]]) {
      const u = B.clone().sub(A), w = A.clone().sub(P), uu = u.lengthSq(), uv = u.dot(wd), uw = u.dot(w), vw = wd.dot(w), D = uu - uv * uv; let s = D > 1e-5 ? clamp((uv * vw - uw) / D) : .5, t = clamp(vw + s * uv, .1, LP); s = clamp((t * uv - uw) / uu); t = clamp(vw + s * uv, .1, LP);
      a.copy(P).addScaledVector(wd, t); b.copy(A).addScaledVector(u, s); n.subVectors(a, b); const L = n.length(), r = lerp(ra, rb, s) + .012; if (L >= r) continue; n.divideScalar(L || 1); n.addScaledVector(ul, l === i ? .9 : .5).addScaledVector(taka, .35).addScaledVector(wd, -n.dot(wd)); if (n.lengthSq() < 1e-4) n.copy(ul); n.normalize(); wd.addScaledVector(n, Math.min((r - L) / Math.max(t, .3), .35)).normalize(); any = true; m = 1; } } if (!m) break; } return any; }
  // Jousi: osa kehosta tulee perässä ja heilahtaa hieman yli, jolloin liike näyttää rennolta eikä jäykältä
  spr(n, v, w, z, dt) { const s = this.s, q = this.vs ||= {}; if (!(s[n] - s[n] === 0)) { s[n] = 0; q[n] = 0; } if (!(v - v === 0)) v = 0;   // yksi virheellinen luku ei saa hävittää koko hahmoa
    let u = q[n] || 0; const N = Math.max(1, Math.ceil(dt * 90)), h = dt / N; for (let i = 0; i < N; i++) { u += ((v - s[n]) * w * w - 2 * z * w * u) * h; s[n] += u * h; } q[n] = u; }
  // Kuinka paljon suksea on nostettava, ettei mikään kohta siitä painu reilin sisään
  clear(r, c, q, f) { const R = r.rail, p = W.railAt(R, clamp(r.railS, 0, R.len), {}), l = Math.hypot(p.tx, p.tz) || 1, tx = p.tx / l, tz = p.tz / l, a = V(), g = {}; let up = 0; for (let k = -8; k <= 8; k++) { const z = k * .1, zz = Math.max(Math.abs(z) - .14, 0), y = zz * zz * (this.j.flex[z < 0 ? f : f + 1] || 0) + Math.pow(Math.max(0, Math.abs(z) / .89 - .72) / .28, 2) * .125; for (const e of [-.06, .06]) { a.set(e, y, z).applyQuaternion(q).add(c); const dx = a.x - p.x, dz = a.z - p.z, s = r.railS + (dx * tx + dz * tz) * l; if (s < -.05 || s > R.len + .05) continue; W.railAt(R, clamp(s, 0, R.len), g); if (Math.abs((a.x - g.x) * tz - (a.z - g.z) * tx) > R.half + .03) continue; up = Math.max(up, g.y + .008 - a.y); } } return Math.min(up, .4); }
  pose(r, dt, inp) {
    if (r.mode === 'crash') { if (!this.rag) this.startRag(r); this.ragStep(dt); return this.pack(); }
    this.rag = null; this.t += dt; const s = this.s, air = r.mode === 'air', rail = r.mode === 'rail', gr = r.mode === 'ground', k = (n, v, sp) => { s[n] = damp(s[n], v, sp, dt); };
    this.spr('bt', r.bt || 0, 13, .5, dt); this.spr('bs', r.bu && gr ? clamp(r.yawRate * .2, -1, 1) : 0, 6.5, .45, dt); const bt = s.bt, ab = Math.min(1, Math.abs(bt)), nose = Math.max(0, bt), tail = Math.max(0, -bt);
    const back1 = (gr && r.switch && !r.bu) || (rail && Math.cos(r.railYaw) < -.5), sdw = rail ? Math.sin(r.railYaw) : 0;   // takaperin / poikittain reilillä (etumerkki = menosuunnan puoli)
    if (rail) { if (!(this.rT >= 0)) { this.rT = 0; this.rTyyli = (this.rN = (this.rN ?? -1) + 1) % 3; this.rYv = r.railYaw; this.rW = 0; } this.rT += dt; if (dt > 0) this.rW = damp(this.rW, clamp(wrapPi(r.railYaw - this.rYv) / Math.max(dt, .004), -9, 9), 10, dt); this.rYv = r.railYaw; } else this.rT = -1;
    if (back1 && s.sw < .05) this.swSide = r.steer > .15 ? -1 : r.steer < -.15 ? 1 : this.swSide || 1;
    k('sw', back1 ? 1 : 0, 7); k('side', sdw, 12); const sw = s.sw * (this.swSide || 1), side = Math.abs(s.side);
    // Luisteluhiihto: ylämäkeen ja vauhtia haettaessa. Suksi potkii vuorotellen sivulle, kädet työntävät tahdissa.
    const up1 = gr && !r.switch && inp && inp.y > .2 && !inp.pop && r.brake < .2 && (r.vel.y > .25 || r.speed < 7) || gr && !r.switch && r.rush > .15 && r.brake < .2 ? 1 : 0; k('sk', up1, up1 ? 6 : 5); const sk = s.sk;
    this.ph = (this.ph || 0) + dt * (4.7 + Math.min(r.speed, 14) * .14) * (sk > .02 ? 1 : 0); const sway = Math.sin(this.ph) * sk, poleT = Math.cos(this.ph + .4 * Math.sin(this.ph)) * .5 + .5;      // yksi sauvatyöntö kahta potkua kohti: nopea työntö, rauhallinen palautus
    this.tk = r.tuck * (1 - sk);
    const sit = r.mode === 'lift' ? r.sit : 0; const sp = r.speed, g = air && r.grab ? GRABS[r.grab] : null; if (g) { if (s.grab < .05) this.gside = r.armed ? -1 : r.spinR > 1 ? -1 : 1; this.lastG = r.grab; } const am = this.am = damp(this.am || 0, r.armed && this.gside < 0 ? 1 : 0, 9, dt);
    if (gr && this.ilmassa && r.landVn > 2) this.vs.im = (this.vs.im || 0) + Math.min(r.landVn, 14) * .4; 
    // afterbang: alastulon jälkeen laskija päästää rennoksi. Mitä isompi hyppy, sitä syvempi jousto, laajempi käsien heilautus ja pidempi fiilistely.
    if (air) this.iso = Math.max(this.iso || 0, smooth(.45, 2.3, r.airT)); else { if (gr && this.ilmassa && this.iso > .08) { const v = (this.abV = ((this.abV ?? -1) + 1) % 3); this.ba = { t: 0, A: this.iso * clamp((r.landVn || 0) / 5, .55, 1), T: 1 + 1.5 * this.iso, sd: r.spinR > .5 ? -1 : r.spinR < -.5 ? 1 : v % 2 ? 1 : -1, v }; } this.iso = 0; }
    if (!gr) this.ba = null; const ba = this.ba; let baE = 0, baS = 0; if (ba) { ba.t += dt; ba.k = damp(ba.k ?? 1, (1 - Math.min(1, r.load * 2)) * (1 - Math.min(.8, r.brake * 1.5)) * (1 - this.tk) * (1 - Math.min(.75, Math.abs(s.lean) * 1.3)) * (r.bu ? 0 : 1) * (1 - s.sk), 8, dt); baE = smooth(.08, .34, ba.t) * (1 - smooth(ba.T * .5, ba.T, ba.t)) * ba.A * ba.k; baS = Math.sin((ba.t - .1) * 4.4) * Math.exp(-ba.t * 1.3); if (ba.t > ba.T) this.ba = null; }
    this.ilmassa = air; s.im ??= 0; this.spr('im', 0, 6.5, .6, dt); const im = clamp(s.im, -.12, .6);      // alastulon paino: keho painuu iskun mukaan ja nousee takaisin hitaammin kuin jousi
    const landing = air ? smooth(.42, .1, r.landIn ?? 1) : 0; k('grab', g ? 1 : 0, g ? 9 : 11);
    const idle = gr && sp < .6 ? 1 : 0, al = this.al = this.alku ? idle : 0;      // al: alkuruudun rento seisonta, paino oikealla jalalla
    const crT = (air ? lerp(.03 + .22 * smooth(.12, .5, r.airT) + .30 * r.tuck + .16 * clamp(Math.abs(r.spinR) / 7), .06, landing) + s.grab * .45 : rail ? .26 + .12 * side + .3 * r.load : .17 + .06 * s.sw + .24 * Math.min(1, Math.abs(s.lean)) + .025 * noise(this.t * .7, 11) + .42 * r.load + .42 * this.tk + sk * (.15 * (1 - poleT) + .10 * (1 - Math.abs(sway)) - .06) + Math.min(sp * .005, .08) + r.brake * .16 - idle * .14 - al * .06) + clamp(r.comp, -.3, 1) * .62 + im * .85 + baE * .2 * (1 - smooth(.5, 1.3, ba?.t || 0)) + ab * (.16 + .07 * Math.sin(this.t * 4.6)) + tail * .1;
    this.spr('cr', clamp(crT, .02, 1), air ? 11 : 15, .7, dt); s.cr = clamp(s.cr, 0, 1.05);
    this.spr('lean', gr ? (r.switch ? -1 : 1) * clamp(Math.atan(r.latG * .7) * .74, -.6, .6) : 0, 11, .72, dt); this.spr('hipL', s.lean, 7.5, .5, dt); k('brake', gr ? r.brake * r.brakeSide : 0, 14); k('stance', rail ? lerp(.11, .24, side) : air ? .1 : .098 + .03 * s.sw + .03 * Math.abs(s.lean) + .03 * r.brake, 9); seiso(clamp(crT, 0, 1.05), ST); const bal = ST.p / .86;
    const G0 = GRABS[this.lastG], spin = air ? clamp(r.spinR * .115, -.85, .85) : gr ? r.wind * .75 * (r.loading ? 1 : 0) : 0;
    this.spr('twist', sw * .8 + (rail ? -sdw * .8 : spin + s.brake * -.5 - s.lean * .34) + s.bs * .75 + (ba ? ba.sd * baE * (.34 + .3 * baS) : 0) + (idle ? 0 : .10 * noise(this.t * .55, 4) + (gr ? .07 * this.foot : 0)), 8.5, .52, dt); k('look', r.mode === 'lift' ? .55 + .5 * Math.sin(this.t * .5) : sw * 1.25 + (rail ? -sdw * .72 : air ? clamp(r.spinR * .13, -.8, .8) : r.bu ? s.bs * .7 : -r.steer * .5 - (gr && !idle ? .06 * (this.foot || 1) + .10 * noise(this.t * .35, 31) : 0)), 8);
    this.spr('pitch', r.mode === 'lift' ? sit ? -.06 : .1 : air ? lerp(lerp(bal * .85, .2, s.grab), .42, landing) + s.grab * (G0.bend ?? .4) * (1 - .45 * am) : gr ? bal - .1 * s.sw + im * .3 + .2 * this.tk + .05 * noise(this.t * .5, 15) + sk * (-.04 + .2 * (1 - poleT)) - .12 * r.brake + .1 * s.sw + nose * .2 - tail * .42 : bal * .9, 9.5, .55, dt); if (ba) s.pitch += baE * dt * (-.9 + 1.6 * smooth(.9, .2, ba.t)); k('lead', s.lean, 7);
    this.foot = damp(this.foot ?? 1, s.lean > .2 ? -1 : s.lean < -.2 ? 1 : (this.foot ?? 1) < 0 ? -1 : 1, 4, dt);      // toinen suksi aina hieman edellä
    const G = GRABS[this.lastG], gs = this.gside, gm = s.grab;
    this.s.tw ??= 0; this.spr('tw', g && !r.armed ? (G.X ? lerp(smooth(0, .16, r.grabT), 1, smooth(.2, .7, r.grabT)) : smooth(.22, .85, r.grabT)) * (1 - landing) : 0, G.X ? 14 : 9, G.X ? .8 : .62, dt); const tw = clamp(s.tw || 0, 0, 1.1) * gm, tk0 = G.same ? 0 : 1;      // tweak: grabia pohjassa pitämällä sukset viedään sivulle ja ylös
    // Kehon kehikko: origo jalkojen välissä
    const bq = Q().set(r.q.x, r.q.y, r.q.z, r.q.w), o = V(r.pos.x, r.pos.y, r.pos.z), j = this.j, leanQ = aa(Z, -s.lean), br = 1 - .25 * gm;
    const toW = v => v.applyQuaternion(bq).add(o);
    // Jalat joustavat kuoppien yli: lantio kulkee tasaisemmin kuin sukset
    k('air', air ? 1 : 0, air ? 14 : 20); if (this.sy === undefined || Math.abs(this.sy - r.pos.y) > 1.2 || !gr) { this.sy = r.pos.y; this.svy = r.vel.y; } this.svy = damp(this.svy, r.vel.y, 7, dt); this.sy = damp(this.sy + this.svy * dt, r.pos.y, 9, dt); const sus = gr ? clamp(this.sy - r.pos.y, -.24, .1) : 0; k('sus', sus, 30);
    seiso(s.cr, ST); const hip0 = sit ? .5 : ST.h, rise = s.air * Math.max(0, .9 - hip0) * .9, hipH = hip0 + rise + s.sus * .85, back = sit ? .42 : ST.z + (air ? -.04 * landing : 0) + (gr ? r.brake * .05 : 0), breathe = Math.sin(this.t * 1.7) * .006 * idle;
    // Butterissa suksi kallistuu ja taipuu, painopiste valuu taipuneen pään päälle
    const bp = .46 * tail - .4 * nose, bF = nose * .5 + tail * .55, bLift = nose * .131 + tail * .152, bz = -.33 * nose + .4 * tail;
    const pl = V(gm * gs * -.05 - s.side * (rail ? .115 : .06) + sway * .19 + (gr ? .03 * noise(this.t * .6, 7) : 0) + al * .05, hipH + breathe - al * .012 + gm * .05 + bLift * .7, back + bz - .04 * s.bs * s.bs - .05 * s.sw + gm * .05).applyQuaternion(leanQ); const brYaw = s.brake * 1.2;
    const pelQ = aa(Z, al * .09 - s.lean * .55 - gm * gs * G.roll * .4).multiply(aa(Y, brYaw * .5 + s.twist * .28 - al * .14)).multiply(aa(X, -s.pitch * (gr ? .62 : .5)));
    const chQ = aa(Z, al * -.075 - s.hipL * .1 - sway * .06 - gm * gs * G.roll).multiply(aa(Y, brYaw * .3 + s.twist + al * .12 - sway * .22 + gm * gs * (G.two ? 0 : G.behind ? -.6 : G.same ? -.25 : .4))).multiply(aa(X, -s.pitch));
    j.pq.copy(bq).multiply(pelQ); j.cq.copy(bq).multiply(chQ); j.pelvis.copy(pl); const nl = pl.clone().add(V(0, .5, 0).applyQuaternion(Q().copy(pelQ).slerp(chQ, .62))); j.neck.copy(nl);
    const hdQ = aa(Z, al * .05 - s.lean * .1).multiply(aa(Y, brYaw * .25 + s.twist * .9 + s.look + al * (.3 + .1 * noise(this.t * .3, 17)))).multiply(aa(X, -.12 - (air ? .25 + .3 * landing : .1 * s.cr))); j.hq.copy(bq).multiply(hdQ); j.head.copy(nl).add(V(0, .13 + al * .016, -.012).applyQuaternion(Q().copy(chQ).slerp(hdQ, .55)));
    // Jalat ja sukset
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, inside = s.lean * sd > 0 ? Math.abs(s.lean) : 0, isG = (G.same ? sd === gs : sd !== gs) ? 1 : 0;
      const f = V(sd * (s.stance + al * (i ? .0 : .05)), 0, -inside * .16 + (idle ? sd * lerp(.03, .08, al) : gr ? sd * .045 * (1 - s.sw) * this.foot : 0)).applyAxisAngle(Y, brYaw);
      let yaw = brYaw + (i ? -.03 : .17) * al + (gr && sp < 6 && inp && inp.y < -.3 && r.brake < .3 ? 0 : 0), roll = -s.lean * 1.35 + (gr ? r.brake * r.brakeSide * -.0 : 0), pit = 0;
      if (s.air > .01) f.y += rise; if (air) { f.y += gm * (isG ? G.up : G.up2); f.z += gm * (isG ? G.dz : G.dz2); f.x += gm * gs * (isG ? G.dx : G.dx2); if (am > .01) { const w = gm * am * (isG ? 1 : .7) * (G.z > .5 ? .15 : 1); f.y += .17 * w; f.x += gs * .17 * w; f.z -= .05 * w; } yaw += (gs * (isG ? G.yaw : G.yaw2)) * gm + sd * -.03; if (tw > .01 && !G.X) { const w = isG ? 1 : .9; f.x += gs * G.tx * tw * w; f.y += G.ty * tw * w; f.z += G.tz * tw * w; yaw += gs * (G.ta - (isG ? G.yaw : G.yaw2) * (tk0 ? G.tk ?? .8 : 0)) * tw; } f.z += sd * .06 * this.foot * (1 - gm); pit = (isG ? G.pitch : G.pitch2) * gm + G.tp * tw + Math.sin(this.t * 5 + i) * .03 * (1 - landing); roll += -gm * gs * ((isG ? G.tilt : G.tilt2) - .3 * am) + sd * .05; }
      // saksiasento poikittain reilillä: etummaisen suksen kärki nousee, takimmaisen laskee
      if (rail && side > .05) { const ld = sd * s.side > 0; pit += (ld ? .2 : -.17) * side * (r.rail?.kind === 'box' ? .25 : .7); yaw += (ld ? -.05 : .07) * s.side; f.z += (ld ? -.035 : .045) * side; }
      let lift = 0; if (sk > .01) { const w = sway * sd, kick = Math.max(0, -w), pal = kick * Math.max(0, Math.cos(this.ph) * sd) * 2;      // potkaiseva suksi aukeaa sivulle ja taakse, palautuksessa se nousee ilmaan kanta edellä, jolloin kannat eivät osu toisiinsa
        yaw += -sd * (.13 + .33 * kick) * sk; f.x += sd * (.05 + .27 * kick) * sk; f.z += (.17 * kick - .05 * Math.max(0, w)) * sk; lift = pal * .11 * sk; roll += sd * -.3 * kick * (1 - pal * .7) * sk; pit += -.2 * pal * sk; }
      const sq = aa(Y, yaw).multiply(aa(Z, roll)).multiply(aa(X, pit)); if (tw > .01 && G.ts && !G.X) { const u = pl.clone().sub(f).normalize(), up = V(0, 1, 0).applyQuaternion(sq); sq.premultiply(Q().slerp(Q().setFromUnitVectors(up, u), G.ts * tw)); } if (tw > .01 && G.X) {      // ristikkäinen tweak: sukset samassa tasossa kohtisuoraan jalkoihin, kärjet ristissä käden puolelle ylös
        const X = G.X, c = V(gs * X.c[0], X.c[1], X.c[2]).add(pl), u = pl.clone().sub(c).normalize(), m = V(gs * X.m[0], X.m[1], X.m[2]); m.addScaledVector(u, -m.dot(u)).normalize(); const b = V().crossVectors(m, u); if (b.x < 0) b.negate(); const dr = m.clone().multiplyScalar(Math.cos(X.a)).addScaledVector(b, -sd * Math.sin(X.a)), z = dr.clone().negate(), x = V().crossVectors(u, z);
        c.addScaledVector(b, sd * X.b).addScaledVector(u, isG ? X.s : 0); const tq = Q().setFromRotationMatrix(MB.makeBasis(x, u, z)), t1 = Math.min(tw, 1); f.lerp(c, t1); sq.slerp(tq, t1); }
      j.sq[i].copy(bq).multiply(sq); const sw = toW(f.clone());
      if (gr) { // suksi lepää lumella koko pituudeltaan: korkeus ja kallistus luetaan kärjen, keskikohdan ja kannan alta
        const fw = V(0, 0, -.62).applyQuaternion(j.sq[i]), hf = W.surf(sw.x + fw.x, -(sw.z + fw.z), sw.y), hb = W.surf(sw.x - fw.x, -(sw.z - fw.z), sw.y), hm = Math.max(W.surf(sw.x, -sw.z, sw.y), (hf + hb) / 2);
        const y0 = this['fy' + i], y1 = hm - r.pos.y, y = y0 === undefined || Math.abs(y0 - y1) > .5 ? y1 : damp(y0, y1, 22, dt); this['fy' + i] = y; sw.y = r.pos.y + clamp(Math.max(y, y1 - .02), -.35, .35) + .004 + Math.abs(Math.sin(roll)) * .035 + lift;
        const dp = clamp(Math.atan2(hf - hb, 1.24) - Math.asin(clamp(fw.y / .62, -1, 1)), -.3, .3), pk = this['fp' + i] = damp(this['fp' + i] || 0, dp, 14, dt); j.sq[i].multiply(aa(X, pk)); }
      if (rail && r.rail) { const h = this.clear(r, sw, j.sq[i], i ? 2 : 0); this['ry' + i] = Math.max(h, damp(this['ry' + i] || 0, h, 14, dt)); sw.y += this['ry' + i]; } else this['ry' + i] = 0;
      if (ab > .01) { j.sq[i].multiply(aa(X, bp * (1 + .06 * sd * s.bs))); if (gr) sw.y += bLift; }
      j.sp[i].copy(sw); j.an[i].copy(sw).add(V(0, .115, .012).applyQuaternion(j.sq[i]));
    }
    toW(j.pelvis); toW(j.neck); toW(j.head);
    // Grabissa suksi tuodaan käden ulottuville. Vartalo ei veny, vaan polvet nousevat rintaan.
    const gf = (G.same ? gs : -gs) > 0 ? 1 : 0, gripP = (f = gf) => V((f ? 1 : -1) * G.x * .05, .03, G.z).applyQuaternion(j.sq[f]).add(j.sp[f]);
    if (gm > .02) {
      const sh = j.neck.clone().add(SHJ(gs, this.hart).applyQuaternion(j.cq)); for (let n = 0; n < 3; n++) { const d = sh.clone().sub(gripP()), L = d.length(), need = L - (LEN.ua + LEN.fa) * lerp(.93, .8, am); if (need > 0) { d.multiplyScalar(need / L * gm); for (let i = 0; i < 2; i++) { const w = i === gf ? 1 : G.X ? lerp(G.pull, 1, Math.min(1, tw)) : G.pull; j.sp[i].addScaledVector(d, w); j.an[i].addScaledVector(d, w); } }
        for (let i = 0; i < 2; i++) { const hp = j.pelvis.clone().add(mir(R.hip, i ? 1 : -1).sub(R.pelvis).applyQuaternion(j.pq)), e = j.an[i].clone().sub(hp), l = e.length(); if (l < .47) { e.multiplyScalar((.47 - l) / (l || 1) * gm); j.an[i].add(e); j.sp[i].add(e); } } }
    }
    for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, hip = j.pelvis.clone().add(mir(R.hip, sd).sub(R.pelvis).applyQuaternion(j.pq)); const pole = V(sd * (.0 + .2 * side) + s.lean * .22 - gm * gs * (sd === gs ? .06 : .0), .12, -1).applyQuaternion(aa(Y, brYaw * .7)).applyQuaternion(bq); const e = V(); ik(hip, j.an[i], LEN.th, LEN.sh, pole, j.kn[i], e);
      if (gm > .02) for (let n = 0; n < 4; n++) {      // polvi ei painu rintakehän sisään, vaan kääntyy sen viereen
        const ax = j.neck.clone().sub(j.pelvis), t = clamp(j.kn[i].clone().sub(j.pelvis).dot(ax) / ax.lengthSq(), 0, 1); if (t < .22) break; const w = j.kn[i].clone().sub(j.pelvis).addScaledVector(ax, -t), D = .27 * smooth(.15, .45, t); if (w.length() >= D) break;
        w.normalize().addScaledVector(V(sd, 0, -.35).applyQuaternion(j.cq), .8).normalize(); pole.normalize().addScaledVector(w, .7 * gm); ik(hip, j.an[i], LEN.th, LEN.sh, pole, j.kn[i], e); }
      if (e.distanceTo(j.an[i]) > .002) { const dl = e.clone().sub(j.an[i]); if (!gr && !rail || sk > .3) { j.an[i].add(dl); j.sp[i].add(dl); } else j.an[i].copy(e); } }
    // Kädet: jousi antaa painon ja viiveen
    const loose = noise(this.t * .9, 3), spd = Math.min(sp / 16, 1);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1; const et = .5 + .5 * sd * this.foot; let t = V(sd * (.285 + .075 * et + .02 * spd), -.53 + .075 * et + .025 * loose * sd, -.10 - .11 * et - .03 * spd + .05 * noise(this.t * .8, 20 + i));      // rento ja epäsymmetrinen: toinen käsi lähellä kylkeä, toinen hieman irti
      if (idle) t.set(sd * .33, -.51, -.12); if (al) i ? t.set(.36, -.36, -.27) : t.set(-.33, -.53, .02); if (r.mode === 'lift') sit ? t.set(sd * .22, -.44, -.36) : i && r.bar ? t.set(.31, -.2, -.1) : t.set(sd * .27, -.5, -.12);
      if (gr) { const L = Math.min(1, Math.abs(s.hipL) / .7); t.lerp(s.hipL * sd > 0 ? V(sd * .33, -.52, -.08) : V(sd * .42, -.37, -.25), L); t.y += r.comp * .3; if (im > .01) t.lerp(V(sd * .36, -.32, -.37), Math.min(1, im * 3.2)); if (r.load > .01) { const w = r.wind || 0, e = .5 + .5 * sd * this.foot; t.lerp(V(sd * (.29 + .03 * e) - w * .15, -.33 + .05 * e + .05 * w * sd, -.36 - .05 * e + w * sd * .24), smooth(0, .75, r.load)); } if (this.tk > .05) t.lerp(V(sd * .13, -.18, -.44), this.tk); if (sk > .02) t.lerp(V(sd * lerp(.36, .27, poleT), lerp(-.57, -.12, poleT), lerp(.1, -.52, poleT)), sk); if (r.brake > .05) t.lerp(V(sd * .5, -.2, -.22), r.brake * .7); }
      if (air) { const w = clamp(r.spinR / 7, -1, 1); t.set(sd * (.42 + .04 * sd * this.foot), -.25 + .07 * sd * this.foot + .08 * noise(this.t * 1.3, i * 9), -.18 - .12 * sd * this.foot); t.lerp(V(sd * .2 - w * .3, -.2, w * sd > 0 ? .2 : -.36), Math.abs(w) * .8); t.lerp(V(sd * .54, -.08, -.18), landing * .7); if (r.cork) t.lerp(V(sd * .34 - w * .3, w * sd > 0 ? -.05 : -.42, w * sd > 0 ? .12 : -.34), .7); else if (Math.abs(r.flipR) > 1.5) t.lerp(V(sd * .3, -.38, -.34), .6); }
      { const po = air ? smooth(0, .07, r.airT) * Math.exp(-r.airT * 4.2) * (1 - gm) * (1 - landing) : 0; if (po > .01) { t.y += po * .34; t.x += sd * po * .08; t.z -= po * .16; } }
      if (rail) {      // reilillä kädet kertovat tempun: suorassa rentoina lantion korkeudella, poikittain etukäsi alhaalla edessä ja takakäsi irti, pyöriessä kädet kietoutuvat kierron mukaan
        const nz = .022 * noise(this.t * 1.3, i * 5), ld = sd * s.side > 0, sty = this.rTyyli || 0, ren = smooth(.25, .9, this.rT || 0), w = clamp(this.rW / 6, -1, 1);
        t.set(sd * (.37 + .05 * et), -.40 + .09 * et + nz - .05 * ren, -.17 - .09 * et); if (sty === 1) t.lerp(sd === gs ? V(sd * .31, -.5 + nz, .04) : V(sd * .5, -.27 + nz, -.2), ren);      // tyyli 1: toinen käsi rennosti takana
        t.lerp(ld ? V(sd * .33, -.43 + nz - .04 * ren, -.27) : sty === 2 ? V(sd * .36, -.46 + nz, .1) : V(sd * .55, -.25 + nz - .05 * ren, .03), side);
        t.lerp(V(sd * .24 - w * .26, -.3 + nz, w * sd > 0 ? .14 : -.34), Math.min(.85, Math.abs(w))); t.y += clamp(r.comp, -.2, .6) * .22 + .16 * Math.exp(-(this.rT || 0) * 5); if (r.load > .01) t.lerp(V(sd * .32, -.5, .06), smooth(0, .8, r.load) * .8); }
      if (baE > .01) { const e = sd === ba.sd, h = baS * (.5 + .5 * ba.A); t.lerp(ba.v === 2 ? V(sd * (.43 + .08 * h), -.5 + .1 * Math.abs(h), .1 + .2 * h * (e ? 1 : -1)) : e ? V(sd * (.3 - .1 * h), -.42 + .1 * h, -.3 - .14 * h) : V(sd * (.5 + .1 * h), -.44 + .16 * h, .16 + .14 * h), Math.min(.95, baE * 1.25)); }
      if (ab > .02 && gr) t.lerp(V(sd * .55 - s.bs * .16, -.13 + .1 * s.bs * sd + .05 * noise(this.t * 1.5, i * 7), -.12 - .16 * tail + .12 * nose + sd * s.bs * .28), Math.min(1, ab * 1.1));
      if (s.sw > .02 && !air) t.lerp(sd * sw < 0 ? V(sd * .46, -.27 + r.comp * .2, -.02) : V(sd * .3, -.3 + r.comp * .2, -.36), s.sw * (1 - r.brake * .6));
      if (gm > .02 && sd !== gs && !G.two) t.lerp(V(sd * .62, .08 + (G.arm ?? .12) * .7 + (r.cork ? .12 : 0) + .05 * noise(this.t * 1.6, 31), .1), gm);
      const tb = t.applyQuaternion(chQ).add(nl), h = this.hand[i], hv = this.hv[i];
      const st = 135, dm = 12.5; hv.x += ((tb.x - h.x) * st - hv.x * dm) * dt; hv.y += ((tb.y - h.y) * st - hv.y * dm - r.compV * 1.4) * dt; hv.z += ((tb.z - h.z) * st - hv.z * dm) * dt; h.addScaledVector(hv, dt);
      const tw = toW(h.clone());
      if (!(gm > .02 && (sd === gs || G.two))) { const hp = j.pelvis.clone().add(mir(R.hip, sd).sub(R.pelvis).applyQuaternion(j.pq)), u = j.kn[i].clone().sub(hp), q = clamp(tw.clone().sub(hp).dot(u) / u.lengthSq()), c = hp.addScaledVector(u, q), d = tw.clone().sub(c), L = d.length(); if (L < .24) { d.divideScalar(L || 1).addScaledVector(V(sd, 0, 0).applyQuaternion(j.pq), .8).normalize(); tw.addScaledVector(d, .24 - L); } }
      if (gm > .02 && sd === gs) { tw.lerp(gripP(), smooth(0, .8, gm)); r.grip = { p: gripP(), k: smooth(0, .8, gm), sd }; } else if (gm > .02 && G.two) tw.lerp(gripP(1 - gf), smooth(0, .8, gm)); else if (gm <= .02) r.grip = null;
      const sh = j.neck.clone().add(SHJ(sd, this.hart).applyQuaternion(j.cq)); const gk = sd === gs || G.two ? gm : 0, pole = V(sd * lerp(air ? .5 : rail ? .36 : .26, 1.5, gk), lerp(-.6, -.1, gk), lerp(air ? .6 : rail ? .75 : .85, .45, gk)).applyQuaternion(j.cq); ik(sh, tw, LEN.ua, LEN.fa, pole, j.el[i], j.wr[i]);
      j.hd[i].copy(j.wr[i]).sub(j.el[i]).normalize().addScaledVector(V(0, -.3, -.2).applyQuaternion(j.cq), .8).normalize();
      // sauva
      const want = V(sd * .13, -1, gr ? .85 + this.tk * 3 + spd * .6 : .75).normalize(); if (idle) want.set(sd * .12, -1, -.05).normalize(); if (al) i ? want.set(.2, -1, -.12).normalize() : want.set(-.28, -1, .55).normalize(); if (r.mode === 'lift') sit ? want.set(-sd * .5, -.25, -1).normalize() : want.set(sd * .1, -1, .1).normalize(); if (air && !gm) want.set(sd * .5, -.8, .7).normalize(); if (gm > .3) want.set(sd * .6, .1, .9).normalize();
      if (s.sw > .02 && !air) want.lerp(V(sd * .3, -.8, -.5 - spd * .3), s.sw).normalize();     // takaperin sauvat jäävät kärkien puolelle, menosuunnasta taakse
      if (ab > .1 && gr) want.lerp(V(sd * .75, -.5, .55), ab).normalize();
      if (rail) { want.set(sd * .26, -.85, .7).normalize(); want.lerp(sd * s.side > 0 ? V(sd * .2, -.85, -.42) : V(sd * .8, -.62, .25), side).normalize(); } if (baE > .05) want.lerp(V(sd * .32, -.75, .7), Math.min(1, baE)).normalize();
      if (sk > .02) want.lerp(V(sd * .1, -1, lerp(1.5, .3, poleT)), sk).normalize();
      // sauva on heiluri nyrkissä: ote vetää sitä haluttuun suuntaan, kärki jää kiihdytyksissä jälkeen ja painuu alas. Lahje, reisi ja saapas ovat sille kiinteitä.
      const pd = this.pd[i], pv = (this.pav ||= [V(), V()])[i], hv0 = (this.hv0 ||= [V(), V()])[i], n = Math.max(1, Math.ceil(dt * 120)), hh = dt / n, ac = dt > 0 ? hv.clone().sub(hv0).divideScalar(Math.max(dt, 1 / 240)) : V(); hv0.copy(hv); if (ac.length() > 25) ac.setLength(25);
      for (let q = 0; q < n; q++) { const f = want.clone().sub(pd).multiplyScalar(150).addScaledVector(ac, -.85).addScaledVector(pv, -15); f.y -= 3; f.addScaledVector(pd, -f.dot(pd)); pv.addScaledVector(f, hh); pv.addScaledVector(pd, -pv.dot(pd)); pd.addScaledVector(pv, hh).normalize(); }
      const wd = pd.clone().applyQuaternion(bq); j.pp[i].copy(j.wr[i]).addScaledVector(j.hd[i], .08); if (this.osu(i, wd, chQ, bq, sd)) { const b = wd.clone().applyQuaternion(Q().copy(bq).invert()); pv.multiplyScalar(.6); pd.copy(b).normalize(); }
      if (gr) { const tip = j.pp[i].clone().addScaledVector(wd, .97), dy = W.surf(tip.x, -tip.z, tip.y) - tip.y; if (dy > 0) wd.y += dy / .97, wd.normalize(); }
      j.pq2[i].setFromUnitVectors(V(0, -1, 0), wd);
    }
    // Suksen taipuminen: kuorma, kaarre ja isku
    const press = gr ? clamp(Math.abs(s.lean) * .1 + Math.max(0, r.comp) * .3 + r.load * .06, 0, .32) : rail ? .012 : -.045; k('flexF', press, 20); k('flexB', gr ? press + r.load * .12 : press, 20); const fF = s.flexF + nose * bF - tail * .07, fB = s.flexB + tail * bF - nose * .07; j.flex[0] = j.flex[2] = clamp(fF, -.2, .62); j.flex[1] = j.flex[3] = clamp(fB, -.2, .62);
    return this.pack();
  }
  pack() { const j = this.j, o = this.out; let i = 0; const v = a => { o[i++] = a.x; o[i++] = a.y; o[i++] = a.z; }, q = a => { v(a); o[i++] = a.w; }; v(j.pelvis); q(j.pq); v(j.neck); q(j.cq); v(j.head); q(j.hq); for (const n of ['el', 'wr', 'hd', 'kn', 'an']) j[n].forEach(v); for (let k = 0; k < 2; k++) { v(j.sp[k]); q(j.sq[k]); } for (let k = 0; k < 2; k++) { v(j.pp[k]); q(j.pq2[k]); } for (const f of j.flex) o[i++] = f; return o; }
  // --- Räsynukke ---
  startRag(r) {
    const j = this.j, sh = s => j.neck.clone().add(SHJ(s).applyQuaternion(j.cq)), hp = s => j.pelvis.clone().add(mir(R.hip, s).sub(R.pelvis).applyQuaternion(j.pq));
    const p = [j.pelvis, j.neck, j.head, sh(-1), sh(1), j.el[0], j.el[1], j.wr[0], j.wr[1], hp(-1), hp(1), j.kn[0], j.kn[1], j.an[0], j.an[1]].map(a => a.clone());
    const v = V(r.vel.x, r.vel.y, r.vel.z), w = V().crossVectors(Y, v).normalize().multiplyScalar(-(1.5 + Math.random() * 3.5) * Math.sign(1)).add(V((Math.random() - .5) * 3, (Math.random() - .5) * 5, (Math.random() - .5) * 3)); w.negate();
    const vel = p.map(a => v.clone().multiplyScalar(.82).add(V().crossVectors(w, a.clone().sub(j.pelvis))).add(V(0, .6, 0)));
    const E = [[0, 1], [1, 2], [1, 3], [1, 4], [3, 4], [2, 3], [2, 4], [0, 9], [0, 10], [9, 10], [3, 9], [4, 10], [3, 10], [4, 9], [1, 9], [1, 10], [3, 5], [4, 6], [5, 7], [6, 8], [9, 11], [10, 12], [11, 13], [12, 14]].map(([a, b]) => [a, b, 0]);
    const rest = [R.pelvis, R.neck, R.head, mir(R.sh, -1), R.sh, mir(R.el, -1), R.el, mir(R.wr, -1), R.wr, mir(R.hip, -1), R.hip, mir(R.kn, -1), R.kn, mir(R.an, -1), R.an]; E.forEach(e => { e[2] = rest[e[0]].distanceTo(rest[e[1]]); });
    const rad = [.14, .1, .12, .09, .09, .07, .07, .05, .05, .11, .11, .09, .09, .08, .08];
    const loose = [0, 1].map(i => ({ p: j.sp[i].clone(), v: v.clone().multiplyScalar(.75).add(V((i ? 1 : -1) * (1 + Math.random() * 2), 2 + Math.random() * 2.5, 0)), q: j.sq[i].clone(), w: V((Math.random() - .5) * 9, (Math.random() - .5) * 8, (Math.random() - .5) * 7) }));
    this.rag = { p, v: vel, E, rad, loose, off: v.length() > 8 };
  }
  gy(x, d) { return this.flat != null ? this.flat : this.ala && W.RAILO && d > W.RAILO.d0 && d < W.RAILO.d1 ? W.pohja(x, d) : W.height(x, d); }
  gn(x, d, o) { if (this.flat == null) return W.normal(x, d, o); o.x = o.z = 0; o.y = 1; return o; }
  // valmis ruutu takaisin nivelpisteiksi, jotta räsynukke voi lähteä mistä asennosta tahansa
  load(F) { const j = this.j; let i = 0; const v = a => { a.set(F[i++], F[i++], F[i++]); }, q = a => { a.set(F[i++], F[i++], F[i++], F[i++]).normalize(); }; v(j.pelvis); q(j.pq); v(j.neck); q(j.cq); v(j.head); q(j.hq); for (const n of ['el', 'wr', 'hd', 'kn', 'an']) j[n].forEach(v); for (let k = 0; k < 2; k++) { v(j.sp[k]); q(j.sq[k]); } for (let k = 0; k < 2; k++) { v(j.pp[k]); q(j.pq2[k]); } return this; }
  ragStep(dt) {
    if (!(dt > 0)) return;                       // tauolla aika ei kulje: nollalla jako rikkoi ennen koko pelin
    const g = this.rag, n = 4, h = Math.min(dt, 1 / 30) / n;
    const gn = {}; for (let s = 0; s < n; s++) {
      const old = g.p.map(a => a.clone()); g.p.forEach((a, i) => { g.v[i].y -= 9.81 * h; a.addScaledVector(g.v[i], h); });
      for (let it = 0; it < 6; it++) { for (const [a, b, l] of g.E) { const d = g.p[b].clone().sub(g.p[a]), L = d.length() || 1e-4; d.multiplyScalar((L - l) / L * .5); g.p[a].add(d); g.p[b].sub(d); }
        for (const [a, b, l] of [[9, 13, .38], [10, 14, .38], [3, 7, .26], [4, 8, .26], [2, 0, .5], [11, 12, .16], [13, 14, .18], [1, 11, .5], [1, 12, .5]]) { const d = g.p[b].clone().sub(g.p[a]), L = d.length() || 1e-4; if (L < l) { d.multiplyScalar((L - l) / L * .5); g.p[a].add(d); g.p[b].sub(d); } } }
      g.p.forEach((a, i) => { const y = this.gy(a.x, -a.z) + g.rad[i] * .8; const nv = a.clone().sub(old[i]).divideScalar(h); if (a.y < y) { a.y = y; this.gn(a.x, -a.z, gn); const vn = nv.x * gn.x + nv.y * gn.y + nv.z * gn.z; if (vn < 0) { nv.x -= gn.x * vn * 1.15; nv.y -= gn.y * vn * 1.15; nv.z -= gn.z * vn * 1.15; } nv.multiplyScalar(Math.max(0, 1 - 1.5 * h - 2.2 * h / Math.max(nv.length(), .1))); } if (this.room) this.room(a, g.rad[i], nv); g.v[i].copy(nv).multiplyScalar(1 - .35 * h); const l = nv.length(); if (l > 40) g.v[i].multiplyScalar(40 / l); });
    }
    const p = g.p, j = this.j, basis = (x, up) => { const X2 = x.normalize(), Z2 = V().crossVectors(X2, up).normalize(), Y2 = V().crossVectors(Z2, X2); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X2, Y2, Z2)); };
    const up = p[1].clone().sub(p[0]); j.pelvis.copy(p[0]); j.neck.copy(p[1]); j.head.copy(p[2]); j.pq.copy(basis(p[10].clone().sub(p[9]), up)); j.cq.copy(basis(p[4].clone().sub(p[3]), up)); j.hq.copy(basis(p[4].clone().sub(p[3]), p[2].clone().sub(p[1])));
    for (let i = 0; i < 2; i++) { j.el[i].copy(p[5 + i]); j.wr[i].copy(p[7 + i]); j.hd[i].copy(p[7 + i]).sub(p[5 + i]).normalize(); j.kn[i].copy(p[11 + i]); j.an[i].copy(p[13 + i]); j.pp[i].copy(j.wr[i]).addScaledVector(j.hd[i], .08);
      const pd = j.hd[i].clone().multiplyScalar(-.4).add(V(i ? .5 : -.5, -.5, .4)); const tip = j.pp[i].clone().addScaledVector(pd.normalize(), .95), gy = this.gy(tip.x, -tip.z) + .03; if (tip.y < gy) { pd.y += (gy - tip.y); pd.normalize(); } j.pq2[i].slerp(Q().setFromUnitVectors(V(0, -1, 0), pd), .2);
      const sk = g.loose[i]; if (g.off) { sk.v.y -= 9.81 * dt; sk.p.addScaledVector(sk.v, dt); const gy2 = this.gy(sk.p.x, -sk.p.z) + .03; if (sk.p.y < gy2) { sk.p.y = gy2; this.gn(sk.p.x, -sk.p.z, gn); const nn = V(gn.x, gn.y, gn.z), vn = sk.v.dot(nn); if (vn < 0) sk.v.addScaledVector(nn, -vn * 1.25); sk.v.multiplyScalar(Math.max(0, 1 - 1.6 * dt)); sk.w.multiplyScalar(1 - 5 * dt); const u = Y.clone().applyQuaternion(sk.q); if (u.dot(nn) < 0) nn.negate(); sk.q.premultiply(Q().slerp(Q().setFromUnitVectors(u, nn), 1 - Math.exp(-8 * dt))); } const wl = sk.w.length(); if (wl > .01) sk.q.premultiply(aa(sk.w.clone().normalize(), wl * dt)); j.sp[i].copy(sk.p); j.sq[i].copy(sk.q).normalize(); }
      else { const shin = j.kn[i].clone().sub(j.an[i]).normalize(); j.sq[i].copy(basis(p[10].clone().sub(p[9]), shin)); j.sp[i].copy(j.an[i]).addScaledVector(shin, -.115); } }
    j.flex.fill(0); this.center = p[0];
  }
}
// Siirtää ruudun luihin ja välineisiin
const qa = Q(), qb = Q(), qc = Q(), v1 = V(), v2 = V(), one = V(1, 1, 1);
const fist = (u, z) => Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, V().crossVectors(z, u), z));
// sukset selässä kävellessä: rinnakkain kantolevyä vasten, remmit ympäri
const BA = [-1, 1].map(() => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), SKI.tilt).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -SKI.nk)));     // kannat hieman irti jaloista
export function skisOnBack(F, gear, body) { const c = Q().set(F[10], F[11], F[12], F[13]).normalize(), z = strap(body, true); for (let s = 0; s < 2; s++) { const x = (s ? 1 : -1) * SKI.x; gear.skis[s].position.set(x * Math.cos(SKI.tilt) + .1 * Math.sin(SKI.tilt), SKI.y + x * Math.sin(SKI.tilt) - .1 * Math.cos(SKI.tilt), z + .004).applyQuaternion(c).add(V(F[7], F[8], F[9])); gear.skis[s].quaternion.copy(c).multiply(BA[s]); } for (const p of gear.poles) p.visible = false; }
export function applyFrame(o, body, gear) {
  let i = 0; const v = () => V(o[i++], o[i++], o[i++]), q = () => Q().set(o[i++], o[i++], o[i++], o[i++]).normalize();
  const P = v(), pq = q(), N = v(), cq = q(), H = v(), hq = q(), pr = () => [v(), v()], el = pr(), wr = pr(), hd = pr(), kn = pr(), an = pr(); const B = body.bones;
  const set = (k, p, r) => { B[k].matrixWorld.compose(p, r, one); }; set(0, P, pq); set(1, N, cq); set(2, H, hq);
  const limb = (k, a, dir, par, rd) => { v1.copy(rd).applyQuaternion(par); const r = Q().setFromUnitVectors(v1, dir).multiply(par); set(k, a, r); return r; };
  const grip = [], sp = [], sq = []; for (let s = 0; s < 2; s++) { sp.push(v()); sq.push(q()); }
  for (let s = 0; s < 2; s++) { const sd = s ? 1 : -1;
    const sh = SHJ(sd, body.hart).applyQuaternion(cq).add(N), hp = mir(R.hip, sd).sub(R.pelvis).applyQuaternion(pq).add(P);
    const ad = mir(R.el, sd).sub(mir(R.sh, sd)).normalize(), a = limb(3 + s, sh, el[s].clone().sub(sh).normalize(), cq, ad), f = limb(5 + s, el[s], wr[s].clone().sub(el[s]).normalize(), a, ad); 
    { const k = i + s * 7 + 3, pd = V(0, -1, 0).applyQuaternion(Q().set(o[k], o[k + 1], o[k + 2], o[k + 3]).normalize()), u = hd[s].clone().normalize(); u.addScaledVector(pd, -u.dot(pd)); if (u.lengthSq() < .02) u.copy(X).addScaledVector(pd, -pd.x);   // nyrkki kääntyy sauvan suuntaan
      const hq2 = fist(u.normalize(), pd).multiply(fist(V(.7071 * sd, -.7071, 0), Z).invert()); set(7 + s, wr[s], hq2); grip.push(V(.0622 * sd - .0156 * sd, -.0622 - .0156, 0).applyQuaternion(hq2).add(wr[s])); }
    const t = limb(9 + s, hp, kn[s].clone().sub(hp).normalize(), pq, mir(R.kn, sd).sub(mir(R.hip, sd)).normalize()); limb(11 + s, kn[s], an[s].clone().sub(kn[s]).normalize(), t, mir(R.an, sd).sub(mir(R.kn, sd)).normalize());
    set(13 + s, an[s], gear.loose ? t : sq[s]); gear.skis[s].position.copy(sp[s]); gear.skis[s].quaternion.copy(sq[s]); }
  for (let s = 0; s < 2; s++) { v(); gear.poles[s].position.copy(grip[s]); gear.poles[s].quaternion.copy(q()); }
  strap(body, false); if (body.chain) { body.chain.matrix.copy(B[1].matrixWorld); body.chain.matrixWorldNeedsUpdate = true; } if (body.hat) { body.hat.matrix.copy(B[2].matrixWorld); body.hat.matrixWorldNeedsUpdate = true; }
  taivuta(body); body.lastF = o; body.av?.pose(o, body.grip, body); gear.flex[0].value.set(o[i], o[i + 1]); gear.flex[1].value.set(o[i + 2], o[i + 3]);
  return P;
}
export { boneOrg, NB };
