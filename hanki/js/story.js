// Tarina: joka mapissa odottaa El Silbón, seuraava mappi aukeaa voitosta. Tehtävälista ja porukan yhteinen pomotaistelu.
import { MAPS } from './maps.js';
import { GUNS } from './guns.js';
export const BOUNTY = [1000, 1500, 2000, 2500, 3000, 4000, 5000], LAST = MAPS.length, PISTOL = GUNS[1].eur, levelOf = id => MAPS.findIndex(m => m.id === id) + 1;
const TX = {
  fi: { earn: 'Laske temppuja ja ansaitse rahaa pistooliin', story: 'TARINA', hide: 'Piilota', tasks: 'Näytä tehtävät', gun: 'Hae ase asekaupasta', eat: 'Mene ravintolaan (G)', eat_t: 'Mene ravintolaan alamäen päähän', shot: 'Tilaa Angel shot tiskiltä', out: 'Juokse ulos ravintolasta', kill: 'Kaada El Silbón', next: 'Avaa seuraava mappi: ', next2: 'Kartta: M', next2_t: 'Kartta-napista', back: 'Voita El Silbón mapissa ', fly: 'Lennä lentokoneella ja räjäytä torni', end: 'Tarina läpi! Kaikki mapit auki', prize: 'Palkinto: ', lock: 'Lukossa. Voita ensin: ', k_go: 'Mene mappiin ', k_gun: 'Osta ase asekaupasta', k_from: 'halvin', k_have: 'sinulla', k_kill: 'Juokse ulos ja kaada pomo', k_is: ' on lukossa', k_do: 'Avaa se näin:', k_then: 'Sen jälkeen voita vielä pomot mapeissa: ', k_ok: 'Selvä', open: 'Uusi mappi auki: ', join: 'taistelee El Silbónia vastaan', joinb: 'Liity mukaan (Y)', joinb_t: 'Liity mukaan', joined: 'liittyi taisteluun', run: 'JUOKSE ULOS', runs: 'Luodit eivät tehoa häneen sisällä', nofly: 'Kopteri ei lennä pomotaistelussa', done: 'Voitettu', now: 'Seuraava', p: ['Helikopteri', 'Raketit kopteriin', 'Nokkatykki ja hakeutuvat raketit', 'Ristiohjus', 'Turbo ja nopea lataus', 'Kolmen ohjuksen laukaisu', 'Lentokone pommeineen'] },
  en: { earn: 'Ride and do tricks to earn money for a pistol', story: 'STORY', hide: 'Hide', tasks: 'Show tasks', gun: 'Get a gun from the gun shop', eat: 'Go to the restaurant (G)', eat_t: 'Go to the restaurant at the bottom', shot: 'Order an Angel shot at the counter', out: 'Run out of the restaurant', kill: 'Take down El Silbón', next: 'Open the next map: ', next2: 'Map: M', next2_t: 'Map button', back: 'Defeat El Silbón on ', fly: 'Fly the plane and blow up a tower', end: 'Story complete! Every map is open', prize: 'Reward: ', lock: 'Locked. Defeat first: ', k_go: 'Go to ', k_gun: 'Buy a gun from the gun shop', k_from: 'from', k_have: 'you have', k_kill: 'Run out and take down the boss', k_is: ' is locked', k_do: 'How to open it:', k_then: 'After that, defeat the bosses on: ', k_ok: 'Got it', open: 'New map open: ', join: 'is fighting El Silbón', joinb: 'Join the fight (Y)', joinb_t: 'Join the fight', joined: 'joined the fight', run: 'RUN OUTSIDE', runs: 'Bullets cannot hurt him in here', nofly: 'No helicopter during the boss fight', done: 'Defeated', now: 'Next', p: ['Helicopter', 'Rockets for the helicopter', 'Nose cannon and homing rockets', 'Cruise missile', 'Turbo and fast reload', 'Triple missile launch', 'Plane with bombs'] } };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
export class Story {
  constructor(o) { Object.defineProperties(this, Object.getOwnPropertyDescriptors(o)); this.e = el('section', 'quest'); this.j = el('div', 'bossjoin'); this.j.hidden = true; this.x = el('div', 'runout'); this.x.hidden = true; this.x.append(el('b'), el('span')); document.body.append(this.e, this.j, this.x); this.off = new Map(); this.id = null; this.sendT = 0; this.mine = 0; this.seen = new Map(); this.key = ''; }
  t(k) { return TX[this.opt.lang][k]; }
  get beaten() { return Math.min(LAST, this.store.get('sil', 0)); }
  open(id) { return levelOf(id) <= this.beaten + 1; }
  lockText(id) { return this.t('lock') + MAPS[levelOf(id) - 2].name; }
  // lukitun mapin ohje: mitä tehdään ensin, missä järjestyksessä ja mitä on jo tehty
  locked(id, go) {
    this.lk?.remove(); const L = levelOf(id), b = this.beaten, m = MAPS[b], here = this.W.MAP.id === m.id, w = this.wild, gun = w.own.size > 0, c = this.rest.fun.cash, T = k => this.t(k), touch = this.ui.isTouch, inn = here && this.inn();
    const S = [[T('k_go') + m.name, here], [T('k_gun') + (gun ? '' : ` (${T('k_from')} ${PISTOL} €, ${T('k_have')} ${c.toLocaleString('fi')} €)`), gun], [T(touch ? 'eat_t' : 'eat'), inn || !!w.silbon], [T('shot'), !!w.silbon], [T('k_kill'), false]], at = S.findIndex(s => !s[1]);
    const o = this.lk = el('div', 'lockbox'), d = el('div'), u = el('ol'); o.setAttribute('role', 'dialog'); S.forEach((s, i) => u.append(el('li', s[1] ? 'ok' : i === at ? 'on' : '', s[0]))); d.append(el('h3', '', MAPS[L - 1].name + T('k_is')), el('p', '', T('k_do')), u); if (L > b + 2) d.append(el('p', '', T('k_then') + MAPS.slice(b + 1, L - 1).map(x => x.name).join(', ')));
    const r = el('div', 'row'), shut = () => { o.remove(); this.lk = null; removeEventListener('keydown', esc, true); }, esc = e => { if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); shut(); } }; if (!here) { const g = el('button', 'go', T('k_go') + m.name); g.onclick = () => { shut(); go(m.id); }; r.append(g); } const x = el('button', '', T('k_ok')); x.onclick = shut; r.append(x); d.append(r); o.append(d); o.onclick = e => { if (e.target === o) shut(); }; addEventListener('keydown', esc, true); document.body.append(o); (r.firstChild).focus();
  }
  prize(l) { return this.t('p')[l - 1]; }
  // nykyinen askel ja jo tehdyt askeleet
  steps() {
    const T = k => this.t(this.ui.isTouch && TX.fi[k + '_t'] ? k + '_t' : k), w = this.wild, s = w.silbon, L = levelOf(this.W.MAP.id), b = this.beaten, S = []; if (L <= b && !s) { if (b >= LAST) return [[T(this.store.get('fly', 0) ? 'end' : 'fly'), !!this.store.get('fly', 0)]]; return [[T('back') + MAPS[L - 1].name, true], [T('next') + MAPS[b].name, false, T('next2')]]; }
    const inn = this.inn(), gun = w.own.size > 0; const c = this.rest.fun.cash; S.push([T('earn'), gun || !!s || c >= PISTOL, `${c.toLocaleString('fi')} / ${PISTOL} €`], [T('gun'), gun || !!s], [T('eat'), inn || !!s], [T('shot'), !!s], [T('out'), !!s && !inn && s.outed], [T('kill'), false]); return S;
  }
  show(on) {
    // enintään kaksi riviä: nykyinen tehtävä ja seuraava. O piilottaa ja tuo takaisin, puhelimessa napautus
    const hid = !!this.store.get('piilo', 0), st = on ? this.steps() : [], c0 = st.findIndex(s => !s[1]), at = c0 < 0 ? st.length - 1 : c0, key = JSON.stringify([st, hid, this.beaten, this.opt.lang, this.W.MAP.id]); this.e.hidden = !on; if (!on || key === this.key) return; this.key = key;
    const k = () => this.ui.isTouch ? [] : [el('kbd', '', 'O')], b = el('button', 'qt'); b.append(...k(), hid ? this.t('tasks') : this.t('hide')); b.onclick = () => this.flip(); this.e.classList.toggle('hid', hid); if (hid) { this.e.replaceChildren(b); return; }
    const u = el('ul'); st.slice(at, at + 2).forEach((s, i) => { const li = el('li', s[1] ? 'ok' : i ? '' : 'on', s[0]); if (s[2] && !i) li.append(el('i', '', s[2])); u.append(li); }); const h = el('h3', '', `${this.t('story')} ${Math.min(this.beaten + 1, LAST)}/${LAST}`); this.e.replaceChildren(h, u, b);
  }
  flip() { this.store.set('piilo', this.store.get('piilo', 0) ? 0 : 1); }
  won(L) { const b = this.store.get('sil', 0); if (L !== b + 1) return ''; this.store.set('sil', L); if (L < LAST) setTimeout(() => this.ui.toast(this.t('open') + MAPS[L].name), 4200); return this.prize(L); }
  // --- Yhteinen taistelu: jokaisella oma viheltäjä, elämät yhteiset ---
  begin(id) { this.id = id || Math.random().toString(36).slice(2, 10); this.mine = 0; this.seen.clear(); this.sendT = 0; }
  hit(n) { this.mine += n; }
  size() { return 1 + [...this.seen.values()].filter(s => performance.now() - s.t < 5000).length; }
  msg(e) { const s = this.wild.silbon; return { i: this.id, l: s ? s.L : 0, m: this.W.MAP.id, f: s ? +(s.hp / s.max).toFixed(4) : 0, h: s ? s.phase : 0, d: Math.round(this.mine), e: e || 0 }; }
  finish() { if (this.id && this.net.on) this.net.boss(this.msg(1)); this.last = this.id; this.id = null; }
  recv(p, m) {
    if (!m || typeof m !== 'object' || typeof m.i !== 'string' || m.i.length > 12) return; const now = performance.now(), L = Math.round(Math.min(LAST, Math.max(1, +m.l || 1))), f = Math.min(1, Math.max(0, +m.f || 0)), s = this.wild.silbon; if (m.e) { this.off.delete(p.id); if (m.i === this.id && s) { this.id = null; this.last = m.i; s.fall(this.wild); } return; }
    if (m.i === this.id && s) { this.off.delete(p.id); const o = this.seen.get(p.id), d = Math.max(0, +m.d || 0); if (!o) this.ui.toast(p.name + ' ' + this.t('joined')); this.seen.set(p.id, { d, t: now }); s.crew(this.size()); if (o && d > o.d) s.remote(Math.min(d - o.d, 900), this.wild); return; }
    if (m.i === this.last && !this.wild.silbon && f <= 0) return; if (!MAPS.some(x => x.id === m.m)) return; const was = this.off.get(p.id); this.off.set(p.id, { p, i: m.i, L, map: m.m, f, h: Math.min(3, Math.max(1, m.h | 0)), t: now }); if (!was || was.i !== m.i) this.snd.whistle(.7);
  }
  offer() { const now = performance.now(); for (const [k, o] of this.off) if (now - o.t > 8000) this.off.delete(k); return this.wild.silbon || this.wild.end ? null : this.off.values().next().value; }
  async join() { const o = this.offer(); if (!o || this.wait) return; this.wait = true; try { await this.enter(o); this.off.clear(); this.wild.summon(o); } finally { this.wait = false; } }
  step(dt, play) {
    const w = this.wild, s = w.silbon; if (this.id && !s) { this.id = null; } if (s && this.net.on && !w.end && (this.sendT -= dt) < 0) { this.sendT = .5; this.net.boss(this.msg()); s.crew(this.size()); }
    const o = play && this.offer(), k = o ? o.i + o.p.name : ''; if (k !== this.jk) { this.jk = k; this.j.hidden = !o; document.body.classList.toggle('offer', !!o); if (o) { const b = el('button', '', this.t(this.ui.isTouch ? 'joinb_t' : 'joinb')); b.onclick = () => this.join(); this.j.replaceChildren(el('b', '', o.p.name), el('span', '', `${this.t('join')} · ${MAPS.find(m => m.id === o.map).name}`), b); } }
    const run = play && !!s && this.inn() && !w.end && !s.intro; if (run === this.x.hidden) { this.x.hidden = !run; this.x.children[0].textContent = this.t('run'); this.x.children[1].textContent = this.t('runs'); }
    this.show(play);
  }
}
