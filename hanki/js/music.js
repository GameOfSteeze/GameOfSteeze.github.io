// Levyautomaatti: kappaleet soitetaan lennossa, kaikki sävelet omia.
const N = n => 440 * Math.pow(2, (n - 69) / 12);
// x = isku, numerot askelia asteikolla, . = tauko. Yksi merkki on kuudestoistaosa.
export const SONGS = [
  { fi: 'Hissijono Humppa', en: 'Lift Queue Humppa', bpm: 128, key: 57, sc: [0, 2, 3, 5, 7, 8, 11], ch: [0, 0, 3, 4, 0, 3, 4, 0], kick: 'x.......x.......', sn: '....x.......x...', hat: '..x...x...x...x.', bass: '0.......4.......', lead: ['4..42.0.2.4.6.4.', '5.4.2.4.0.......', '3..35.7.5.3.2.0.', '4.6.8.6.4.......'], w: 'square', stab: '....x.......x...', lg: .05 },
  { fi: 'Afterski 3000', en: 'Apres 3000', bpm: 142, key: 53, sc: [0, 2, 3, 5, 7, 8, 10], ch: [0, 5, 2, 6], kick: 'x...x...x...x...', sn: '....x.......x...', hat: '..x...x...x...x.', bass: '..0.0.0...0.0.0.', lead: ['7.7.4.7...9.7.4.', '7.7.4.2...4.2.0.', '9.9.7.9...b.9.7.', 'b...9...7.6.7...'], w: 'sawtooth', stab: '..x...x...x...x.', lg: .045 },
  { fi: 'Takkatuli', en: 'Fireside', bpm: 78, key: 50, sc: [0, 2, 3, 5, 7, 9, 10], ch: [0, 3, 5, 4], kick: 'x......x..x.....', sn: '....x.......x...', hat: 'x.x.x.xxx.x.x.x.', bass: '0......0..0.....', lead: ['....7...9.7...4.', '........5.4.2...', '....9...b.9...7.', '..4...2...0.....'], w: 'triangle', stab: 'x...............', lg: .07, sw: .18, pad: 1 },
  { fi: 'Kaamos Trap', en: 'Polar Trap', bpm: 140, key: 46, sc: [0, 1, 3, 5, 7, 8, 10], ch: [0, 0, 5, 4], kick: 'x.....x...x.....', sn: '........x.......', hat: 'x.x.xxx.x.xxx.xx', bass: '0.....0...0.....', lead: ['7...8...7...4...', '3...4.......0...', '7...8...a...8...', '7.4.3.1.0.......'], w: 'sine', stab: '................', lg: .08, sub: 1 },
  { fi: 'Miljoonabiitti', en: 'Million Beat', bpm: 126, key: 53, sc: [0, 2, 3, 5, 7, 8, 10], ch: [0, 0, 5, 5, 3, 3, 4, 4], kick: 'x...x...x...x...', sn: '....x.......x...', hat: '..x...x...x..xx.', bass: '..0..0.0..0..0.4', lead: ['7..9..4...7..9..', 'b..9..7...4.....', '7..9..b..d..b..9', '7.......4...2...'], w: 'sawtooth', stab: '..x..x....x..x..', lg: .035 },
];
export class Jukebox {
  constructor(snd) { this.snd = snd; this.i = -1; this.n = 0; this.t = 0; this.vol = 0; this.beat = 0; }
  get song() { return SONGS[this.i]; }
  play(i) { this.i = i; this.n = 0; const c = this.snd.c; if (!c) return; if (!this.g) { this.g = c.createGain(); this.g.gain.value = 0; this.g.connect(this.snd.out); } this.t = c.currentTime + .08; this.t0 = this.t; }
  next() { this.play(this.i >= SONGS.length - 1 ? -1 : this.i + 1); return this.song; }
  tone(f, t, len, g, type, cut) { const c = this.snd.c, o = c.createOscillator(), e = c.createGain(), l = c.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.setValueAtTime(cut, t); l.frequency.exponentialRampToValueAtTime(Math.max(120, cut * .4), t + len); e.gain.setValueAtTime(.0001, t); e.gain.linearRampToValueAtTime(g, t + .008); e.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(l); l.connect(e); e.connect(this.g); o.start(t); o.stop(t + len + .02); }
  drum(t, f0, f1, len, g) { const c = this.snd.c, o = c.createOscillator(), e = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .5); e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(e); e.connect(this.g); o.start(t); o.stop(t + len + .02); }
  noise(t, len, g, type, f) { const c = this.snd.c, s = c.createBufferSource(), l = c.createBiquadFilter(), e = c.createGain(); s.buffer = this.snd.nb; l.type = type; l.frequency.value = f; e.gain.setValueAtTime(g, t); e.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(l); l.connect(e); e.connect(this.g); s.start(t, Math.random() * 2, len + .02); }
  // vol 0-1 etäisyyden mukaan; soittaa vähän etukäteen, jotta rytmi pysyy tasaisena
  update(vol, time) {
    const S = this.song, c = this.snd.c; if (!S) { this.beat = 0; if (this.g) this.g.gain.setTargetAtTime(0, c.currentTime, .08); return; } this.beat = time * S.bpm / 60 / (S.bpm > 100 ? 2 : 1); if (!c || c.state !== 'running') return; if (!this.g) this.play(this.i); this.g.gain.setTargetAtTime(vol, c.currentTime, .12); if (vol <= .001) { this.t = c.currentTime + .05; return; }
    const st = 60 / S.bpm / 4; if (this.t < c.currentTime - .3) this.t = c.currentTime + .05; this.beat = (c.currentTime - this.t0) / (st * 4) / (S.bpm > 100 ? 2 : 1);
    while (this.t < c.currentTime + .16) { const k = this.n % 16, bar = this.n >> 4, t = this.t + (S.sw && k % 2 ? st * S.sw : 0), root = S.ch[bar % S.ch.length], note = (d, o = 0) => N(S.key + o + S.sc[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7)), quiet = bar % 16 < 2;
      if (S.kick[k] === 'x') this.drum(t, 150, 44, S.sub ? .5 : .22, .55); if (S.sn[k] === 'x') { this.noise(t, .16, .22, 'highpass', 1400); this.drum(t, 220, 150, .1, .16); } if (S.hat[k] === 'x') this.noise(t, .035, .09, 'highpass', 7800);
      const b = S.bass[k]; if (b !== '.') this.tone(note(root + +b, -12), t, S.sub ? .5 : .2, S.sub ? .3 : .2, S.sub ? 'sine' : 'sawtooth', S.sub ? 300 : 520); if (S.stab[k] === 'x') for (const d of [0, 2, 4]) this.tone(note(root + d, S.pad ? 0 : 12), t, S.pad ? st * 15 : .13, S.pad ? .035 : .035, S.pad ? 'triangle' : 'sawtooth', 1500);
      const L = S.lead[bar % S.lead.length][k]; if (L && L !== '.' && !quiet) this.tone(note(parseInt(L, 16) + (S.w === 'square' ? 0 : 0), 12), t, .28, S.lg * 1.7, S.w, 2600); this.n++; this.t += st; }
  }
}
