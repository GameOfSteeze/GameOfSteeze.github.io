// Oikeita esineitä rinteiden varteen: ryhmiä, joissa on tarina (taukopaikka, huolto, kaatunut puu, satama, katu).
import * as THREE from 'three';
import * as W from './world.js';
import { rng } from './util.js';
import { Placed, model } from './models.js';
import { berm } from './relief.js';
import { mergeGeo } from './props.js';
// [malli, sivulle, alas rinnettä, kierto, koko, upotus, makaako maata pitkin]
const SET = {
  tauko: [['wooden_picnic_table', 0, 0, .1, 1, .06], ['stone_fire_pit', 3.1, .6, 0, 1, .1], ['dead_tree_trunk', 3.2, 2.2, 1.5, .62, .02, 1], ['boombox', .1, .3, 2.6, .8, -.72], ['wooden_crate_01', -1.9, .9, .5, 1, .04], ['wine_bottles_01', -.1, -.6, .3, .9, -.72]],
  huolto: [['portable_generator', 0, 0, .6, 1.15, .04], ['metal_jerrycan', .85, .25, .3, 1, .03], ['metal_jerrycan', 1.2, .1, 1.1, 1, .03], ['metal_tool_chest', -1.3, .1, -.3, 1, .04], ['hand_truck', -1.5, -1.1, 2.4, 1, .03], ['propane_tank', .4, -1, 0, 1, .03], ['old_tyre', 1.9, -.8, 0, 1, -.02, 2]],
  kaato: [['dead_tree_trunk_02', 0, 0, 1.2, 1.1, .18, 1], ['tree_stump_01', 2.9, .7, 0, .95, 0], ['wooden_axe_02', 2.85, .65, .4, 1.1, -.42], ['dead_tree_trunk', -.6, 1.7, .9, .9, .05, 1]],
  kannot: [['tree_stump_02', 0, 0, .7, 1.15, -.02], ['tree_stump_01', 2.2, 1.4, 2, .95, 0], ['dead_tree_trunk', 1, -1.3, 2.3, .8, .05, 1]],
  tynnyrit: [['wine_barrel_01', 0, 0, 0, 1, .06], ['wine_barrel_01', .85, .15, 1.3, 1, .06], ['wine_barrel_01', .4, -.72, 2.2, .95, .06], ['wooden_crate_02', -1.2, .3, .4, 1, .04], ['wooden_crate_01', 1.9, -.3, 1.2, 1.1, .04]],
  satama: [['ocean_buoy', 0, 0, .4, .9, .25], ['wine_barrel_01', 1.5, .4, 0, 1, .06], ['plastic_crate_01', -1.3, .5, .3, 1.2, .03], ['plastic_crate_01', -1.25, .5, .5, 1.2, -.27], ['plastic_crate_01', -1.8, .8, 1.3, 1.2, .03], ['Barrel_01', 2.3, -.1, 0, 1, .05]],
  katu: [['concrete_road_barrier', 0, 0, 0, 1.15, .06], ['concrete_road_barrier', 1.95, .15, .08, 1.15, .06], ['metal_trash_can', 3.5, -.1, .4, 1, .03], ['old_tyre', -1.6, .1, 0, 1, 0, 2], ['old_tyre', -1.55, .15, 1, 1, -.16, 2], ['old_tyre', -1.62, .06, 2, 1, -.32, 2], ['utility_box_01', -3, -.5, .1, 1.1, .05]],
  auto: [['covered_car', 0, 0, .1, 1, .05, 2], ['Barrel_01', 2, 1.4, 0, 1, .05], ['barrel_03', 2.5, .8, 1, 1, .05], ['old_tyre', -1.5, 1.8, .4, 1, 0, 2]],
};
const MAPS = { kaira: ['tauko', 'kaato', 'huolto', 'kannot', 'tynnyrit'], neulat: ['huolto', 'tynnyrit', 'huolto', 'tauko'], betoni: ['katu', 'auto', 'katu', 'huolto'], kirsikka: ['tynnyrit', 'tauko', 'kannot', 'kaato'], vuono: ['satama', 'tynnyrit', 'satama', 'huolto'], jatti: ['huolto', 'katu', 'tauko', 'auto'], metsa: ['kaato', 'kannot', 'tauko', 'kaato', 'tynnyrit'] };
const FOOT = { wooden_picnic_table: 1, stone_fire_pit: .7, portable_generator: .4, wine_barrel_01: .35, wooden_crate_01: .35, wooden_crate_02: .4, ocean_buoy: .5, concrete_road_barrier: .7, metal_trash_can: .3, tree_stump_01: .6, tree_stump_02: .6, metal_tool_chest: .3, plastic_crate_01: .2, Barrel_01: .3, barrel_03: .3 };
const UP = new THREE.Vector3(0, 1, 0), HARD = { wooden_picnic_table: [1.1, .8], stone_fire_pit: [.7, .4], portable_generator: [.5, .6], metal_tool_chest: [.4, .65], dead_tree_trunk_02: [.7, .8], tree_stump_01: [.6, .5], tree_stump_02: [.6, .5], wine_barrel_01: [.4, .9], wooden_crate_02: [.5, .5], ocean_buoy: [.6, 2.4], concrete_road_barrier: [.8, .9], metal_trash_can: [.35, .9], utility_box_01: [.4, 1.1], covered_car: [1.6, 1.4], Barrel_01: [.32, .9], barrel_03: [.35, .9] };
export function goodsOutside({ group, q, upd, busy, em, snowCap, mesh }) {
  const drifts = [], drift = !q.bare;
  const P = new Placed(group, q.low || q.bare), by = new Map(), R = rng(915), n = {}, put = (name, x, d, ry, s, sink, lay) => { const F = FOOT[name], h0 = W.height(x, d), y = (lay || !F ? h0 : (h0 + Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => W.height(x + a * F, d + b * F)))) / 2) - sink, e = { x, y, z: -d, ry, s }; if (lay) { W.normal(x, d, n, .6); e.q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(n.x, n.y, n.z)).multiply(new THREE.Quaternion().setFromAxisAngle(UP, ry)); if (lay === 2 && name === 'old_tyre') e.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)); } (by.get(name) || by.set(name, []).get(name)).push(e); const h = HARD[name]; if (h && !lay && drift) drifts.push(berm(x, d, h[0] * s * .8, 0, 0, .16 + h[0] * .12, true, -.2)); if (h) W.addObstacle({ x, d, y, r: h[0] * s, h: h[1] * s }); };
  const L = MAPS[W.MAP.id] || MAPS.kaira, step = q.bare ? 150 : q.low ? 100 : 62; let k = 0; const clash = (x, d) => busy(x, d, 3.5) || W.obstacles.some(o => Math.abs(o.d - d) < 9 && Math.hypot(o.x - x, o.d - d) < (o.r || 1) + 3.4) || W.features.some(f => d > f.d0 - 6 && d < f.end + 34 && Math.abs(x - f.x) < (f.w || 6) / 2 + 5) || W.rails.some(r => d > r.d - 6 && d < r.d + r.raw.at(-1)[0] + 14 && Math.abs(x - r.x - r.raw.at(-1)[2] / 2) < 5 + Math.abs(r.raw.at(-1)[2])) || Math.abs(x - W.LIFTX) < 7;
  for (let d = 34; d < W.LEN - 30; d += step) { let best = null; for (let t = 0; t < 14; t++) { const D = d + R() * step * .7, s = (k + (t > 8 ? 1 : 0)) % 2 ? 1 : -1, x = W.cx(D) + s * (W.hw(D) + 4 + R() * 7); if (clash(x, D)) continue; const sl = Math.abs(W.height(x + 1.6, D) - W.height(x - 1.6, D)) + .4 * Math.abs(W.height(x, D + 1.6) - W.height(x, D - 1.6)); if (!best || sl < best.sl) best = { x, d: D, s, sl }; } if (best && best.sl < 2.1) { for (const [name, a, b, ry, s, sink, lay] of SET[L[k % L.length]]) put(name, best.x + a * best.s, best.d + b, ry + (R() - .5) * .3, s, sink, lay); } k++; }
  for (const [name, list] of by) P.add(name, list, { snow: q.bare ? 0 : .8, em, r: 1 });
  if (drifts.length) mesh(mergeGeo(drifts), snowCap, false);
  upd.push((t, dt, p) => p && P.update(p)); return P;
}
// Ravintoloiden sisätilat. [malli, x, y, z, kierto, koko, este?]
const P2 = Math.PI / 2, TAB = .76, BAR = 1.06;
const ROOM = {
  kaira: { stool: 'bar_chair_round_01', L: [['modern_arm_chair_01', -7.5, 0, -2.75, -.5, 1, .8], ['bull_head', -8.75, 2.35, -4.1, P2, 1.5], ['potted_plant_01', -8.35, 0, -5.8, .4, 1.05, .5], ['vintage_suitcase', -8.6, 0, 2.2, P2, .75], ['mantel_clock_01', -8.4, 1.92, .95, P2, 1.3]], lamp: 'vintage_oil_lamp' },
  neulat: { stool: 'metal_stool_02', L: [['sofa_02', -7.9, 0, -2.95, .35, .9, .8], ['ocean_buoy', 3.9, 0, 6, .4, .55, .5], ['wine_barrel_01', -8.4, 0, -5.8, .4, 1, .8]], lamp: 'wooden_lantern_01' },
  betoni: { stool: 'metal_stool_02', L: [['old_tyre', -8.4, .09, -5.8, 0, 1, .7, -P2], ['old_tyre', -8.38, .26, -5.82, .4, 1, 0, -P2], ['old_tyre', -8.42, .43, -5.78, 1, 1, 0, -P2], ['boombox', -8.4, .52, -5.8, .7, 1.1], ['concrete_road_barrier', -8.35, 0, -2.9, P2, .9, .9], ['television_02', 7.8, BAR, 1.05, 2.7, 1], ['metal_trash_can', 3.9, 0, 6, 0, .9, .6]] },
  kirsikka: { stool: 'wooden_stool_02', ss: 2.6, L: [['antique_katana_01', -8.8, 2.3, -4.2, 0, 1.25, 0, 0, P2], ['potted_plant_02', -8.3, 0, -5.8, .4, 1.1, .7], ['potted_plant_04', 6.1, BAR, -5.3, .4, 1.1], ['brass_goblets', -8.4, 1.92, .9, 1, .7], ['potted_plant_01', 3.9, 0, 6, 1.2, 1, .6]], lamp: 'wooden_lantern_01' },
  vuono: { stool: 'bar_chair_round_01', L: [['ocean_buoy', -8.3, 0, -5.7, .4, .8, .9], ['wine_barrel_01', -8.4, 0, -2.5, .4, 1, .8], ['vintage_oil_lamp', -8.4, .87, -2.5, .4, .7], ['wine_barrel_01', 3.9, 0, 6, 1.4, 1, .7], ['plastic_crate_01', -8.5, 0, 2.3, .4, 1.3]], lamp: 'vintage_oil_lamp' },
  jatti: { stool: 'metal_stool_02', L: [['metal_tool_chest', -8.5, 0, -2.7, P2, 1.2, .7], ['boombox', -8.5, .78, -2.7, 1.3, 1.1], ['old_tyre', -8.4, .09, -5.8, 0, 1, .7, -P2], ['old_tyre', -8.38, .26, -5.82, .4, 1, 0, -P2], ['television_02', 7.8, BAR, 1.05, 2.7, 1], ['Barrel_01', 3.9, 0, 6, 0, 1, .6]] },
  metsa: { stool: 'wine_barrel_01', ss: .62, sy: .95, L: [['wine_barrel_01', -8.4, 0, -5.8, .4, 1, .8], ['wine_barrel_01', 3.9, 0, 6, 1.4, 1, .7], ['Ukulele_01', -7.55, .02, -2.9, .5, 1.1, 0, -.25], ['modern_arm_chair_01', -7.5, 0, -2.75, -.5, 1, .8], ['wooden_axe_02', -8.86, .05, 1.95, 0, 1.1, 0, 0, -.2]], lamp: 'vintage_oil_lamp' },
};
export function inside(id, { S, T, wall, q, cx, RX, RZ, old, top }) {
  if (q.bare) return; const R = ROOM[id] || ROOM.kaira, put = (n, x, y, z, ry = 0, s = 1, rx = 0, rz = 0, sy = 0, tint) => { const o = model(n).mesh({ lo: q.low, tint: tint || [1.5, 1.5, 1.5] }); o.position.set(x, y, z); o.rotation.set(rx, ry, rz, 'YXZ'); o.scale.set(s, sy || s, s); S.add(o); return o; };
  model('wooden_picnic_table').load().then(m => { if (!m) return; for (const o of old) o.visible = false; for (const [x, z] of T) put('wooden_picnic_table', x, 0, z, P2, 1, 0, 0, 0, { kirsikka: [1.5, .95, .7], neulat: [2.6, 2.9, 3.2], jatti: [2.4, 2.2, 1.9], betoni: [1.7, 1.7, 1.75], vuono: [2.5, 2.2, 1.8] }[id] || [2.6, 2.05, 1.5]).scale.set(.82, 1.012, .64); });
  for (const [n, x, y, z, ry, s, w, rx, rz] of R.L) { put(n, x, y, z, ry, s, rx, rz); if (w) wall(x, z, w, w); }
  for (const z of [-5.1, -4.15, -3.2]) { put(R.stool, cx - .95, 0, z, z * 3, R.ss || 1, 0, 0, R.sy ? R.sy * .78 : 0); wall(cx - .95, z, .36, .36); }
  T.forEach(([x, z], i) => { if (R.lamp && i % 2) put(R.lamp, x + .62, TAB, z + .02, i, R.lamp === 'vintage_oil_lamp' ? .42 : .5); if (i === 4) put('chess_set', x - .35, TAB, z, .2, .62); if (i === 1) put('wine_bottles_01', x - .5, TAB, z - .1, .3, .85); });
  put('strawberry_chocolate_cake', cx + .05, BAR, -4.35, 0, 1.15); put('carrot_cake', cx + .05, BAR, -4.8, .7, 1.15); put('wooden_bowl_01', cx + .02, BAR, -3.55, 0, .9); for (let i = 0; i < 5; i++) put('food_apple_01', cx + .02 + Math.cos(i * 1.6) * (i ? .06 : 0), BAR + .035 + (i ? 0 : .055), -3.55 + Math.sin(i * 1.6) * (i ? .06 : 0), i, .85); put('croissant', cx + .06, BAR, -3.05, .4, 1); put('croissant', cx - .04, BAR, -2.92, 1.2, 1);
  put('CashRegister_01', cx + .02, BAR, -.35, P2, .72); put('korean_fire_extinguisher_01', RX - .25, 0, 1.75, -P2, .9); put('wall_clock', RX - .03, 2.6, 2.1, -P2, 1.4);
}
