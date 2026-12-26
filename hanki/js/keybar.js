// Alareunan nappivihjeet: vain ne napit, joita juuri nyt voi käyttää.
import { ITEMS } from './items.js';
import { padText } from './pad.js';
const W = {
  fi: { shoot: 'Ammu', scope: 'Tähtäin', drop: 'Pudota', empty: 'Kädet tyhjiksi', eat: 'Syö', drink: 'Juo', use: 'Käytä', throw: 'Heitä', walk: 'Sukset pois, kävele', ride: 'Sukset jalkaan', run: 'Juokse', hit: 'Lyö', out: 'Ulos', up: 'Ylös', down: 'Alas', fly: 'Lennä', gas: 'Kaasu', turn: 'Kaarra', rockets: 'Raketit', bombs: 'Pommit', jump: 'Hyppää ulos', cork: 'Cork', flip: 'Voltit', spin: 'Kierre', grab: 'Grabit', slide: 'Käännä suksia', off: 'Hyppää pois', LMB: 'Hiiri', RMB: 'Oikea hiiri', SP: 'Välilyönti' },
  en: { shoot: 'Shoot', scope: 'Scope', drop: 'Drop', empty: 'Empty hands', eat: 'Eat', drink: 'Drink', use: 'Use', throw: 'Throw', walk: 'Skis off, walk', ride: 'Skis on', run: 'Run', hit: 'Punch', out: 'Leave', up: 'Up', down: 'Down', fly: 'Fly', gas: 'Throttle', turn: 'Turn', rockets: 'Rockets', bombs: 'Bombs', jump: 'Jump out', cork: 'Cork', flip: 'Flips', spin: 'Spin', grab: 'Grabs', slide: 'Turn the skis', off: 'Pop off', LMB: 'Mouse', RMB: 'Right mouse', SP: 'Space' },
};
const DRINK = ['olut', 'shotti', 'kaakao'], SNIPER = 5, LEARN = 45; // temppuvihjeet häviävät, kun niitä on näkynyt LEARN sekuntia
// c: tilanne pelistä { mode, brake, walk, tower, inn, lift, fly, guest, jet, heavy, gun, item, busy }
export function keysFor(c) {
  if (c.busy || c.lift) return [];
  if (c.fly) return c.guest ? [['K', 'jump']] : c.jet ? [['W', 'gas'], ['A  D', 'turn'], ['SP', 'up'], ['Shift', 'down'], ['LMB', 'shoot'], ['E', 'bombs'], ['K', 'jump']] : [['W A S D', 'fly'], ['SP', 'up'], ['Shift', 'down'], ['LMB', 'shoot'], ...(c.heavy ? [['E', 'rockets']] : []), ['K', 'jump']];
  if (c.mode === 'crash') return [];
  const L = []; if (c.gun) { L.push(['LMB', 'shoot']); if (c.gun === SNIPER) L.push(['RMB', 'scope']); L.push(['J', 'drop']); } else if (c.item) L.push(['LMB', ITEMS[c.item]?.thr ? 'throw' : DRINK.includes(c.item) ? 'drink' : c.item === 'evas' ? 'eat' : 'use'], ['J', 'drop']);
  if (c.tower) return L; if (c.inn) return [...L, ['G', 'out']];
  if (c.walk) return [...L, ...(c.gun || c.item ? [['H', 'empty']] : [['LMB', 'hit']]), ['Shift', 'run'], ['K', 'ride']];
  if (c.mode === 'ground' && (c.brake || c.v < 1.2)) return [...L, ['K', 'walk']];
  if (L.length || !c.learn) return L;
  if (c.mode === 'air' && c.air > .35) return [['A  D', 'spin'], ['W  S', 'flip'], ['S + A / D', 'cork'], ['Q E R', 'grab']];
  if (c.mode === 'rail') return [['A  D', 'slide'], ['SP', 'off']];
  return L;
}
export class KeyBar {
  constructor(opt, store) { this.opt = opt; this.store = store; this.e = document.createElement('div'); this.e.id = 'kb'; this.e.hidden = true; document.body.append(this.e); this.key = ''; this.hold = 0; this.seen = store.get('opit', 0); }
  step(dt, c, pad) {
    c.learn = this.seen < LEARN; let L = c ? keysFor(c) : []; if (c.learn && L.length && !c.gun && !c.item && ['air', 'rail'].includes(c.mode) && !c.fly) { const s = Math.floor(this.seen); this.seen += dt; if (Math.floor(this.seen) !== s) this.store.set('opit', Math.floor(this.seen)); }
    // vihje ei välky: se pysyy hetken, vaikka tilanne ehtisi vaihtua
    const key = this.opt.lang + pad + JSON.stringify(L); if (key === this.key) { this.hold = .5; return; } if ((this.hold -= dt) > 0 && !L.length && !c.busy) return; this.key = key; this.hold = .5;
    const T = W[this.opt.lang]; this.e.hidden = !L.length; this.e.replaceChildren(...L.map(([k, v]) => { const s = document.createElement('span'), b = document.createElement('kbd'); b.textContent = pad ? padText((T[k] || k) + ':', this.opt.lang).replace(/:$/, '') : T[k] || k; s.append(b, T[v]); return s; }));
  }
}
