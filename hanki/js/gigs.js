// Keikat: kolmella ravintolan vieraalla on aina jokin homma tarjolla, ja sen saa juttelemalla. Palkkio riippuu vaikeudesta ja mapista.
// lv = vaikeus 1–3, eur = palkkio ensimmäisessä mapissa, n = montako kertaa, can = onko tarvittavat varusteet,
// on(e, G) palauttaa, montako askelta tapahtuma vie eteenpäin; -1 nollaa laskurin
import * as THREE from 'three';
const own = i => c => c.wild.own.has(i), armed = c => c.wild.own.size > 0, kill = f => (e, G) => e.kind === 'kill' && f(e, G) ? 1 : 0, air = f => (e, G) => e.kind === 'air' && f(e, G) ? 1 : 0;
// palkkio kasvaa jokaisesta voitetusta pomosta, jotta keikat kannattavat vielä lopussakin
const RISE = [1, 1.6, 2.5, 4, 6, 9, 12, 16, 20];
export const GIGS = [
  { id: 'tanssi', lv: 1, eur: 90, n: 12, sec: 1, inn: 1, fi: ['Tanssijalka', 'Tanssi ravintolassa 12 sekuntia'], en: ['Dancing feet', 'Dance in the restaurant for 12 seconds'], tick: (dt, G) => G.wild.inn() && G.rest.me.dcT ? dt : 0 },
  { id: 'nyrkki', lv: 1, eur: 120, n: 1, inn: 1, can: c => c.rest.fun.open('box'), fi: ['Kovat nyrkit', 'Lyö voimamittariin vähintään 700'], en: ['Iron fists', 'Score at least 700 on the punch machine'], on: e => e.kind === 'box' && e.f >= 700 ? 1 : 0 },
  { id: 'tikka', lv: 1, eur: 140, n: 1, inn: 1, can: c => c.rest.fun.open('dart'), fi: ['Tikkakisa', 'Heitä kolmella tikalla 60 pistettä'], en: ['Darts night', 'Score 60 with three darts'], on: e => e.kind === 'dart' && e.sum >= 60 ? 1 : 0 },
  { id: 'hata', lv: 1, eur: 160, n: 1, fi: ['Hätä ohi', 'Käy vessassa ja tee voltti kahden minuutin sisällä'], en: ['Relieved', 'Visit the toilet, then land a flip within two minutes'], on: (e, G) => { if (e.kind === 'pee') { G.mem = G.time + 120; G.say('gigpee'); } return e.kind === 'air' && e.fl > 0 && G.time < (G.mem || 0) ? 1 : 0; } },
  { id: 'lumi', lv: 1, eur: 170, n: 3, fi: ['Lumisota', 'Osu lumipallolla kolmeen ihmiseen'], en: ['Snowball fight', 'Hit three people with snowballs'], on: e => e.kind === 'throw' && e.id === 'lumi' ? 1 : 0 },
  { id: 'opettaja', lv: 1, eur: 200, n: 1, fi: ['Ylimielinen hiihdonopettaja', 'Aja hiihdonopettaja nurin. Nimi näkyy hänen päänsä yllä'], en: ['Smug ski instructor', 'Knock over the instructor. The name floats overhead'], vip: 1, on: e => (e.kind === 'bump' || e.kind === 'kill') && e.p?.vip ? 1 : 0 },
  { id: 'kolme', lv: 1, eur: 150, n: 1, fi: ['Kolmen kouran hyppy', 'Tee yhdessä hypyssä kolme eri grabia'], en: ['Three hand jump', 'Do three different grabs in one jump'], on: air(e => e.grabs >= 3) },
  { id: 'takaperin', lv: 1, eur: 180, n: 2, fi: ['Väärinpäin', 'Laskeudu kaksi kertaa vähintään 360 takaperin lähtien'], en: ['Wrong way', 'Land two 360s or bigger starting switch'], on: air(e => /^Switch/.test(e.full) && e.rot >= 360) },
  { id: 'reilit', lv: 2, eur: 320, n: 4, fi: ['Teräsmies', 'Reilaa neljä reiliä peräkkäin kaatumatta'], en: ['Steel legs', 'Slide four rails in a row without falling'], on: e => e.kind === 'rail' ? 1 : e.kind === 'crash' ? -1 : 0 },
  { id: 'puhdas', lv: 2, eur: 380, n: 1, fi: ['Ehjänä alas', 'Laske huipulta alas asti kaatumatta ja tee matkalla viisi temppua'], en: ['In one piece', 'Ride top to bottom without a fall and land five tricks'], on: (e, G) => { if (e.kind === 'crash') G.mem = -1; if (e.kind === 'top') G.mem = 0; if ((e.kind === 'air' && e.full || e.kind === 'rail') && G.mem >= 0) G.mem++; if (e.kind === 'down') { const ok = G.mem >= 5; G.mem = -1; return ok ? 1 : 0; } return 0; } },
  { id: 'kanni', lv: 2, eur: 340, n: 1, fi: ['Tuoppi ja tuplavoltti', 'Juo ensin olut ja laskeudu sitten tuplavoltti humalassa'], en: ['Pint and a double', 'Have a beer, then land a double flip while tipsy'], on: air((e, G) => e.fl >= 2 && G.wild.drunk > .02) },
  { id: 'nyrkein', lv: 2, eur: 300, n: 2, fi: ['Paljain käsin', 'Tyrmää kaksi laskijaa nyrkeillä rinteessä. Sukset pois K'], en: ['Bare hands', 'Knock out two skiers with your fists. Skis off: K'], on: kill(e => e.z === 5 && !e.gun) },
  { id: 'paa', lv: 2, eur: 360, n: 3, can: armed, fi: ['Kolme päähän', 'Kaada kolme laskijaa pääosumalla'], en: ['Three heads', 'Take out three skiers with headshots'], on: kill(e => e.z === 4) },
  { id: 'kiekko', lv: 2, eur: 450, n: 1, can: armed, fi: ['Savikiekko', 'Ammu laskija, joka on kesken hypyn'], en: ['Clay pigeon', 'Shoot a skier who is in the middle of a jump'], on: kill(e => e.vair && e.gun) },
  { id: 'kopteri', lv: 2, eur: 420, n: 1, can: c => !!c.store.get('heli', 0), fi: ['Taivaalta temppuun', 'Hyppää kopterista ja laskeudu temppu'], en: ['Out of the sky', 'Jump out of the helicopter and land a trick'], on: air(e => e.heli) },
  { id: 'kassa', lv: 2, eur: 500, n: 1, can: armed, fi: ['Kassakeikka', 'Ryöstä ravintolan kassa ja pakene hissillä huipulle'], en: ['The till job', 'Rob the till and escape up the lift'], on: (e, G) => { if (e.kind === 'rob') { G.mem = 1; G.say('gigrob'); } return e.kind === 'escape' && G.mem ? 1 : 0; } },
  { id: 'snaippi', lv: 3, eur: 900, n: 1, can: own(5), fi: ['Snaippi ilmasta', 'Kaada laskija tarkkuuskiväärillä, kun olet itse ilmassa'], en: ['Airborne sniper', 'Take out a skier with the sniper while you are in the air'], on: kill(e => e.gun === 5 && e.air) },
  { id: 'lennosta', lv: 3, eur: 700, n: 2, can: armed, fi: ['Lennosta', 'Kaada kaksi laskijaa ollessasi itse ilmassa'], en: ['On the fly', 'Take out two skiers while airborne'], on: kill(e => e.gun && e.air) },
  { id: 'grilli', lv: 3, eur: 700, n: 3, can: own(7), fi: ['Grillimestari', 'Grillaa kolme laskijaa liekinheittimellä kaatumatta'], en: ['Grill master', 'Roast three skiers with the flamethrower without falling'], on: (e, G) => e.kind === 'crash' ? -1 : e.kind === 'kill' && e.gun === 7 ? 1 : 0 },
  { id: 'lauma', lv: 3, eur: 850, n: 3, can: own(8), fi: ['Porotokka', 'Kaada yhdellä puhalluksella kolme laskijaa'], en: ['Stampede', 'Take out three skiers with one blow of the horn'], on: (e, G) => { if (e.kind === 'kill' && e.gun === 8) { const go = G.time - (G.mem || -99) > 12; if (go) { G.mem = G.time; G.act.n = 0; } return 1; } return 0; } },
  { id: 'purku', lv: 3, eur: 1000, n: 1, can: c => c.wild.own.has(6) || !!c.store.get('heli', 0), fi: ['Purkutyöt', 'Räjäytä jokin rakennus'], en: ['Demolition', 'Blow up a building'], on: e => e.kind === 'raze' ? 1 : 0 },
  { id: 'tupla', lv: 3, eur: 600, n: 1, fi: ['Tuplacork', 'Laskeudu Double Cork 1080 tai isompi'], en: ['Double cork', 'Land a Double Cork 1080 or bigger'], on: air(e => e.fl >= 2 && e.rot >= 1080) },
  { id: 'linja', lv: 3, eur: 650, n: 1, fi: ['Yhteen putkeen', 'Kerää 12 000 pisteen linja'], en: ['One long line', 'Bank a 12,000 point line'], on: e => e.kind === 'bank' && e.v >= 12000 ? 1 : 0 },
  { id: 'selka', lv: 3, eur: 650, n: 1, can: armed, fi: ['Ase selässä', 'Laskeudu 1080 tai isompi grabilla, ase mukana'], en: ['Slung rifle', 'Land a 1080 or bigger with a grab while carrying a gun'], on: air((e, G) => G.wild.gun && e.rot >= 1080 && e.grabs > 0) },
];
const ASK = {
  tanssi: ['Täällä on kuollut meno. Vedä lattialla jotain, niin mä maksan.', 'This place is dead. Hit the floor and I will pay you.'],
  nyrkki: ['Mun kaveri väittää, ettet saa voimamittarista seitsemääsataa. Mä löin vetoa.', 'My friend says you cannot hit seven hundred on the punch machine. I made a bet.'],
  tikka: ['Hävisin tikassa kolme kertaa putkeen. Heitä sä mun puolesta.', 'I lost at darts three times in a row. Throw for me.'],
  hata: ['Ootko käynyt vessassa? Voltti on paljon kevyempi sen jälkeen, usko pois.', 'Been to the toilet? Flips are much lighter after that, trust me.'],
  lumi: ['Joku heitti mua lumipallolla. En nähnyt kuka, joten osu varmuuden vuoksi kolmeen.', 'Someone hit me with a snowball. I did not see who, so hit three to be sure.'],
  opettaja: ['Se Reijo korjasi mun aurausta koko päivän. Aja se nurin.', 'That Reijo corrected my snowplough all day. Knock him over.'],
  kolme: ['Mä ehdin yhden grabin per hyppy. Näytä, että kolme mahtuu.', 'I get one grab per jump. Show me that three will fit.'],
  takaperin: ['Mun mielestä takaperin on oikein päin. Todista se muillekin.', 'I think backwards is the right way. Prove it to the others.'],
  reilit: ['Kävin reilillä kerran. Vain kerran. Vedä sä neljä putkeen.', 'I tried a rail once. Only once. You do four in a row.'],
  puhdas: ['Kukaan täällä ei ole päässyt ehjänä alas tänään. Ootko sä poikkeus?', 'Nobody here made it down in one piece today. Are you the exception?'],
  kanni: ['Tuoppi ensin, tuplavoltti sitten. Mun lääkäri kielsi, mutta ei sun.', 'Pint first, double flip second. My doctor said no, yours did not.'],
  nyrkein: ['Kaksi tyyppiä kiilasi mut hissijonossa. Hoida se vanhanaikaisesti.', 'Two guys cut me in the lift queue. Settle it the old way.'],
  paa: ['Mulla on lista. Kolme nimeä, ja tähtää korkealle.', 'I have a list. Three names, and aim high.'],
  kiekko: ['Savikiekot loppui, mutta tuolla lentää laskijoita. Ymmärrätkö?', 'We ran out of clay pigeons, but skiers are flying out there. Get it?'],
  kopteri: ['Näin unen, jossa joku putosi kopterista ja veti tempun. Tee siitä totta.', 'I dreamt someone fell from a helicopter and landed a trick. Make it real.'],
  kassa: ['Kokki on mulle velkaa. Tyhjennä kassa ja häivy hissillä.', 'The cook owes me. Empty the till and vanish up the lift.'],
  snaippi: ['Mä väitän, ettei kukaan osu tarkkuuskiväärillä ilmasta. Ole kiltti ja nolaa mut.', 'I say nobody can hit with a sniper in mid-air. Please embarrass me.'],
  lennosta: ['Maasta ampuminen on tylsää. Tee se lennosta, kahdesti.', 'Shooting from the ground is boring. Do it flying, twice.'],
  grilli: ['Keittiöstä loppui kaasu. Sulla on liekinheitin. Mieti sitä.', 'The kitchen ran out of gas. You have a flamethrower. Think about it.'],
  lauma: ['Mun porot on toimettomina. Soita torvea, niin ne saa liikuntaa.', 'My reindeer are bored. Blow the horn and give them some exercise.'],
  purku: ['Kunta ei myönnä purkulupaa. Mä en siis kysynyt mitään, etkä sä kuullut mitään.', 'The council refused a demolition permit. So I asked nothing, and you heard nothing.'],
  tupla: ['Kerroin kaikille, että osaan tuplacorkin. Tee se mun vaatteissa. Tai omissas.', 'I told everyone I can do a double cork. Do it in my clothes. Or yours.'],
  linja: ['Tuomari mussa kaipaa yhtä pitkää linjaa. Kaksitoista tuhatta tai mä nukahdan.', 'The judge in me wants one long line. Twelve thousand or I fall asleep.'],
  selka: ['Ase selässä, grabi kiinni, tuhatkahdeksankymmentä. Mä kuvaan.', 'Gun on your back, grab locked, ten eighty. I will film.'],
}, YES = [['Hieno homma! Rahat tulee heti, kun se on tehty.', 'Great! You get paid the moment it is done.'], ['Tiesin, että susta on tähän.', 'I knew you were the one.'], ['Mä en sitten tunne sua, jos jotain sattuu.', 'If anything happens, I do not know you.']], NO = [['No, mieti vielä. Mä istun tässä.', 'Well, think about it. I will be here.'], ['Kysyn sitten joltain rohkeammalta.', 'I will ask someone braver.']], YET = [['Homma on vielä kesken.', 'The job is not done yet.'], ['Älä mua katso, hommiin siitä.', 'Do not look at me, get to work.']], THX = [['Sä teit sen! Tässä rahat.', 'You did it! Here is the money.']], one = L => L[Math.floor(Math.random() * L.length)];
const by = id => GIGS.find(g => g.id === id), SAY = { gigpee: ['Helpotti! Nyt voltti kahden minuutin sisällä', 'Relief! Now a flip within two minutes'], gigrob: ['Kassa tyhjä! Nyt hissillä huipulle', 'Till is empty! Now up the lift'], done: ['Keikka tehty', 'Gig done'], none: ['Ei keikkaa', 'No gig'], cur: ['KEIKKA', 'GIG'], fee: ['Palkkio', 'Pays'], on: ['kesken', 'in progress'], ohje: ['Hiihdonopettaja Reijo', 'Instructor Reijo'] };
export class Gigs {
  constructor(o) { this.v = new THREE.Vector3(); Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.time = 0; this.mem = 0; const a = this.store.get('keikka', null); this.act = a && by(a.id) ? a : null; this.e = document.createElement('div'); this.e.className = 'gig'; this.e.hidden = true; document.body.append(this.e); this.key = ''; this.atTop = false; }
  T(k) { return SAY[k][this.opt.lang === 'fi' ? 0 : 1]; }
  say(k) { this.ui.toast(this.T(k)); }
  fee(g) { const k = g.eur * this.rate() * RISE[Math.max(0, Math.min(RISE.length - 1, this.store.get('sil', 0)))], s = k < 1000 ? 10 : k < 10000 ? 100 : 500; return Math.round(k / s) * s; }
  // kolme tarjousta: yksi kustakin vaikeudesta, vain sellaisia, joihin varusteet riittävät
  offers() {
    const ok = g => !g.can || g.can(this), last = this.store.get('keikat', []); let L = (this.L || this.store.get('tarjous', [])).map(by).filter(g => g && ok(g)); if (L.length < 3) { L = [1, 2, 3].map(lv => { const c = GIGS.filter(g => g.lv === lv && ok(g)), f = c.filter(g => !last.includes(g.id)), p = f.length ? f : c; return p[Math.floor(Math.random() * p.length)]; }); this.L = L.map(g => g.id); this.store.set('tarjous', this.L); } return L;
  }
  // kuka vieraista tarjoaa mitäkin: antaja vaihtuu vain, jos hän kuolee, lähtee tai suuttuu
  assign() {
    const R = this.rest, free = g => g && !g.dead && !g.away && !g.hide && !(g.mad > 0), all = [...R.guests.filter(g => g !== R.croupier && g !== R.croup2 && g !== R.fun.kup?.d && g !== R.fun.sha?.d && !R.fun.bj?.bots.has(g.i)), R.stroll], L = this.offers(), W = this.who ||= new Map(); for (const [id, g] of W) if (!free(g) || !L.some(o => o.id === id)) W.delete(id);
    for (const o of L) if (!W.has(o.id)) { const c = all.filter(g => free(g) && ![...W.values()].includes(g)); if (c.length) W.set(o.id, one(c)); }
  }
  giver(g) { for (const [id, o] of this.who || []) if (o === g) return by(id); return null; }
  ask(p) {
    const g = this.giver(p), F = this.rest.fun; if (!g) return; if (this.act?.id === g.id) { F.say(p, one(YET), 3.5); return; } F.say(p, ASK[g.id], 9);
    const o = this.act && by(this.act.id), s = l => `${g[l][1]}. ${SAY.fee[l === 'fi' ? 0 : 1]} ${this.fee(g).toLocaleString('fi')}\u00a0€${o ? (l === 'fi' ? '. Nykyinen keikka vaihtuu: ' : '. Replaces your current gig: ') + o[l][0] : ''}`;
    this.ui.orderMenu([{ fi: g.fi[0], en: g.en[0], dfi: s('fi'), den: s('en') }], i => { if (!this.wild.inn()) return; if (i == null) { F.say(p, one(NO)); return; } this.take(g); F.say(p, one(YES), 3.5); }, 'r_gig', 'r_gigno', true); const q = document.createElement('p'); q.className = 'quote'; q.textContent = ASK[g.id][this.opt.lang === 'fi' ? 0 : 1]; document.querySelector('#order h2')?.before(q);
  }
  // huutomerkki keikan antajan pään päällä; kesken olevan keikan antajalla kolme pistettä
  marks(cam) {
    const T = performance.now(); if (!(T < this.asT)) { this.asT = T + 300; this.assign(); } const M = this.M ||= [0, 1, 2].map(() => { const e = document.createElement('i'); e.className = 'ask'; e.hidden = true; document.getElementById('tags').append(e); return e; }), W = [...(this.who || [])], F = this.rest.fun, off = this.rest.panic || this.rest.wc || F.game;
    M.forEach((e, i) => { const [id, g] = W[i] || [], f = g?.w.out; let h = off || !f || F.said.some(s => s.g === g); if (!h) { const v = this.v.set(f[14], f[15] + .42, f[16]).project(cam); h = v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1.05; if (!h) { e.style.transform = `translate(${((v.x * .5 + .5) * innerWidth).toFixed(1)}px,${((.5 - v.y * .5) * innerHeight + Math.sin(T * .004 + i) * 4).toFixed(1)}px) translate(-50%,-100%)`; const on = this.act?.id === id; e.textContent = on ? '…' : '!'; e.classList.toggle('on', on); } } e.hidden = h; });
  }
  unmark() { for (const e of this.M || []) e.hidden = true; }
  take(g) { if (this.act?.id === g.id) return; this.vip(null); this.act = { id: g.id, n: 0 }; this.mem = g.id === 'puhdas' ? -1 : 0; this.save(); this.snd.tick(); this.ui.toast(g[this.opt.lang][0] + '  +' + this.fee(g) + ' €'); }
  save() { this.store.set('keikka', this.act); }
  // hiihdonopettaja: yksi laskijoista saa nimen ja punaisen asun, kunnes keikka on ohi
  vip(b) { const o = this.vb; if (o && o !== b) { o.vip = false; o.name = o.name0; o.look = o.look0; this.wear(o); this.vb = null; } if (b && !this.vb) { this.vb = b; b.vip = true; b.name0 = b.name; b.look0 = b.look; b.name = this.T('ohje'); b.look = { ...b.look, jacket: 6, pants: 7, fit: undefined }; this.wear(b); } }
  emit(e) { if (e.kind === 'down') this.atTop = false; if (e.kind === 'crash') this.near = false; const a = this.act, g = a && by(a.id); if (!g?.on) return; const k = g.on(e, this); if (!k) return; if (k < 0) { if (a.n) { a.n = 0; this.save(); } return; } this.step1(g, k); }
  step1(g, k) { const a = this.act; a.n += k; if (a.n >= g.n - 1e-6) { this.finish(g); return; } if (!g.sec) { this.save(); this.snd.tick(); } }
  finish(g) { const n = this.fee(g), p = this.wild.inn() && this.who?.get(g.id); if (p && !p.dead && !p.away) this.rest.fun.say(p, THX[0], 3.5); this.vip(null); this.act = null; this.save(); this.L = null; this.store.set('tarjous', []); this.store.set('keikat', [g.id, ...this.store.get('keikat', [])].slice(0, 6)); this.rest.fun.pay(n); this.snd.bank('win', .55); setTimeout(() => this.snd.bank(), 240); this.ui.trick(this.T('done'), 0, `${g[this.opt.lang][0]}   +${n.toLocaleString('fi')} €`); this.ui.toast(`${this.T('done')}: +${n.toLocaleString('fi')} €`); }
  update(dt, play, d, len) {
    this.time += dt; const a = this.act, g = a && by(a.id); if (play && !this.wild.inn()) { if (d < 40) { if (!this.near) { this.near = this.atTop = true; this.emit({ kind: 'top' }); } } else this.near = false; if (this.atTop && d > len) this.emit({ kind: 'down' }); }
    if (g?.tick && play) { const k = g.tick(dt, this); if (k) { this.step1(g, k); } } if (g?.vip && play && !this.wild.inn()) { const L = this.bots(); if (this.vb && !L.includes(this.vb)) this.vb = null; if (!this.vb) { const b = L.find(b => b.on && !b.gone); if (b) this.vip(b); } }
    // paikka tarinalistan alla, jonka korkeus vaihtelee ja jonka saa piiloon
    if (!this.e.hidden && (this.posT = (this.posT || 0) - dt) <= 0) { this.posT = .25; const q = document.querySelector('.quest'), b = q ? q.getBoundingClientRect() : null, y = Math.round(b && b.height ? b.bottom + 10 : 20); if (y !== this.y) { this.y = y; this.e.style.top = y + 'px'; } }
    const c = this.act && by(this.act.id), key = c && play && !this.wild.silbon ? c.id + Math.floor(this.act.n) + this.opt.lang : ''; if (key === this.key) return; this.key = key; this.e.hidden = !key; if (!key) return; const b = document.createElement('b'), s = document.createElement('span'), u = document.createElement('u'); b.textContent = `${this.T('cur')}  ${c.n > 1 ? Math.floor(this.act.n) + ' / ' + c.n : ''}`; s.textContent = c[this.opt.lang][1]; u.textContent = `+${this.fee(c).toLocaleString('fi')} €`; this.e.replaceChildren(b, s, u);
  }
}
