// Vastustajan laskenta omassa säikeessä, jotta peli ei nyi
import { think, LEVELS } from './shakkisaannot.js';
onmessage = e => { const { id, P, seen, lv } = e.data; postMessage({ id, m: think(P, { ...LEVELS[lv], seen: new Map(seen) }) }); };
