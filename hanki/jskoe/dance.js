// Tanssit: oikeiden tanssijoiden tallennettua liikettä, sovitettu pelin luurankoon (24 ruutua sekunnissa, 65 lukua ruutua kohti).
// Liikkeet: Carnegie Mellon University Motion Capture Database, mocap.cs.cmu.edu. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.
// Ruutu: lantio p q, kaula p q, pää p q, kyynärpäät, ranteet, käsien suunnat, polvet, nilkat, jalkaterät p q p q. yaw = kuinka paljon tanssija kääntyy yhden kierroksen aikana.
import { clamp } from './util.js';
const N = 65, FPS = 24, K = 1 / 8000; let data = null, busy = null;
export const DANCES = [
  { id: 'fiilis', fi: 'Fiilistely', en: 'Groove', dfi: 'Rento liike musiikin tahtiin', den: 'Easy moves to the music', at: 0, n: 150, yaw: -5.1983 },
  { id: 'maca', fi: 'Macarena', en: 'Macarena', dfi: 'Kaikki muistavat tämän', den: 'Everyone knows this one', at: 9750, n: 186, yaw: -1.549 },
  { id: 'tipu', fi: 'Tipulanssi', en: 'Chicken dance', dfi: 'Nokka, siivet ja pyrstö', den: 'Beak, wings and tail', at: 21840, n: 143, yaw: 0.2462 },
  { id: 'twist', fi: 'Twist', en: 'Twist', dfi: 'Lantio ja polvet vääntää', den: 'Hips and knees twist', at: 31135, n: 40, yaw: 0.0222 },
  { id: 'charl', fi: 'Charleston', en: 'Charleston', dfi: 'Vanhan ajan nopeat jalat', den: 'Quick feet from the old days', at: 33735, n: 69, yaw: 0.0541 },
  { id: 'robo', fi: 'Robotti', en: 'Robot', dfi: 'Jäykkää ja täsmällistä', den: 'Stiff and precise', at: 38220, n: 375, yaw: -4.0006 },
  { id: 'ripa', fi: 'Ripaska', en: 'Squat kicks', dfi: 'Kyykyssä jalat lentää', den: 'Low squat, legs flying', at: 62595, n: 76, yaw: -0.1896 },
  { id: 'salsa', fi: 'Salsa', en: 'Salsa', dfi: 'Lantio edellä', den: 'Hips first', at: 67535, n: 143, yaw: 5.7097 },
  { id: 'katu', fi: 'Katutanssi', en: 'Street dance', dfi: 'Pyörähdys ja terävät pysäytykset', den: 'A spin and sharp stops', at: 76830, n: 161, yaw: -6.2074 },
  { id: 'jalka', fi: 'Lattiatyö', en: 'Footwork', dfi: 'Breikkarin askeleet lattian tasossa', den: 'Breakdance steps near the floor', at: 87295, n: 491, yaw: 0.6524 },
  { id: 'breikki', fi: 'Breikki', en: 'Breakdance', dfi: 'Koko setti: jäädytykset ja potkut', den: 'The full set: freezes and kicks', at: 119210, n: 575, yaw: -5.5749 }
];
export const loadDances = () => busy ||= fetch(new URL('../img/dance.bin', import.meta.url)).then(r => { if (!r.ok) throw new Error('dance ' + r.status); return r.arrayBuffer(); }).then(b => { data = new Int16Array(b); }).catch(() => { busy = null; });
const QI = [3, 10, 17, 54, 61], out = new Float32Array(N);
export class Dancer {
  constructor() { this.u = 0; this.turn = 0; this.beat = null; this.rate = 1.9; this.id = -1; }
  start(id) { this.u = 0; this.turn = 0; this.id = id; }
  // beat = musiikin tahti: yksi kierros kestää aina täyden määrän iskuja, mutta liike pysyy lähellä oikeaa nopeuttaan
  step(id, dt, beat) {
    const D = DANCES[id]; if (!data || !D) return null; if (id !== this.id) this.start(id);
    if (this.beat !== null && dt > 0) { const v = (beat - this.beat) / dt; if (v > .4 && v < 5) this.rate += (v - this.rate) * Math.min(1, dt * 2); } this.beat = beat;
    const T = D.n / FPS, k = clamp(T * this.rate / Math.max(1, Math.round(T * this.rate)), .85, 1.15); this.u += dt * FPS * k; if (this.u >= D.n) { this.u -= D.n; this.turn += D.yaw; }
    const i = Math.floor(this.u) % D.n, w = this.u - Math.floor(this.u), last = i === D.n - 1, a = D.at + i * N, b = D.at + (last ? 0 : i + 1) * N;
    if (last) { for (let j = 0; j < N; j++) out[j] = data[a + j] * K; return out; }
    for (let j = 0; j < N; j++) out[j] = (data[a + j] + (data[b + j] - data[a + j]) * w) * K;
    for (const q of QI) { const l = Math.hypot(out[q], out[q + 1], out[q + 2], out[q + 3]) || 1; for (let j = 0; j < 4; j++) out[q + j] /= l; } return out;
  }
}
