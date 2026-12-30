// Kauppojen tiedot: mitä missäkin myydään, hinnat ja mistä kaupasta vaate löytyy. Yksi kauppa joka mapissa, kalliimmat aukeavat pomojen myötä.
import { AUTOS } from './autos.js';
import { GUNS } from './guns.js';
export const STORES = [
  { id: 'pila', map: 'kaira', boss: 0, fi: 'Pila ja pauke', en: 'Bang and prank', dfi: 'Raketteja, värisavuja ja hassuja päähineitä', den: 'Fireworks, coloured smoke and silly hats' },
  { id: 'auto', map: 'jatti', boss: 0, fi: 'Autotalo', en: 'Car dealer', dfi: 'Moottorikelkasta kultaiseen superautoon', den: 'From a snowmobile to a golden supercar' },
  { id: 'urheilu', map: 'neulat', boss: 1, max: 8000, fi: 'Lasketteluliike', en: 'Ski shop', dfi: 'Paremmat takit, kypärät ja sukset', den: 'Better jackets, helmets and skis' },
  { id: 'katu', map: 'betoni', boss: 2, max: 30000, fi: 'Katumuoti', en: 'Streetwear', dfi: 'Väljät housut, huput ja teddyt', den: 'Baggy pants, hoods and teddies' },
  { id: 'koru', map: 'kirsikka', boss: 3, fi: 'Koruliike', en: 'Jewellery', dfi: 'Ketjut, jotka kasvattavat temppurahaa', den: 'Chains that raise your trick money' },
  { id: 'talo', map: 'vuono', boss: 4, fi: 'Kiinteistöt', en: 'Real estate', dfi: 'Talot maksavat vuokraa joka laskusta', den: 'Buildings pay rent on every run' },
  { id: 'muoti', map: 'metsa', boss: 5, max: 1e9, fi: 'Muotitalo', en: 'Fashion house', dfi: 'Pelin parhaat ja kalleimmat vaatteet', den: 'The best and most expensive clothes' },
];
const ALSO = { jaaluola: 'urheilu', kristalli: 'koru' };      // luolissa sivuliike
export const storeOf = map => STORES.find(s => s.map === map || s.id === ALSO[map]);
// 0 = kuuluu kaikille alusta asti
const PRICE = {
  jacket: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1200, 2500, 800, 900, 1500, 2000, 3000, 3500, 4000, 6000, 2200, 9000, 7500, 12000, 15000, 28000, 60000, 120000, 160000, 85000, 220000, 0, 18000, 7000, 32000, 5000, 1800],
  pants: [0, 0, 0, 0, 0, 0, 0, 0, 0, 500, 1200, 1500, 3000, 2000, 4000, 7000, 40000, 22000, 28000, 65000, 90000, 400, 600, 600, 14000, 8000, 2000, 24000, 8000, 900],
  ski: [0, 0, 0, 0, 0, 0, 700, 900, 1500, 1800, 3000, 5000, 4000, 6500, 9000, 14000, 20000, 45000, 30000, 38000, 55000, 400000],
  head: [0, 0, 0, 0, 0, 300, 400, 0, 900, 0, 1000, 1200, 2500, 3500, 600, 5000, 12000, 18000, 35000, 9000, 48000, 8000, 25000, 75000, 0, 700, 9000, 2200],
  lens: [0, 0, 0, 0, 0, 0, 600, 600, 1200, 1800, 9000, 24000], frame: [0, 0, 0, 0, 500, 900, 900, 1200, 1500, 2400, 15000], glove: [0, 0, 0, 0, 400, 600, 700, 700, 900, 1500, 3500, 600, 2400, 2400],
  tube: [0, 0, 0, 0, 0, 150, 150, 150, 150, 150, 0, 150, 200, 150, 200],
  pole: [0, 0, 400, 400, 1500, 2500, 900, 600, 2200, 20000],
  boot: [0, 0, 1500, 2000, 2500, 0, 1800, 2200, 4000, 7000, 45000], pack: [0, 0, 0, 0],
};
export const priceOf = (cat, i) => PRICE[cat]?.[i] || 0;
// halvat vaatteet saa varustesivulta heti
const BASIC = { id: 'perus', boss: 0, max: 2500, fi: 'Perusvaatteet', en: 'Basic clothes' };
export const tierOf = eur => eur <= BASIC.max ? BASIC : STORES.find(s => s.max && eur <= s.max);
export const JEWELS = [
  { id: 'hopea', eur: 8000, up: 5, fi: 'Hopeaketju', en: 'Silver chain', dfi: 'Ohut ja siisti ketju takin päällä.', den: 'A thin, clean chain over the jacket.' },
  { id: 'kulta', eur: 45000, up: 10, fi: 'Kultaketju', en: 'Gold chain', dfi: 'Oikeaa kultaa. Näkyy rinteen toiselle puolelle.', den: 'Real gold. Seen across the slope.' },
  { id: 'loojis', eur: 160000, up: 18, fi: 'Loojis-riipus', en: 'Loojis pendant', dfi: 'Kultaketju ja punainen Loojis-laatta.', den: 'Gold chain with a red Loojis plate.' },
  { id: 'panssari', eur: 650000, up: 28, fi: 'Panssariketju', en: 'Armour chain', dfi: 'Paksu kultaketju, joka painaa kaksi kiloa.', den: 'A thick gold chain that weighs two kilos.' },
  { id: 'timantti', eur: 2500000, up: 45, fi: 'Timanttiketju', en: 'Diamond chain', dfi: 'Satoja timantteja ja lumihiutale kaulassa.', den: 'Hundreds of diamonds and a snowflake.' },
];
// n = montako kerralla, hat ja smoke = mitä puetaan
export const GAGS = [
  { id: 'raketti', eur: 150, n: 5, fi: 'Rakettipaketti', en: 'Rocket pack', dfi: 'Viisi rakettia. Tähtää ja laukaise vaikka vauhdissa.', den: 'Five rockets. Aim and launch, even at speed.' },
  { id: 'pata', eur: 900, n: 1, fi: 'Ilotulitepata', en: 'Firework battery', dfi: 'Laske maahan: 16 laukausta ja iso loppu. Kaveritkin näkevät.', den: 'Set it down: 16 shots and a big finale. Friends see it too.' },
  { id: 'kartio', eur: 600, hat: 2, fi: 'Liikennekartio', en: 'Traffic cone', dfi: 'Löytyi tien varresta. Sopii päähän täydellisesti.', den: 'Found by the road. Fits perfectly.' },
  { id: 'viikinki', eur: 2000, hat: 1, fi: 'Viikinkikypärä', en: 'Viking helmet', dfi: 'Isot sarvet ja huono ilmanvastus.', den: 'Big horns, terrible aerodynamics.' },
  { id: 'punasavu', eur: 4000, smoke: 1, fi: 'Punainen savuvana', en: 'Red smoke trail', dfi: 'Sukset jättävät perään paksua punaista savua.', den: 'Your skis leave thick red smoke behind.' },
  { id: 'sateenkaari', eur: 25000, smoke: 2, fi: 'Sateenkaarivana', en: 'Rainbow trail', dfi: 'Savu vaihtaa väriä koko laskun ajan.', den: 'The smoke changes colour all the way down.' },
  { id: 'disko', eur: 40000, hat: 3, fi: 'Diskopallo', en: 'Disco ball', dfi: 'Oikeita peililaattoja pään ympärillä. Et näe mitään.', den: 'Real mirror tiles around your head. You see nothing.' },
  { id: 'kruunu', eur: 200000, hat: 4, fi: 'Rinteen kruunu', en: 'Crown of the slope', dfi: 'Kultaa, rubiineja ja samettia. Kaikki tietävät, kuka johtaa.', den: 'Gold, rubies and velvet. Everyone knows who rules.' },
  { id: 'flash', eur: 50000, n: 3, fi: 'Flashbang', en: 'Flashbang', dfi: 'Kolme kappaletta. Sokaisee kaikki, jotka katsovat kohti, myös kaverit ja sinut itsesi.', den: 'Three of them. Blinds everyone looking at it, friends and you included.' },
];
export const HOUSES = [
  { id: 'kioski', eur: 40000, rent: 700, fi: 'Grillikioski', en: 'Grill kiosk', dfi: 'Makkaraa rinteen reunalla. Pieni mutta varma tulo.', den: 'Sausages by the slope. Small but steady income.' },
  { id: 'mokki', eur: 150000, rent: 2600, fi: 'Hirsimökki', en: 'Log cabin', dfi: 'Vuokrataan viikoksi kerrallaan.', den: 'Rented out by the week.' },
  { id: 'vuokraamo', eur: 420000, rent: 7500, fi: 'Suksivuokraamo', en: 'Ski rental', dfi: 'Kaikki tarvitsevat sukset.', den: 'Everyone needs skis.' },
  { id: 'ravintola', eur: 1200000, rent: 22000, fi: 'Rinneravintola', en: 'Slope restaurant', dfi: 'Aina täynnä, kunnes joku alkaa ampua.', den: 'Always full until someone starts shooting.' },
  { id: 'hotelli', eur: 3500000, rent: 65000, fi: 'Huippuhotelli', en: 'Summit hotel', dfi: 'Sata huonetta ja sviitti katolla.', den: 'A hundred rooms and a rooftop suite.' },
  { id: 'keskus', eur: 9000000, rent: 180000, fi: 'Oma hiihtokeskus', en: 'Your own resort', dfi: 'Hissit, rinteet ja hotelli. Koko vuori on sinun.', den: 'Lifts, slopes and a hotel. The mountain is yours.' },
];
// Omistus ja omaisuus. store = pelin tallennus
export class Goods {
  constructor(store, look) { this.store = store; if (!store.get('vaatteet')) { const L = []; for (const c in PRICE) if (priceOf(c, look[c] | 0)) L.push(c + (look[c] | 0)); store.set('vaatteet', L); } for (const c in PRICE) if (!this.wears(c, look[c] | 0)) look[c] = 0; if (look.hat && !this.gags.some(i => GAGS[i].hat === look.hat)) look.hat = 0; if (look.smoke && !this.gags.some(i => GAGS[i].smoke === look.smoke)) look.smoke = 0; if (look.chain && !this.jewels.includes(look.chain - 1)) look.chain = 0; }
  list(k) { const v = this.store.get(k, []); return Array.isArray(v) ? v : []; }
  add(k, v) { this.store.set(k, [...new Set([...this.list(k), v])]); }
  wears(c, i) { return !priceOf(c, i) || this.list('vaatteet').includes(c + i); }
  buyWear(c, i) { this.add('vaatteet', c + i); }
  // mitä yhdistelmästä puuttuu
  missing(look) { return Object.keys(PRICE).filter(c => !this.wears(c, look[c] | 0)).map(c => ({ c, i: look[c] | 0, eur: priceOf(c, look[c] | 0) })); }
  get autos() { return this.list('autot').filter(i => AUTOS[i]); } get gags() { return this.list('pilat').filter(i => GAGS[i]); } get jewels() { return this.list('korut').filter(i => JEWELS[i]); } get houses() { return this.list('talot').filter(i => HOUSES[i]); }
  get rent() { return this.houses.reduce((n, i) => n + HOUSES[i].rent, 0); }
  bonus(look) { const j = JEWELS[(look.chain | 0) - 1]; return j && this.jewels.includes((look.chain | 0) - 1) ? 1 + j.up / 100 : 1; }
  // koko omaisuus: raha ja kaiken ostetun arvo
  wealth(cash) { let n = cash; for (const c in PRICE) PRICE[c].forEach((e, i) => { if (e && this.wears(c, i)) n += e; }); for (const i of this.autos) n += AUTOS[i].eur; for (const i of this.jewels) n += JEWELS[i].eur; for (const i of this.gags) n += GAGS[i].eur; for (const i of this.houses) n += HOUSES[i].eur; for (const i of this.list('ostot')) n += GUNS[i]?.eur || 0; return n; }
}
