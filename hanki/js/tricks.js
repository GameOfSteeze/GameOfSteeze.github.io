// Temppujen nimet, pisteet, linjan kerroin ja haasteet.
import { clamp, lerp } from './util.js';
import { GRABS } from "./grabs.js";
const MULT = ['', '', 'Double ', 'Triple ', 'Quad ', 'Quint ', 'Sext '];
const spinName = (rot, fl, back) => { const m = MULT[Math.min(fl, 4)]; if (!fl) return rot >= 180 ? String(rot) : ''; if (rot < 180) return m + (back ? 'Backflip' : 'Frontflip'); return m + (back ? 'Cork ' : rot >= 540 ? 'Misty ' : 'Bio ') + rot; };
const grabOf = g => { const l = Object.entries(g || {}).filter(([, t]) => t > .12).sort((a, b) => b[1] - a[1]); return { name: l.length ? GRABS[l[0][0]].name : '', n: l.length, hold: l.reduce((s, q) => s + q[1], 0) }; };
const spinPts = (rot, fl) => { let p = rot ? 260 * Math.pow(rot / 180, 1.5) : 0; p += fl * 900 * Math.pow(Math.max(fl, 1), .35); return p; };
// Hyppy: fysiikka antaa valmiiksi pyöristetyn kierron (rot) ja volttien määrän (fl)
export function readAir(e) {
  const { rot, fl } = e, back = e.flip > 0, name = spinName(rot, fl, back), g = grabOf(e.grabs), grab = g.name, full = name || grab || e.butter ? [e.sw ? 'Switch' : '', e.butter ? e.butter + ' Butter' : '', name, grab].filter(Boolean).join(' ') : '';
  let p = spinPts(rot, fl); p += grab ? 180 : 0; p *= 1 + Math.min(.4, g.hold * .3); if (e.sw) p *= 1.15; if (e.butter) p = p * 1.25 + 180; p += Math.min(600, e.dist * 12) * (full ? 1 : .5);
  return { full, rot, fl, back, grab, butter: e.butter, pts: Math.round(p / 10) * 10, key: [e.sw ? 's' : '', e.butter || '', name, grab, e.spin > 0 ? 'L' : 'R'].join('|'), grabs: g.n };
}
// Butter lumella: pelkkä pito tai kierto
export function readButter(e) { if (e.rot < 180 && e.time < .6) return null; const full = [e.sw ? 'Switch' : '', e.butter, 'Butter', e.rot || ''].filter(Boolean).join(' '); return { full, rot: e.rot, pts: Math.round((60 + Math.min(e.time, 4) * 90 + spinPts(e.rot, 0) * .55) / 10) * 10, key: 'b' + full }; }
// Reili luetaan kokonaisuutena: tulo, vaihdot, kierrokset ja lähtö. Nimi annetaan vasta, kun laskija on taas lumella.
export class RailRun {
  constructor() { this.c = null; }
  drop() { this.c = null; }
  on(e) { // palauttaa edellisen reilin, jos siltä hypättiin suoraan toiselle
    let prev = null; if (this.c && !e.up) prev = this.close('Transfer', 250);
    if (!this.c) { const g = grabOf(e.grabs), sp = e.fl ? spinName(e.on, e.fl, e.back) : e.on >= 180 ? String(e.on) : ''; this.c = { name: e.name, sw: e.sw && !e.hop, on: sp ? [sp, g.name, 'on'].filter(Boolean).join(' ') : '', pts: e.on >= 180 ? spinPts(e.on, e.fl) * .8 : 0, ups: [], turns: 0, dist: 0, side: e.side, box: e.box, full: false, kick: 0 }; }
    else if (e.on >= 180) { this.c.ups.push(e.on >= 360 ? `${e.on} switch-up` : 'Switch-up'); this.c.pts += 200 + e.on * 1.6; } else { this.c.pts += 60; }
    return prev;
  }
  off(e) { const c = this.c; if (!c) return; c.dist += e.dist; c.side ||= e.side; c.full ||= e.full; c.kick = e.kick; const t = Math.abs(e.turn); if (t >= 180) { if (c.box) c.turns += t; else c.ups.push('Swap'); c.pts += t * 1.5; } }
  land(e) { if (!this.c) return null; const g = grabOf(e.grabs), sp = spinName(e.rot, e.fl, e.flip > 0); return this.close(sp ? [sp, g.name, 'out'].filter(Boolean).join(' ') : [g.name, e.swOut && !e.small ? 'Switch out' : ''].filter(Boolean).join(' '), (sp ? spinPts(e.rot, e.fl) * .8 : 0) + (g.name ? 180 : 0)); }
  close(out, extra) {
    const c = this.c; this.c = null; const ups = []; for (const u of c.ups) { const l = ups[ups.length - 1]; if (l && l[0] === u) l[1]++; else ups.push([u, 1]); }
    const mid = [c.on, c.box && c.turns >= 180 ? `Box ${c.turns}` : '', ...ups.map(([u, n]) => n > 1 ? `${n} × ${u}` : u)].filter(Boolean); if (!mid.length) mid.push(c.side ? 'Slide' : '50-50'); if (out) mid.push(out);
    const full = (c.sw ? 'Switch ' : '') + mid.join(' + '), pts = Math.round((c.dist * 38 * (c.side ? 1.35 : 1) + c.pts + extra + (c.full ? 150 : 0)) / 10) * 10; return { full, pts, key: 'r' + full, dist: c.dist, name: c.name, fullRail: c.full, side: c.side };
  }
}
export class Line {
  constructor() { this.best = 0; this.total = 0; this.reset(); }
  reset() { this.pts = 0; this.n = 0; this.t = 0; this.items = []; this.hist = []; }
  add(name, pts, key, q = 1) { const rep = this.hist.filter(k => k === key).length; this.hist.push(key); if (this.hist.length > 8) this.hist.shift(); const v = Math.round((this.boost || 1) * pts * Math.max(.35, Math.pow(.7, rep)) * lerp(.55, 1.12, q) / 10) * 10; if (!rep) this.n++; this.pts += v; this.items.push(name); this.t = 8; return v; }
  get mult() { return 1 + Math.max(0, this.n - 1) * .25; }
  get value() { return Math.round(this.pts * this.mult / 10) * 10; }
  tick(dt, busy) { if (!this.pts) return 0; if (!busy) this.t -= dt; if (this.t > 0) return 0; return this.bank(); }
  bank() { const v = this.value; this.total += v; this.best = Math.max(this.best, v); const it = this.items; this.reset(); this.lastItems = it; return v; }
}
export const GOALS = [
  { id: 'g1', fi: 'Laskeudu 360 puhtaasti', en: 'Land a clean 360', f: a => a.kind === 'air' && a.rot >= 360 && a.q > .7 },
  { id: 'g2', fi: 'Backflip mistä tahansa hyppyristä', en: 'Backflip off any jump', f: a => a.kind === 'air' && a.fl >= 1 && a.back },
  { id: 'g3', fi: 'Slaidaa Pitkä teräs päästä päähän', en: 'Slide the full Long steel', f: a => a.kind === 'rail' && a.name === 'Pitkä teräs' && a.fullRail },
  { id: 'g4', fi: 'Pidä Mute kiinni sekunti', en: 'Hold a Mute for one second', f: a => a.kind === 'air' && (a.grabs0.mute || 0) > .8 },
  { id: 'g5', fi: 'Laskeudu Cork 720', en: 'Land a Cork 720', f: a => a.kind === 'air' && a.fl >= 1 && a.back && a.rot >= 720 },
  { id: 'g9', fi: 'Laskeudu tuplacork', en: 'Land a double cork', f: a => a.kind === 'air' && a.fl >= 2 && a.rot >= 360 },
  { id: 'g10', fi: 'Cork tykkireililtä', en: 'Cork off a cannon rail', f: a => a.kind === 'air' && a.fl >= 1 && a.rot >= 180 && a.kick },
  { id: 'g11', fi: 'Slaidaa Taivaskisko loppuun', en: 'Ride the Sky rail to the end', f: a => a.kind === 'rail' && a.name === 'Taivaskisko' && a.fullRail },
  { id: 'g6', fi: 'Tuplavoltti Loojis XL:stä', en: 'Double flip off Loojis XL', f: a => a.kind === 'air' && a.fl >= 2 && a.spot === 'Loojis XL' },
  { id: 'g12', fi: 'Laskeudu joka mapin isoin hyppyri', en: 'Land the biggest jump on every map', f: a => a.kind === 'xl' && a.n >= 7 },
  { id: 'g13', fi: 'Tee Nose tai Tail Butter 360', en: 'Do a Nose or Tail Butter 360', f: a => (a.kind === 'butter' || a.butter) && a.rot >= 360 },
  { id: 'g7', fi: 'Kolme reiliä samaan linjaan', en: 'Three rails in one line', f: a => a.kind === 'rail' && a.rails >= 3 },
  { id: 'g14', fi: 'Syö kolme eri annosta ravintoloissa', en: 'Eat three different dishes at the restaurants', f: a => a.kind === 'ate' && a.n >= 3 },
  { id: 'g15', fi: 'Pakene ski patrollia hissin huipulle asti: saat helikopterin', en: 'Escape ski patrol to the top of the lift: get the helicopter', f: a => a.kind === 'escape' },
  { id: 'g16', fi: 'Hyppää helikopterista ja laskeudu temppu', en: 'Jump out of the helicopter and land a trick', f: a => a.kind === 'air' && a.heli },
  { id: 'g17', fi: 'Voita El Silbón: saat helikopterin', en: 'Defeat El Silbón: get the helicopter', f: a => a.kind === 'silbon' },
  { id: 'g18', fi: 'Voita El Silbón tasolla 5: saat lentokoneen', en: 'Defeat El Silbón on level 5: get the plane', f: a => a.kind === 'silbon' && a.lvl >= 5 },
  { id: 'g19', fi: 'Räjäytä torni lentokoneella', en: 'Blow up a tower with the plane', f: a => a.kind === 'raze' && a.tall && a.plane },
  { id: 'g8', fi: '20 000 pisteen linja', en: 'A 20,000 point line', f: a => a.kind === 'bank' && a.v >= 20000 },
];
