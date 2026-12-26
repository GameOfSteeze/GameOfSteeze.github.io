// Kaupat: pyörivä esittelylava, autojen, korujen ja kiinteistöjen ostoruutu sekä valikon Kaupat-sivu.
import * as THREE from 'three';
import { std, U } from './shared.js';
import { AUTOS, autoMesh } from './autos.js';
import { STORES, JEWELS, HOUSES, storeOf, tierOf } from './goods.js';
import { chainMesh } from './jewel.js';
import { houseMini } from './minis.js';
import { MAPS } from './maps.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, w = 640, h = 360, eur = n => n.toLocaleString('fi') + ' €';
const T = {
  fi: { page: 'Kaupat', wealth: 'Omaisuus', rent: 'Vuokratulot joka laskusta', open: 'Käy kaupassa', gun: 'Asekaupat', gund: 'Aseet, ammukset ja suojaliivi. Joka mapissa on oma', every: 'Joka mapissa', kill: n => `Kaada ${n}. pomo`, buy: 'Osta', lack: 'Puuttuu', bring: 'Tuo tähän', pick: 'Valitse omaksi autoksi', mine: 'Autosi odottaa lähdössä', wear: 'Pue kaulaan', off: 'Ota pois', own: 'Omistat tämän', leave: 'Lähden', speed: 'Huippunopeus', acc: 'Kiihtyvyys', hp: 'Kestävyys', trick: 'Temppurahaa', pay: 'Vuokra laskusta', back: 'Maksanut itsensä takaisin', runs: 'laskussa', near: 'Välilyönti: mene kauppaan', near_t: 'Hyppy: mene kauppaan', far: 'Auto odottaa rinteen yläpäässä', rented: 'Vuokratulot', got: 'on nyt sinun', info: 'Kaupat löytyvät myös rinteestä punaisen nuolen luota.' },
  en: { page: 'Shops', wealth: 'Net worth', rent: 'Rent on every run', open: 'Visit the shop', gun: 'Gun shops', gund: 'Guns, ammo and armour. One on every map', every: 'Every map', kill: n => `Beat boss ${n}`, buy: 'Buy', lack: 'Short by', bring: 'Bring it here', pick: 'Make it your car', mine: 'Your car waits at the start', wear: 'Put it on', off: 'Take it off', own: 'You own this', leave: 'Leave', speed: 'Top speed', acc: 'Acceleration', hp: 'Toughness', trick: 'Trick money', pay: 'Rent per run', back: 'Pays for itself', runs: 'runs', near: 'Space: enter the shop', near_t: 'Jump: enter the shop', far: 'The car waits at the top', rented: 'Rent', got: 'is now yours', info: 'You can also find the shops on the slope by the red arrow.' } };

// Esittelylava: tavara pyörii valaistulla alustalla omassa pienessä kuvassaan
class Stand {
  constructor(renderer, env) {
    this.r = renderer; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.c2 = this.cv.getContext('2d'); this.im = this.c2.createImageData(w, h); this.D = new Uint8Array(w * h * 4); this.G = Uint8Array.from({ length: 256 }, (_, i) => 255 * Math.pow(i / 255, .45)); this.a = .6; this.acc = 0; this.mm = {}; this.pics = {};
    const S = this.s = new THREE.Scene(); S.environment = env; S.environmentIntensity = .55; S.background = new THREE.Color('#20252c'); this.cam = new THREE.PerspectiveCamera(26, w / h, .05, 80);
    const k = new THREE.DirectionalLight('#fff0dc', 2.6), f = new THREE.DirectionalLight('#9fc4ff', 1.3); k.position.set(-3, 5, 4); f.position.set(4, 2, -4); S.add(k, f, new THREE.HemisphereLight('#c4d4ea', '#3a3e46', .55));
    const fl = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), std({ color: '#39414b', roughness: .55 }, { key: 'shfl', fColor: '{ float q = length(vWP.xz) * .075; diffuseColor.rgb *= 1.25 * smoothstep(1., .0, q) + .3; }' })); fl.position.y = -.12; S.add(fl); this.disc = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.02, .1, 96).translate(0, -.055, 0), std({ color: '#d5dade', roughness: .3 }, { key: 'pl' })); S.add(this.disc);
    this.rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 });
  }
  get(kind, k) {
    return this.mm[kind + k] ||= (() => { const o = new THREE.Group(); if (kind === 'auto') o.add(autoMesh(k, false)); else if (kind === 'talo') o.add(houseMini(k)); else if (kind === 'koru') { const c = chainMesh(k); o.add(c); } else { const v = std({ color: '#16171b', roughness: .95 }, { key: 'pl' }), P = [[.0, 0], [.2, 0], [.205, .05], [.19, .16], [.15, .23], [.085, .285], [.07, .34], [.072, .44], [.05, .465], [0, .47]].map(q => new THREE.Vector2(...q)); const b = new THREE.Mesh(new THREE.LatheGeometry(P, 48).scale(1.12, 1, .72), v), c = chainMesh(k); const bx = new THREE.Box3().setFromObject(c), m = bx.getCenter(new THREE.Vector3()); c.position.set(-m.x, .36 - bx.max.y, .035 - m.z); c.rotation.y = 0; o.add(b, c); }
      o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.userData.r = Math.hypot(s.x, s.z) / 2; o.userData.h = s.y; o.userData.y = b.min.y; return o; })();
  }
  show(kind, k) { if (this.o) this.s.remove(this.o); const o = this.o = this.get(kind, k); this.kind = kind; o.position.y = -o.userData.y; this.s.add(o); this.disc.scale.set(o.userData.r * 1.08, 1, o.userData.r * 1.08); }
  // pikkukuva listaan
  pic(kind, k) { const id = kind + k; if (!this.pics[id]) { const o = this.o, kd = this.kind, a = this.a; this.show(kind, k); this.a = kind === 'koru' ? 0 : .65; this.draw(); const c = document.createElement('canvas'); c.width = 256; c.height = 144; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.cv, 0, 0, 256, 144); this.pics[id] = c.toDataURL('image/jpeg', .86); this.a = a; if (o) { this.s.remove(this.o); this.o = o; this.kind = kd; this.s.add(o); this.disc.scale.set(o.userData.r * 1.08, 1, o.userData.r * 1.08); } } return this.pics[id]; }
  update(dt) { this.acc += Math.min(dt, .1); if (this.acc < 1 / 30 || !this.o) return; this.t = (this.t || 0) + this.acc; this.a = this.kind === 'koru' ? Math.sin(this.t * .7) * .75 : this.a + this.acc * .45; this.acc = 0; this.draw(); }
  draw() {
    const o = this.o, u = o.userData, c = this.cam, R = Math.max(u.r * (this.kind === 'koru' ? .95 : 1), u.h * .95), d = R / Math.tan(c.fov * Math.PI / 360) * (this.kind === 'auto' ? .74 : this.kind === 'koru' ? 1.02 : .92) + u.r * .4; c.position.set(Math.sin(this.a) * d, u.h * .5 + d * (this.kind === 'koru' ? .1 : .25), Math.cos(this.a) * d); c.lookAt(0, u.h * (this.kind === 'koru' ? .56 : .42), 0); c.updateMatrixWorld();
    const r = this.r, t0 = r.getRenderTarget(), fd = U.uFogD.value, mz = U.uMist.value.z, ng = U.uNight.value, sm = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; U.uFogD.value = U.uMist.value.z = U.uNight.value = 0; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(this.s, c); r.readRenderTargetPixels(this.rt, 0, 0, w, h, this.D); r.setRenderTarget(t0); U.uFogD.value = fd; U.uMist.value.z = mz; U.uNight.value = ng; r.shadowMap.autoUpdate = sm; r.shadowMap.needsUpdate = nu;
    const D = this.D, q = this.im.data, G = this.G; for (let y = 0; y < h; y++) { let a = (h - 1 - y) * w * 4, b = y * w * 4; for (let x = 0; x < w; x++, a += 4, b += 4) { q[b] = G[D[a]]; q[b + 1] = G[D[a + 1]]; q[b + 2] = G[D[a + 2]]; q[b + 3] = 255; } } this.c2.putImageData(this.im, 0, 0);
  }
}

// h: goods, store, ui, opt, snd, spend, beaten(), drop() ajoneuvon tuonti viereen, look() uusi asu näkyviin, wear() varustesivu auki, guns() asekauppa
export class Shops {
  constructor(h, renderer, env) { Object.assign(this, h); this.renderer = renderer; this.env = env; }
  t(k) { return T[this.opt.lang][k]; }
  can(D) { return this.beaten() >= D.boss; }
  // sovitettavat vaatteet, joita ei ole ostettu, vaihtuvat takaisin, kun varustesivu suljetaan
  keep() { if (!this.goods.missing(this.opt.look).length) this.okL = { ...this.opt.look }; }
  settle() { const m = this.goods.missing(this.opt.look); if (!m.length) return; for (const { c } of m) this.opt.look[c] = this.okL && this.goods.wears(c, this.okL[c] | 0) ? this.okL[c] | 0 : 0; this.look(); }
  costOf(look) { return this.goods.missing(look).reduce((n, m) => n + m.eur, 0); }
  // ostopalkki varustesivulle: hinta tai mistä kaupasta ja milloin vaatteen saa
  bar() {
    const m = this.goods.missing(this.opt.look); this.keep(); if (!m.length) return null; const sum = m.reduce((n, x) => n + x.eur, 0), D = m.map(x => tierOf(x.eur)).sort((a, b) => b.boss - a.boss)[0], ok = this.can(D), lack = sum - this.ui.cash(), e = el('div', 'buyw'), b = el('button', ok && lack <= 0 ? 'cta' : 'cta no', !ok ? this.t('kill')(D.boss) : lack > 0 ? `${this.t('lack')} ${eur(lack)}` : `${this.t('buy')} ${eur(sum)}`), d = el('div'); d.append(el('b', '', eur(sum)), el('span', '', D[this.opt.lang]));
    b.onclick = () => { if (!ok || !this.spend(sum)) { b.classList.remove('nope'); void b.offsetWidth; b.classList.add('nope'); return; } for (const x of m) this.goods.buyWear(x.c, x.i); this.keep(); this.snd.bank(); this.sold(1); this.look(); this.ui.render(); }; e.append(d, b); return e;
  }
  hint() { return this.t(this.ui.isTouch ? 'near_t' : 'near'); }
  enter(D) { if (!this.can(D)) { this.ui.toast(`${D[this.opt.lang]}: ${this.t('kill')(D.boss).toLowerCase()}`); this.snd.tick(); return false; } if (D.max) this.wear(D); else this.menu(D); this.sold(0); return true; }
  // yhden kaupan tavarat: { nimi, kuvaus, hinta, palkit, tila }
  items(D) {
    const G = this.goods, l = this.opt.lang, N = v => v.toLocaleString('fi'), K = D.id, B = this.beaten();
    if (K === 'auto') return AUTOS.map((a, i) => ({ a, i, boss: a.boss, own: () => G.autos.includes(i), rows: [[this.t('speed'), `${Math.round(a.v * 3.6)} km/h`, a.v / AUTOS.at(-1).v], [this.t('acc'), '', a.a / Math.max(...AUTOS.map(x => x.a))], [this.t('hp'), N(a.hp), a.hp / Math.max(...AUTOS.map(x => x.hp))]], buy: () => { G.add('autot', i); this.store.set('auto', i); }, act: () => { this.store.set('auto', i); return this.drop(); }, label: () => this.near() ? this.t('bring') : this.store.get('auto', -1) === i ? this.t('mine') : this.t('pick'), on: () => this.store.get('auto', -1) === i }));
    if (K === 'koru') return JEWELS.map((a, i) => ({ a, i, own: () => G.jewels.includes(i), rows: [[this.t('trick'), `+${a.up} %`, a.up / 45]], buy: () => { G.add('korut', i); this.opt.look.chain = i + 1; this.look(); }, act: () => { this.opt.look.chain = this.opt.look.chain === i + 1 ? 0 : i + 1; this.look(); }, label: () => this.t(this.opt.look.chain === i + 1 ? 'off' : 'wear'), on: () => this.opt.look.chain === i + 1 }));
    return HOUSES.map((a, i) => ({ a, i, own: () => G.houses.includes(i), rows: [[this.t('pay'), eur(a.rent), Math.sqrt(a.rent / HOUSES.at(-1).rent)], [this.t('back'), `${Math.ceil(a.eur / a.rent)} ${this.t('runs')}`]], buy: () => G.add('talot', i), label: () => this.t('own') }));
  }
  menu(D) {
    const ui = this.ui, e = document.getElementById('order'), l = this.opt.lang, L = this.items(D), S = this.stand ||= new Stand(this.renderer, this.env()); let cur = Math.max(0, L.findIndex(g => !g.own())), last = 0;
    const end = () => { ui.ordering = null; e.hidden = true; e.className = ''; ui.clip = null; ui.shopNav = null; removeEventListener('keydown', key, true); this.closed?.(); }; if (ui.ordering) ui.orderMenu(null); e.className = 'guns store'; e.hidden = false; e.textContent = '';
    const hd = el('h2', '', D[l]), mo = el('em', 'pr'), box = el('div', 'gl'), info = el('div', 'gi'), row = el('div', 'gw'), nm = el('h3'), ds = el('p'), st = el('div', 'gs'), take = el('button', 'gt'); hd.append(mo); row.append(box, info); info.append(S.cv, nm, ds, st, take); e.append(hd, row);
    const B = L.map((g, i) => { const b = el('button'), im = new Image(); im.src = S.pic(D.id, g.i); im.alt = ''; b.append(im, el('b', '', g.a[l]), el('em', 'pr'), el('kbd', '', String(i + 1))); b.onclick = () => { i === cur && performance.now() - last < 1200 ? buy() : show(i); last = performance.now(); }; box.append(b); return b; });
    const locked = g => g.boss > this.beaten(), mark = () => { mo.textContent = eur(ui.cash()); L.forEach((g, i) => { const b = B[i], o = g.own(); b.classList.toggle('own', o); b.classList.toggle('worn', o && !!g.on?.()); b.classList.toggle('on', i === cur); b.classList.toggle('poor', !o && (locked(g) || g.a.eur > ui.cash())); b.querySelector('.pr').textContent = o ? '✓' : locked(g) ? this.t('kill')(g.boss) : eur(g.a.eur); }); };
    const show = i => { cur = (i + L.length) % L.length; const g = L[cur], o = g.own(), lack = g.a.eur - ui.cash(); mark(); B[cur].scrollIntoView({ block: 'nearest' }); nm.textContent = g.a[l]; ds.textContent = g.a['d' + l]; st.textContent = ''; for (const [n, v, k] of g.rows) { const d = el('div'); d.append(el('span', '', n + (v ? '  ' + v : ''))); if (k != null) { const u = el('u'), b = el('i'); b.style.transform = `scaleX(${Math.max(.05, Math.min(1, k)).toFixed(2)})`; u.append(b); d.append(u); } st.append(d); }
      take.classList.toggle('no', !o && (locked(g) || lack > 0) || o && !g.act); take.textContent = o ? g.label() : locked(g) ? this.t('kill')(g.boss) : lack > 0 ? `${this.t('lack')} ${eur(lack)}` : `${this.t('buy')} ${eur(g.a.eur)}`; S.show(D.id, g.i); S.draw(); };
    const nope = () => { take.classList.remove('nope'); void take.offsetWidth; take.classList.add('nope'); }, buy = () => { const g = L[cur]; if (g.own()) { if (!g.act) return nope(); if (g.act() === 'end') { end(); return; } this.snd.tick(); } else if (locked(g) || !this.spend(g.a.eur)) return nope(); else { g.buy(); this.sold(1); this.snd.bank(); ui.toast(`${g.a[l]} ${this.t('got')}`); } show(cur); }; take.onclick = buy;
    const key = x => { const c = x.code, n = /^(Digit|Numpad)[1-9]$/.test(c) ? +c.slice(-1) - 1 : -1; if (n >= 0 && n < L.length) n === cur ? buy() : show(n); else if (c === 'Enter' || c === 'Space') { if (!x.repeat) buy(); } else if (c === 'KeyA' || c === 'ArrowLeft') show(cur - 1); else if (c === 'KeyD' || c === 'ArrowRight') show(cur + 1); else if (c === 'KeyW' || c === 'ArrowUp') show(cur < 2 ? cur - 1 : cur - 2); else if (c === 'KeyS' || c === 'ArrowDown') show(cur > L.length - 3 ? cur + 1 : cur + 2); else if (c === 'Escape') end(); else return; x.stopPropagation(); x.preventDefault(); };
    ui.ordering = end; ui.clip = S; ui.shopNav = { move: k => show(cur + k), buy, raise: () => 0, end }; const x = el('button', 'ch', this.t('leave')); x.onclick = end; e.append(x); addEventListener('keydown', key, true); show(cur);
  }
  // valikon sivu: omaisuus ja kaikki kaupat
  page() {
    const G = this.goods, l = this.opt.lang, top = el('div', 'rich'), ul = el('ul', 'stores'), cell = (n, v) => { const d = el('div'); d.append(el('span', '', n), el('b', '', v)); top.append(d); }; cell(this.t('wealth'), eur(G.wealth(this.ui.cash()))); if (G.rent) cell(this.t('rent'), eur(G.rent));
    const add = (n, where, txt, ok, go, lock) => { const li = el('li', ok ? '' : 'no'), d = el('div'), b = el('button', ok ? 'cta' : 'alt', ok ? this.t('open') : lock); d.append(el('b', '', n), el('span', '', txt), el('em', '', where)); b.disabled = !ok; b.onclick = go; li.append(d, b); ul.append(li); };
    add(this.t('gun'), this.t('every'), this.t('gund'), true, () => this.guns()); for (const D of [...STORES].sort((a, b) => a.boss - b.boss)) add(D[l], MAPS.find(m => m.id === D.map).name, D['d' + l], this.can(D), () => this.enter(D), this.t('kill')(D.boss)); return [top, ul, el('p', 'mini', this.t('info'))];
  }
}
export { storeOf };
