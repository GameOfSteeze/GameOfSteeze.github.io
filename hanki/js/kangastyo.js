// Elävän kankaan laskenta omassa säikeessä: pelin pääsäie ei odota kangasta.
import { sim, normaalit } from './kangassim.js';
const V = new Map();
onmessage = ({ data: m }) => {
  if (m.uusi) { V.set(m.id, m.uusi); return; } if (m.pois) { V.delete(m.id); return; } const v = V.get(m.id); if (!v) return;
  if (m.kl) { v.kl = m.kl; return; }
  if (m.tila) { v.x.set(m.tila.x); v.p.set(m.tila.x); v.v.set(m.tila.v); v.nor.set(m.tila.nor); v.t0.set(m.tila.tg); v.S0.set(m.tila.S1); v.tg.set(m.tila.tg); v.S1.set(m.tila.S1); if (m.tila.asetu) { v.tn = m.tila.tn; v.lm = m.tila.lm; v.om = null; const o = { x: 0, y: 0, z: 0 }; for (let k = 0; k < m.tila.asetu; k++) sim(v, 1 / 60, o, o, true, 0); } return; }
  v.t0.set(v.tg); v.S0.set(v.S1); v.tg = m.tg; v.tn = m.tn; v.S1 = m.S1; v.om = m.om; v.lm = m.lm; sim(v, m.dt, m.wind, m.acc, false, m.t); normaalit(v, m.d); postMessage({ id: m.id, nro: m.nro, d: m.d, tg: m.tg }, [m.d.buffer]);
};
