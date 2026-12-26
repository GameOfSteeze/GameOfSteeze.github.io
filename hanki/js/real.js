// Oikeat äänitykset (snd/aanet.bin) laskettujen äänien päälle. Jos äänite ei ole vielä ladattu, soi laskettu ääni (audio.js).
import { clamp } from './util.js';
import { Sound } from './audio.js';
const R = Math.random;
// taustasilmukat: ämpärin nimi, voimakkuus ja suodattimen yläraja
const LOOPS = { fire: ['Lfire', .95, 9000], talk: ['Ltalk', 2.2, 9000], sea: ['Lsea', 1.8, 9000], wood: ['Lforest', 1.6, 9000], city: ['Lcity', 1.8, 6000], lift: ['Llift', 1.2, 3500], flm: ['Lflame', 1.6, 9000], viila: ['Lfile', 2, 12000] };
const FIRST = ['stepSnow', 'landSnow', 'click', 'coins', 'latch', 'pistol', 'boom', 'hurtM', 'hurtF', 'Lsnow', 'Lcarve', 'Lrail'];
export class RealSound extends Sound {
  constructor() { super(); this.B = {}; this.last = {}; this.at = {}; this.live = 0; }
  start() { const had = this.c; super.start(); if (!had && this.c) this.load(); }
  // yksi tiedosto: 4 tavua pituutta, luettelo ja perään äänet
  async load() { try { const q = await fetch('snd/aanet.bin'); if (!q.ok) return; const a = await q.arrayBuffer(), n = new DataView(a).getUint32(0, true), I = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n))), names = [...FIRST, ...Object.keys(I).filter(k => !FIRST.includes(k))], jobs = names.flatMap(k => I[k].map(e => [k, e]));
      const work = async () => { for (let j; (j = jobs.shift());) { const [k, [o, l, s, e]] = j; try { const b = await this.c.decodeAudioData(a.slice(4 + n + o, 4 + n + o + l)); (this.B[k] ||= []).push(s === undefined ? { b, on: onset(b) } : { b, s, e }); if (k === 'Lsnow' || k === 'Lcarve' || k === 'Lrail') this.swap(k); } catch { /* laskettu ääni jää käyttöön */ } } }; await Promise.all([work(), work(), work()]); this.loaded = true; } catch { /* verkko poikki: lasketut äänet riittävät */ } }
  // palauttaa true, jos äänite soi (tai ääniä ei ole vielä avattu)
  sfx(k, v = 1, rate = 1, delay = 0, gap = 25) { const c = this.c; if (!c) return true; const L = this.B[k]; if (!L?.length) return false; if (!(v > .004) || !isFinite(rate)) return true; const n = performance.now() + delay * 1000; if (Math.abs(n - (this.at[k] ?? -1e9)) < gap || this.live > 44) return true; this.at[k] = n;
    let i = R() * L.length | 0; if (L.length > 1 && i === this.last[k]) i = (i + 1) % L.length; this.last[k] = i; const s = c.createBufferSource(), g = c.createGain(); s.buffer = L[i].b; s.playbackRate.value = rate * (.95 + R() * .1); g.gain.value = Math.min(1.6, v); s.connect(g); g.connect(this.fx || this.out); this.live++; s.onended = () => { this.live--; g.disconnect(); }; s.start(c.currentTime + delay, L[i].on); return true; }
  // jatkuva ääni äänitteestä
  ring(k, type, f) { const c = this.c, L = this.B[k]?.[0]; if (!L) return null; const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = L.b; s.loop = true; s.loopStart = L.s; s.loopEnd = L.e; fl.type = type; fl.frequency.value = f; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(this.out); s.start(0, L.s + R() * (L.e - L.s) * .9); return { s, fl, g }; }
  // sukset lumella ja teräksellä: suodatettu kohina vaihtuu äänitteeseen
  swap(k) { const n = { Lsnow: 'snow', Lcarve: 'carve', Lrail: 'steel' }[k], o = this.ring(k, 'lowpass', 2000); if (!o || !this[n]) return; const t = this.c.currentTime; this[n].g.gain.setTargetAtTime(0, t, .1); Object.assign(o, { Lsnow: { v: .13, k: 4 }, Lcarve: { v: .12, k: 3 }, Lrail: { v: .06, k: 3 } }[k]); const d = o.s.buffer.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i += 5) e += d[i] * d[i]; o.v /= Math.sqrt(e / (d.length / 5)) || 1; this[n] = o; if (n === 'steel') { this.steel2.v = .12; } }
  set(o, g, f) { super.set(o, g * (o.v ?? 1), f && Math.min(16000, f * (o.k || 1))); }
  frame(r, vol) { super.frame(r, vol); if (!this.c) return; const t = this.c.currentTime, s = clamp(r.speed / 30); for (const [o, a, b] of [[this.snow, .7, .75], [this.carve, .75, .55], [this.steel, .8, .6]]) o?.s?.playbackRate.setTargetAtTime(a + b * s, t, .15); }
  layer(k, v, f, type, bed) { const M = LOOPS[k]; if (k === 'flh' && this.B.Lflame) v = 0; if (!M || !this.B[M[0]]) return super.layer(k, v, f, type, bed); if (!this.c) return; if (this.L4?.[k]) super.layer(k, 0, f, type, bed); const L = this.L5 ||= {}; if (!L[k]) { if (!v) return; L[k] = this.ring(M[0], 'lowpass', M[2]); } L[k].g.gain.setTargetAtTime(v * M[1], this.c.currentTime, .25); if (k === 'viila') L[k].s.playbackRate.setTargetAtTime(.8 + f / 6000, this.c.currentTime, .1); }
  quiet() { super.quiet(); for (const k in this.L5) this.layer(k, 0, 1200); }

  shot(s) { const n = performance.now(); if (n - (this.sT || 0) < 28) return; const [f0, , len, g] = s, big = len > .4; let ok;
    if (big && s[4] < 2000) ok = this.sfx('rocket', 1.1 * g, .85) && this.sfx('cannon', .6 * g, .7); // sinko
    else if (big) ok = this.sfx('cannon', g, 1.05) && this.sfx('shotgun', .8 * g, .72); // tarkkuuskivääri
    else if (f0 === 105) ok = this.sfx('cannon', .9 * g, .62) && this.sfx('hitSnow', 1.1 * g, .6, .02) && this.sfx('whoosh', .7 * g, .7, .04); // lumitykki
    else if (f0 === 150 && len < .3) ok = this.sfx('cannon', .55 * g, 1.7) && this.sfx('latch', .6 * g, .8, .16) && this.sfx('whoosh', .5 * g, 1.2, .02); // kranaatinheitin
    else if (f0 === 250) ok = this.sfx('rifle', 1.5 * g, .72) && this.sfx('cannon', .4 * g, 1.4) && this.sfx('lever', .5 * g, 1.1, .42); // vanha kivääri
    else if (f0 < 200) ok = this.sfx('shotgun', 1.05 * g, .95) && this.sfx('bang', .5 * g, .7); // haulikko
    else if (f0 > 400) ok = this.sfx('pistol', 3.2 * g, 1) && this.sfx('bang', 1.24 * g, 1.2); // pistooli
    else if (f0 === 240) ok = this.sfx('rifle', 1.25 * g, 1.2); // minigun
    else ok = this.sfx('rifle', 1.4 * g, .95) && this.sfx('pistol', .5 * g, .8); // rynkky
    if (!ok) return super.shot(s); this.sT = n; }
  zap(v) { this.sfx('thunder', .55 * v, 2.1 + R() * .3, 0, 60); super.zap(v); }
  shells() { for (let i = 0; i < 2; i++) this.sfx(this.inside ? 'shell' : 'shellSnow', .16, 1, .33 + i * .13 + R() * .06) || super.shells(); }
  hands() { this.sfx('lever', .42, 1.25) || super.hands(); }
  boom(v = 1) { if (!this.sfx('boom', v, .72 + R() * .25, 0, 45)) return super.boom(v); this.hit(70, 24, .8, .4 * v, .35, 240); if (v > .5) this.sfx('debris', .3 * v, .8, .35 + R() * .2, 200); }
  thud() { this.sfx('hitBody', .5, .85) || super.thud(); }
  bell(v = 1) { this.sfx('bell', .1 * v, 1.5 + R() * .5) || super.bell(v); }
  step(run) { this.sfx((run ? 'run' : 'step') + (this.inside ? 'Wood' : 'Snow'), this.inside ? .3 : .55) || super.step(run); }
  push() { this.sfx('runSnow', .6, .75) || super.push(); }
  grab() { this.sfx('cloth', .24, 1.1) || super.grab(); }
  whoosh(v = 1) { this.sfx('whoosh', .24 * v, .8) || super.whoosh(v); }
  impact(kind, l = 10) { const v = clamp(1.1 - l / 90, .08, 1), d = l / 340, k = { snow: ['hitSnow', .4], metal: ['hitMetal', .45], tree: ['hitWood', .6], flesh: ['hitBody', .36], glass: ['pane', .5] }[kind] || ['hitMetalB', .3]; if (!this.sfx(k[0], k[1] * v, 1, kind === 'flesh' ? 0 : d, 45)) return super.impact(kind, l); if (kind === 'snow') this.sfx('stepSnow', .35 * v, 1.4, d, 45); }
  shout(kind, v = 1, fem = false, delay = 0) { const k = { hurt: 'hurt', oof: 'hurt', die: 'die', scream: 'scream' }[kind]; if (!k || !this.sfx((k === 'die' && R() < .22 ? 'scream' : k) + (fem ? 'F' : 'M'), Math.min(1.5, v * (k === 'die' ? 2.4 : 1.5)), 1, delay, 90)) super.shout(kind, v, fem, delay); }
  cheer(v) { if (!this.sfx('applause', .75 * v, .97)) return super.cheer(v); this.sfx('applause', .4 * v, 1.12, .25, 0); }
  chirp(f) { this.sfx('birds', .35, 1, 0, 6000) || super.chirp(f); }
  jet(v) { super.jet(v * (this.B.Ljet ? .55 : 1)); if (this.B.Ljet) this.loud('jet', 'Ljet', v * 1.3, .8 + v * .7); }
  loud(k, n, v, rate) { const L = this.L6 ||= {}; if (!L[k]) { if (!v) return; L[k] = this.ring(n, 'lowpass', 9000); } const t = this.c.currentTime; L[k].g.gain.setTargetAtTime(v, t, .25); L[k].s.playbackRate.setTargetAtTime(rate, t, .3); }
  roar(v = 1, k = 1) { if (!this.sfx('roar', .5 * v, .45 + .45 * k)) return super.roar(v, k); this.sfx(k < .9 ? 'strain' : 'growl', .36 * v, .6 + .35 * k, .05); this.sfx('roar', .25 * v, .38 + .4 * k, .22, 0); }
  // pomoon sattuu: vain silloin tällöin, ettei sarjatuli muutu kuoroksi
  ouch(v = 1, k = 1) { this.sfx('bossHurt', .6 * v, k, 0, 1500); }
  dread(v) { if (!this.B.Ldrone) return super.dread(v); if (this.dr) super.dread(0); this.loud('dread', 'Ldrone', v * .95, .9); }
  whisper(txt) { this.sfx('whisper', .9, .9, 0, 2500) || super.whisper(txt); }
  land(v) { const g = clamp(v / 10); if (!this.sfx('landSnow', .35 + .55 * g, 1.05 - .2 * g)) return super.land(v); if (v > 4) this.sfx('fall', .7 * g, 1); }
  pop() { this.sfx('runSnow', .55, 1.25) ? this.sfx('whooshS', .3, .9) : super.pop(); }
  // kolahdus: k valitsee, mistä kolahdus tulee
  clank(k = 'clank', v = .4, rate = 1) { this.sfx(k, v, rate) || super.clank(); }
  crash() { if (!this.sfx('fall', .95, .9)) return super.crash(); this.sfx('landSnow', .8, .8, .03); this.sfx('clatter', .5, 1, .09); this.sfx('landSnow', .55, .95, .34, 0); }
  tick() { this.sfx('click', .3) || super.tick(); }
  bank(k = 'coins', v = .45) { this.sfx(k, v) || super.bank(); }
}
// äänitteen todellinen alku: pakkaus lisää eteen hetken hiljaisuutta
function onset(b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .12); let p = 0; for (let i = 0; i < d.length; i += 3) p = Math.max(p, Math.abs(d[i])); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > p * .025) return Math.max(0, i - 40) / b.sampleRate; return 0; }
