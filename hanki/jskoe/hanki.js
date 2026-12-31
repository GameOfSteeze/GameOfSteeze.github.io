// Puuterilumi: rinteen ulkopuolella lumi on paksua ja pehmeää. Pelaajan ympärillä kulkee tiheä verkko, johon sukset, jalat ja renkaat painavat oikeat urat.
import * as THREE from 'three';
import * as W from './world.js';
import { std, U } from './shared.js';
import { SNOW_F, LITE, BARE } from './terrain.js';
import { smooth, noise } from './util.js';

const TOP = .27, CK = .5, T = 64;      // paksuus metreinä, karkean ruudun askel, urakartan palan koko
// Tuulen muotoilema puuteri: pitkänomaiset aallot ja pienet kumpareet. Sama kaava verkossa ja pinnan suunnassa.
const LUMP = `float lh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
float ln2(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(lh(i), lh(i + vec2(1., 0.)), f.x), mix(lh(i + vec2(0., 1.)), lh(i + 1.), f.x), f.y); }
float lump(vec2 p){ float a = ln2(vec2(p.x * .5 + p.y * .28, p.y * .95 - p.x * .3)), b = ln2(p * 1.55 + 7.), k = ln2(p * .17 + 3.); return (.75 * (a - .5) + .32 * (b - .5) * a) * (.35 + 1.1 * k); }
`;
export class Powder {
  constructor(scene, q) {
    const N = this.N = q.bare ? 128 : q.low ? 160 : q.px > 1 ? 416 : 256, K = this.K = q.bare ? .25 : q.low ? .2 : q.px > 1 ? .105 : .13; this.R = N * K / 2; this.scene = scene; this.tiles = new Map(); this.ci = this.cj = 1e9; this.any = false;
    this.def = new Uint8Array(N * N).fill(128); this.dt = new THREE.DataTexture(this.def, N, N, THREE.RedFormat); this.dt.wrapS = this.dt.wrapT = THREE.RepeatWrapping; this.dt.magFilter = this.dt.minFilter = THREE.LinearFilter; this.dt.unpackAlignment = 1; this.dt.needsUpdate = true;
    const M = this.M = Math.ceil(N * K / CK) + 6; this.hd = new Float32Array(M * M * 2); this.ht = new THREE.DataTexture(this.hd, M, M, THREE.RGFormat, THREE.FloatType); this.ht.magFilter = this.ht.minFilter = THREE.NearestFilter; this.ht.wrapS = this.ht.wrapT = THREE.RepeatWrapping; this.ht.needsUpdate = true; this.gi = this.gj = 1e9;
    this.u = { uDef: { value: this.dt }, uHt: { value: this.ht }, uPO: { value: new THREE.Vector2() }, uPC: { value: new THREE.Vector2() }, uPX: { value: 0 } };
    const S = q.bare ? BARE : q.fit ? LITE : SNOW_F, F = v => v.toFixed(4), R = this.R;
    const smp = `float df(vec2 p){ return clamp((texture2D(uDef, (p / ${F(K)} + .5) / ${N}.).r * 255. - 128.) / 127., -1., 1.); }`;
    this.mat = std({ roughness: .8, metalness: 0 }, { ...S, key: S.key + 'P', uniforms: this.u,
      vHead: LUMP + `uniform sampler2D uDef; uniform highp sampler2D uHt; uniform vec2 uPO, uPC; uniform float uPX; varying vec4 vAux; varying float vDep; ${smp}
        vec2 hc(ivec2 c){ return texelFetch(uHt, (c + ${M * 4096}) % ${M}, 0).rg; }
        vec2 hs(vec2 p){ vec2 g = p / ${F(CK)}; ivec2 i = ivec2(floor(g)); vec2 f = g - floor(g); return mix(mix(hc(i), hc(i + ivec2(1, 0)), f.x), mix(hc(i + ivec2(0, 1)), hc(i + 1), f.x), f.y); }`,
      vPos: `{ vec2 p = position.xz + uPO; vec2 h = hs(p), hx = hs(p + vec2(${F(CK)}, 0.)) - hs(p - vec2(${F(CK)}, 0.)), hz = hs(p + vec2(0., ${F(CK)})) - hs(p - vec2(0., ${F(CK)})); float ed = 1. - smoothstep(${F(R * .72)}, ${F(R * .97)}, max(abs(p.x - uPC.x), abs(p.y - uPC.y)));
        vDep = h.y * ed; float c = df(p); transformed = vec3(p.x, h.x + vDep * (1. - c) * (1. + lump(p)) + .012 * ed, p.y); objectNormal = normalize(vec3(-(hx.x + hx.y * ed), ${F(CK * 2)}, -(hz.x + hz.y * ed))); vAux = vec4(0., 0., 0., position.x + uPX); }`,
      fHead: LUMP + `uniform sampler2D uDef; varying float vDep; ${smp}\n` + S.fHead,
      fColor: `if (vDep < .016) discard;\n` + S.fColor + `
        { vec3 wn = normalize(vWN); vec2 p = vWP.xz; float e = ${F(K * .75)}, c = df(p); vec2 g = vec2(df(p + vec2(e, 0.)) - df(p - vec2(e, 0.)), df(p + vec2(0., e)) - df(p - vec2(0., e))) / (2. * e) * vDep;
          float cr = texture2D(uNoise, p * 2.3).r - .5, bz = clamp(length(g) * 1.5, 0., 1.); gN = normalize(mix(gN, wn, .55 * smoothstep(.03, .2, vDep))); { float l0 = lump(p); vec2 lg = vec2(lump(p + vec2(.07, 0.)) - l0, lump(p + vec2(0., .07)) - l0) / .07 * vDep * (1. - max(c, 0.)); gN = normalize(gN - vec3(lg.x, 0., lg.y)); } gN = normalize(gN + vec3(g.x, 0., g.y) * 1.15 + vec3(cr, 0., texture2D(uNoise, p * 2.9 + .4).g - .5) * 1.1 * bz + vec3(texture2D(uNoise, p * 9.).r - .5, 0., texture2D(uNoise, p * 9. + .3).g - .5) * .6 * bz); gRock = 0.;
          // uran seinämä varjostaa pohjaa auringon suunnasta, pohjalla sininen hajavalo
          vec2 sd = normalize(uSun.xz + 1e-4); float tl = uSun.y / max(length(uSun.xz), .05), hh = -c * vDep, sh = 0.; for (int i = 1; i < 6; i++) { float s = float(i) * .085; sh = max(sh, (-df(p + sd * s) * vDep - hh - s * tl) * 14.); }
          float dk = clamp(sh, 0., 1.) * (1. - uNight), oc = smoothstep(.05, .9, c) * smoothstep(.05, .25, vDep); diffuseColor.rgb *= mix(vec3(1.), vec3(.5, .6, .84), dk * .8) * mix(vec3(1.), vec3(.66, .75, .93), oc * .72); diffuseColor.rgb *= 1. + .05 * clamp(-c * 4., 0., 1.); }` });
    // huom: kokonaisluvuilla. mod(vec2) pyöristyi NVIDIAlla ruudun ohi, korkeus oli 0 ja puuteriin nousi valtava seinä
    const g = new THREE.PlaneGeometry(N * K - K, N * K - K, N - 1, N - 1).rotateX(-Math.PI / 2); g.deleteAttribute('uv'); const pp = g.attributes.position; for (let i = 0; i < pp.count; i++) pp.setXYZ(i, Math.round(pp.getX(i) / K + .5) * K, 0, Math.round(pp.getZ(i) / K + .5) * K);
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false; scene.add(this.mesh); this.mesh.renderOrder = -1;
  }
  // paljonko puuteria on tässä kohdassa, 0 - 1
  amount(x, d) { const E = W.LEN - 45; if (d < E) return this.rinne(x, d); if (d > W.LEN + 150) return 0; const t = smooth(E, E + 18, d), a = t < 1 ? this.rinne(x, d) : 0; return a + (this.pohja(x, d) - a) * t; }
  // loppualue: puuteria kaikkialla paitsi laskun jatkeella, hissin portilla, mökin polulla ja pihassa, järven jäällä ja kylän torilla
  pohja(x, d) {
    const L = W.LODGE, g = W.LIFTGATE; if (!L || L.jarvi && W.jarvenK(x, d) < .3 || L.tori && !L.vuori && Math.abs(x - L.x0 - 4) < 54 && d > W.LEN + 10) return 0;
    let m = d < g + 8 ? Math.abs(x - W.cx(d)) - 8 : Math.hypot(x - W.cx(g + 8), d - g - 8) - 8; const X = L.x + L.fx * 9, D = L.d + L.fd * 9, seg = (ax, ad, bx, bd, r) => { const vx = bx - ax, vd = bd - ad, u = Math.max(0, Math.min(1, ((x - ax) * vx + (d - ad) * vd) / (vx * vx + vd * vd || 1))); m = Math.min(m, Math.hypot(x - ax - vx * u, d - ad - vd * u) - r); };
    const a = W.LEN - 40; seg(W.cx(a), a, X, D, 4.5); m = Math.min(m, Math.hypot(x - X, d - D) - 12); m += 2.4 * (noise(x * .21, d * .19) - .5); let k = smooth(0, 5, m); if (k < .01 || W.onFeature(x, d) > .06) return 0;
    for (const o of this.flat()) { const u = Math.max(Math.abs(x - o[0]) - o[2], Math.abs(d - o[1]) - o[3]); if (u < 4) k *= smooth(0, 4, u); } if (k < .01) return 0;
    return k * smooth(.74, .86, W.normal(x, d, this.nv ||= new THREE.Vector3(), .8).y) * (.72 + .28 * noise(x * .11, d * .09)) * smooth(W.LEN + 150, W.LEN + 120, d);
  }
  rinne(x, d) {
    if (d < 6 || W.RAILO && d > W.RAILO.d0 - 3 && d < W.RAILO.dm + 4 && Math.abs(x - W.RAILO.x) < 21) return 0; const l = W.lat(x, d), gl = W.glade(x, d), off = Math.max(smooth(W.HALF - 1.5, W.HALF + 4, l), gl > -5 ? smooth(-.4, 1.4, gl) : 0); const my = U.uStorm.value > .5 ? .5 + .22 * noise(x * .045 + 3, d * .06) : 0; if (off < .01 && !my) return 0; let k = Math.max(off * (1 - W.groomed(x, d)), my); if (k < .01) return 0;
    if (W.onFeature(x, d) > .06) return 0; for (const o of this.flat()) { const u = Math.max(Math.abs(x - o[0]) - o[2], Math.abs(d - o[1]) - o[3]); if (u < 4) k *= smooth(0, 4, u); } if (k < .01) return 0;
    const n = W.normal(x, d, this.nv ||= new THREE.Vector3(), .8).y; k *= smooth(.74, .86, n); return k * (.72 + .28 * noise(x * .11, d * .09)) * smooth(6, 16, d);
  }
  // talojen, kauppojen, asemien ja hyppyreiden kohdalla ei puuteria
  flat() { if (this.fl) return this.fl; const L = []; for (const o of W.obstacles) if (o.hw) { const a = Math.abs(Math.cos(o.ry || 0)), b = Math.abs(Math.sin(o.ry || 0)); L.push([o.x, o.d, o.hw * a + o.hl * b, o.hw * b + o.hl * a]); } for (const s of [W.LODGE, W.SHOP, W.STORE]) if (s) L.push([s.x, s.d, 9, 9]); for (const f of W.features) if (f.type === 'kicker' && f.cable) L.push([f.x, (f.d0 + f.end) / 2, f.w / 2 + 1, (f.end - f.d0) / 2]); return this.fl = L; }
  near(x, d) { return Math.abs(x - this.u.uPC.value.x) < this.R + 12 && Math.abs(-d - this.u.uPC.value.y) < this.R + 12; }
  depth(x, d) { const g = this.M; if (!this.any || Math.abs(x - this.u.uPC.value.x) > this.R || Math.abs(-d - this.u.uPC.value.y) > this.R) return 0; const i = ((Math.round(x / CK) % g) + g) % g, j = ((Math.round(-d / CK) % g) + g) % g; return this.hd[(j * g + i) * 2 + 1]; }
  tile(i, j, make) { const k = (i >> 6) * 65536 + (j >> 6); let t = this.tiles.get(k); if (!t && make) { if (this.tiles.size > 2600) this.tiles.delete(this.tiles.keys().next().value); t = new Uint8Array(T * T).fill(128); this.tiles.set(k, t); } return t; }
  cell(i, j) { const t = this.tile(i, j); return t ? t[(j & 63) * T + (i & 63)] : 128; }
  // paina ura janalle a-b: r = puolileveys, s = syvyys 0 - 1
  press(ax, az, bx, bz, r, s = .9) {
    const K = this.K, N = this.N, r2 = r * 2.1, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1e-6, i0 = Math.floor((Math.min(ax, bx) - r2) / K), i1 = Math.ceil((Math.max(ax, bx) + r2) / K), j0 = Math.floor((Math.min(az, bz) - r2) / K), j1 = Math.ceil((Math.max(az, bz) + r2) / K); if ((i1 - i0) * (j1 - j0) > 6000) return;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = i * K, z = j * K, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), e = Math.hypot(x - ax - dx * u, z - az - dz * u) / r; if (e > 2.1) continue; const h = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0, rn = (h % 997) / 997, sn = noise(x * 1.7, z * 1.7), wl = Math.max(.55, 1.7 * K / r) / 2, t = this.tile(i, j, true), o = (j & 63) * T + (i & 63), old = t[o]; let v = old;
      if (e < .97 + wl) v = Math.max(old, 128 + 127 * s * smooth(.97 + wl, .97 - wl, e + (sn - .5) * .16 + (rn - .5) * .03)); else if (old <= 132) v = Math.min(old, 128 - 127 * .42 * s * Math.max(0, Math.sin(Math.PI * (e - 1.1) / 1.)) * (.25 + 1.1 * sn + .2 * rn)); v = Math.round(v); if (v === old) continue; t[o] = v;
      if (i >= this.ci && i < this.ci + N && j >= this.cj && j < this.cj + N) { this.def[(((j % N) + N) % N) * N + ((i % N) + N) % N] = v; this.dirty = true; }
    }
  }
  ski(p, q, r = .15, s = .92) { const f = this.f ||= new THREE.Vector3(); const g = W.height(p.x, -p.z); if (p.y - g > .3 || !this.near(p.x, -p.z)) return false; if (this.depth(p.x, -p.z) < .04) return false; f.set(0, 0, -1).applyQuaternion(q); this.press(p.x - f.x * .75, p.z - f.z * .75, p.x + f.x * .8, p.z + f.z * .8, r, s); for (let k = 1; k < 4; k++) this.press(p.x + f.x * (.8 + k * .1), p.z + f.z * (.8 + k * .1), p.x + f.x * (.86 + k * .1), p.z + f.z * (.86 + k * .1), r * (1 - k * .08), s * (1 - k * .24)); return true; }
  // luodinreikä tai veri puuterin pinnalla: montako metriä pinta on maan yläpuolella
  mark(p, size) { const h = this.depth(p.x, -p.z); if (h < .03 || Math.abs(p.y - W.height(p.x, -p.z)) > .2) return 0; if (size > 2) { const r = Math.min(1.7, size * .24); for (const [a, b] of [[0, 0], [r * .5, .2], [-r * .4, r * .3]]) this.press(p.x + a, p.z + b, p.x + a, p.z + b, r * .8, .95); return h * .08; } const c = this.cell(Math.round(p.x / this.K), Math.round(p.z / this.K)); return h * (1 - (c - 128) / 127) + .012; }
  clear() { this.tiles.clear(); this.def.fill(128); this.dt.needsUpdate = true; this.ci = this.gi = 1e9; this.fl = null; }
  update(x, d, on) {
    const { K, N, M } = this, z = -d; if (!on) { this.mesh.visible = false; return; } const i0 = Math.round(x / K) - (N >> 1), j0 = Math.round(z / K) - (N >> 1), g0 = Math.floor(x / CK) - (M >> 1), h0 = Math.floor(z / CK) - (M >> 1), m = (a, n) => ((a % n) + n) % n;
    if (g0 !== this.gi || h0 !== this.gj) { const all = Math.abs(g0 - this.gi) >= M || Math.abs(h0 - this.gj) >= M; for (let j = h0; j < h0 + M; j++) for (let i = g0; i < g0 + M; i++) { if (!all && i >= this.gi && i < this.gi + M && j >= this.gj && j < this.gj + M) continue; const X = i * CK, D = -j * CK, o = (m(j, M) * M + m(i, M)) * 2; this.hd[o] = W.height(X, D); this.hd[o + 1] = this.amount(X, D) * (W.MAP.look.cave ? .54 : TOP); } this.gi = g0; this.gj = h0; this.ht.needsUpdate = true; this.any = false; for (let o = 1; o < this.hd.length; o += 2) if (this.hd[o] > .02) { this.any = true; break; } }
    if (i0 !== this.ci || j0 !== this.cj) { const all = Math.abs(i0 - this.ci) >= N || Math.abs(j0 - this.cj) >= N; for (let j = j0; j < j0 + N; j++) { const row = !all && j >= this.cj && j < this.cj + N; if (row && i0 === this.ci) continue; const y = m(j, N) * N; for (let i = i0; i < i0 + N; i++) { if (row && i >= this.ci && i < this.ci + N) { i = this.ci + N - 1; continue; } this.def[y + m(i, N)] = this.tiles.size ? this.cell(i, j) : 128; } } this.ci = i0; this.cj = j0; this.dirty = true; }
    if (this.dirty) { this.dt.needsUpdate = true; this.dirty = false; } this.u.uPO.value.set((i0 + (N >> 1)) * K, (j0 + (N >> 1)) * K); this.u.uPC.value.set(x, z); this.u.uPX.value = this.u.uPO.value.x - W.cx(d); this.mesh.visible = this.any;
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mat.dispose(); this.dt.dispose(); this.ht.dispose(); }
}
