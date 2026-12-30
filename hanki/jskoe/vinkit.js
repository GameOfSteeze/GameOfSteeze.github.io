// Vinkit ruudulla: yksi lyhyt lause silloin tällöin rauhallisessa kohdassa. Ilma- ja reilitempuista ei vihjeitä.
import { keyText } from './binds.js';
// [tunnus, ehto, suomi, englanti]; {X} = näppäin
const L = [
  ['valo', () => 1, 'Paina {L} vaihtaaksesi valaistusta', 'Press {L} to change the light'],
  ['kartta', () => 1, 'Paina {M} avataksesi kartan ja siirtyäksesi rinteessä', 'Press {M} for the map and jump anywhere on the slope'],
  ['kavely', () => 1, 'Paina {K}, niin sukset lähtevät ja voit kävellä', 'Press {K} to take your skis off and walk'],
  ['uusinta', c => c.d > 250, 'Paina {B}, niin näet äskeisen laskusi uusintana', 'Press {B} to watch a replay of your run'],
  ['merkki', c => c.d > 150, 'Merkitse paikka {V} ja palaa siihen {T}', 'Mark a spot with {V} and return to it with {T}'],
  ['huippu', c => c.d > 500, 'Paina {F}, niin pääset suoraan huipulle', 'Press {F} to go straight to the top'],
  ['ravintola', c => !c.gun, 'Ravintolan takan yllä on ilmainen kivääri', 'There is a free rifle above the restaurant fireplace'],
  ['keikat', c => c.cash < 5000, 'Ravintolan vieraat maksavat keikoista. Juttele heille', 'Restaurant guests pay for odd jobs. Talk to them'],
  ['palkkio', c => c.sil > 0, 'Keikkojen palkkiot kasvavat jokaisesta voitetusta pomosta', 'Odd jobs pay more after every boss you beat'],
  ['reppu', c => c.tav, 'Paina {I} avataksesi repun', 'Press {I} to open your backpack'],
  ['reitit', c => c.map === 'kaira', 'Kylteissä näkyy kaksi reittiä: hyppylinja ja metsäreitti', 'Signs show two routes: the jump line and the forest trail'],
  ['kaverit', c => !c.net, 'Kaveri pääsee samaan rinteeseen Kaverit-sivun koodilla', 'A friend can join your slope with the code on the Friends page'],
  ['vara', c => c.cash > 30000, 'Kalliimmat vaatteet näkyvät omaisuudessasi. Miljoona avaa klubin', 'Clothes count towards your wealth. A million opens the club'],
  ['lento', c => c.heli, 'Lennä vihreän renkaan läpi, niin lentorata alkaa', 'Fly through the green ring to start the air race'],
  ['pimea', c => c.night, 'Yöllä otsalamppu näyttää tien. {L} tuo päivän takaisin', 'Your headlamp leads the way at night. {L} brings the day back'],
];
export class Vinkit {
  constructor(o) { Object.assign(this, o); this.e = document.createElement('div'); this.e.id = 'vinkki'; this.e.hidden = true; this.e.setAttribute('role', 'status'); document.body.append(this.e); this.t = 0; this.next = 28; this.left = 0; }
  // calm = lasketaan tai seistään rauhassa, c = tilanne ehtoja varten
  step(dt, calm, c) {
    if (this.left > 0) { this.left -= dt; if (!calm) this.left = Math.min(this.left, .35); this.e.classList.toggle('on', this.left > .35); if (this.left <= 0) this.e.hidden = true; return; }
    if (!calm || this.opt.tips === false) return; if ((this.t += dt) < this.next) return; this.t = 0; const seen = this.store.get('vinkit', []), ok = L.filter(v => !seen.includes(v[0]) && v[1](c())); if (!ok.length) { this.next = 60; return; }
    const v = ok[0]; this.store.set('vinkit', [...seen, v[0]]); this.next = 75; const s = v[this.opt.lang === 'fi' ? 2 : 3]; this.e.replaceChildren(...s.split(/(\{\w\})/).filter(Boolean).map(x => { const m = /^\{(\w)\}$/.exec(x); if (!m) return document.createTextNode(x); const k = document.createElement('kbd'); k.textContent = keyText(m[1]); return k; })); this.e.hidden = false; void this.e.offsetWidth; this.left = 7;
  }
}
