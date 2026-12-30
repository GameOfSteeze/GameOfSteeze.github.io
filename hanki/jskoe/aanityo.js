// Puheensorinan ja huudahdusten laskenta omassa säikeessä, ettei peli nyi ensimmäisten sekuntien aikana.
import { SHOUT, crowd } from './vocal.js';
onmessage = ({ data: m }) => {
  if (m.brew) { const G = crowd(m.sec, m.n, m.shout); let r; while (!(r = G.next()).done); postMessage({ k: m.brew, L: r.value }, r.value.map(a => a.buffer)); return; }
  const x = SHOUT[m.shout](m.fem, Math.random); postMessage({ s: m.shout + (m.fem ? 1 : 0), x }, [x.buffer]);
};
