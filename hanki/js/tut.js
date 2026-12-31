// Harjoittelu: oikeassa rinteessä, yksi asia kerrallaan. Seuraava kohta aukeaa vasta, kun laskija on tehnyt edellisen itse.
import { keyText } from './binds.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
// napit: k = näppäimistö, p = ohjain, t = puhelin. "+" ja "/" piirretään tekstinä, muu nappina
const POP = { k: ['Välilyönti', 'Space'], p: 'A', t: ['Hyppy', 'Pop'] }, SIDE = { k: 'A / D', p: ['Vasen tatti', 'Left stick'], t: ['Tatti sivulle', 'Stick sideways'] };
const S = [
  { id: 'turn', at: 'flat', v: 7, keys: [SIDE], fi: ['Käänny', 'Käänny kumpaankin suuntaan. Mitä kauemmin pidät, sitä jyrkempi käännös.'], en: ['Turn', 'Turn both ways. The longer you hold, the sharper the turn.'] },
  { id: 'tuck', at: 'flat', v: 5, keys: [{ k: 'W', p: 'RT', t: ['Tatti ylös', 'Stick up'] }], fi: ['Ota vauhtia', 'Mene kyykkyyn ja pidä. Kaksi nopeaa painallusta antaa lisäpotkun.'], en: ['Pick up speed', 'Tuck and hold. Two quick taps give an extra push.'] },
  { id: 'brake', at: 'flat', v: 13, keys: [{ k: 'S', p: 'LT', t: ['Tatti alas', 'Stick down'] }], fi: ['Jarruta', 'Pidä, kunnes pysähdyt kokonaan.'], en: ['Brake', 'Hold until you stop completely.'] },
  { id: 'pop', at: 'flat', v: 9, keys: [POP], fi: ['Ponnista', 'Pidä nappia pohjassa ja päästä irti. Hyppy lähtee, kun päästät.'], en: ['Pop', 'Hold the button, then let go. You jump when you release.'] },
  { id: 'jump', at: 'easy', keys: [POP], fi: ['Hyppää hyppyristä', 'Laske suoraan kohti hyppyriä. Pidä nappia ylämäessä ja päästä nokalla.'], en: ['Hit a kicker', 'Ride straight at the kicker. Hold on the way up and release at the lip.'] },
  { id: 'spin', at: 'easy', keys: [SIDE], fi: ['Pyöri', 'Hyppää samasta hyppyristä ja pidä suuntaa pohjassa ilmassa, kunnes olet pyörinyt vähintään 180 astetta.'], en: ['Spin', 'Hit the same kicker and hold a direction in the air until you have spun at least 180.'] },
  { id: 'grab', at: 'easy', keys: [{ k: 'Q / E / R / C / Y / Z', p: 'X / Y / B', t: 'Blunt / Mute / Tail' }], fi: ['Tartu sukseen', 'Pidä mitä tahansa grabia ilmassa. Pidempi ote antaa enemmän pisteitä.'], en: ['Grab', 'Hold any grab in the air. A longer hold scores more.'] },
  { id: 'flip', at: 'big', keys: [{ k: 'W / S', p: ['Tatti ylös / alas', 'Stick up / down'], t: ['Tatti ylös / alas', 'Stick up / down'] }], fi: ['Tee voltti', 'Isompi hyppyri. Paina ilmassa: ylös vie etuvolttiin, alas takavolttiin. Päästä irti, niin peli viimeistelee voltin.'], en: ['Flip', 'A bigger kicker. In the air, up is a front flip and down a back flip. Let go and the game finishes it.'] },
  { id: 'cork', at: 'big', keys: [{ k: 'S + A / D', p: ['Tatti alas ja sivulle', 'Stick down and sideways'], t: ['Tatti alas ja sivulle', 'Stick down and sideways'] }], fi: ['Tee cork', 'Takavoltti ja kierre yhtä aikaa. Paina suuntaa ja takavolttia samalla hetkellä heti ilmassa.'], en: ['Cork', 'A back flip and a spin at once. Press both together right after takeoff.'] },
  { id: 'rail', at: 'rail', keys: [POP], fi: ['Laske reili', 'Laske suoraan reiliä kohti ja ponnista juuri ennen sitä. Tasapaino pysyy itsestään, joten odota loppuun asti.'], en: ['Slide a rail', 'Ride straight at the rail and pop just before it. Balance is automatic, so stay on to the end.'] },
  { id: 'butter', at: 'flat', v: 9, keys: [{ k: 'Shift + W', p: ['LB + tatti ylös', 'LB + stick up'], t: ['Blunt + tatti ylös', 'Blunt + stick up'] }, SIDE], fi: ['Butter', 'Nouse suksien kärjille lumella ja pyöri samalla puoli kierrosta. Päästä sitten irti.'], en: ['Butter', 'Rise onto your ski tips on the snow and spin half a turn. Then let go.'] },
  { id: 'again', at: 'flat', v: 9, free: 1, keys: [{ k: 'T', p: 'View', t: ['Alkuun', 'Restart'] }], fi: ['Palaa alkuun', 'Kun haluat yrittää samaa uudestaan, tämä nappi vie takaisin lähtöpaikkaan.'], en: ['Restart', 'When you want another try, this button takes you back to your start.'] },
  { id: 'foot', at: 'flat', v: 1, keys: [{ k: 'K', p: 'L3', t: ['Sukset', 'Skis'] }], fi: ['Kävele', 'Ota sukset pois, kävele pari askelta ja laita sukset takaisin samalla napilla.'], en: ['Walk', 'Take the skis off, walk a few steps and put them back on with the same button.'] },
  { id: 'map', at: 'flat', v: 1, keys: [{ k: 'M', p: ['Ristiohjain ylös pitkään', 'Hold D-pad up'], t: ['Kartta', 'Map'] }], fi: ['Avaa kartta', 'Kartasta siirryt mihin tahansa kohtaan, johon asti olet jo laskenut. Avaa ja sulje se.'], en: ['Open the map', 'From the map you can jump to any spot you have already reached. Open it and close it.'] },
  { id: 'rest', at: 'lodge', keys: [{ k: 'W  A  S  D', p: ['Vasen tatti', 'Left stick'], t: ['Tatti', 'Stick'] }], fi: ['Laske ravintolaan', 'Ravintola on rinteen alapäässä. Seuraa nuolta ja laske ovelle.'], en: ['Ride to the restaurant', 'The restaurant is at the bottom. Follow the arrow and ride to the door.'], fk: [' Myöhemmin pääset sinne suoraan napista G.', ' Later, G takes you straight there.'] },
  { id: 'gun', keys: [POP], fi: ['Ota ilmainen kivääri', 'Kävele takan luo. Kivääri roikkuu takan päällä. Sen vieressä näkyy, mitä nappia painetaan.'], en: ['Take the free rifle', 'Walk to the fireplace. The rifle hangs above it, and a hint shows which button to press.'] },
  { id: 'shoot', at: 'flat', v: 1, gun: 1, keys: [{ k: ['Hiiri', 'Mouse'], p: 'RT', t: ['Ammu', 'Shoot'] }], fi: ['Ammu', 'Kivääri on nyt sinun. Tähtää minne haluat ja ammu.'], en: ['Shoot', 'The rifle is yours now. Aim anywhere and fire.'] },
  { id: 'bag', at: 'flat', v: 1, kb: 1, keys: [{ k: 'I' }], fi: ['Avaa reppu', 'Reppuun mahtuu ruokaa ja juomaa, jotka parantavat. H käyttää niistä parhaan heti, ja numerot vaihtavat tavaraa. Avaa ja sulje reppu.'], en: ['Open the backpack', 'It holds food and drinks that heal you. H uses the best one at once, and the numbers switch items. Open it and close it.'] },
];
const T = {
  fi: { head: 'HARJOITTELU', skip: 'Ohita kohta', stop: 'Lopeta', hi: 'Opettele peli', hi2: 'Noin viisi minuuttia. Teet jokaisen liikkeen itse, ja seuraava aukeaa, kun edellinen onnistuu.', go: 'Aloita', load: 'Pidä pohjassa', now: 'PÄÄSTÄ NYT', done: ['Hyvä!', 'Juuri noin!', 'Onnistui!', 'Siistiä!'], fall: 'Kaaduit. Uusi yritys', miss: 'Ohi meni. Uusi yritys', spin: 'Pidä pohjassa pidempään', grab: 'Pidä grabia hetki ilmassa', flip: 'Paina heti, kun olet ilmassa', cork: 'Paina molempia heti, kun olet ilmassa', rail: 'Pysy reilillä loppuun asti', rail0: 'Tähtää suoraan reiliin', other: 'Hyvä! Nyt toiseen suuntaan', back: 'Laita sukset takaisin', walk: 'Kävele pari askelta', close: 'Sulje samalla napilla', end: 'Valmis! Osaat pelin', end2: ['Temput tuovat rahaa: 100 pistettä on 1 euro. Rahalla ostat aseita, eväitä ja suojaa.', 'Joka mapissa on pomo. Kun kaadat sen, seuraava mappi aukeaa. Tehtävälista vasemmalla kertoo, mitä tehdään seuraavaksi.', 'Tab näyttää napit milloin vain. Kaverit pyydät mukaan valikon Kaverit-sivulta.'], end2t: ['Temput tuovat rahaa: 100 pistettä on 1 euro. Rahalla ostat aseita, eväitä ja suojaa.', 'Joka mapissa on pomo. Kun kaadat sen, seuraava mappi aukeaa. Tehtävälista vasemmalla kertoo, mitä tehdään seuraavaksi.', 'Kaverit pyydät mukaan valikon Kaverit-sivulta.'], play: 'Pelaamaan' },
  en: { head: 'TRAINING', skip: 'Skip this', stop: 'Quit', hi: 'Learn the game', hi2: 'About five minutes. You do every move yourself, and the next one opens when you get it.', go: 'Start', load: 'Hold it', now: 'RELEASE NOW', done: ['Nice!', 'Just like that!', 'You got it!', 'Clean!'], fall: 'You fell. Try again', miss: 'Missed it. Try again', spin: 'Hold it longer', grab: 'Hold the grab for a moment in the air', flip: 'Press right after takeoff', cork: 'Press both right after takeoff', rail: 'Stay on to the end of the rail', rail0: 'Aim straight at the rail', other: 'Good! Now the other way', back: 'Put the skis back on', walk: 'Walk a few steps', close: 'Close it with the same button', end: 'Done! You know the game', end2: ['Tricks earn money: 100 points is 1 euro. Spend it on guns, food and armour.', 'Every map has a boss. Take it down and the next map opens. The task list on the left shows what to do next.', 'Tab shows the keys at any time. Invite friends from the Friends page in the menu.'], end2t: ['Tricks earn money: 100 points is 1 euro. Spend it on guns, food and armour.', 'Every map has a boss. Take it down and the next map opens. The task list on the left shows what to do next.', 'Invite friends from the Friends page in the menu.'], play: 'Play' },
};
// Sopivat paikat etsitään joka mapista laskemalla liike läpi ilman kuvaa: se, mitä pyydetään, onnistuu varmasti.
export function spots(W, Rider) {
  const run = (x, d, v, ctl) => { const r = new Rider(), i = { x: 0, y: 0, pop: false, grab: null }, E = []; r.reset({ x, d, yaw: W.yawAt(d), v }); for (let n = 0; n < 1300 && r.mode !== 'crash'; n++) { i.x = i.y = 0; i.pop = false; ctl(r, i); r.step(i, 1 / 120); E.push(...r.events); r.events.length = 0; if (E.some(e => e.t === 'railEnd' || (e.t === 'land' && !e.small))) break; } return { land: E.find(e => e.t === 'land' && !e.small), rail: E.find(e => e.t === 'rail'), end: E.find(e => e.t === 'railEnd'), crash: E.some(e => e.t === 'crash') }; };
  const o = { flat: null, easy: null, big: null, rail: null }, lok = new Map(), tyhja = [], free = (x, d, m = 1.8) => W.onFeature(x, d) < .05 && !(lok.get(Math.floor(d / 4)) || tyhja).some(b => Math.hypot(b.x - x, b.d - d) < b.r + m) && !W.rails.some(q => d > q.d - 4 && d < q.d1 + 3 && Math.abs(q.x - x) < 2.2) && !W.tunnels.some(t => d > t.d - 8 && d < t.d + t.L + 3);
  // esteet lokeroihin mäen pituuden mukaan (tuhansia puita): muuten ensimmäinen aloitus seisoo sekunteja
  for (const b of W.obstacles) for (let k = Math.floor((b.d - b.r - 1.8) / 4); k <= Math.floor((b.d + b.r + 1.8) / 4); k++) lok.has(k) ? lok.get(k).push(b) : lok.set(k, [b]);
  // tyhjä suora: leveä kaista ilman hyppyreitä, reilejä ja esteitä
  for (const wide of [8, 5, 3]) { const lim = W.HALF - wide - 2; for (let u = 0; u <= lim; u += 3) for (const c of u ? [u, -u] : [0]) { let a = null; for (let d = 6; d < W.LEN - 45; d += 2) { const h = q => W.height(W.cx(q) + c, q); let ok = Math.abs(h(d) - 2 * h(d + 2) + h(d + 4)) < .45; for (let s = -wide; s <= wide && ok; s += 2) ok = free(W.cx(d) + c + s, d, 1); if (!ok || d >= W.LEN - 48) { if (a != null && (!o.flat || d - a > (o.flat.end - o.flat.d) * 1.15)) o.flat = { d: a, x: W.cx(a) + c, end: d }; a = null; } else a ??= d; } } if (o.flat && o.flat.end - o.flat.d > 90) break; }
  const all = W.features.filter(f => f.lip && f.style && f.lip > 20 && f.end < W.LEN - 20 && Math.abs(f.x - W.cx(f.lip)) < W.HALF).sort((a, b) => a.lip - b.lip), K = all.some(f => !f.mega) ? all.filter(f => !f.mega) : all, v = 11;
  for (const f of K) { const d = Math.max(4, f.d0 - (f.mega ? 74 : 36)); if (!free(f.x, d)) continue; const pop = (r, i) => { i.pop = r.mode === 'ground' && r.d > f.lip - 8 && r.d < f.lip - .5; }, q = { d, x: f.x, lip: f.lip, from: f.d0, end: f.end + 12 }, a = run(f.x, d, v, pop); if (!a.land || a.crash || a.land.q < .8) continue; const c = run(f.x, d, v, () => 0); if (c.crash || !c.land) continue; const air = a.land.air;
    if (!o.easy && air > 1.25 && (air < 2.7 || f.mega)) { const s = run(f.x, d, v, (r, i) => { pop(r, i); if (r.mode === 'air' && r.d > f.lip - 1) i.x = 1; }); if (s.land && !s.crash && s.land.rot >= 180) o.easy = q; }
    if (!o.big && air > 1.9) { const s = run(f.x, d, v, (r, i) => { pop(r, i); if (r.mode === 'air' && r.d > f.lip - 1 && r.airT < .9) i.y = -1; }), t = run(f.x, d, v, (r, i) => { pop(r, i); if (r.mode === 'air' && r.d > f.lip - 1 && r.airT < .9) { i.y = -1; i.x = 1; } }); if (s.land?.fl && !s.crash && t.land?.fl && !t.crash) o.big = q; } if (o.easy && o.big) break; }
  o.easy ||= o.big; o.big ||= o.easy;
  const R = W.rails.filter(q => q.d > 26 && q.d1 - q.d > 14 && q.d1 - q.d < 50 && Math.abs(q.x - W.cx(q.d)) < W.HALF).sort((a, b) => (a.kind === 'box' ? 0 : 1) - (b.kind === 'box' ? 0 : 1) || a.d - b.d);
  for (const q of R) { const d = Math.max(4, q.d - 26); if (!free(q.x, d)) continue; const a = run(q.x, d, 9, (r, i) => { i.pop = r.mode === 'ground' && r.d > q.d - 8 && r.d < q.d - 1.4; }); if (a.rail && a.end && !a.crash) { o.rail = { d, x: q.x, lip: q.d - 1, end: q.d1 + 8, v: 9 }; break; } }
  { let d = W.LEN - 62, x = W.cx(d); for (let i = 0; i < 40 && !free(x, d); i++) { x = W.cx(d) + ((i % 5) - 2) * 3; if (i % 5 === 4) d += 2; } o.lodge = { d, x, end: 1e9 }; }
  return o;
}
export class Tut {
  // o: store, opt, ui, snd, W, Rider, r, wild, now() = tila, place(paikka, vauhti), done(valmis)
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.on = false; this.held = false; this.i = 0; this.e = el('section', 'koulu'); this.e.hidden = true; document.body.append(this.e); }
  get mode() { return this.ui.pad ? 'p' : this.ui.isTouch ? 't' : 'k'; }
  get s() { return S[this.i]; }
  t(k) { return T[this.opt.lang][k]; }
  start() { this.P = spots(this.W, this.Rider); this.map = this.W.MAP.id; this.on = true; document.body.classList.add('tutor'); this.L = S.filter(s => !(s.kb && this.mode !== 'k') && (!s.at || this.P[s.at]) && !(s.id === 'gun' && this.wild.own.size)); this.n = 0; this.fails = 0; this.end = false; this.intro = true; this.i = S.indexOf(this.L[0]); this.enter(); }
  stop(ok) { if (!this.on) return; this.on = this.held = false; this.e.hidden = true; document.body.classList.remove('tutor', 'tuthold'); this.store.set('tut', 1); this.done(ok); }
  skip() { if (!this.on) return; if (this.end) { this.stop(true); return; } if (this.intro) { this.press(); return; } if (this.s.id === 'rest' && this.L[this.n + 1]?.id === 'gun') this.n++; this.next(); }
  next() { this.n++; this.fails = 0; if (this.n >= this.L.length) { this.end = true; this.held = true; this.place(this.P.flat || { d: 6, x: 0 }, 0); this.draw(); return; } this.i = S.indexOf(this.L[this.n]); this.enter(); }
  // uusi kohta: tyhjällä suoralla lasku jatkuu katkotta, hyppyrillä ja reilillä odotetaan lähtölupaa
  enter(again) {
    const s = this.s, p = this.P[s.at]; this.c = { l: 0, r: 0, t: 0, w: 0 }; this.ok = 0; this.msg = again || ''; this.cue = ''; this.bad = 0; const n = this.now();
    if (p) { const flow = !again && !this.intro && s.at === 'flat' && this.last === 'flat' && !n.inn && !n.lf && !n.wk && n.mode === 'ground' && this.r.d < p.end - 50 && s.v <= this.r.speed + 6; if (!flow) this.place(p, s.v ?? p.v ?? 11); this.held = !flow && !again; if (s.at !== 'flat' || (this.mode === 't' && !again)) this.held = true; }
    else this.held = false; this.last = s.at; if (s.gun) { this.arm(); this.c.s = this.wild.shots | 0; } this.draw();
  }
  press() { if (!this.held) return false; if (this.end) { this.stop(true); return true; } this.held = false; this.intro = false; this.snd.tick(); this.draw(); return true; }
  good() { if (this.ok) return; this.ok = 1.15; this.msg = ''; this.cue = ''; this.say = this.t('done')[this.n % 4]; this.snd.bank('win', .4); this.draw(); }
  fail(k) { if (this.ok || this.bad) return; this.fails++; this.bad = k === 'fall' ? 1.5 : .7; this.msg = this.t(k); this.cue = ''; this.draw(); }
  tell(k) { const m = k ? this.t(k) : ''; if (m !== this.msg) { this.msg = m; this.draw(); } }
  hint(k) { if (k !== this.cue) { this.cue = k; this.draw(); } }
  // pelin tapahtumat: ponnistus, alastulo, reili, butter ja kaatuminen
  see(E) {
    if (!this.on || this.held || this.end || this.ok || this.bad) return; const id = this.s.id, jump = ['jump', 'spin', 'grab', 'flip', 'cork'].includes(id);
    for (const e of E) {
      if (e.t === 'crash') { if (id !== 'rest' && id !== 'shoot') this.fail('fall'); return; }
      if (id === 'pop' && e.t === 'pop') return this.good();
      if (id === 'butter' && e.t === 'butter' && (e.rot >= 180 || e.time > 1)) return this.good();
      if (id === 'rail') { if (e.t === 'rail') this.c.on = 1; if (e.t === 'railEnd') return e.full ? this.good() : this.fail('rail'); }
      if (jump && e.t === 'land' && !e.small && this.r.d > this.P[this.s.at].lip) { const okay = id === 'jump' || (id === 'spin' ? e.rot >= 180 : id === 'grab' ? Object.keys(e.grabs || {}).length > 0 : id === 'flip' ? e.fl >= 1 : e.fl >= 1 && (e.mix > .3 || e.rot >= 180)); return okay ? this.good() : this.fail(id); }
    }
  }
  did(k) { if (this.on && !this.held && !this.ok && !this.end && this.s.id === 'again' && k === 'again') this.good(); else if (this.on && k === 'again' && !this.end) { this.c = { l: 0, r: 0, t: 0, w: 0 }; this.bad = 0; this.msg = ''; this.cue = ''; this.draw(); } }
  step(dt, inp) {
    if (!this.on) return; const n = this.now(), r = this.r, s = this.s, id = s.id, c = this.c; if (n.busy) return; if (n.boss || this.W.MAP.id !== this.map) { this.stop(false); return; }
    const show = n.state === 'play' && !n.ordering; if (this.e.hidden === show) this.e.hidden = !show; const mk = this.mode + this.opt.lang; if (mk !== this.mk) { this.mk = mk; this.draw(); } document.body.classList.toggle('tuthold', this.held);
    if (this.held) return;
    if (this.ok) { if ((this.ok -= dt) <= 0 && n.mode !== 'air' && n.mode !== 'rail' && !(id === 'rest' && !n.inn)) this.next(); else if (this.ok <= 0) this.ok = .05; return; }
    if (this.bad) { if (n.state === 'play' && (this.bad -= dt) <= 0) this.enter(this.msg); return; }
    if (id === 'map') { if (n.map) c.t = 1; else if (c.t) return this.good(); } if (id === 'bag') { if (n.bag) c.t = 1; else if (c.t) return this.good(); }
    if (n.state !== 'play') return; const p = this.P[s.at], gr = n.mode === 'ground' && !n.wk;
    if (id === 'gun') { if (this.wild.own.size) this.good(); else if (!n.inn) { this.n = this.L.findIndex(q => q.id === 'rest'); this.i = S.indexOf(this.L[this.n]); this.enter(); } return; }
    if (id === 'rest') { if (n.inn) this.good(); else if (n.lf) this.fail('miss'); return; }
    if (n.inn || n.lf || n.fly) { this.fail('miss'); return; }
    if (id === 'turn' && gr) { if (inp.x < -.3) c.l += dt; if (inp.x > .3) c.r += dt; if (c.l > .55 && c.r > .55) return this.good(); if (c.l > .55 || c.r > .55) this.tell('other'); }
    if (id === 'tuck' && gr) { c.t = inp.y > .5 ? c.t + dt : 0; if (c.t > 1.3) return this.good(); }
    if (id === 'brake' && gr) { if (inp.y < -.4) c.t += dt; if (c.t > .5 && r.speed < 1) return this.good(); }
    if (id === 'shoot' && (this.wild.shots | 0) > c.s) return this.good();
    if (id === 'foot') { if (n.wk) { c.on = 1; c.w += Math.hypot(inp.x, inp.y) > .3 ? dt : 0; this.tell(c.w > .7 ? 'back' : 'walk'); } else if (c.on && gr) return c.w > .7 ? this.good() : this.tell('walk'); }
    // ajoitus: milloin pidetään ja milloin päästetään
    c.all = (c.all || 0) + dt; if (p?.lip && gr && (Math.abs(r.pos.x - p.x) > 15 || c.all > 20 || r.d < p.d - 12)) return this.fail(id === 'rail' ? 'rail0' : 'miss');
    if (p?.lip) { const L = p.lip - r.d, k = gr && L > 0 && Math.abs(r.pos.x - p.x) < 5 ? L < Math.max(2.4, r.speed * .26) ? 'now' : L < Math.max(11, r.speed * .95) ? 'load' : '' : ''; this.hint(k); if (r.d > p.end && !(id === 'rail' && c.on)) return this.fail(id === 'rail' ? 'rail0' : 'miss'); if (id === 'rail' && r.d > p.end + 6) return this.fail('rail0'); if (r.speed < .6 && gr && (c.t += dt) > 4) return this.fail('miss'); }
    else if (p && !n.wk && n.mode !== 'crash' && (r.d > p.end - 4 || Math.abs(this.W.lat(r.pos.x, r.d)) > this.W.HALF + 6 || r.d < p.d - 15)) { const m = this.msg; this.place(p, s.v || 7); this.msg = m; this.c.t = 0; }
  }
  keys(s) { const m = this.mode, l = this.opt.lang === 'fi' ? 0 : 1, d = el('div', 'kk'); s.keys.forEach((K, i) => { let k = K[m] ?? K.k; if (Array.isArray(k)) k = k[l]; if (i) d.append(el('span', '', '+')); k.split(/( {2}| \+ | \/ )/).forEach(w => { const x = w.trim(); if (x) d.append(el(/^[+/]$/.test(x) ? 'span' : 'kbd', '', m === 'k' ? keyText(x) : x)); }); }); return d; }
  draw() {
    const e = this.e, s = this.s, l = this.opt.lang, box = el('div', 'kbox'), btn = (c, k, f) => { const b = el('button', c, this.t(k)); b.onclick = () => { b.blur(); f(); }; return b; }, m = this.mode, sp = m === 'p' ? 'A' : m === 't' ? null : keyText(l === 'fi' ? 'Välilyönti' : 'Space'), go = k => { const b = btn('go', k, () => this.press()); if (sp) b.append(el('kbd', '', sp)); return b; };
    e.className = 'koulu' + (this.held ? ' iso' : s.at && !this.end ? ' lean' : '') + (this.ok ? ' ok' : this.bad ? ' bad' : ''); const h = el('h3', '', this.t('head')); if (!this.end) h.append(el('span', '', `${this.n + 1} / ${this.L.length}`)); const bar = el('div', 'kp'); bar.append(el('i')); bar.firstChild.style.transform = `scaleX(${(this.end ? this.L.length : this.n + (this.ok ? 1 : 0)) / this.L.length})`;
    if (this.end) { box.append(h, bar, el('h2', '', this.t('end')), ...this.t(m === 'k' ? 'end2' : 'end2t').map(x => el('p', '', m === 'k' ? keyText(x) : x)), go('play')); }
    else if (this.intro) { const r = el('div', 'row'); r.append(go('go'), btn('no', 'stop', () => this.stop(false))); box.append(h, bar, el('h2', '', this.t('hi')), el('p', '', this.t('hi2')), r); }
    else { const r = el('div', 'row'); box.append(h, bar, el('h2', '', this.ok ? this.say : s[l][0])); if (!this.ok) { box.append(this.keys(s), el('p', '', m === 'k' ? keyText(s[l][1] + (s.fk?.[l === 'fi' ? 0 : 1] || '')) : s[l][1])); if (this.msg) box.append(el('p', 'msg', this.msg)); if (this.held) r.append(go('go')); const k = btn('no', 'skip', () => this.skip()); if (m === 'k' && !this.held) k.append(el('kbd', '', 'Enter')); r.append(k, btn('no', 'stop', () => this.stop(false))); box.append(r); } }
    const q = el('div', 'cue', this.cue ? this.t(this.cue) : ''); q.classList.toggle('on', !!this.cue && !this.ok); q.classList.toggle('now', this.cue === 'now'); e.replaceChildren(box, q);
  }
}
