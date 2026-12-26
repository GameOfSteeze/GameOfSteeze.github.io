// Tanssit ravintolaan. b = tahti radiaaneina (yksi isku = PI). Palauttaa siirrot asentoon:
// p lantio [x, y, z], pr lantion [kierto, kallistus], c rinta [kierto, kallistus, nyökkäys], h kädet kaulasta mitattuna, f jalat [x, y, z], k pää [kierto, nyökkäys]
import { clamp, lerp, smooth } from './util.js';
const S = Math.sin, C = Math.cos, snap = (v, k = 2.2) => clamp(v * k, -1, 1), up = v => Math.max(0, v), hop = b => Math.abs(S(b));
const step = (b, L) => { const n = Math.floor(b / Math.PI), u = smooth(0, .28, b / Math.PI - n), a = L[(n % L.length + L.length) % L.length], o = L[((n - 1) % L.length + L.length) % L.length]; return a.map((v, i) => lerp(o[i], v, u)); };
export const DANCES = [
  { fi: 'Fiilistely', en: 'Groove', dfi: 'Rento keinunta', den: 'Easy sway' },
  { fi: 'Flossi', en: 'Floss', dfi: 'Kädet heiluvat, lantio vastaan', den: 'Arms swing, hips oppose', f: b => {
    const s = snap(S(b * 1.5)), q = Math.floor(b * 1.5 / Math.PI + .5) % 2 ? 1 : -1; return { p: [-s * .1, -.035, 0], pr: [0, s * .12], c: [s * .1, -s * .05, .04], h: [-1, 1].map(d => [s * .4 + d * .1, -.45 + .03 * Math.abs(s), d * q > 0 ? -.2 : .13]), f: [[-.05, 0, 0], [.05, 0, 0]], k: [0, .04] }; } },
  { fi: 'Däbi', en: 'Dab', dfi: 'Pää kyynärtaipeeseen', den: 'Head to the elbow', f: b => {
    const [s, d] = step(b / 1.5, [[1, 1], [1, 1], [-1, 1], [-1, 1]]), a = Math.abs(s) * d, r = up(s), l = up(-s); return { p: [s * .05, -.05 - .04 * (1 - a), 0], pr: [0, -s * .06], c: [s * .28, -s * .16, .12], h: [[lerp(-.25, -.5, l) + r * .43, lerp(-.2, .3, l) + r * .28, -.2 * r - .08], [lerp(.25, .5, r) - l * .43, lerp(-.2, .3, r) + l * .28, -.2 * l - .08]], f: [[-.07, 0, l * -.06], [.07, 0, r * -.06]], k: [-s * .5, -.62 * a] }; } },
  { fi: 'Robotti', en: 'Robot', dfi: 'Jäykkää ja täsmällistä', den: 'Stiff and precise', f: b => {
    const [y, l, r, n] = step(b, [[.4, 1, 0, .3], [.4, 0, 1, -.3], [0, 1, 1, 0], [-.4, 0, 1, -.4], [-.4, 1, 0, .4], [0, 0, 0, 0]]); return { p: [y * .06, -.02, 0], pr: [y * .4, 0], c: [y, 0, .02], h: [[-.27, lerp(-.52, .02, l), lerp(-.12, -.26, l) - .06], [.27, lerp(-.52, .02, r), lerp(-.12, -.26, r) - .06]], f: [[-.02, 0, 0], [.02, 0, 0]], k: [n - y * .6, 0] }; } },
  { fi: 'Juoksumies', en: 'Running man', dfi: 'Juoksua paikallaan', den: 'Running on the spot', f: b => {
    const s = S(b), l = up(s), r = up(-s); return { p: [0, -.05 + .05 * hop(b), -.02], pr: [s * .12, 0], c: [-s * .22, 0, .14], h: [[-.2, -.3 + .22 * r, -.18 - .2 * r + .12 * l], [.2, -.3 + .22 * l, -.18 - .2 * l + .12 * r]], f: [[0, .3 * l, -.2 * l + .2 * r], [0, .3 * r, -.2 * r + .2 * l]], k: [0, .06 * S(b * 2)] }; } },
  { fi: 'Käsiaalto', en: 'Arm wave', dfi: 'Aalto kulkee kädestä käteen', den: 'A wave from hand to hand', f: b => {
    const w = i => S(b * .9 - i * 1.15) * .2; return { p: [.05 * S(b * .9 - 1.6), -.03 - .03 * S(b * .9), 0], pr: [0, .07 * S(b * .9 - 1.6)], c: [0, .13 * S(b * .9 - 1.6), .03], h: [[-.5, -.04 + w(0), -.1], [.5, -.04 + w(3), -.1]], f: [[-.04, 0, 0], [.04, 0, 0]], k: [.35 * C(b * .45), .08 * S(b * .9)] }; } },
  { fi: 'Kyykkypotku', en: 'Squat kick', dfi: 'Kädet puuskassa, jalat lentää', den: 'Arms folded, legs flying', f: b => {
    const s = snap(S(b), 1.6), l = up(s), r = up(-s); return { p: [0, -.36 + .06 * hop(b), .12], pr: [0, 0], c: [0, s * .05, .22], h: [[.1, -.18, -.24], [-.1, -.13, -.26]], f: [[-.02, .16 * l, -.55 * l + .1 * r], [.02, .16 * r, -.55 * r + .1 * l]], k: [0, -.1] }; } },
  { fi: 'Lassokäsi', en: 'Lasso', dfi: 'Yksi käsi pyörittää köyttä', den: 'One hand swings the rope', f: b => {
    const j = hop(b); return { p: [.05 * S(b), -.08 + .05 * j, 0], pr: [.15 * S(b), .06 * S(b)], c: [.12 * S(b), 0, .04], h: [[-.17, -.42, -.12], [.2 + .15 * C(b * 2), .42, -.05 + .15 * S(b * 2)]], f: [[-.06, .05 * up(S(b)), -.05], [.06, .05 * up(-S(b)), .03]], k: [.2 * S(b), .1] }; } },
];
