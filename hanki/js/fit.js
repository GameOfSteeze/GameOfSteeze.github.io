// Sujuvuus kannettavalla ja puhelimella: mittaa ruutuajan ja säätää piirtotarkkuutta pienin askelin.
// Ensin karsitaan varjojen päivitystä, lumisadetta ja kaukaisia esineitä, vasta sitten tarkkuutta.
// Jos tarkkuuden pudotus ei auta (virransäästö tai suoritin rajoittaa), terävä kuva palautetaan.
export class Fit {
  constructor(o) { this.o = o; this.s = o.start; this.ao = o.has; this.trim = 0; this.L = []; this.t = 0; this.wait = 1.5; this.ups = 0; this.base = null; this.lock = false; this.good = 0; }
  step(dt) {
    if (document.hidden || dt > .5) { this.L.length = 0; this.t = 0; return; } if ((this.wait -= dt) > 0) return; this.L.push(dt); this.t += dt; if (this.t < 1.4) return;
    const a = this.L.sort((x, y) => x - y), m = a[a.length >> 1], p = a[Math.floor(a.length * .85)]; this.L = []; this.t = 0; const f = 1 / (m * .6 + p * .4); this.fps = f; if (this.lock) return;
    if (f < 48) { this.good = 0; if (this.ao && !(this.o.last && this.trim < (this.o.steps || 2))) { this.ao = false; this.o.ao(false); this.wait = .3; return; } if (this.trim < (this.o.steps || 2)) { this.o.trim(++this.trim); this.wait = .3; return; }
      if (this.base && this.base.s - this.s > .22 && f < this.base.f * 1.1) { this.set(this.base.s); this.lock = true; return; }
      const low = f < 24 ? this.o.min * .74 : this.o.min; if (this.s > low) { this.base ??= { f, s: this.s }; this.set(Math.max(low, this.s * Math.max(f < 30 ? .65 : .8, Math.min(.92, Math.sqrt(f / 56))))); } }
    else if (f > 57) { this.base = null; if (++this.good > 4 && this.s < 1 && this.ups < 3) { this.good = 0; this.ups++; this.set(Math.min(1, this.s * 1.1)); } } else this.good = 0;
  }
  set(v) { this.s = v; this.wait = .4; this.o.scale(v); }
}
