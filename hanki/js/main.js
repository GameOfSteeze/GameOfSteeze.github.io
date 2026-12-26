// Pelin silmukka: syöte → fysiikka → asento → kamera → kuva.
import * as THREE from 'three';
import * as W from './world.js';
import { MAPS } from './maps.js';
import { Rider, TUNE } from './physics.js';
import { makeTextures, U } from './shared.js';
import { Sky, TIMES } from './sky.js';
import { makeTerrain } from './terrain.js';
import { makeProps, ctx0 } from './props.js';
import { makeBody, makeSkis } from './body.js';
import { Animator, applyFrame, FR } from './anim.js';
import { makeTracks, makeSpray, makeSnowfall } from './fx.js';
import { Post } from './post.js';
import { Line, readAir, readButter, RailRun, GOALS } from './tricks.js';
import { Sound } from './audio.js';
import { UI, STYLES } from './ui.js';
import { loadLogos, LOGO } from './logo.js';
import { MapView } from './mapview.js';
import { ride, GATE } from './lift.js';
import { Net, newCode, cleanCode } from './net.js';
import { Crew } from './crew.js';
import { Bot } from './bots.js';
import { clamp, lerp, damp, smooth, wrapPi } from './util.js';

const params = new URLSearchParams(self.location?.search || '');
const touch = matchMedia('(pointer: coarse)').matches;
const Qs = { low: { low: true, cull: 230, shadow: 1024, shadowR: 38, msaa: 0, trees: 160, treeR: 50, lod0: 26, lod1: 150, body: .021, px: .8, snow: 1500, spray: 500 }, mid: { cull: 380, shadow: 2048, shadowR: 55, msaa: 4, trees: 340, treeR: 75, lod0: 60, lod1: 230, body: .0155, px: 1, snow: 5200, spray: 1200 }, high: { cull: 800, shadow: 4096, shadowR: 80, msaa: 4, trees: 900, treeR: 130, lod0: 95, lod1: 340, body: .0135, px: 1.5, snow: 9000, spray: 2000 } };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('hanki.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('hanki.' + k, JSON.stringify(v)); } catch { /* ei tallennusta */ } } };
const opt = Object.assign({ q: touch ? 'low' : 'mid', time: 'aamu', lang: 'fi', mute: false, bots: touch ? 0 : 2, rot: 1, look: { jacket: 6, pants: 5, ski: 4, head: 4, fit: 1 }, assist: 1 }, store.get('opt', {}));
if (params.get('q')) opt.q = params.get('q'); if (params.get('t')) opt.time = params.get('t'); if (params.get('map')) opt.map = params.get('map');
if (opt.map && !MAPS.some(m => m.id === opt.map)) delete opt.map; if (opt.map) W.loadMap(opt.map); opt.map = W.MAP.id;
const q = Qs[opt.q] || Qs.mid, save = () => store.set('opt', opt); TUNE.assist = opt.assist; TUNE.rot = opt.rot;
const ui = new UI(opt, touch), wait = () => new Promise(r => setTimeout(r, 0));

async function boot() {
  const canvas = document.getElementById('c'); let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { ui.fail(); return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(64, 1, .12, 14000), post = new Post(renderer, q);
  await document.fonts?.load('900 40px "Archivo Black"').catch(() => 0);
  ui.load(.1); await wait(); makeTextures(); await loadLogos(); ui.load(.25); await wait(); const sky = new Sky(scene, renderer, q); sky.set(opt.time); ui.load(.32); await wait();
  let terrain = makeTerrain(scene, q); ui.load(.6); await wait(); let props = makeProps(scene, renderer, q); ui.load(.8); await wait();
  const body = makeBody(q); scene.add(body.group); const gear = makeSkis(STYLES.ski[opt.look.ski].c); scene.add(...gear.skis, ...gear.poles); ui.load(.92); await wait();
  const tracks = makeTracks(scene), spray = makeSpray(scene, q.spray), snow = makeSnowfall(scene, q.snow);
  const headlamp = new THREE.SpotLight('#fff2dc', 0, 60, .62, .75, 1.3); scene.add(headlamp, headlamp.target);
  const dress = (body, gear, look) => { const at = (k, d) => STYLES[k][look[k]] ? look[k] : d, l = { jacket: at('jacket', 0), pants: at('pants', 0), ski: at('ski', 0), head: at('head', 0), fit: clamp(look.fit ?? 1, 0, 2) }, j = STYLES.jacket[l.jacket], p = STYLES.pants[l.pants], h = STYLES.head[l.head]; body.fit(j.f || 0, l.fit ?? 1); body.cols.uLg.value = j.l || 0; body.cols.uLogo.value = LOGO().a; for (const [u, s] of [[body.cols, j], [body.pc, p]]) { ['cA', 'cB', 'cC'].forEach((k, i) => u[k].value.set(s.c[i])); u.uPat.value = s.p || 0; } body.M.jacket.roughness = j.r || .82; body.M.pants.roughness = p.r || .88; gear.paint(STYLES.ski[l.ski].c); body.mesh.helmet.visible = body.mesh.strap.visible = body.mesh.ears.visible = h.k === 'helmet'; body.mesh.strap2.visible = h.k === 'beanie' || h.k === 'bala'; body.gl.gA.value.set(h.g[0]); body.gl.gB.value.set(h.g[1]); body.M.strap.color.set(h.s); body.M.strap2.color.set(h.s); for (const k of ['beanie', 'bucket', 'bala']) body.mesh[k].visible = h.k === k; body.M[h.k].color.set(h.c); body.M.buff.color.set(h.b); }, wear = () => dress(body, gear, opt.look); wear();
  const setTime = n => { opt.time = n; sky.set(n); if (n === 'aamu') U.uMist.value.x = Math.max(W.height(W.cx(W.LEN), W.LEN) - 75, W.SEA - 12); post.grade(TIMES[n].gr, TIMES[n].flare); spray.mat.uniforms.uLit.value.set('#ffffff').lerp(new THREE.Color(TIMES[n].sun), .35).multiplyScalar(TIMES[n].storm ? .6 : TIMES[n].night ? .32 : 1.15); snow.mat.uniforms.uAl.value = n === 'paiva' ? .25 : n === 'aamu' ? .4 : TIMES[n].storm ? .62 : .75; snow.few(TIMES[n].storm ? 1 : .3); save(); }; setTime(opt.time);
  let W0 = 0, H0 = 0, scale = 1; const resize = () => { W0 = innerWidth; H0 = innerHeight; const pr = Math.min(devicePixelRatio || 1, 2) * scale * (q.px >= 1 ? Math.min(1, q.px / (devicePixelRatio || 1) + (q.px > 1 ? .5 : .12)) : q.px / Math.max(1, (devicePixelRatio || 1) * .62)); renderer.setPixelRatio(1); const w = Math.max(320, Math.round(W0 * pr)), h = Math.max(180, Math.round(H0 * pr)); renderer.setSize(w, h, false); post.size(w, h); cam.aspect = W0 / H0; cam.updateProjectionMatrix(); }; addEventListener('resize', resize); resize();

  // --- Syöte ---
  const keys = {}, inp = { x: 0, y: 0, pop: false, grab: null }, tch = { x: 0, y: 0, pop: false, grab: null }; let pad = null, orbit = { x: 0, y: 0, t: 9 }, drag = null, turn = 0;
  const GK = { KeyQ: 'blunt', KeyE: 'mute', KeyR: 'tail', KeyC: 'japan', KeyX: 'safety', KeyZ: 'nose' };
  addEventListener('keydown', e => { if (e.target.matches?.('input')) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; snd.start(); if (busy) return; if (e.code === 'KeyM' && state !== 'replay') { toggleMap(); return; } if (e.code === 'Escape' || e.code === 'KeyP') toggleMenu(); if (state === 'play') { if (e.code === 'Tab') ui.help(true); if (e.code === 'KeyT') respawn(); if (e.code === 'KeyF') toTop(); if (e.code === 'KeyV') mark(); if (e.code === 'KeyL') nextTime(); if (e.code === 'KeyB') startReplay(); } else if (state === 'replay') { if (e.code === 'KeyB' || e.code === 'Enter') endReplay(); if (e.code === 'Space') rep.play = !rep.play; if (e.code === 'KeyC') rep.cam = (rep.cam + 1) % 4; } });
  addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') ui.help(false); }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; ui.help(false); });
  canvas.addEventListener('pointerdown', e => { snd.start(); if (!busy) drag = [e.clientX, e.clientY]; }); addEventListener('pointermove', e => { if (!drag) return; if (state === 'menu') { turn -= (e.clientX - drag[0]) * .011; drag = [e.clientX, e.clientY]; return; } orbit.x -= (e.clientX - drag[0]) * .006; orbit.y = clamp(orbit.y + (e.clientY - drag[1]) * .004, -.5, 1.1); orbit.t = 0; drag = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { drag = null; }); addEventListener('contextmenu', e => { if (e.target === canvas) e.preventDefault(); });
  addEventListener('wheel', e => { zoom = clamp(zoom * (1 + e.deltaY * .0008), .55, 2.2); }, { passive: true }); let zoom = 1;
  ui.touch(tch, { r: () => respawn(), menu: () => toggleMenu(), rep: () => startReplay(), map: () => toggleMap() });
  const pb = {}; function readInput() {
    const k = (...a) => a.some(c => keys[c]); inp.x = (k('KeyD', 'ArrowRight') ? 1 : 0) - (k('KeyA', 'ArrowLeft') ? 1 : 0) + tch.x; inp.y = (k('KeyW', 'ArrowUp') ? 1 : 0) - (k('KeyS', 'ArrowDown') ? 1 : 0) + tch.y; inp.pop = k('Space') || tch.pop; inp.butter = k('ShiftLeft', 'ShiftRight') || (r.mode === 'ground' && !!tch.grab); inp.grab = tch.grab; for (const c in GK) if (keys[c]) inp.grab = GK[c];
    let gp = null; try { gp = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch { gp = null; } if (gp) { const dz = v => Math.abs(v) < .14 ? 0 : v; inp.x += dz(gp.axes[0]); inp.y -= dz(gp.axes[1]); const b = i => gp.buttons[i]?.pressed; if (b(0)) inp.pop = true; inp.y += (gp.buttons[7]?.value || 0) - (gp.buttons[6]?.value || 0); if (b(2)) inp.grab = 'blunt'; if (b(3)) inp.grab = 'mute'; if (b(1)) inp.grab = 'tail'; if (b(4)) { inp.grab = 'japan'; if (r.mode === 'ground') inp.butter = true; } if (b(5)) inp.grab = 'safety'; orbit.x -= dz(gp.axes[2] || 0) * .05; if (dz(gp.axes[2] || 0)) orbit.t = 0; const ed = (i, f) => { if (b(i) && !pb[i]) f(); pb[i] = b(i); }; ed(12, mark); ed(8, () => state === 'play' ? respawn() : 0); ed(9, toggleMenu); ed(13, () => state === 'replay' ? endReplay() : startReplay()); if (Object.values(pb).some(Boolean)) snd.start(); }
    inp.x = clamp(inp.x, -1, 1); inp.y = clamp(inp.y, -1, 1);
  }
  // --- Pelin tila ---
  const r = new Rider(), an = new Animator(), line = new Line(), rail = new RailRun(), snd = new Sound(); snd.on = !opt.mute; let state = 'menu', busy = false, popWas = false, popOff = false, time = 0, railsIn = 0, shake = 0, fade = 1, fadeT = 0, idleT = 0; line.best = store.get('best', 0); const done = new Set(store.get('goals', []));
  const spotTop = { x: 0, d: 3, yaw: 0 }; r.spot = { ...spotTop }; r.reset(); r.events = [];
  // --- Hissi: portista kyytiin, välilyönti nopeuttaa, ylhäällä jatkuu lasku ---
  let popEdge = false, lf = null, parkT = 0, inT = null; const hint = document.getElementById('hint'), LP = {}, setHint = t => { hint.textContent = t || ''; hint.hidden = !t; document.body.classList.toggle('inlift', !!lf); };
  function board() { banked(line.bank()); rail.drop(); ui.line(null); cut(() => { lf = { s: 0, v: 3, t: 0, fast: false }; ride.off = 0; ride.on = true; ride.s = 0; r.reset({ x: r.pos.x, d: r.d, yaw: Math.PI, v: 0 }); r.events.length = 0; r.mode = 'lift'; r.sit = ride.sit; r.bar = ride.kind === 'ankkuri'; an.reset(); tracks.cut(); place(); }); snd.tick(); }
  function leave() { if (!lf) return; lf = null; ride.on = false; ride.s = 0; an.reset(); setHint(); showSkis(true); }
  const showSkis = v => { for (const o of [...gear.skis, ...gear.poles]) o.visible = v; };
  function place() { const p = ride.at(ride.s, LP), f = ride.foot, c = Math.cos(p.yaw), s = Math.sin(p.yaw), fy = f.y * Math.cos(p.pitch) - f.z * Math.sin(p.pitch); r.pos.x = p.x + f.x * c + f.z * s; r.pos.z = p.z - f.x * s + f.z * c; r.pos.y = p.y + fy; r.yaw = p.yaw; const h = p.yaw / 2, k = ride.kind === 'ankkuri' ? p.pitch / 2 : 0; r.q = { x: Math.sin(k) * Math.cos(h), y: Math.sin(h) * Math.cos(k), z: -Math.sin(h) * Math.sin(k), w: Math.cos(h) * Math.cos(k) }; r.com.x = r.pos.x; r.com.y = r.pos.y + .95; r.com.z = r.pos.z; }
  function liftStep(dt) { const L = ride.L; lf.t += dt; if (popEdge && lf.t > .4) lf.fast = true; lf.v = damp(lf.v, lf.fast ? L / 3.1 : Math.min(L / 42, 4 + lf.t * 6), lf.fast ? 5 : 2, dt); lf.s = Math.min(L, lf.s + lf.v * dt); ride.s = ride.off = lf.s; place(); setHint(lf.fast ? '' : ui.t(ui.isTouch ? 'lifttouch' : 'lifthint')); showSkis(ride.skis); if (lf.s >= L - .5) { leave(); toTop(); ui.toast(W.MAP.name); } }
  function liftCam(dt) { orbit.t += dt; if (orbit.t > 2.5 && !drag) { orbit.x = damp(wrapPi(orbit.x), 0, 1.5, dt); orbit.y = damp(orbit.y, 0, 1.5, dt); } const tr = ride.kind === 'ilmarata', c = r.com, a = r.yaw + Math.PI + (tr ? -.75 : .3) + orbit.x, D = (ride.skis ? 4.6 : tr ? 6.8 : ride.kind === 'koysirata' ? 9.5 : 6.5) * zoom; cam.position.set(c.x + Math.sin(a) * D, c.y + (tr ? 1.7 : .75) + orbit.y * 5, c.z + Math.cos(a) * D); ground(cam.position); cam.lookAt(c.x - (tr ? 0 : 1.1), c.y + .05, c.z); cp.copy(cam.position); fov = damp(fov, lf?.fast ? 74 : 56, 4, dt); }
  // --- Moninpeli ---
  let mv; const crew = new Crew({ scene, q, body, dress, cam }); let safe = 3;
  // Törmäys: se, joka näkee osuman, kaataa molemmat
  function bump(p, tell) { const a = p.vx - r.vel.x, b = p.vz - r.vel.z; r.vel.x += a * .55; r.vel.z += b * .55; r.vel.y += 1; r.crash('törmäys'); ui.toast(ui.t('bump') + ' ' + p.name); if (tell) p.hit ? p.hit(-a, -b) : net.hit(p); }
  // Tekoälylaskijat: vain yksin laskiessa, väistyvät kun huoneeseen tulee oikea kaveri
  const bots = []; function setBots() { const n = net.peers.size ? 0 : clamp(opt.bots | 0, 0, 6); while (bots.length > n) crew.drop(bots.pop()); while (bots.length < n) { const b = new Bot(bots.length); bots.push(b); crew.wear(b); b.spawn(r.d < 20 ? 3 : r.d - 14 - b.i * 6, b.side * (3 + b.i * 1.6)); } ui.board(net, bots); }
  function botStep(dt) { if (bots.length !== (net.peers.size ? 0 : opt.bots)) setBots(); const live = state === 'play', me = { x: r.pos.x, d: r.d }; for (const b of bots) { b.on = state !== 'replay' && (state === 'play' || ui.started) && !mv.open; if (!live) continue; const t = b.step(dt, me, lf ? lf.s : null); if (t) { b.best += t[1]; b.trick = t[0]; b.trickT = performance.now(); ui.board(net, bots); } if (Math.abs(b.r.d - r.d) < 260) b.pose(Math.min(dt, .04)); else b.on = false; } }
  function touchAll(dt) { safe = Math.max(0, safe - dt); if (safe || state !== 'play' || lf || r.mode === 'crash') return; for (const p of crew.m.keys()) { if (!p.on || p.map !== W.MAP.id || p.flags & 27) continue; const f = p.out, dx = f[0] - r.com.x, dy = f[1] - r.com.y, dz = f[2] - r.com.z; if (dx * dx + dz * dz < .62 && Math.abs(dy) < 1.2 && Math.hypot(p.vx - r.vel.x, p.vz - r.vel.z) > 1.8) { bump(p, true); break; } } }
  const net = new Net({ change: () => { ui.net = net; ui.board(net, bots); ui.netSync(); }, left: (p, quiet) => { crew.drop(p); if (!quiet && p.name) ui.toast(p.name + ' ' + ui.t('netleft')); }, info: (p, first) => { crew.wear(p); if (first) { ui.toast(p.name + ' ' + ui.t('netjoin')); snd.tick(); } }, toast: k => ui.toast(ui.t(k)), hit: p => { if (state === 'play' && !lf && !safe && r.mode !== 'crash' && p.map === W.MAP.id && Math.hypot(p.out[0] - r.com.x, p.out[2] - r.com.z) < 9) bump(p); } }); ui.net = net;
  const card = () => net.update({ name: opt.name || ui.t('nameless'), map: W.MAP.id, look: { ...opt.look } }), url = c => { try { const u = new URL(location.href); if (c) { u.searchParams.set('huone', c); u.searchParams.set('map', W.MAP.id); } else { u.searchParams.delete('huone'); u.searchParams.delete('map'); } history.replaceState(null, '', u); } catch { /* osoiterivi ei ole käytössä */ } };
  ui.onNet = { name: n => { opt.name = n; save(); card(); }, make: () => { const c = newCode(); card(); net.join(c); url(c); }, join: c => { card(); net.join(c); url(c); }, open: () => { card(); net.join('', true); url(); }, leave: () => { net.leave(); url(); },
    link: () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('huone', net.code); u.searchParams.set('map', W.MAP.id); return u.href; },
    goto: async p => { if (!p.map) return; if (p.map !== W.MAP.id) await switchMap(p.map); const f = p.on ? p.out : null; if (f) { const d = clamp(-f[2] - 5, 3, W.LEN - 5); teleport(d, W.clampX(f[0] + 1.5, d, 3)); } else { state = 'play'; ui.started = true; ui.menu(false); toTop(); } } };
  const cut = fn => { fade = 1; safe = 2.5; fn(); camInit(); };
  function respawn() { if (state !== 'play') return; leave(); line.reset(); rail.drop(); railsIn = 0; cut(() => { r.reset(); an.rag = null; tracks.cut(); }); ui.line(null); }
  function getUp() { const c = an.center && isFinite(an.center.x + an.center.z) ? an.center : { x: r.spot.x, z: -r.spot.d }, d = clamp(-c.z, 3, W.LEN - 40), x = W.clampX(c.x, d, 5); cut(() => { r.reset({ x, d, yaw: W.yawAt(d), v: 5 }); an.rag = null; tracks.cut(); }); }
  function toTop() { for (const b of bots) b.spawn(3, b.side * (3 + b.i * 1.6)); r.spot = { ...spotTop }; if (!net.on) line.total = 0; respawn(); }
  function mark() { if (r.mode !== 'ground') return; r.spot = { x: r.pos.x, d: r.d, yaw: r.yaw, v: r.switch ? 0 : r.speed }; ui.toast(ui.t('marked')); snd.tick(); }
  function nextTime() { const k = Object.keys(TIMES); setTime(k[(k.indexOf(opt.time) + 1) % k.length]); ui.toast(ui.t('time_' + opt.time)); ui.sync(); }
  mv = new MapView(ui, { goto: (d, x) => teleport(d, x), close: () => closeMap(), load: id => switchMap(id) });
  function teleport(d, x) { for (let i = 0; i < 40 && W.obstacles.some(o => Math.hypot(o.x - x, o.d - d) < o.r + 2); i++) x -= Math.sign(x - W.cx(d)) || 1; for (let i = 0; i < 20 && d > 8 && W.onFeature(x, d) > .1; i++) d -= 2; r.spot = { x, d, yaw: W.yawAt(d), v: d > 10 ? 12 : 0 }; state = 'play'; ui.started = true; ui.menu(false); if (!net.on) line.total = 0; respawn(); }
  function toggleMap() { if (mv.open) return closeMap(); state = 'menu'; ui.menu(false); document.body.classList.remove('playing'); mv.show(true, { x: r.pos.x, d: r.d, yaw: r.yaw }); }
  function closeMap() { mv.show(false); if (ui.started) { state = 'play'; ui.menu(false); } else ui.menu(true); }
  async function switchMap(id, stay) {
    leave(); busy = true; state = 'menu'; ui.loading(MAPS.find(m => m.id === id).name); await wait(); await wait(); props.dispose(); terrain.dispose(); renderer.renderLists.dispose(); W.loadMap(id); opt.map = id; card(); if (net.code) url(net.code); setTime(W.MAP.time); ui.load(.2); await wait();
    terrain = makeTerrain(scene, q); ui.load(.5); await wait(); props = makeProps(scene, renderer, q); ui.load(.75); await wait(); tracks.clear(); rn = rh = 0; r.reset(spotTop); an.reset(); while (terrain.update(0, 3, 6)) await wait(); ui.load(1); busy = false; for (const b of bots) b.spawn(3, b.side * (3 + b.i * 1.6)); state = 'play'; ui.started = true; ui.menu(false); toTop(); if (stay) { state = 'menu'; ui.started = false; ui.menu(true); } tick(.016); draw(); ui.loaded(); if (!stay) ui.toast(W.MAP.name);
  }
  const bigOne = () => W.features.filter(f => f.type === 'kicker').reduce((a, b) => b.Hk > a.Hk ? b : a), xl = new Set(store.get('xl', []));
  function jumped(e) { const d0 = r.d - e.dist, f = W.features.find(f => (f.type === 'kicker' || f.type === 'cliff') && Math.abs(f.lip - d0) < 7 && Math.abs(r.pos.x - f.x) < f.w / 2 + 7); if (f && f === bigOne() && !xl.has(W.MAP.id)) { xl.add(W.MAP.id); store.set('xl', [...xl]); goal({ kind: 'xl', n: xl.size }); } return f?.name; }
  function toggleMenu() { if (mv.open) return closeMap(); if (state === 'replay') return endReplay(); if (state === 'play') { state = 'menu'; ui.menu(true); } else { state = 'play'; ui.menu(false); } }
  const goal = a => { for (const g of GOALS) if (!done.has(g.id) && g.f(a)) { done.add(g.id); store.set('goals', [...done]); ui.toast(ui.t('goal') + ' ' + g[opt.lang]); snd.bank(); ui.goals(done); } };
  const banked = v => { if (v > 0) { if (v > store.get('best', 0)) { store.set('best', v); ui.toast(ui.t('best') + ' ' + v.toLocaleString('fi')); } goal({ kind: 'bank', v }); ui.bank(v, line.total); net.scored('', v, true); snd.bank(); railsIn = 0; } };
  const railed = t => { if (!t || t.dist < 1.5) return; railsIn++; const v = line.add(t.full, t.pts, t.key); ui.trick(t.full, v, t.name); net.scored(t.full, v); goal({ kind: 'rail', ...t, rails: railsIn }); };
  function events() {
    for (const e of r.events) {
      if (e.t === 'pop') { snd.pop(); puff(6, .5); }
      else if (e.t === 'perfect') { ui.toast(ui.t('perfect')); snd.tick(); }
      else if (e.t === 'cannon') { snd.land(9); shake = .5; puff(34, 1.5); ui.toast(ui.t('cannon')); }
      else if (e.t === 'rail') { snd.clank(); railed(rail.on(e)); }
      else if (e.t === 'push') { snd.push?.(); puff(5, .8); }
      else if (e.t === 'butter') { const t = readButter(e); if (t) { const v = line.add(t.full, t.pts, t.key); ui.trick(t.full, v); net.scored(t.full, v); goal({ kind: 'butter', ...t }); } }
      else if (e.t === 'railEnd') rail.off(e);
      else if (e.t === 'land') { snd.land(e.vn); shake = clamp((e.vn - 3) / 14); puff(Math.min(40, e.vn * 4), 1); if (e.fromRail) { railed(rail.land(e)); if (!e.small) goal({ kind: 'air', ...readAir(e), kick: e.fromRail.kick, q: e.q, d: r.d, spot: null, grabs0: e.grabs }); } else if (!e.small) { const t = readAir(e), where = jumped(e); if (t.full || e.dist > 12) { const v = line.add(t.full || ui.t('straight'), t.pts, t.key, e.q); net.scored(t.full, v); ui.trick(t.full || ui.t('straight'), v, `${e.dist.toFixed(0)} m  ${ui.t(e.q > .88 ? 'clean' : e.q > .55 ? 'ok' : 'sketchy')}`); goal({ kind: 'air', ...t, kick: e.fromRail?.kick, q: e.q, d: r.d, spot: where, grabs0: e.grabs }); } } }
      else if (e.t === 'crash') { net.fell(); snd.crash(); puff(50, 1.4); shake = 1; line.reset(); rail.drop(); railsIn = 0; ui.line(null); ui.trick(ui.t('crash'), 0, ui.t('retry')); }
      else if (e.t === 'finish') { banked(line.bank()); ui.toast(ui.t('finish') + ' ' + line.total.toLocaleString('fi') + '  ·  F'); }
    } r.events.length = 0;
  }
  function puff(n, s) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (.5 + Math.random() * 2.2) * s; spray.emit(r.pos.x + Math.cos(a) * .3, r.pos.y + .08, r.pos.z + Math.sin(a) * .3, r.vel.x * .55 + Math.cos(a) * v, .6 + Math.random() * 1.8 * s, r.vel.z * .55 + Math.sin(a) * v, .22 + Math.random() * .4, .5 + Math.random() * .7, .34); } }
  let emitA = 0, fxA = 0; function groundFx(dt) {
    fxA = 0; if (r.mode !== 'ground' || r.speed < 1.2) { tracks.cut(); return; } const j = an.j; const f = new THREE.Vector3();
    for (let i = 0; i < 2; i++) { const s = j.sp[i]; f.set(0, 0, -1).applyQuaternion(j.sq[i]); const vx = r.vel.x / r.speed, vz = r.vel.z / r.speed; const c = Math.abs(f.x * vz - f.z * vx), w = .05 + c * .62; tracks.add(i, s.x, s.z, -vz * w, vx * w, clamp(.55 + Math.abs(r.edge) * .5)); }
    const pow = smooth(W.HALF - 2, W.HALF + 12, W.lat(r.pos.x, r.d)), cut_ = Math.abs(r.edge) * smooth(4, 14, r.speed) * .7 + Math.min(r.bu ? .7 : 1, Math.abs(r.slip) * .16) + r.brake * 1.3 + pow * .9 * smooth(3, 12, r.speed); fxA = cut_ / 2; emitA += dt * cut_ * 260 * (q.low ? .5 : 1); const side = r.edge > 0 ? -1 : 1, rx = -Math.cos(r.yaw) * -1, rz = -Math.sin(r.yaw);
    while (emitA > 1) { emitA--; const i = r.edge > 0 ? 1 : 0, s = j.sp[Math.random() < .7 ? i : 1 - i]; f.set(0, 0, (Math.random() - .25) * .8).applyQuaternion(j.sq[i]); const k = 1.2 + Math.random() * 2.6; const sd = r.brake > .2 ? 0 : side; const fine = Math.random() < .35; spray.emit(s.x + f.x, s.y + .04, s.z + f.z, r.vel.x * (.35 + r.brake * .45) + rx * sd * k, .7 + Math.random() * (1.4 + r.brake * 2 + pow * 1.4), r.vel.z * (.35 + r.brake * .45) + rz * sd * k, fine ? .03 + Math.random() * .025 : .16 + Math.random() * .34, fine ? .7 : .45 + Math.random() * .75, fine ? .85 : .2 + pow * .12, 2.1, fine ? .6 : 2.6); }
  }
  // --- Uusinta ---
  const RN = 60 * 24, rec = new Float32Array(RN * FR), recM = new Float32Array(RN * 4); let rh = 0, rn = 0, recA = 0; const rep = { t: 0, play: true, cam: 0, sp: 1 };
  function record(o, dt) { recA += dt; if (recA < 1 / 60) return; recA = Math.min(recA - 1 / 60, 1 / 60); rec.set(o, rh * FR); recM.set([r.vel.x, r.vel.y, r.vel.z, r.mode === 'ground' ? 1 : 0], rh * 4); rh = (rh + 1) % RN; rn = Math.min(rn + 1, RN); }
  function startReplay() { if (rn < 60 || state !== 'play' || lf) return; state = 'replay'; rep.t = Math.max(0, rn - 60 * 10); rep.play = true; rep.cam = 0; rep.pc = null; ui.replay(true); }
  function endReplay() { state = 'play'; ui.replay(false); camInit(); } const RF = new Float32Array(FR);
  ui.onReplay = { seek: v => { rep.t = v * (rn - 2); rep.pc = null; }, play: () => { rep.play = !rep.play; }, cam: () => { rep.cam = (rep.cam + 1) % 4; rep.pc = null; }, slow: () => { rep.sp = rep.sp === 1 ? .4 : rep.sp === .4 ? .15 : 1; return rep.sp; }, end: endReplay };
  function replayFrame(dt) { if (rep.play) rep.t += dt * 60 * rep.sp; if (rep.t > rn - 2) rep.t = 0; const a = Math.floor(rep.t), f = rep.t - a, A = ((rh - rn + a) % RN + RN) % RN, B = (A + 1) % RN; let far = Math.hypot(rec[A * FR] - rec[B * FR], rec[A * FR + 2] - rec[B * FR + 2]) > 4;
    for (let i = 0; i < FR; i++) RF[i] = far ? rec[A * FR + i] : lerp(rec[A * FR + i], rec[B * FR + i], f); if (!far) for (const s of [3, 10, 17, 54, 61, 68, 75]) { let d = 0; for (let k = 0; k < 4; k++) d += rec[A * FR + s + k] * rec[B * FR + s + k]; if (d < 0) for (let k = 0; k < 4; k++) RF[s + k] = lerp(rec[A * FR + s + k], -rec[B * FR + s + k], f); } ui.seek(rep.t / (rn - 2)); return [RF, recM.subarray(A * 4, A * 4 + 3)]; }
  // --- Kamera ---
  const cp = new THREE.Vector3(), ct = new THREE.Vector3(), cdir = { a: 0 }; let fov = 64, roll = 0, cd = 5, vy = 0; const ground = (p, dt) => { const h = W.height(p.x, -p.z) + .75; if (p.y < h) p.y = dt ? Math.max(h - .3, lerp(p.y, h, 1 - Math.exp(-10 * dt))) : h; };
  function camInit() { cdir.a = r.switch ? r.yaw + Math.PI : r.yaw; cd = 5; vy = r.vel.y; const c = target(); ct.copy(c); cp.copy(c).add(new THREE.Vector3(Math.sin(r.yaw) * 5, 1.3, Math.cos(r.yaw) * 5)); orbit.x = orbit.y = 0; }
  function target() { const u = r.mode === 'crash' && an.center ? an.center : r.com; return new THREE.Vector3(u.x, u.y + .25, u.z); }
  function camera(dt) {
    orbit.t += dt; if (orbit.t > 1.6 && !drag) { orbit.x = damp(wrapPi(orbit.x), 0, 2.5, dt); orbit.y = damp(orbit.y, 0, 2.5, dt); } const hs = Math.hypot(r.vel.x, r.vel.z), air = r.mode === 'air';
    if (hs > 1.2 && r.mode !== 'crash') cdir.a += wrapPi(Math.atan2(-r.vel.x, -r.vel.z) - cdir.a) * (1 - Math.exp(-(air ? 1.6 : 4.2) * dt)); else if (r.mode === 'ground') cdir.a += wrapPi(r.yaw - cdir.a) * (1 - Math.exp(-2 * dt));
    const c = target(), gr = r.mode === 'ground'; vy = damp(vy, r.mode === 'crash' ? 0 : r.vel.y, gr ? 4.5 : 12, dt); const sl = r.mode === 'crash' ? 0 : vy / Math.max(hs, 4); cd = damp(cd, (3.7 + r.speed * .055 + (air ? .5 : 0)) * zoom, 3, dt); const a = cdir.a + orbit.x, up = 1.05 + orbit.y * 4 - clamp(sl, -.5, .5) * cd * (air ? .35 : .75) + (air ? .1 : 0);
    const w = new THREE.Vector3(c.x + Math.sin(a) * cd, c.y + up, c.z + Math.cos(a) * cd); cp.x = c.x + (w.x - c.x); cp.z = w.z; cp.y = damp(cp.y + vy * dt * .9, w.y, gr ? 4.5 : 6.5, dt); ground(cp, dt); ct.x = c.x; ct.z = c.z; ct.y = damp(ct.y + vy * dt, c.y + .1, gr ? 7 : 12, dt);
    cam.position.copy(cp); shake = damp(shake, 0, 6, dt); cam.position.y -= shake * .16; const look = ct.clone().add(new THREE.Vector3(-Math.sin(a) * 2.2, .28, -Math.cos(a) * 2.2)); cam.lookAt(look); roll = damp(roll, r.mode === 'ground' ? -an.s.lean * .07 : 0, 4, dt); cam.rotateZ(roll); fov = damp(fov, 57 + clamp(r.speed - 5, 0, 20) * .9, 3, dt);
  }
  // valikon kamera: laskija näkyy paneelin vieressä, puhelimessa sen yläpuolella
  function menuCam(t) { const c = target(), wear = ui.page === 'wear', wide = innerWidth > 820, a = Math.PI + r.yaw + (wear ? .35 + turn : .55 + Math.sin(t * .12) * .22 + turn), D = wear ? wide ? 3.1 : 3.9 : 3.5; fov = wide ? wear ? 40 : 46 : 58; const half = Math.tan(fov * Math.PI / 360) * D, side = wide ? half * innerWidth / innerHeight * (wear ? .5 : .36) : 0, dy = wide ? wear ? -.05 : -.2 : wear ? -half * .52 : -half * .3;
    cam.position.set(c.x + Math.sin(a) * D, c.y + .15 + Math.sin(t * .17) * .06, c.z + Math.cos(a) * D); ground(cam.position); cam.lookAt(c.x - Math.cos(a) * side, c.y + dy, c.z + Math.sin(a) * side); }
  function replayCam(f, v, dt, t) { const p = new THREE.Vector3(f[0], f[1] + .15, f[2]), va = Math.atan2(-v[0], -v[2]); if (rep.cam === 0) { const seg = Math.floor(rep.t / 170); if (!rep.pc || rep.seg !== seg) { rep.seg = seg; const s = seg % 2 ? 1 : -1; const L = Math.hypot(v[0], v[2]); rep.pc = new THREE.Vector3(p.x - Math.sin(va) * L * 1.5 + s * Math.cos(va) * 6.5, 0, p.z - Math.cos(va) * L * 1.5 - s * Math.sin(va) * 6.5); rep.pc.y = W.height(rep.pc.x, -rep.pc.z) + 1.1; } cam.position.copy(rep.pc); cam.lookAt(p); fov = clamp(900 / (cam.position.distanceTo(p) + 8), 16, 62); }
    else { const a = (rep.cam === 1 ? va + 1.57 : rep.cam === 2 ? va + Math.PI + .3 : va) + orbit.x, D = rep.cam === 3 ? 7 : 4.2; cam.position.set(p.x + Math.sin(a) * D, p.y + .4 + orbit.y * 4, p.z + Math.cos(a) * D); ground(cam.position); cam.lookAt(p); fov = 56; } }
  ui.bind({ start: () => { snd.start(); const first = state === 'menu' && !ui.started; ui.started = true; state = 'play'; ui.menu(false); if (first) camInit(); }, top: () => { state = 'play'; ui.started = true; ui.menu(false); toTop(); }, time: n => { setTime(n); }, look: () => { wear(); save(); card(); }, quality: n => { opt.q = n; save(); location.reload(); }, mute: v => { opt.mute = v; snd.mute(v); save(); }, lang: () => save(), rot: v => { opt.rot = v; TUNE.rot = v; save(); }, assist: v => { opt.assist = v; TUNE.assist = v; save(); }, bots: n => { opt.bots = n; save(); setBots(); }, map: () => toggleMap(), load: id => switchMap(id, true) }); ui.goals(done);

  const tick = (dt) => {
    time += dt; U.uTime.value = time; readInput(); if (inp.pop && !popWas && state === 'play' && r.mode === 'crash' && r.crashT > .2) { getUp(); popOff = true; } popEdge = inp.pop && !popWas; popWas = inp.pop; if (popOff) { if (inp.pop) inp.pop = false; else popOff = false; } let F, focus = r.pos;
    if (state === 'play' && lf) liftStep(dt); else if (state === 'play') { const n = Math.max(1, Math.ceil(dt * 120)); for (let i = 0; i < n; i++) r.step(inp, dt / n); events(); if (r.mode === 'crash' && r.crashT > 3.1) getUp(); const b = line.tick(dt, r.mode !== 'ground' || !!r.bu || r.d % 1 < 0); if (b) banked(b); ui.line(line.pts ? line : null);
      const tn = r.mode !== 'crash' && W.inTunnel(r.pos.x, r.d); if (tn) inT = tn; else if (inT) { if (r.mode !== 'crash' && r.d > inT.d + inT.L) { const n = inT.name[0] + inT.name.slice(1).toLowerCase(), v = line.add(n, 250, n); ui.trick(n, v, ui.t('through')); net.scored(n, v); } inT = null; }
      const end = r.d - W.LEN; parkT = end > 4 && r.speed < 1.5 && r.mode === 'ground' ? parkT + dt : 0; if (r.mode === 'ground' && (end > GATE || parkT > 1.6)) board(); }
    else if (state === 'menu') { if (r.mode === 'ground' && r.speed < .5) r.comp *= .9; }
    if (state === 'replay') { const [f, v] = replayFrame(dt); F = f; gear.loose = false; replayCam(f, v, dt, time); focus = { x: f[0], y: f[1], z: f[2] }; snd.frame(r, 0); }
    else { F = an.pose(r, state === 'menu' && ui.started ? 0 : Math.min(dt, .04), inp); gear.loose = r.mode === 'crash'; if (state === 'play') { if (lf) liftCam(dt); else { record(F, dt); groundFx(dt); camera(dt); } } else if (ui.started && ui.page !== 'wear') { if (lf) liftCam(.0005); else if (r.mode !== 'crash') camera(.0005); else cam.position.copy(cp); } else menuCam(time); snd.frame(r, state === 'play' ? 1 : .15); }
    if (!isFinite(F[0] + F[7] + F[14] + r.pos.x + r.pos.y + cam.position.x)) { if (state === 'replay') endReplay(); r.reset(isFinite(r.spot.x + r.spot.d) ? r.spot : spotTop); r.events.length = 0; an.reset(); tracks.cut(); camInit(); shake = roll = 0; F = an.pose(r, .016, inp); }   // turvaverkko: peli ei saa jäädä rikki
    if (!lf) ride.off += dt * 3; botStep(dt); touchAll(dt); { const now = performance.now(); if (state !== 'replay') net.send(F, now, (r.mode === 'crash' ? 1 : 0) | (lf ? 2 : 0) | (r.mode === 'ground' ? 4 : 0) | (safe ? 16 : 0), fxA, r.speed > .3 || r.mode !== 'ground', lf ? lf.s : 0); crew.update(net, now, dt, W.MAP.id, spray, mv.open || state === 'replay' || (state === 'menu' && !ui.started)); mv.others = mv.open ? crew.spots(W.MAP.id) : null; if (mv.open) for (const b of bots) mv.others.push({ x: b.r.pos.x, d: b.r.d, name: b.name, col: b.col }); }
    applyFrame(F, body, gear); spray.update(state === 'replay' ? 0 : dt); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } const sc = post.main.height / (2 * Math.tan(cam.fov * Math.PI / 360)); mood(dt); spray.mat.uniforms.uSc.value = snow.mat.uniforms.uSc.value = sc;
    sky.wide(mv.open); ctx0.all = mv.open; if (mv.open) { mv.frame(); sky.update(mv.focus); terrain.update(0, mv.c, 5, 420); props.update(time, dt, mv.focus); post.fin.uniforms.sun.value.z = 0; U.uFogD.value = sky.t.fd * (sky.t.storm ? .06 : .4); fade = 0; } else { U.uMist.value.z = sky.t.mist[2]; if (!sky.t.storm) U.uFogD.value = sky.t.fd; sky.update(focus); terrain.update(cam.position.x * .5 + focus.x * .5, -focus.z, 1); props.update(time, dt, focus); }
    if (U.uNight.value && !lf) { const f = new THREE.Vector3(0, -.28, -1).applyQuaternion(an.j.hq); f.y = clamp(f.y, -.5, .1); headlamp.position.set(F[14], F[15] + .16, F[16]); headlamp.target.position.copy(headlamp.position).add(f.multiplyScalar(8)); headlamp.intensity = 75 * U.uNight.value; } else headlamp.intensity = 0;
    fade = Math.max(0, fade - dt * 2.6); const fu = post.fin.uniforms; fu.blur.value = lf ? lf.fast ? .03 * clamp(lf.v / 120) : 0 : state === 'play' ? clamp((r.speed - 14) * .0022, 0, .02) : 0; fu.night.value = U.uNight.value; fu.fade.value = fade; fu.bar.value = state === 'replay' ? .07 : 0; ui.hud(r, line, state);
  };
  const sv = new THREE.Vector3(); function mood(dt) { snow.update(time, dt, cam.position); snd.storm = TIMES[opt.time].storm ? .45 + .55 * snow.gust : 0; if (TIMES[opt.time].storm) U.uFogD.value = sky.t.fd * (.45 + 1.1 * snow.gust * snow.gust);
    sv.copy(U.uSun.value).multiplyScalar(5000).add(cam.position).project(cam); const e = Math.max(Math.abs(sv.x), Math.abs(sv.y)); post.fin.uniforms.sun.value.set(sv.x * .5 + .5, sv.y * .5 + .5, sv.z < 1 && !U.uNight.value ? (1 - smooth(1, 1.7, e)) : 0); }
  const draw = () => { if (mv.open) U.uMist.value.z = sky.t.mist[2] * .15; post.render(scene, mv.open ? mv.cam : cam, sky.t.exp, time); };
  while (terrain.update(r.pos.x, r.d, 6)) await wait(); ui.load(1); camInit(); tick(.016); draw(); ui.ready();
  { const c = cleanCode(params.get('huone')); if (c.length >= 4) { ui.invite = c; ui.page = 'net'; ui.render(); } }
  let last = performance.now(), slow = 0, frames = 0, acc = 0; const loop = now => { requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (busy) return; const dt = clamp(raw, .001, .05); tick(dt); draw(); frames++; acc += raw; if (acc > 2.5) { const fps = frames / acc; if (fps < 42 && scale > .55 && !document.hidden) { slow++; if (slow > 1) { if (post.ao && !post.noAO) post.noAO = true; else { scale = Math.max(.55, scale - .15); resize(); } slow = 0; } } else slow = 0; frames = 0; acc = 0; ui.fps = fps; } };
  if (params.has('dev')) { self.G = { r, an, tick, draw, inp, keys, cam, scene, renderer, setTime, ui, post, get props() { return props; }, get terrain() { return terrain; }, W, mv, bots, switchMap, teleport, getUp, toggleMap, setCam(v) { fov = v; }, sky, line, net, crew, rep, startReplay, endReplay, body, gear, THREE, set state(v) { state = v; }, get state() { return state; }, camInit }; document.title = 'ready'; } else requestAnimationFrame(loop);
}
boot().catch(e => { console.error(e); ui.fail(e); });
