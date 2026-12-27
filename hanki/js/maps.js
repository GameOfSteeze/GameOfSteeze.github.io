// Mapit: rinteen muoto, maisema ja suorituspaikat. Ei riipu selaimesta, joten jokaisen voi testata ilman grafiikkaa.
import { lerp, smooth, noise, fbm, ridged } from './util.js';

const arc = (L, h0, H, n = 14) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h0 + H * Math.sin(Math.PI * u), 0]; });
const bend = (L, h, X, n = 14) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h, X * u * u]; });
const wave = (L, h, H, k, n = 28) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h + H * (.5 - .5 * Math.cos(Math.PI * 2 * k * u)), 0]; });
const line = (L, a, b) => [[0, a, 0], [L, b, 0]];
const curve = (L, f, n = 26) => [...Array(n + 1)].map((_, i) => { const u = i / n, [h, o] = f(u); return [L * u, h, o]; });
const S = v => v * v * (3 - 2 * v), C = v => Math.max(0, Math.min(1, v));
// Mutkikkaat reilimuodot: sivuttaiset mutkat, taitteet, kummut ja niiden yhdistelmät
const snake = (L, h, w) => curve(L, u => [h + .25 * u, w * Math.sin(Math.PI * 2 * u) * S(C(u * 5))]);                         // S-mutka
const sweep = (L, h, w) => curve(L, u => [h + 1.0 * Math.sin(Math.PI * u), w * S(u)]);                                       // kaistanvaihto kaaren yli
const udf = (L, h, H) => [[0, h, 0], [L * .22, h, 0], [L * .4, h + H, 0], [L * .66, h + H, 0], [L * .84, h + .1, 0], [L, h, 0]];  // ylös, tasainen, alas
const saw = (L, h, H) => [[0, h, 0], [L * .16, h, 0], [L * .3, h + H * .7, 0], [L * .46, h + .15, 0], [L * .62, h + H, 0], [L * .8, h + .35, 0], [L, h + .2, 0]];  // kaksi taitetta
const hook = (L, h, w) => curve(L, u => [h + .9 * S(C((u - .35) / .3)) - .6 * S(C((u - .72) / .28)), w * Math.pow(C((u - .25) / .75), 2)]);   // nousu ja koukku sivulle
const whip = (L, h, w) => curve(L, u => [h + .8 * Math.sin(Math.PI * 3 * u) ** 2 * (1 - u * .4), w * Math.sin(Math.PI * u)]);      // aallot kaarteessa
const cork = (L, h, w) => curve(L, u => [h + 1.5 * Math.sin(Math.PI * C(u * 1.15)) ** 2, w * Math.sin(Math.PI * 2 * u) * .8], 32);          // iso kumpu S-mutkassa
const END = n => [[n - 100, .22], [n - 40, .08], [n + 20, .03], [n + 100, .16], [3600, .14], [4400, 0], [20000, 0]];
const HALF = 24;

// Yhteinen vuoristo, jota mapit säätävät: k = kynnysten ja huippujen luonne
function range(x, d, oct, h, k) {
  const ax = Math.abs(x + 5 * noise(d / 90, x > 0 ? 3.3 : 9.1)), off = smooth(HALF - 1, HALF + 16, ax);
  h += off * (2.2 + 1.6 * noise(d / 60, 5.5)) * k.bank + Math.max(0, ax - HALF - 6) * k.side * off + off * 5 * k.bank * fbm(x / 70 + 9, d / 70, 3) * smooth(HALF, HALF + 40, ax);
  if (k.cliff) h += k.cliff * (1 - smooth(1560, 1900, d)) * smooth(.42, .8, ridged(x / 150 + 4, d / 150, 4)) * smooth(HALF + 28, HALF + 85, ax);
  const wide = k.wide + Math.max(0, d - 500) * k.grow, far = smooth(4300, 6600, d), m = Math.max(smooth(wide, wide + k.band, ax), smooth(50, 640, -d), far);
  if (m > 0) {
    const wx = x + 160 * noise(x / 700, d / 700 + 8), wd = d + 160 * noise(x / 700 + 40, d / 700), sc = d > 3300 ? k.sc * 2.35 : k.sc, r = ridged(wx / sc + 2.2, wd / sc + .7, oct);
    h += m * (k.base + k.amp * Math.pow(r, k.pw) + 40 * fbm(x / 160, d / 160, 3)) * (far > .5 ? 1.35 : 1);
    if (k.needle) h += m * k.needle * Math.pow(ridged(x / 330 + 7, d / 330 + 3, Math.min(oct, 5)), 5);
  }
  return h;
}

export const MAPS = [
  { id: 'kaira', tun: [['hirsi', -9, 406, 18, 8, 'HIRSIKÄMPPÄ'], ['linna', 3, 717, 23, 8.5, 'LUMILINNA']], cut: [[945, 1040]], bends: [[84, 88, 30, 'split', .4, 12, 5], [329, 86, -34, 'drop', .1, 15, 5.5], [587, 88, 34, 'split', .5, 13, 6.5], [790, 86, -32, 'gully']], name: 'Loojis Park', fi: 'Isoimmat hyppyrit, hyppyrimäki ja tykkylumi', en: 'Biggest jumps, the ski jump and frosted trees', time: 'aamu', len: 1480,
    sl: [[-400, .02], [-12, 0], [0, .1], [14, .3], [70, .25], [180, .235], [330, .25], [380, .2], [560, .245], [700, .22], [800, .27], [900, .24], [1000, .22], [1200, .26], [1380, .22], [1440, .08], [1500, .03], [1580, .16], [3600, .14], [4400, .0], [20000, 0]],
    look: { trees: 1, crown: 46, birch: 1, rocks: 1, cross: [[360, 1], [655, -1]], lift: 1, hut: 1, rock: ['#1d1f24', '#565a60'] },
    land: (x, d, o, h) => range(x, d, o, h, { bank: 1, side: .1, cliff: 26, wide: 150, grow: .42, band: 900, sc: 1150, base: 90, amp: 640, pw: 1.25 }),
    build({ kicker, rail, cannon, gapRail, long, roller, quarter }) {
      rail('box', -13, 58, line(8, .4, .55), 'Leveä boksi', 0); rail('tube', 0, 62, snake(10, .55, 1.1), 'Suora reili', 1); rail('tube', 13, 60, arc(8, .4, 1), 'Sateenkaari', 2);
      kicker(-13, 122, 6, 17, 'Pikkuhyppyri'); kicker(10, 126, 4.5, 15, 'Lämppä', 11, 'tyrkky'); cannon(24, 132, 13, 2.8, 1.5, 'Pikkutykki', 1);
      rail('tube', 14, 192, [[0, .6, 0], [5, .5, 0], [10, 1.5, 0], [15, .7, 0]], 'Kinkki', 1); rail('box', 1, 170, saw(14, .5, 1.1), 'Pitkä boksi', 2);
      kicker(-14, 212, 9, 20, 'Kakkonen', 11, 'nousu'); cannon(3, 252, 17, 4.6, 2.4, 'Tykki', 2, [3, 14, 32]); rail('tube', 23, 262, bend(14, .5, -3.4), 'Kaarre', 0);
      kicker(-10, 322, 12, 23, 'Kolmonen', 12, 'kuilu'); rail('tube', 15, 318, hook(17, .55, -1.9), 'Tukkireili', 1);
      long(20, 404, 60, -13, 'Sateenkaari', 'kaari'); quarter(-27, 400, 70, 5.2, -1);
      kicker(-12, 492, 13.5, 25, 'Nelonen', 12, 'iso'); rail('tube', 9, 528, [[0, .7, 0], [6, .6, 0], [12, 1.9, 0], [18, 1.7, 0]], 'Portaat', 2);
      gapRail('tube', 22, 536, 1.6, 11, 7, 46, 2.2, 2.4, 'Siirtokisko', 0);
      kicker(-9, 632, 17, 27, 'Iso Jussi', 14, 'pudotus'); kicker(15, 640, 9.5, 21, 'Sivuhyppyri', 11, 'hip');
      rail('tube', -20, 742, udf(13, .5, 1.2), 'Plaza A', 1); rail('box', -10, 746, [[0, .5, 0], [5, .45, 0], [12, 1.3, 0]], 'Plaza B', 0); rail('tube', 0, 742, arc(12, .5, 1.3), 'Plaza C', 2); rail('tube', 10, 748, bend(12, .55, 2.2), 'Plaza D', 1); rail('box', 20, 744, whip(13, .55, -1.1), 'Plaza E', 2);
      cannon(21, 830, 22, 6.4, 3, 'Iso tykki', 0, [4.6, 20, 46]); kicker(0, 872, 24, 30, 'Loojis XL', 17, 'iso'); quarter(-27, 960, 80, 5.6, -1);
      gapRail('box', 8, 1002, 2.6, 14, 10, 56, 3, 3.2, 'Taivaskisko', 2);
      kicker(-8, 1088, 14, 25, 'Tupla ykkönen', 12, 'kaksois'); rail('tube', 17, 1076, sweep(21, .5, -1.9), 'Pitkä teräs', 0);
      kicker(-8, 1202, 16, 26, 'Tupla kakkonen', 12, 'kuilu'); rail('box', 14, 1168, [[0, .5, 0], [6, .5, 0], [12, 1.4, 0], [18, 1.2, 0]], 'Kinkkiboksi', 1);
      kicker(-2, 1318, 19, 28, 'Loppuhyppyri', 16, 'iso'); rail('tube', 21, 1280, arc(12, .5, 1.2), 'Viimeinen kaari', 2); cannon(21, 1345, 18, 5, 2.6, 'Loppuputki', 1, [3.2, 15, 34]);
    } },

  { id: 'neulat', big: [1052, 2.9, 17, 96, 236], tun: [['jaa', 12, 698, 24, 8.5, 'JÄÄRAILO'], ['lato', -8, 617, 18, 8, 'HEINÄLATO']], cut: [[921, 1050]], bends: [[90, 86, -30, 'gully'], [305, 90, 36, 'split', .45, 12, 6], [510, 90, -36, 'gully'], [762, 88, 32, 'drop', .1, 16, 7]], name: 'Jääränni', fi: 'Kapea ränni jäätikön ja hirsikylän läpi', en: 'A narrow gully through glacier and village', time: 'paiva', len: 1480,
    sl: [[-400, .02], [-12, 0], [0, .1], [14, .32], [120, .27], [300, .25], [440, .22], [620, .27], [860, .24], [960, .27], [1120, .24], [1300, .26], ...END(1480)],
    look: { trees: .16, crown: 0, birch: 0, rocks: 1.5, lift: 1, hut: 0, cross: [[383, 1], [768, -1]], ice: 1, village: 1, rock: ['#1f222a', '#5e646e'] },
    land: (x, d, o, h) => range(x, d, o, h, { bank: 1.2, side: .16, cliff: 34, wide: 105, grow: .22, band: 640, sc: 830, base: 60, amp: 1080, pw: 1.7, needle: 520 }),
    build({ kicker, rail, cannon, gapRail, long, roller, quarter }) {
      rail('box', -12, 58, cork(11, .55, 1.1), 'Aamuboksi', 2); rail('tube', 6, 60, arc(10, .4, 1.1), 'Jääkaari', 1); cannon(17, 72, 13, 2.8, 1.5, 'Railotykki', 0);
      kicker(-12, 142, 8, 20, 'Lumisilta', 11, 'tyrkky'); kicker(9, 152, 13, 23, 'Railo', 11, 'kuilu'); gapRail('tube', 25, 185, 1.6, 11, 7, 50, 2.2, 2.4, 'Lumivyöry', 1);
      kicker(0, 292, 16, 26, 'Jäätikkö', 14, 'iso'); rail('tube', -22, 272, snake(16, .55, 1.1), 'Kiipeilijä', 0); quarter(27, 300, 80, 5.2, 1);
      rail('box', -16, 398, [[0, .5, 0], [5, .5, 0], [10, 1.4, 0], [15, 1.2, 0]], 'Kylä A', 0); rail('tube', -4, 402, wave(17, .5, .9, 2), 'Kylä B', 2); rail('tube', 8, 398, saw(16, .5, 1.1), 'Kylä C', 1);
      kicker(-12, 524, 15, 26, 'Harjanne', 13, 'hip'); cannon(16, 486, 22, 6.4, 3, 'Jäätykki', 1, [4.6, 20, 46]);
      gapRail('box', 15, 664, 2.6, 14, 10, 62, 3, 3.2, 'Riippusilta', 0); kicker(-9, 680, 19, 28, 'Neljätuhatta', 16, 'pudotus');
      long(-14, 768, 58, 16, 'Jääaalto', 'aalto');
      rail('tube', -17, 862, hook(17, .55, 2.4), 'Köysi A', 1); rail('tube', 0, 858, [[0, .6, 0], [6, .6, 0], [12, 1.8, 0], [18, 1.6, 0]], 'Köysi B', 2); rail('box', 19, 862, hook(17, .55, 1.4), 'Köysi C', 0);
      kicker(0, 990, 23, 30, 'Neulansilmä', 17, 'kuilu'); cannon(-23, 948, 17, 4.6, 2.4, 'Kellotykki', 2, [3, 14, 32]); quarter(-27, 1100, 80, 5.6, -1);
      gapRail('tube', 14, 1142, 1.6, 11, 7, 58, 2.2, 2.5, 'Vaijeri', 0); kicker(-7, 1192, 14, 25, 'Seinämä', 12, 'nousu');
      kicker(2, 1334, 18, 28, 'Laaksohyppy', 16, 'iso'); cannon(23, 1296, 18, 5, 2.6, 'Laaksotykki', 1, [3.2, 15, 34]); rail('tube', -22, 1290, udf(20, .5, 1.2), 'Kotiinpaluu', 2);
    } },

  { id: 'betoni', tun: [['halli', -4, 444, 16, 8, 'VERSTAS'], ['alikulku', -10, 546, 12, 9, 'ALIKULKU']], cut: [], bends: [[145, 84, 24, 'split', .5, 11, 4], [388, 86, -28, 'drop', .1, 14, 4.5], [625, 84, 26, 'gully'], [731, 84, -24, 'split', .5, 12, 4.5]], name: 'Takapiha', fi: 'Yöllinen kaupunki, portaat, kontit ja katuvalot', en: 'Night city, stair sets, containers, street lights', time: 'yo', len: 1200,
    sl: [[-400, .02], [-12, 0], [0, .12], [14, .3], [90, .25], [300, .235], [520, .25], [760, .24], [980, .25], ...END(1200)],
    look: { trees: 0, crown: 0, birch: .5, rocks: 0, lift: 0, hut: 0, city: 1, rock: ['#26282c', '#5d6066'] },
    land: (x, d, o, h) => range(x, d, o, h, { bank: .25, side: 0, cliff: 0, wide: 460, grow: .1, band: 1100, sc: 1700, base: 10, amp: 330, pw: 1.4 }),
    build({ kicker, rail, cannon, gapRail, long, stairs, ledge, quarter }) {
      rail('box', -11, 50, whip(12, .55, 1.1), 'Penkki', 3); rail('tube', 9, 50, sweep(13, .5, -1.9), 'Kaide', 3);
      stairs(0, 122, 2.4, 9, 26, 'Koulun portaat', [-8, 0, 8], [2, 3, 1]);
      kicker(-13, 208, 10, 21, 'Lumikasa', 11, 'nousu'); cannon(13, 200, 17, 4.6, 2.4, 'Viemäriputki', 3, [3, 14, 32]);
      ledge(-20, 292, 38, 2.6, 'Konttijono', 0); long(6, 306, 54, -8, 'Putkilinja', 'putki'); rail('tube', 19, 296, [[0, .6, 0], [6, .5, 0], [11, 1.5, 0], [16, .8, 0]], 'Murtokaide', 3);
      stairs(0, 412, 3, 11, 30, 'Asematunneli', [-9, 0, 9], [1, 3, 2]);
      kicker(-10, 540, 14, 25, 'Kattohyppy', 13, 'kuilu'); rail('tube', 15, 500, wave(18, .5, .9, 2), 'Aaltokaide', 2);
      cannon(17, 592, 22, 6.4, 3, 'Savupiippu', 0, [4.6, 20, 46]); quarter(-27, 640, 70, 5.4, -1);
      ledge(-12, 690, 46, 3, 'Rekkarivi', 2); rail('tube', 3, 700, cork(16, .55, -1.1), 'Laituri', 3); 
      kicker(6, 802, 22, 29, 'Kortteli XL', 16, 'iso'); rail('tube', -20, 780, snake(20, .55, 1.1), 'Ratakisko', 1);
      stairs(-4, 948, 3, 11, 30, 'Torin portaat', [-9, 0, 9], [3, 1, 3]);
      gapRail('box', 14, 1022, 2.6, 14, 10, 54, 3, 3.2, 'Katonharja', 0); kicker(-10, 1040, 15, 26, 'Viimeinen kortteli', 13, 'kaksois');
    } },

  { id: 'kirsikka', tun: [['temppeli', 13, 632, 22, 8, 'TEMPPELISALI'], ['luola', 13, 1010, 22, 8.5, 'LOHIKÄÄRMEEN LUOLA']], cut: [], bends: [[107, 86, -30, 'drop', .1, 15, 5], [430, 88, 34, 'split', .45, 13, 6], [699, 88, -34, 'gully'], [806, 86, 28, 'split', .5, 14, 6]], name: 'Kirsikkapuisto', fi: 'Puuteria, lumihirviöitä, punaisia portteja ja kirsikkapuita', en: 'Powder, snow monsters, red gates, cherry trees', time: 'aamu', len: 1320,
    sl: [[-400, .02], [-12, 0], [0, .1], [14, .3], [120, .24], [320, .26], [520, .23], [700, .26], [900, .24], [1100, .25], ...END(1320)],
    look: { trees: .3, crown: 170, birch: 1.3, rocks: .35, lift: 1, hut: 0, cross: [[343, -1], [815, 1]], japan: 1, rock: ['#211d1d', '#594e4a'] },
    land: (x, d, o, h) => {
      h = range(x, d, Math.min(o, 5), h, { bank: 1.5, side: .07, cliff: 0, wide: 190, grow: .3, band: 1300, sc: 1900, base: 40, amp: 230, pw: .8 });
      const r = Math.hypot(x + 1150, d - 5600), c = Math.max(0, 1 - r / 3300); return h + 1900 * Math.pow(c, 1.75) - 130 * smooth(260, 60, r);   // yksinäinen tulivuori laakson päässä
    },
    build({ kicker, rail, cannon, gapRail, long, roller, quarter, pillow }) {
      rail('box', -9, 74, saw(12, .5, 1.1), 'Teehuone', 1); rail('tube', 9, 76, arc(11, .4, 1.1), 'Kaarisilta', 4); for (const [x, d] of [[-24, 70], [-20, 84], [-25, 98], [22, 88], [26, 104]]) pillow(x, d);
      kicker(-12, 160, 8, 20, 'Lyhty', 11, 'tyrkky'); kicker(10, 172, 12, 22, 'Kurki', 11, 'kaksois'); 
      cannon(27, 226, 17, 4.6, 2.4, 'Bambutykki', 4, [3, 14, 32]); rail('tube', -20, 238, hook(17, .55, 2.4), 'Joki', 2);
      kicker(0, 312, 14, 25, 'Punainen portti', 13, 'iso'); for (const [x, d] of [[-22, 320], [-25, 336], [-20, 352], [-24, 368]]) pillow(x, d);
      rail('tube', -12, 432, wave(18, .5, 1, 2), 'Lohikäärme', 4); rail('box', 3, 436, hook(17, .55, -1.9), 'Polku', 1); gapRail('tube', 20, 446, 1.6, 11, 7, 52, 2.2, 2.4, 'Köysisilta', 4);
      kicker(-9, 560, 17, 21, 'Pagodi', 14, 'nousu'); cannon(17, 560, 22, 6.4, 3, 'Gongi', 1, [4.6, 20, 46]); 
      long(14, 672, 62, -20, 'Lohikäärme', 'mato'); quarter(27, 740, 70, 5.2, 1);
      gapRail('box', -14, 772, 2.6, 14, 10, 60, 3, 3.2, 'Taivassilta', 4); rail('tube', 6, 760, [[0, .6, 0], [6, .6, 0], [12, 1.8, 0], [18, 1.6, 0]], 'Temppelin portaat', 2);
      kicker(6, 884, 24, 30, 'Tulivuori XL', 17, 'iso'); rail('tube', -20, 880, udf(20, .5, 1.2), 'Pitkä bambu', 4);
      rail('tube', -14, 1020, arc(16, .5, 1.6), 'Kuusilta', 4); rail('box', 0, 1016, [[0, .5, 0], [6, .5, 0], [12, 1.4, 0], [18, 1.2, 0]], 'Riisipelto', 1); cannon(20, 1016, 18, 5, 2.6, 'Lohitykki', 0, [3.2, 15, 34]);
      kicker(-4, 1156, 18, 28, 'Kirsikankukka', 15, 'pudotus');
    } },

  { id: 'vuono', tun: [['luola', 1, 690, 24, 8.5, 'MERIROSVOLUOLA'], ['vene', -11, 878, 18, 8, 'VENEVAJA']], cut: [[539, 630]], bends: [[99, 86, 30, 'drop', .1, 15, 6], [320, 90, -36, 'split', .45, 13, 7.5], [538, 92, 36, 'drop', .1, 18, 9], [843, 88, -30, 'split', .5, 14, 7]], name: 'Majakkaranta', fi: 'Meren yllä: majakka, kalliot ja jättihyppyrit', en: 'Above the sea: lighthouse, cliffs, giant jumps', time: 'ilta', len: 1480,
    sl: [[-400, .02], [-12, 0], [0, .12], [14, .34], [120, .29], [300, .26], [480, .28], [760, .26], [900, .29], [1080, .26], [1280, .28], ...END(1480)],
    look: { wood: .3, trees: .75, crown: 0, birch: .4, rocks: 1.3, lift: 0, hut: 1, cross: [[412, 1], [860, -1]], sea: 1, rock: ['#141619', '#41444a'] },
    land: (x, d, o, h, sea) => {
      const ax = Math.abs(x + 5 * noise(d / 90, x > 0 ? 3.3 : 9.1)), off = smooth(HALF - 1, HALF + 16, ax), nb = 60 * noise(d / 260, x > 0 ? 1.7 : 6.2);
      h += off * (1.4 + 1.3 * noise(d / 50, 5.5)) + off * 6 * fbm(x / 60 + 9, d / 60, 3) * smooth(HALF, HALF + 40, ax);
      const t = Math.max(smooth(75 + nb, 470 + nb, ax) * smooth(-500, 100, d), smooth(1560, 1880 + nb, d)); h = lerp(h, sea - 26, t) + t * (1 - t) * 90 * (ridged(x / 170 + 3, d / 170, 4) - .35);
      const wx = x + 160 * noise(x / 700, d / 700 + 8), m = Math.max(smooth(950, 1650, ax), smooth(2600, 3700, d + ax * .25)), b = smooth(40, 620, -d) * (1 - smooth(950, 1650, ax) * .5);
      if (m > 0) h += m * (70 + 1250 * Math.pow(ridged(wx / 1300 + 1.2, d / 1300 + 4.7, o), 1.5)); if (b > 0) h += b * (60 + 700 * Math.pow(ridged(wx / 900 + 5.2, d / 900 + .7, o), 1.4)); return h;
    },
    build({ kicker, rail, cannon, gapRail, long, stairs, quarter, roller }) {
      rail('box', -12, 60, whip(13, .55, 1.1), 'Laituri', 1); rail('tube', 10, 62, sweep(14, .5, -1.9), 'Ankkuriketju', 3);
      kicker(-11, 160, 12, 23, 'Lokki', 12, 'hip'); cannon(16, 142, 17, 4.6, 2.4, 'Harppuuna', 0, [3, 14, 32]);
      kicker(0, 300, 18, 28, 'Majakka', 16, 'kuilu'); gapRail('tube', 23, 262, 1.6, 11, 7, 54, 2.2, 2.4, 'Purjeköysi', 3); rail('tube', -22, 262, wave(20, .5, .9, 2), 'Aallokko', 2);
      rail('box', -15, 420, cork(18, .55, 1.1), 'Rantakivi', 0); rail('tube', 0, 424, arc(16, .5, 1.6), 'Valaan selkä', 2); cannon(18, 420, 22, 6.4, 3, 'Myrskytykki', 1, [4.6, 20, 46]);
      kicker(-6, 566, 25, 30, 'Kraken', 17, 'iso'); quarter(27, 540, 80, 5.6, 1);
      stairs(6, 702, 4, 12, 26, 'Kallionkieleke', [], []); roller(-16, 690, 1.8, 17, 14); roller(-16, 712, 1.8, 17, 14);
      gapRail('box', -13, 776, 2.6, 14, 10, 66, 3, 3.2, 'Riippusilta', 3); rail('tube', 14, 778, [[0, .6, 0], [6, .6, 0], [13, 1.9, 0], [20, 1.7, 0]], 'Portaikko', 0);
      kicker(1, 930, 25, 31, 'Musta XL', 18, 'pudotus'); cannon(-23, 890, 17, 4.6, 2.4, 'Sumutorvi', 0, [3, 14, 32]); rail('tube', 26, 900, snake(22, .55, 1.1), 'Kiskokita', 1);
      quarter(-27, 1050, 80, 5.6, -1); long(7, 1066, 60, 10, 'Laituri', 'laituri'); kicker(-7, 1130, 15, 25, 'Hylky', 13, 'tyrkky');
      kicker(-2, 1290, 24, 30, 'Mereen', 17, 'iso'); cannon(22, 1250, 18, 5, 2.6, 'Laivatykki', 2, [3.2, 15, 34]);
    } },
  // Jättiparkki: kaikki mitat suoraan metreinä. Neljä jättihyppyriä, pitkät vauhtimäet, korkeat reilit ja putki.
  { id: 'jatti', plain: 1, cut: [], bends: [], name: 'Jättiparkki', fi: 'Valtavat hyppyrit, jättireilit ja putki. Täällä ehtii pyöriä.', en: 'Huge jumps, giant rails and a superpipe. Time to spin.', time: 'yo', len: 1240,
    sl: [[-400, .02], [-12, 0], [0, .1], [12, .34], [100, .34], [135, .24], [250, .24], [270, .3], [330, .36], [395, .34], [425, .24], [560, .25], [620, .36], [690, .34], [715, .25], [860, .23], [1000, .26], [1040, .38], [1085, .36], [1110, .27], [1200, .22], ...END(1240)],
    look: { wood: 1.1, trees: .8, crown: 0, birch: .6, rocks: .25, lift: 1, hut: 1, stadium: 1, rock: ['#25272b', '#5d6066'] },
    land: (x, d, o, h) => range(x, d, Math.min(o, 6), h, { bank: .8, side: .05, cliff: 0, wide: 260, grow: .1, band: 1500, sc: 2100, base: 14, amp: 190, pw: 1 }),
    build({ rail, cannon, stairs, quarter, mega, giga }) {
      rail('box', -15, 44, arc(9, .5, 1.1), 'Lämmittelyboksi', 0); rail('tube', 15, 44, line(12, .5, .6), 'Lämmittelyputki', 1);
      mega(-8, 128, 17, 27, 'Avaus', 9, 16, 50); mega(8, 136, 24, 29, 'Avaus XL', 9, 18, 58);
      giga(-14, 252, 78, 4, 'Jättikaari', 'kaari', 3.4); giga(0, 262, 70, 0, 'Teräspalkki', 'putki', 0); cannon(15, 256, 34, 9.5, 4.2, 'Jättitykki', 2, [7, 26, 60]);
      mega(0, 420, 33, 31, 'Tornado', 12, 20, 74);
      stairs(0, 566, 5.4, 17, 34, 'Jättiportaat', [-13, -5, 5, 13], [2, 3, 1, 2], 36);
      mega(-9, 706, 28, 33, 'Kiertorata', 9, 19, 66); mega(9, 712, 38, 31, 'Kiertorata XL', 10, 21, 78);
      for (const s of [-1, 1]) quarter(s * 9, 856, 118, 6.4, s); rail('box', 0, 866, line(11, .6, .7), 'Putken pohja', 0); giga(-20.5, 850, 96, 0, 'Reunareili', 'aalto', 1.6); giga(20.5, 850, 96, 0, 'Valoreili', 'kaari', 2.4);
      mega(0, 1092, 44, 32, 'Jätti', 14, 23, 84);
    } },

  // Metsä: polut [matka, sivupaikka, puolileveys] kulkevat puiden seassa, muu alue on täynnä puita (world.js grow)
  // --- Luolamapit: koko rinne kulkee vuoren sisällä. Katto ja seinät: world.js roof(), cavern.js ---
  { id: 'jaaluola', plain: 1, pace: 1.3, hw: 25, cut: [], bends: [], wind: [[124, 74, 30], [330, 78, -42], [530, 78, 40], [762, 80, -40], [952, 78, 36], [1176, 72, -24]], name: 'Sininen luola', fi: 'Jäätikön sisällä: jyrkkiä mutkia, isoja hyppyjä ja jääreilejä', en: 'Inside the glacier: tight turns, big jumps and ice rails', time: 'paiva', len: 1330,
    sl: [[-400, .02], [-12, 0], [0, .1], [12, .33], [90, .3], [120, .24], [185, .34], [222, .35], [250, .25], [330, .24], [430, .24], [520, .25], [600, .35], [640, .34], [670, .25], [780, .24], [880, .24], [960, .25], [1020, .37], [1066, .36], [1090, .26], [1200, .23], ...END(1330)],
    look: { cave: 'jaa', trees: 0, crown: 0, birch: 0, rocks: 0, lift: 1, hut: 1, rock: ['#0a1a29', '#24506e'] },
    land: (x, d, o, h) => { const ax = Math.abs(x), k = smooth(HALF - 1, HALF + 14, ax); return h + k * (1.8 + 1.5 * noise(d / 41, x > 0 ? 3.3 : 9.1)) + k * 2.2 * fbm(x / 34, d / 34, 3); },
    build({ rail, cannon, stairs, quarter, mega, giga, kicker, cx }) {
      const X = (o, d) => cx(d) + o, M = (o, d, ...a) => mega(X(o, d), d, ...a), G = (o, d, ...a) => giga(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a);
      T('tube', -12, 44, line(11, .5, .6), 'Jääpuikko', 1); T('box', 12, 44, arc(8, .5, 1.1), 'Railosilta', 0); kicker(X(0, 76), 76, 8, 21, 'Halkeama', 9, 'kuilu');
      M(-8, 222, 25, 29, 'Railo', 9, 18, 58); M(8, 230, 32, 31, 'Railo XL', 10, 20, 66);
      G(-15, 424, 74, 5, 'Jääkaari', 'kaari', 3.8); G(1, 430, 66, 0, 'Sinikaide', 'putki', .6); cannon(X(16, 428), 428, 34, 9.5, 4.2, 'Sulavesiputki', 2, [7, 26, 60]);
      M(0, 640, 40, 32, 'Jäätikkö', 13, 22, 76);
      for (const s of [-1, 1]) quarter(X(s * 9, 895), 846, 98, 6.4, s); G(0, 860, 70, 0, 'Lohikäärmeen selkä', 'mato', 1.2);
      M(-9, 1062, 34, 33, 'Pudotus', 10, 21, 72); M(9, 1068, 42, 32, 'Pudotus XL', 11, 22, 82);
      T('tube', -13, 1262, sweep(13, .55, 1.4), 'Viimeinen puikko', 1); T('box', 0, 1258, whip(12, .55, .9), 'Aaltojää', 0); T('tube', 13, 1262, arc(12, .5, 1.4), 'Portti', 2);
    } },

  { id: 'kristalli', plain: 1, pace: 1.3, hw: 24, cut: [], bends: [], wind: [[78, 78, -32], [306, 76, 44], [508, 74, -44], [586, 74, 42], [850, 74, -44], [928, 74, 36], [1190, 76, -34]], name: 'Kristallisali', fi: 'Jättiläiskiteitä, mutkaputkia ja pelin pisimmät reilit', en: 'Giant crystals, winding pipes and the longest rails', time: 'paiva', len: 1400,
    sl: [[-400, .02], [-12, 0], [0, .1], [12, .32], [100, .26], [160, .35], [196, .36], [225, .26], [330, .25], [470, .24], [560, .25], [650, .35], [690, .36], [720, .26], [820, .24], [960, .3], [1010, .37], [1050, .36], [1080, .26], [1200, .24], ...END(1400)],
    look: { cave: 'kide', trees: 0, crown: 0, birch: 0, rocks: .7, lift: 1, hut: 1, rock: ['#15131a', '#4a4350'] },
    land: (x, d, o, h) => { const ax = Math.abs(x), k = smooth(HALF - 1, HALF + 14, ax); return h + k * (2 + 1.7 * noise(d / 37, x > 0 ? 6.3 : 2.1)) + k * 3 * fbm(x / 29, d / 29, 3); },
    build({ rail, cannon, stairs, quarter, mega, giga, kicker, cx }) {
      const X = (o, d) => cx(d) + o, M = (o, d, ...a) => mega(X(o, d), d, ...a), G = (o, d, ...a) => giga(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a);
      T('tube', -11, 42, arc(9, .5, 1.1), 'Kvartsi', 3); T('tube', 11, 42, line(11, .5, .6), 'Hohkakide', 4);
      M(0, 196, 33, 32, 'Geodi', 12, 20, 70);
      G(-14, 398, 100, 3, 'Jättikide', 'laituri', 3.2); G(1, 402, 96, 0, 'Ametistikaari', 'kaari', 5.2); G(15, 398, 92, -2, 'Kidemato', 'mato', 1.8);
      M(-9, 690, 32, 33, 'Louhos', 10, 21, 70); M(9, 696, 42, 32, 'Louhos XL', 11, 22, 82);
      T('box', -13, 818, whip(10, .55, .9), 'Särmä', 0); T('tube', 13, 814, udf(12, .5, 1.3), 'Porras', 3);
      M(0, 1046, 48, 33, 'Sydänkide', 14, 24, 88);
      T('tube', -12, 1318, cork(13, .55, .8), 'Korkkiruuvi', 4); G(1, 1306, 62, 0, 'Loppukaari', 'kaari', 3); cannon(X(14, 1316), 1316, 20, 5.4, 2.8, 'Kidetykki', 3);
    } },

  { id: 'metsa', plain: 1, pace: 1.6, hw: 22, cut: [], bends: [], wind: [[164, 66, 14], [310, 66, -17], [610, 66, 16], [760, 62, -13]], name: 'Kelohonka', fi: 'Tiivis metsä: polkuja, pujottelua, puureilejä ja hyppyjä puiden välistä', en: 'Tight forest: trails, slalom, wooden rails and jumps between trees', time: 'aamu', len: 940,
    sl: [[-400, .02], [-12, 0], [0, .1], [12, .3], [60, .24], [160, .215], [240, .24], [310, .21], [390, .24], [460, .205], [540, .24], [610, .21], [690, .245], [760, .215], [840, .235], ...END(940)],
    look: { wood: 1.6, trees: 1, crown: 0, birch: 1, rocks: .5, lift: 1, hut: 1, forest: 1, rock: ['#25272b', '#5d6066'] },
    open: [[180, 23, 5.5], [487, -20, 4]],
    paths: [
      [[0, 0, 8], [30, 0, 5], [70, 0, 4.5], [160, 0, 4.2], [180, 1.6, 3.6], [200, -1.4, 3.6], [218, -3, 4], [305, -3, 4.2], [326, -1, 3.6], [348, 3.4, 3.6], [366, 3, 4], [452, 3, 4], [476, -2.4, 3.1], [498, 3, 3.1], [520, 0, 3.8], [602, 0, 4], [624, 1.8, 3.6], [646, -3, 3.6], [664, -3, 4], [752, -3, 4], [774, 1.5, 3.6], [796, 0, 4], [900, 0, 5], [930, 0, 9], [1000, 0, 22]],
      [[20, -4, 4], [48, -13, 3.2], [150, -13, 3], [172, -10.5, 2.8], [196, -15, 2.8], [216, -14, 3], [300, -14, 3], [322, -11, 2.8], [344, -14.5, 2.8], [366, -11, 3], [446, -11, 3], [470, -15, 2.7], [494, -9.5, 2.7], [518, -13, 3], [600, -13, 3], [622, -10, 2.8], [646, -15, 2.8], [668, -14, 3], [748, -14, 3], [770, -10.5, 2.8], [792, -13, 3], [880, -13, 3], [912, -4, 5], [1000, 0, 9]],
      [[20, 4, 4], [48, 13, 3.2], [150, 13, 3], [172, 15, 2.8], [196, 10, 2.8], [216, 11, 3], [300, 11, 3], [322, 14.5, 2.8], [344, 11.5, 2.8], [366, 15, 3], [446, 15, 3], [470, 10.5, 2.7], [494, 15, 2.7], [518, 13, 3], [600, 13, 3], [622, 15.5, 2.8], [646, 10, 2.8], [668, 11.5, 3], [748, 11.5, 3], [770, 14.5, 2.8], [792, 13, 3], [880, 13, 3], [912, 4, 5], [1000, 0, 9]],
      [[142, 12, 3], [158, 3, 3]], [[292, -12, 3], [308, -4, 3]], [[440, 14, 3], [458, 4, 3]], [[590, -12, 3], [606, -2, 3]], [[738, 10, 3], [756, -2, 3]]],
    land: (x, d, o, h) => range(x, d, Math.min(o, 6), h, { bank: .9, side: .09, cliff: 0, wide: 230, grow: .16, band: 1400, sc: 1900, base: 20, amp: 260, pw: 1 }),
    build({ kicker, rail, cannon, roller, ledge, pillow, cx }) {
      const X = (o, d) => cx(d) + o, K = (o, d, ...a) => kicker(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a);
      K(0, 92, 9, 22, 'Kantohyppy', 8, 'kuilu'); K(-3, 240, 10, 23, 'Puunväli', 8.5, 'iso'); K(3, 388, 10.5, 24, 'Purohyppy', 8, 'kuilu'); K(0, 540, 12, 25, 'Latvus', 9, 'iso'); K(-3, 690, 12, 24, 'Kelopudotus', 9, 'pudotus'); K(0, 826, 13.5, 26, 'Kelohongan XL', 9.5, 'iso');
      T('tube', 13, 78, line(11, .5, .6), 'Kaatunut honka', 0); T('box', 13, 122, whip(8, .5, .6), 'Pitkospuut', 0);
      K(-13, 84, 6, 18, 'Mättäänreuna', 8, 'tyrkky'); T('tube', -13, 134, arc(7, .45, .9), 'Kaariranka', 0);
      ledge(X(11, 236), 236, 26, 1.7, 'Tukkisilta', 0); T('tube', 11, 280, line(8, .5, .55), 'Riuku', 0);
      T('tube', -14, 230, sweep(12, .62, .8), 'Mutkahonka', 0); T('tube', -14, 278, saw(9, .45, .7), 'Taittunut kelo', 0);
      cannon(X(15, 386), 386, 17, 4.6, 2.4, 'Tuulenkaato', 0, [3, 14, 32]);
      K(-11, 392, 7, 19, 'Karhunpesä', 8, 'nousu'); T('box', -11, 436, line(6, .45, .5), 'Halkopino', 0);
      T('tube', 13, 532, udf(13, .5, .9), 'Kelotie', 0); T('box', 13, 582, line(6, .45, .55), 'Lankkupolku', 0);
      T('tube', -13, 530, snake(12, .5, .7), 'Kiemurahonka', 0); T('tube', -13, 578, line(8, .5, .6), 'Pikkuranka', 0);
      K(11.5, 692, 8, 20, 'Hirvenhyppy', 8, 'tyrkky'); T('tube', 11.5, 730, line(7, .45, .5), 'Aisa', 0);
      ledge(X(-14, 688), 688, 22, 1.9, 'Hirsilava', 0); T('tube', -14, 728, arc(8, .5, .9), 'Koukkuhonka', 0);
      T('tube', 13, 814, cork(12, .5, .6), 'Vääräselkä', 0); T('tube', 13, 862, line(9, .5, .6), 'Viimeinen honka', 0); cannon(X(-13, 818), 818, 18, 5, 2.6, 'Metsätykki', 0, [3.2, 15, 34]);
      for (const [o, d, h] of [[1.2, 184, .8], [-1.2, 202, .8], [-1.5, 330, .8], [3, 350, .8], [-1.6, 474, .7], [2.2, 496, .7], [1.4, 628, .8], [-2.4, 646, .8], [1, 776, .8]]) roller(X(o, d), d - 6, h, 12, 6);
      for (const [o, d] of [[-13, 182], [-12, 334], [-12, 484], [-13, 634], [12, 184], [13, 334], [13, 482], [12, 636], [13, 782]]) pillow(X(o, d), d);
    } },
];

// Tiivistys: paikat lähemmäs toisiaan sekä sivu- että pituussuunnassa. Yksi kerroin pitää sommittelun ja maiseman yhdessä.
// KF tiivistää rataa edelleen: vauhti on noin 50 km/h, joten seuraava paikka tulee vastaan muutamassa sekunnissa.
export const KD = .82, KX = .75, KF = .76, KL = .84;
for (const m of MAPS) { if (m.plain) { m.D = d => d; let c = 0; m.zones = (m.wind || []).map(([d0, L, X]) => { const z = { d0, L, X, type: 'mutka', c0: c }; c += X; return z; }); m.side = c; continue; } for (const z of m.bends) { z[1] = Math.round(z[1] * KL); z[2] = Math.round(z[2] * 1.2); }
  if (m.big) m.bends.push([m.big[0], m.big[4], 0, 'vuori']);
  const q = v => Math.round(v * 2) / 2, end = m.len, b = m.build, B = m.bends, cutIn = d => m.cut.some(([a, c]) => d >= a && d < c);
  // D: paikka vanhalla suoralla rinteellä -> paikka mutkittelevalla rinteellä
  const D = m.D = d => (d - m.cut.reduce((s, [a, c]) => s + Math.max(0, Math.min(d, c) - a), 0)) * KF + B.reduce((s, z) => s + (d > z[0] ? z[1] : 0), 0);
  const k = d => d <= 14 ? d : d < end + 140 ? D(d * KD) : D(end * KD + 400) + d - end * KD - 400; m.len = Math.round(D(end * KD));
  let c = 0; m.zones = B.map(([at, L, X, type, o, w, H]) => { const d0 = D(at), z = { d0, L, X, type, c0: c, o, w, H }; c += X; return z; }); m.side = c;
  m.sl = m.sl.map(([d, v]) => [d > 3000 ? d : k(d), v]).sort((a, b) => a[0] - b[0]);
  const at = d => { let x = 0; for (const z of m.zones) if (d > z.d0 + z.L / 2) x += z.X; return x; };
  m.build = api => { const t = {}; for (const n in api) { const g = n === 'rail' || n === 'gapRail'; t[n] = (...a) => { const i = g ? 1 : 0, o = a[i + 1] * KD; if (n === 'quarter' || cutIn(o)) return; const d = q(D(o)); a[i] = q(a[i] * KX) + at(d); a[i + 1] = d; api[n](...a); }; } b(t); };
}
