// Sujuvuus kannettavalla ja puhelimella: mittaa ruutuajan ja säätää piirtotarkkuutta pienin askelin.
// Ensin karsitaan varjojen päivitystä, lumisadetta ja kaukaisia esineitä, vasta sitten tarkkuutta.
// Jos tarkkuuden pudotus ei auta (virransäästö tai suoritin rajoittaa), terävä kuva palautetaan.
export class Fit {
  constructor(o) { this.o = o; this.s = o.start; this.ao = o.has; this.trim = 0; this.L = []; this.t = 0; this.wait = 1.5; this.ups = 0; this.base = null; this.lock = false; this.good = 0; }
  hold(s = 1.5) { this.wait = Math.max(this.wait, s); this.L.length = 0; this.t = 0; }
  step(dt) {
    if (document.hidden || !document.hasFocus() || dt > .5) { this.L.length = 0; this.t = 0; return; } if ((this.wait -= dt) > 0) return; this.L.push(dt); this.t += dt; if (this.t < 1.4) return;
    const a = this.L.sort((x, y) => x - y), m = a[a.length >> 1], p = a[Math.floor(a.length * .85)]; this.L = []; this.t = 0; const f = 1 / (m * .6 + p * .4); this.fps = f; if (this.lock) return;
    if (f < 48) { this.good = 0; if (this.ao && !(this.o.last && this.trim < (this.o.steps || 2))) { this.ao = false; this.o.ao(false); this.wait = .3; return; } if (this.trim < (this.o.steps || 2)) { this.o.trim(++this.trim); this.wait = .3; return; }
      if (this.base && this.base.s - this.s > .22 && f < this.base.f * 1.1) { this.set(this.base.s); this.lock = true; return; }
      const low = f < 24 ? this.o.min * .74 : this.o.min; if (this.s > low) { this.base ??= { f, s: this.s }; this.set(Math.max(low, this.s * Math.max(f < 30 ? .65 : .8, Math.min(.92, Math.sqrt(f / 56))))); } }
    else if (f > 57) { this.base = null; if (++this.good > 4 && this.s < 1 && this.ups < 3) { this.good = 0; this.ups++; this.set(Math.min(1, this.s * 1.1)); } } else this.good = 0;
  }
  set(v) { this.s = v; this.wait = .4; this.o.scale(v); }
}
// Pöytäkone (Keskitaso, Korkea, Ultra): kuva pysyy terävänä. Karsitaan ensin sellaista, mitä ei huomaa, ja tarkkuutta vasta lopuksi ja vain vähän.
// Lataus ja yksittäiset nykäykset eivät laske laatua: vaaditaan kaksi hidasta jaksoa peräkkäin. Hyvän jakson jälkeen laatu palaa itsestään.
// Tasot: 1 kaukaisin metsä ja lumisade, 2-3 tarkkuus 92 ja 85 %, 4 nurkkavarjot, 5 varjot joka toinen ruutu, 6 hätätila (alle 30 ruutua sekunnissa) 75 %
export const SCALES = [1, 1, .92, .85, .85, .85, .75];
export class Fit2 {
  constructor(o) { this.o = o; this.trim = 0; this.L = []; this.t = 0; this.wait = 6; this.bad = 0; this.good = 0; this.top = 0; this.tries = 0; this.f0 = 0; this.lock = false; this.fps = 60; }
  hold(s = 6) { this.wait = Math.max(this.wait, s); this.L.length = 0; this.t = 0; this.bad = 0; }
  step(dt) {
    if (document.hidden || !document.hasFocus() || dt > .4) { this.hold(2); return; } if ((this.wait -= dt) > 0) return; this.L.push(dt); this.t += dt; if (this.t < 1.4) return;
    const a = this.L.sort((x, y) => x - y), m = a[a.length >> 1], p = a[Math.floor(a.length * .8)], f = this.fps = 1 / (m * .7 + p * .3); this.L = []; this.t = 0;
    if (f < 48) {
      this.good = 0; if (++this.bad < 2) return; this.bad = 0; if (this.back) { this.back = false; this.tries++; } if (this.lock) return; const T = this.trim, g = this.o.gpu?.() ?? null; if (T >= 1 && g !== null && g < 700 / f) return;   // suoritin rajoittaa: tarkkuuden lasku ei auttaisi, joten kuva pysyy terävänä
      if (T === 3 && this.f0 && f < this.f0 * 1.08) { this.lock = true; this.set(1); return; }   // tarkkuus ei auttanut: suoritin rajoittaa, terävä kuva takaisin
      if (T === 1) this.f0 = f; if (T < (f < 30 ? 6 : 5)) this.set(T + 1);
    } else { this.bad = 0; if (f < 56) { this.good = 0; return; } if (++this.good > 5 + this.tries * 12 && this.trim && this.tries < 4 && !this.lock) { this.good = 0; this.back = true; this.set(this.trim - 1); } }
  }
  set(n) { this.trim = n; this.wait = .8; this.o.level(n, SCALES[n]); }
}
