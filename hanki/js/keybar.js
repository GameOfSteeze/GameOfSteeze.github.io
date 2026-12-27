// Alareunan nappivihjeet: vain ne napit, joita juuri nyt voi käyttää.
import { ITEMS } from './items.js';
import { padText } from './pad.js';
import { any, keyText } from './binds.js';
const W = {
  fi: { shoot: 'Ammu', blow: 'Puhalla', scope: 'Tähtäin', drop: 'Pudota', empty: 'Kädet tyhjiksi', eat: 'Syö', drink: 'Juo', use: 'Käytä', throw: 'Heitä', walk: 'Sukset pois, kävele', ride: 'Sukset jalkaan', run: 'Juokse', hit: 'Lyö', out: 'Ulos', up: 'Ylös', down: 'Alas', fly: 'Lennä', gas: 'Kaasu', turn: 'Kaarra', rockets: 'Raketit', bombs: 'Pommit', jump: 'Hyppää ulos', cam: 'Kuvakulma', LMB: 'Hiiri', hand: 'Käsijarru', horn: 'Tööttää', jump2: 'Ulos autosta', RMB: 'Oikea hiiri', SP: 'Välilyönti' },
  en: { shoot: 'Shoot', blow: 'Blow', scope: 'Scope', drop: 'Drop', empty: 'Empty hands', eat: 'Eat', drink: 'Drink', use: 'Use', throw: 'Throw', walk: 'Skis off, walk', ride: 'Skis on', run: 'Run', hit: 'Punch', out: 'Leave', up: 'Up', down: 'Down', fly: 'Fly', gas: 'Throttle', turn: 'Turn', rockets: 'Rockets', bombs: 'Bombs', jump: 'Jump out', cam: 'View', LMB: 'Mouse', hand: 'Handbrake', horn: 'Horn', jump2: 'Get out', RMB: 'Right mouse', SP: 'Space' },
};
const DRINK = ['olut', 'shotti', 'kaakao', 'keitto'], SNIPER = 5;
// c: tilanne pelistä { mode, brake, walk, tower, inn, lift, fly, guest, jet, heavy, gun, item, busy }
export function keysFor(c) {
  if (c.busy || c.lift) return [];
  if (c.fly) return c.car && !c.guest ? [['W  S', 'gas'], ['A  D', 'turn'], ['SP', 'hand'], ['LMB', 'horn'], ['C', 'cam'], ['K', 'jump2']] : c.guest ? [['C', 'cam'], ['K', 'jump']] : c.jet ? [['W', 'gas'], ['A  D', 'turn'], ['SP', 'up'], ['Shift', 'down'], ['LMB', 'shoot'], ['E', 'bombs'], ['C', 'cam'], ['K', 'jump']] : [['W A S D', 'fly'], ['SP', 'up'], ['Shift', 'down'], ['LMB', 'shoot'], ...(c.heavy ? [['E', 'rockets']] : []), ['C', 'cam'], ['K', 'jump']];
  if (c.mode === 'crash') return [];
  const L = []; if (c.gun) { L.push(['LMB', c.gun === 8 ? 'blow' : 'shoot']); if (c.gun === SNIPER) L.push(['RMB', 'scope']); L.push(['J', 'drop']); } else if (c.item) L.push(['LMB', ITEMS[c.item]?.thr ? 'throw' : DRINK.includes(c.item) ? 'drink' : c.item === 'evas' ? 'eat' : 'use'], ['J', 'drop']);
  if (c.tower) return L; if (c.inn) return [...L, ['G', 'out']];
  if (c.walk) return [...L, ...(c.gun || c.item ? [] : [['LMB', 'hit']]), ['Shift', 'run'], ['K', 'ride']];
  if (c.mode === 'ground' && (c.brake || c.v < 1.2)) return [...L, ['K', 'walk']];
  return L;
}
export class KeyBar {
  constructor(opt) { this.opt = opt; this.e = document.createElement('div'); this.e.id = 'kb'; this.e.hidden = true; document.body.append(this.e); this.key = ''; this.hold = 0; }
  step(dt, c, pad) {
    const L = keysFor(c);
    // vihje ei välky: se pysyy hetken, vaikka tilanne ehtisi vaihtua
    const key = this.opt.lang + pad + (any() ? L.map(q => keyText(q[0])).join() : '') + JSON.stringify(L); if (key === this.key) { this.hold = .5; return; } if ((this.hold -= dt) > 0 && !L.length && !c.busy) return; this.key = key; this.hold = .5;
    const T = W[this.opt.lang]; this.e.hidden = !L.length; this.e.replaceChildren(...L.map(([k, v]) => { const s = document.createElement('span'), b = document.createElement('kbd'); b.textContent = pad ? padText((T[k] || k) + ':', this.opt.lang).replace(/:$/, '') : keyText(T[k] || k); s.append(b, T[v]); return s; }));
  }
}
