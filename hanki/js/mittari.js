// Suorituskykymittari: kertoo sekunnin välein, kuinka sujuvasti peli pyörii ja kumpi rajoittaa, suoritin vai näytönohjain. Tuloksen voi kopioida.
// Näytönohjaimen aika joka kahdeksannesta ruudusta. Laadun säätö (fit.js) käyttää samaa lukua: tarkkuutta lasketaan vain, jos juuri näytönohjain on hidas.
export class Ajastin {
  constructor(r) { this.gl = r.getContext(); this.X = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.q = []; this.f = 0; this.ms = null; this.t = 0; }
  alku() { if (this.X && !(this.f++ % 8) && this.q.length < 4) { const q = this.gl.createQuery(); this.gl.beginQuery(this.X.TIME_ELAPSED_EXT, q); this.auki = q; } }
  loppu() {
    if (!this.X) return; const gl = this.gl; if (this.auki) { gl.endQuery(this.X.TIME_ELAPSED_EXT); this.q.push(this.auki); this.auki = null; }
    if (this.q.length && gl.getQueryParameter(this.q[0], gl.QUERY_RESULT_AVAILABLE)) { const q = this.q.shift(); if (!gl.getParameter(this.X.GPU_DISJOINT_EXT)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; this.ms = this.ms === null ? v : this.ms * .8 + v * .2; this.t = performance.now(); } gl.deleteQuery(q); }
  }
  // tuore arvo tai null
  get nyt() { return this.ms !== null && performance.now() - this.t < 2500 ? this.ms : null; }
}
export const poissa = () => document.hidden || !document.hasFocus();
export class Mittari {
  constructor(o) { this.o = o; this.R = []; this.on = false; this.t = 0; this.pg = 0; this.N = []; this.L = []; this.paluu = 0; const p = () => { this.paluu = performance.now(); this.ed = null; }; document.addEventListener('visibilitychange', p); addEventListener('blur', p); addEventListener('focus', p); }
  set(on) {
    if (on === this.on) return; this.on = on; if (!on) { this.e.remove(); this.e = null; return; } const e = this.e = document.createElement('div'); e.id = 'mittari'; const p = this.p = document.createElement('pre'), b = document.createElement('button'), T = this.o.t, tx = this.o.fi() ? ['Kopioi tulos', 'Kopioitu'] : ['Copy result', 'Copied']; b.type = 'button'; b.textContent = tx[0]; b.addEventListener('click', async () => { const s = this.teksti(); try { await navigator.clipboard.writeText(s); } catch { const a = document.createElement('textarea'); a.value = s; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); } b.textContent = tx[1]; setTimeout(() => { b.textContent = tx[0]; }, 1500); b.blur(); }); e.append(p, b); document.body.append(e); this.R.length = this.N.length = 0; this.ed = null; this.t0 = performance.now(); this.alin = [1, 0];
    const gl = this.o.r.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info'); this.kortti = String(gl.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \([^,]*, /, '').replace(/ \(0x.*$/, '').replace(/ Direct3D.*$/, '');
  }
  alku() { if (this.on) this.a = performance.now(); }
  // Aika, jolloin ikkuna on taustalla, ei kuulu mittaukseen: selain pysäyttää silloin pelin itse.
  loppu(raw) {
    if (!this.on) return; const n = performance.now(), I = this.o.r.info, i = this.o.tiedot(), P = I.programs.length, uusi = P > this.pg && this.pg ? 1 : 0, cpu = n - this.a, e = this.ed, ms = raw * 1e3; this.pg = P; if (poissa()) this.paluu = n;
    if (e && this.a - ms > this.paluu + 300 && raw < 20) { this.R.push([n, ms, e.cpu, e.uusi]); if (ms > 60) { const L = /^(lasku|riding)/.test(e.p) ? this.L : this.N; L.push({ ms, v: e.v, cpu: e.cpu, p: e.p, u: e.uusi, t: (n - this.t0) / 1000 }); L.sort((a, b) => b.ms - a.ms); L.length = Math.min(L.length, 4); } if (i.tarkkuus < .995) { this.alin[0] = Math.min(this.alin[0], i.tarkkuus); this.alin[1] += raw; } }
    this.ed = { cpu, uusi, v: this.o.vaihe?.(), p: this.o.paikka() }; while (this.R.length && this.R[0][0] < n - 20000) this.R.shift(); if (n - this.t > 1000) { this.t = n; this.p.textContent = this.teksti(); }
  }
  teksti() {
    const R = this.R, o = this.o, fi = o.fi(); if (R.length < 5) return '…'; const F = R.map(r => r[1]).sort((a, b) => a - b), J = R.map(r => r[2]).sort((a, b) => a - b), s = F.reduce((a, b) => a + b, 0), q = (A, k) => A[Math.min(A.length - 1, Math.floor(A.length * k))], n1 = Math.max(1, Math.floor(F.length * .01)), low = 1000 / (F.slice(-n1).reduce((a, b) => a + b, 0) / n1), i = o.tiedot(), c = o.r.getContext().canvas, f = v => v.toFixed(1), hz = Math.round(1000 / q(F, .1));
    return [`Hanki ${i.versio} · ${i.taso} · ${i.mappi}`, `${fi ? 'Ruutuja sekunnissa' : 'Frames per second'}: ${Math.round(F.length / s * 1000)}  (${fi ? 'hitain 1 %' : 'slowest 1%'}: ${Math.round(low)})`, `${fi ? 'Pahin nykäys' : 'Worst hitch'}: ${Math.round(F[F.length - 1])} ms, ${fi ? 'yli 50 ms' : 'over 50 ms'}: ${F.filter(v => v > 50).length}`, `${fi ? 'Suoritin' : 'CPU'}: ${f(q(J, .5))} ms (${fi ? 'pahin' : 'worst'} ${Math.round(J[J.length - 1])})`, `${fi ? 'Näytönohjain' : 'GPU'}: ${this.o.gpu() === null ? '?' : f(this.o.gpu()) + ' ms'}`, `${c.width}×${c.height}, ${fi ? 'tarkkuus' : 'scale'} ${Math.round(i.tarkkuus * 100)} %, ${fi ? 'karsinta' : 'trim'} ${i.karsinta}, ${hz} Hz`, `${fi ? 'Kutsuja' : 'Calls'} ${i.kutsut}, ${fi ? 'kolmioita' : 'triangles'} ${(i.kolmiot / 1e6).toFixed(1)} M, ${fi ? 'uusia varjostimia' : 'new shaders'} ${R.reduce((a, r) => a + r[3], 0)}`, this.kortti, ...(this.alin[1] > .2 ? [`${fi ? 'Alin tarkkuus' : 'Lowest scale'} ${Math.round(this.alin[0] * 100)} %, ${fi ? 'yhteensä' : 'in total'} ${Math.round(this.alin[1])} s`] : []), ...[[this.L, fi ? 'Nykäykset laskussa:' : 'Hitches while riding:'], [this.N, fi ? 'Muualla (valikko, lataus):' : 'Elsewhere (menu, loading):']].flatMap(([A, o]) => A.length ? [o, ...A.map(h => ` ${Math.round(h.ms)} ms, ${h.p}, ${h.cpu > h.ms * .6 ? fi ? 'suoritin' : 'CPU' : fi ? 'näytönohjain tai selain' : 'GPU or browser'}${h.u ? fi ? ', uusi varjostin' : ', new shader' : ''} ${h.v ? ', ' + h.v : ''} (${Math.round(h.t)} s)`)] : o === (fi ? 'Nykäykset laskussa:' : 'Hitches while riding:') ? [o + (fi ? ' ei yhtään yli 60 ms' : ' none over 60 ms')] : [])].join('\n');
  }
}
