// Valokuvatut pinnat (Poly Haven, CC0): väri ja pinnan muoto oikeista materiaaleista.
// _d.webp = väri, _n.webp = harmaasävykuva, jossa kolme tasoa allekkain: kallistus x, kallistus y, karheus.
import * as THREE from 'three';
// m = kuvan keskiväri, r = keskikarheus, s = toistoja metrillä (oikea mittakaava)
const SET = {
  lauta: { m: [.112, .067, .038], r: .65, s: .556 }, harmaa: { m: [.059, .056, .048], r: .84, s: .667 }, kansi: { m: [.341, .198, .083], r: .72, s: .535 }, puu: { m: [.352, .205, .092], r: .53, s: .546 },
  poyta: { m: [.08, .023, .004], r: .72, s: 1.2 }, kuori: { m: [.113, .07, .041], r: .71, s: .8 }, tukki: { m: [.052, .027, .011], r: .91, s: 1 }, betoni: { m: [.202, .191, .172], r: .82, s: .5 }, rappaus: { m: [.387, .348, .334], r: .92, s: .5 },
  kivi: { m: [.209, .129, .072], r: .82, s: .37 }, tiili: { m: [.11, .066, .054], r: .53, s: 1 }, muuri: { m: [.212, .153, .093], r: .71, s: .667 }, liuske: { m: [.133, .128, .112], r: .5, s: .45 }, pelti: { m: [.119, .012, .004], r: .45, s: .5 }, rulla: { m: [.186, .198, .208], r: .63, s: .5 },
  maali: { m: [.038, .059, .025], r: .5, s: .6 }, teras: { m: [.082, .059, .041], r: .66, s: .5 }, fleece: { m: [.601, .399, .223], r: .73, s: 3.66 }, farkku: { m: [.036, .088, .17], r: .69, s: 3.68 }, kuori2: { m: [.805, .361, .015], r: .64, s: 3.78 }, nahka: { m: [.106, .035, .003], r: .46, s: 2 }, teddy: { m: [.481, .389, .304], r: .7, s: 2.98 },
};
const T = {}, wait = new Set(); let aniso = 8, half = false, flat = false;
const px = (c, srgb) => { const t = new THREE.DataTexture(new Uint8Array([...c.map(v => v * 255), 255]), 1, 1); if (srgb) t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
const setup = t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
const image = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
// harmaasävykuvan tasot yhteen tekstuuriin
const planes = (i, n, s) => { const c = document.createElement('canvas'); c.width = s; c.height = s * n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0, s, s * n); const a = g.getImageData(0, 0, s, s * n).data, N = s * s, d = new Uint8Array(N * 4); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const k = ((s - 1 - y) * s + x) * 4, j = (y * s + x) * 4; for (let p = 0; p < 4; p++) d[j + p] = p < n ? a[k + p * N * 4] : 255; } return setup(new THREE.DataTexture(d, s, s)); };
export const texQuality = q => { half = !!q.low; flat = !!q.bare; aniso = q.low ? 4 : 8; };
// Kuusen havut: 2 = neljä skannattua havunoksaa läpinäkyvyyksineen (Poly Haven fir_tree_01, CC0; teko /root/w/kuusi/havu.py), 0 ja 1 = varalla
export const BOUGH = [];
// Kallio ja lumi tarvitaan heti, muut latautuvat taustalla ja vaihtuvat paikalleen
export const base = async U => { const f = async (k, u) => { const i = await image('tex/' + k + '.webp'), t = planes(i, 4, half ? 512 : 1024); U[u].value?.dispose?.(); U[u].value = t; }; const o = async n => { const t = new THREE.Texture(await image(n > 1 ? 'tex/havu.webp' : `tex/oksa${n + 1}.webp`)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; BOUGH[n]?.dispose(); BOUGH[n] = t; }; await Promise.all([f('kallio', 'uRock'), f('lumi', 'uSnow'), ...[0, 1, 2].map(n => o(n).catch(() => {}))]).catch(() => { U.uSnow.value ||= px([.5, .5, .5]); }); };
const load = k => {
  if (T[k]) return T[k]; const S = SET[k], e = T[k] = { d: { value: px(S.m) }, n: { value: px([.5, .5, S.r]) } };
  const p = (async () => { const [a, b] = await Promise.all([image('tex/' + k + '_d.webp'), flat ? null : image('tex/' + k + '_n.webp')]); const s = half ? 512 : a.width; let src = a; if (s !== a.width) { src = document.createElement('canvas'); src.width = src.height = s; src.getContext('2d').drawImage(a, 0, 0, s, s); } const t = new THREE.Texture(src); t.colorSpace = THREE.SRGBColorSpace; e.d.value = setup(t); if (b) e.n.value = planes(b, 3, half ? Math.min(512, b.width) : b.width); })().catch(() => { /* verkko petti: tasainen väri jää */ }).finally(() => wait.delete(p));
  wait.add(p); return e;
};
export const texReady = () => Promise.all([...wait]);
const v3 = a => `vec3(${a.map(x => x.toFixed(4)).join(',')})`, f1 = x => (+x).toFixed(4);
const HEAD = `uniform sampler2D uPd, uPn; vec3 phN = vec3(0.); float phR = 1.;
vec3 phBlend(vec3 n){ vec3 b = pow(abs(n), vec3(8.)); return b / (b.x + b.y + b.z); }`;
// Kuva heijastetaan kolmesta suunnasta. rot kääntää kuvan 90 astetta (laudat pystyyn tai vaakaan)
const code = (k, o) => {
  const S = SET[k], s = (o.s || 1) * S.s, P = o.pos || 'vWP', Nn = o.nor || 'normalize(vWN)', R = o.rot, ax = [['x', 'zy'], ['y', o.fl ? 'zx' : 'xz'], ['z', 'xy']], nk = o.n ?? 1;
  const one = ([a, uv]) => { const u = R ? uv[1] + uv[0] : uv; return `if (b.${a} > .04) { vec2 u = p.${u}; vec4 c = textureGrad(uPd, u, dx.${u}, dy.${u}); t += c.rgb * b.${a};${flat ? '' : ` vec3 m = textureGrad(uPn, u, dx.${u}, dy.${u}).rgb; r += m.z * b.${a}; phN.${u} += (m.xy - .5) * b.${a};`} w += b.${a}; }`; };
  return `{ vec3 p = ${P} * ${f1(s)}, dx = dFdx(p), dy = dFdy(p), b = phBlend(${Nn}), t = vec3(0.); float r = 0., w = 0.; ${ax.map(one).join('\n')} t /= w; r /= w;
    vec3 q = min(t / ${v3(S.m)}, vec3(3.)); q = mix(vec3(dot(q, vec3(.3, .5, .2))), q, ${f1(o.c ?? .6)}); float mv = texture2D(uNoise, (${P}.xz + ${P}.y * .7) * .11).r;
    diffuseColor.rgb = mix(diffuseColor.rgb, t, ${f1(o.own || 0)}) * mix(vec3(1.), q, ${f1(o.k ?? 1)} * ${o.own ? f1(1 - o.own) : '1.'}) * (.86 + .28 * mv); phN *= ${f1(nk * 2)}; phR = r / ${f1(S.r)};
    ${o.snow ? `{ float sn = smoothstep(.75, .97, normalize(vWN).y) * smoothstep(.3, .62, texture2D(uNoise, vWP.xz * .31).r * .62 + texture2D(uNoise, vWP.xz * 1.9).r * .38 + .09); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .89, .94), sn * .85); phN *= 1. - sn; }` : ''} }`;
};
// Mikä valokuva kuuluu millekin materiaalille. drop = vanha laskettu kuvio pois
const vr = { pos: 'vR', nor: 'normalize(cross(dFdx(vR), dFdy(vR)))', c: 0 }, st = { t: 'maali', k: .8, c: .75, n: .6, snow: 1 };
export const PHOTO = {
  st, pl0: { t: 'rappaus', k: .7, n: .35, c: .2 }, pl2: { t: 'puu', k: .5, n: .3, c: .2 }, wood: { t: 'lauta', s: 1.1, c: .7, drop: 1 }, bark: { t: 'kuori', c: .8, k: .85 }, conc: { t: 'betoni', drop: 1 }, plank: { t: 'harmaa', drop: 1, k: .9 },
  lodge: { t: 'tukki', k: .8, rot: 1, s: .8 }, logbark: { t: 'kuori', k: .8, rot: 1 }, logbark2: { t: 'kuori', k: .8 }, logcut: { t: 'puu', k: .8 },
  locon: { t: 'betoni', k: .9 }, lotim: { t: 'harmaa', drop: 1 }, lopla: { t: 'rappaus' }, lotil: { t: 'teras', k: .6, n: .6 }, losto: { t: 'muuri', drop: 1, own: .35 }, losla: { t: 'betoni', drop: 1 }, lofst: { t: 'muuri', drop: 1, own: .3 }, lopan1: { t: 'harmaa', drop: 1, k: .8, c: .3 }, loblu: { t: 'harmaa', drop: 1, c: .3 }, losh: { t: 'rulla', drop: 1 }, lokel: { t: 'tukki', rot: 1, k: .8 }, loken: { t: 'puu' }, lokst: { t: 'muuri', drop: 1, own: .5 }, lokin: { t: 'betoni' }, locb: { t: 'betoni' }, lodk: { t: 'teras', k: .7 },
  ars: { t: 'maali', k: .7, c: .6, n: .5 }, ar0: { t: 'kansi', drop: 1, c: .5, k: .9 }, ar1: { t: 'harmaa', drop: 1, k: .8 }, ar2: { t: 'lauta', drop: 1, c: .4 }, ar3: { t: 'lauta', drop: 1, c: .4 }, ar4: { t: 'kansi', drop: 1, c: .5, k: .9 }, arco: { t: 'pelti', drop: 1, c: .2 }, arst: { t: 'muuri', drop: 1, own: .5 }, arlo: { t: 'tukki', rot: 1, k: .8 }, arlk: { t: 'tukki', rot: 1, k: .8 }, arti: { t: 'liuske', k: .6, c: .4 },
  'rwp.y.24': { t: 'tukki', rot: 1, k: .7, c: .5 }, 'rwp.y.2': { t: 'lauta', drop: 1, c: .4 }, 'rwp.x.2': { t: 'harmaa', drop: 1, k: .8 }, 'rwp.y.5': { t: 'puu', rot: 1, k: .8 }, 'rwp.x.16': { t: 'kansi', drop: 1, c: .4, k: .9, rot: 1, fl: 1 }, 'rwp.z.2': { t: 'poyta', c: .4, k: .8 }, rwconc: { t: 'betoni', k: .8 },
  'wall-brickK': { t: 'tiili', own: .45 }, 'wall-panelK': { t: 'betoni', k: .8 }, 'wall-plasterK': { t: 'rappaus', k: .8 }, 'wall-timberK': { t: 'tukki', rot: 1, k: .8 }, 'wall-stoneK': { t: 'muuri', own: .5 },
  'wall-brick': { t: 'tiili', own: .45 }, 'wall-panel': { t: 'betoni', k: .8 }, 'wall-plaster': { t: 'rappaus', k: 1 }, 'wall-timber': { t: 'tukki', rot: 1, k: .8 }, 'wall-plank': { t: 'harmaa', k: .5 }, 'wall-stone': { t: 'muuri', own: .5 },
  'lit-conc': { t: 'betoni', k: .9 }, 'lit-wood': { t: 'harmaa', drop: 1, k: .9 }, 'lit-floor': { t: 'lauta', k: .7 }, panel: { t: 'maali', k: .55, n: .5, c: .5 }, paint: { t: 'maali', k: .7, c: .6, n: .5 }, crate2: { t: 'maali', k: .8, c: .7, n: .5 },
  jk: { t: 'farkku', k: .55, n: .5, post: 1, ...vr }, pn: { t: 'farkku', k: .6, n: .5, post: 1, ...vr }, hd: { t: 'farkku', k: .55, n: .5, post: 1, ...vr }, pk: { t: 'farkku', k: .6, n: .6, s: .8, post: 1, ...vr }, denim: { t: 'farkku', k: .7, n: .6, post: 1, ...vr }, topf: { t: 'fleece', k: .7, post: 1, ...vr }, topc: { t: 'fleece', k: .5, n: .5, post: 1, ...vr },
  rstone: { t: 'muuri', drop: 1, own: .55, s: 1.1 }, tw0: { t: 'poyta', drop: 1 }, tw1: { t: 'puu', drop: 1, rot: 1 }, velv: { t: 'fleece', drop: 1 }, rcu: { t: 'fleece', k: .9 }, glv: { t: 'nahka', drop: 1 }, si: { t: 'rappaus', k: .5, n: .3, c: .2 },
};
export const photo = (p, o) => {
  const h = o.ph || PHOTO[o.key]; if (!h || p.map || p.transparent || p.emissiveMap || (p.metalness > .75 && !o.ph)) return o; const e = load(h.t), nm = 'normal = normalize(normal + (viewMatrix * vec4(phN, 0.)).xyz);';
  return { ...o, key: (o.key || '') + '~' + h.t + (o.ph ? JSON.stringify(h) : ''), uniforms: { ...o.uniforms, uPd: e.d, uPn: e.n }, fHead: (o.fHead || '') + HEAD, fColor: (h.post ? o.fColor || '' : '') + code(h.t, h) + (h.drop || h.post ? '' : o.fColor || ''), fRough: (o.fRough || '') + (flat ? '' : `roughnessFactor = clamp(roughnessFactor * mix(1., phR, .8), .05, 1.);`), fNormal: (o.fNormal || '') + (flat ? '' : nm) };
};
