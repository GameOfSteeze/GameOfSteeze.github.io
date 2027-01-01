// Mapit: rinteen muoto, maisema ja suorituspaikat. Ei riipu selaimesta, joten jokaisen voi testata ilman grafiikkaa.
import { vuoret, pikkuvuori } from './vuoret.js';
import { lerp, smooth, noise, fbm, ridged } from './util.js';

const arc = (L, h0, H, n = 14) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h0 + H * Math.sin(Math.PI * u), 0]; });
const bend = (L, h, X, n = 14) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h, X * u * u]; });
const wave = (L, h, H, k, n = 28) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [L * u, h + H * (.5 - .5 * Math.cos(Math.PI * 2 * k * u)), 0]; });
const line = (L, a, b) => [[0, a, 0], [L, b, 0]];
const curve = (L, f, n = 26) => [...Array(n + 1)].map((_, i) => { const u = i / n, [h, o] = f(u); return [L * u, h, o]; });
const C1 = v => Math.max(0, Math.min(1, v)), S = v => v * v * (3 - 2 * v), C = v => Math.max(0, Math.min(1, v));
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

// Loojis Park: maisema, jossa rinne kulkee vuoren olkapäällä. x = etäisyys keskilinjasta (reuna aina HALF), lf = hissin linja samassa mitassa.
function loojis(x, d, oct, h, sea, lf = 90, xw = x) {
  const R = x > 0, ax = Math.abs(x), n1 = noise(d / 60, R ? 5.5 : 1.7), n2 = noise(x / 34 + 3, d / 26), rg = ax > HALF + 3 && ax < 420 ? ridged(x / 62 + 4, d / 62, Math.min(oct, 5)) : 0, band = (a, b, e = 40, f = e) => smooth(a, a + e, d) * (1 - smooth(b - f, b, d));
  const rim = smooth(HALF - 1, HALF + 6 + 6 * n1, ax), out = R ? smooth(lf + 14, lf + 90, ax) : smooth(HALF + 6, HALF + 60, ax);
  h += rim * (1.7 + 2.4 * n1 * noise(d / 23, R ? 9 : 4)) + 4 * rim * fbm(x / 70 + 9, d / 70, 3) * smooth(HALF, HALF + 40, ax);
  // rotko: vasemmalla korkea kallioseinä, oikealla matalampi, jonka päällä hissi kulkee
  const ca = band(476, 716, 46, 60); if (ca > 0) { const e = HALF + 1 + 3.5 * n2 + 5 * (rg - .5) + smooth(500, 520, d) * smooth(682, 662, d) * (R ? 7 : 13), w = smooth(e, e + 13, ax); h += ca * w * (R ? 21 + 5 * n1 : 46 + 12 * n1 + 16 * rg * smooth(HALF + 8, HALF + 50, ax)); }
  // laaksokulho: reunat nousevat kuin iso kouru
  const bo = band(690, 940, 60, 50); if (bo > 0) { const u = Math.max(0, ax - HALF + 6), t = R ? Math.min(u, 34) : Math.min(u, 90); h += bo * .0105 * t * t * (R ? 1 : 1 + .4 * n1); }
  // avoin puoli: harjanteen, seinän ja kylän kohdalla vasen reuna putoaa syvään laaksoon, oikealla vasta hissin takana
  const open = Math.max(1 - smooth(330, 470, d), band(930, 5000, 90)), edge = R ? lf + 26 : HALF + 9 + smooth(20, 200, d) * 14 + smooth(960, 1060, d) * 60 + 8 * n1, t = ax - edge;
  if (t > 0 && open > 0) h -= open * (1 - smooth(1500, 2400, d)) * 330 * (1 - Math.exp(-t * (R ? .55 : .95) / 330)) * (1 - .35 * smooth(60, 300, t) * rg);
  // kallioharjat rinteen yläpuolella rotkon ja kulhon vasemmalla puolella
  const wall = band(470, 960, 120, 120) * smooth(HALF + 40, HALF + 300, ax) * (R ? .35 : 1); if (wall > 0) h += wall * (R ? 40 + 150 * rg : 34 + pikkuvuori(xw, d, -1950, 900, -330, 730, .145, -150));
  // sama seinä läheltä: pystyt kylkiluut, kuilut ja lohkeamat rikkovat sileän pinnan
  if (!R && wall > 0) { const k = band(490, 930, 60, 90) * smooth(HALF + 38, HALF + 80, ax); if (k > 0) { const a = Math.abs(noise(d / 27 + 4, xw / 90) - .5) * 2, b = Math.abs(noise(d / 9.5 + 9, xw / 40) - .5) * 2; h += k * (38 * (ridged(xw / 64 + 1.7, d / 46, 4) - .45) + 12 * (ridged(xw / 17 + 5, d / 13, 3) - .4) - 26 * Math.pow(1 - a, 4) - 9 * Math.pow(1 - b, 4)); } }
  // vuoret: oikeiden vuorten mitattu korkeusdata (vuoret.js), joka alkaa rinteen yläpuolelta ja sulautuu siihen
  const m = Math.max(R ? smooth(lf + 50, lf + 800, ax) : smooth(300, 1000, ax), smooth(40, 500, -d), smooth(2300, 3300, d)); if (m > 0) h = lerp(h, vuoret(xw, d, h, m), smooth(0, .05, m));
  return h;
}

// Jääränni: rinne sukeltaa jäätikön sisään. Kapea jääränni, jäätikön pää, jäätornit, kylä ja huippujen ympäröimä jäätynyt järvi.
function huiput(x, d, oct, P) { // terävät huiput: jyrkkä kärki, kolme harjannetta ja rosoiset kyljet
  const wx = x + 150 * noise(x / 520, d / 520 + 8), wd = d + 150 * noise(x / 520 + 40, d / 520), r = ridged(wx / 900 + 2.2, wd / 900 + .7, oct), r2 = ridged(wx / 300 + 7.1, wd / 300 + 3.3, Math.max(3, oct - 2)); let p = 0;
  for (const [X, D, H, S, q] of P) { const a = wx - X, b = wd - D, an = Math.atan2(b, a), l0 = Math.hypot(a, b) / S; if (l0 > 1.3) continue; const l = l0 * (1 + .24 * Math.cos(an * 3 + q) * smooth(0, .25, l0) + .1 * Math.cos(an * 7 + q * 3)); if (l < 1) { const k = 1 - l; p = Math.max(p, H * (.5 * Math.pow(k, 1.7) + .5 * Math.pow(smooth(.52, 0, l), 1.7)) + H * .34 * (r2 - .45) * k * (1 - k * .75) * 1.7); } }
  return 120 + 560 * Math.pow(r, 1.6) + 260 * Math.pow(r2, 3) + p + 26 * fbm(x / 130, d / 130, 3);
}
function jaatikko(x, d, oct, h, sea, lf = 90, xw = x) {
  const R = x > 0, ax = Math.abs(x), n1 = noise(d / 60, R ? 5.5 : 1.7), n2 = noise(x / 34 + 3, d / 26), band = (a, b, e = 40, f = e) => smooth(a, a + e, d) * (1 - smooth(b - f, b, d)), rg = ax > HALF + 3 && ax < 420 ? ridged(x / 62 + 4, d / 62, Math.min(oct, 5)) : 0;
  const rim = smooth(HALF - 1, HALF + 13, ax), lift = R ? smooth(lf - 20, lf - 8, ax) : 0, bed = 1 - smooth(1340, 1440, d);
  h += bed * (rim * (1.2 + 1.2 * n1) + 3.2 * rim * fbm(x / 70 + 9, d / 70, 3) * smooth(HALF, HALF + 40, ax));
  // ränni: jäätikön pinta jää ylös, rinne laskeutuu sen sisään. Lopussa jäätikön pää katkeaa pystysuoraan.
  const c = smooth(166, 236, d) * (1 - smooth(446, 456, d)); if (c > 0) { const e = HALF + 2.4 + .9 * n2, w = smooth(e, e + 6.5, ax); h += c * w * (21 + 5 * n1 + 4 * noise(d / 23, R ? 2 : 8)) * (1 - .42 * lift) + c * smooth(HALF + 12, HALF + 40, ax) * (2.4 * noise(x / 11, d / 9) + 1.5 * noise(x / 4, d / 21)); }
  // jäätikön pinta nousee loivasti sivuille, kylän laakso ja viimeisen osan moreeniharjat
  h += band(-60, 640, 80, 90) * .11 * Math.max(0, ax - HALF - 30) + band(720, 1050, 60) * .2 * Math.max(0, ax - HALF - 26) + band(1040, 1400, 60, 80) * (R ? 5 : 11) * smooth(HALF + 6, HALF + 30, ax) * (.6 + .7 * n1) * (1 - .8 * lift);
  const open = band(440, 760, 30, 60), t = ax - (R ? lf + 24 : HALF + 16 + 8 * n1); if (open > 0 && t > 0) h -= open * 170 * (1 - Math.exp(-t / 150)) * (1 - .4 * smooth(40, 200, t) * rg);
const m = Math.max(R ? smooth(lf + 60, lf + 700, ax) : smooth(150, 820, ax), smooth(40, 500, -d), smooth(2300, 3300, d)); if (m > 0) h = lerp(h, vuoret(xw, d, h, m), smooth(0, .9, m));
  return h;
}

// Takapiha: kaupunki istuu vuorten välisessä kourussa. Korttelit nousevat terasseina, vasta niiden takana alkavat huiput.
const KAUPUNKI = [[-1500, 1500, 1700, 1150, 2.1], [1500, 1150, 1600, 1050, 4.4], [-1450, 250, 1450, 900, .8], [1500, 100, 1300, 900, 5.9], [-1500, 3000, 1900, 1200, 3.4], [1750, 2700, 1900, 1200, 1.3], [-300, 6100, 2700, 1500, 5.1], [1500, 5200, 2100, 1400, 2.7], [-2000, 4700, 2200, 1400, .2], [200, -1200, 1300, 900, 3.9], [-900, -900, 1200, 850, 1.7]];
function vuorikaupunki(x, d, oct, h, sea, lf = 90, xw = x) {
  const ax = Math.abs(x), R = x > 0, n1 = noise(d / 60, R ? 5.5 : 1.7), k = Math.max(0, ax - HALF - 40) / 46, st = Math.floor(k) + smooth(.72, 1, k - Math.floor(k));
  h += .5 * smooth(HALF - 1, HALF + 8, ax) * (.5 + n1) + (R ? 2.6 : 2) * Math.min(st, 9) + smooth(300, 560, ax) * 60 * fbm(x / 210 + 4, d / 210, 4);
  const m = Math.max(smooth(210, 760, ax), smooth(60, 520, -d), smooth(2300, 3300, d)); if (m > 0) h = lerp(h, vuoret(xw, d, h, m), smooth(0, .9, m));
  return h;
}

// Kirsikkapuisto: rinne laskee harjulta riisiterassien vierestä kohti yksinäistä tulivuorta. Solan seinät kapenevat, oikealla kumpuilevat metsävuoret.
const KIRSIKKA = [[1250, 700, 900, 900, 1.4], [1500, 2100, 1150, 1100, 3.7], [-1700, 200, 900, 1000, 5.1], [-2300, 1900, 1000, 1200, 2.6], [500, -1100, 850, 900, .6], [-900, -900, 800, 800, 4.2], [2300, 3700, 1300, 1400, 5.8], [-2900, 3700, 1200, 1500, 1.9]];
function tulivuori(x, d, oct, h, sea, lf = 90) {
  const R = x > 0, ax = Math.abs(x), n1 = noise(d / 60, R ? 5.5 : 1.7), n2 = noise(x / 34 + 3, d / 26), band = (a, b, e = 40, f = e) => smooth(a, a + e, d) * (1 - smooth(b - f, b, d)), rg = ax > HALF + 3 && ax < 460 ? ridged(x / 62 + 4, d / 62, Math.min(oct, 5)) : 0;
  const rim = smooth(HALF - 1, HALF + 13, ax), end = 1 - smooth(1380, 1470, d); h += end * (rim * (1.2 + 1.2 * n1) + 3 * rim * fbm(x / 70 + 9, d / 70, 3) * smooth(HALF, HALF + 40, ax));
  // sola: pystyt kallioseinät, joiden päällä bambumetsä
  const ca = band(362, 566, 34, 40); if (ca > 0) { const e = HALF + 1.5 + 3 * n2 + 5 * (rg - .5), w = smooth(e, e + 11, ax); h += ca * w * (R ? 17 + 6 * n1 : 27 + 9 * n1 + 12 * rg * smooth(HALF + 8, HALF + 50, ax)); }
  // riisiterassit vasemmalla: tasainen askelma, penger ja pieni vallinreuna
  const op = Math.max(1 - smooth(300, 380, d), band(560, 5000, 90)) * (1 - smooth(1700, 2300, d)), t = ax - HALF - 16 - 6 * n1; if (!R && op > 0 && t > 0) { const wv = t + 9 * (noise(x / 80, d / 95) - .5) + 5 * Math.sin(d / 47), k = Math.max(0, wv) / 14, q = Math.min(Math.floor(k), 30), f = k - q; h -= op * (3.1 * (q + smooth(.52, 1, f)) * (1 - .3 * smooth(120, 420, t)) - .45 * smooth(.36, .48, f) * smooth(.64, .54, f)); }
  if (R && op > 0) { const u = ax - lf - 18; if (u > 0) h += op * (.16 * Math.min(u, 260) + 12 * rg * smooth(0, 60, u)); }
  // metsävuoret: pyöreälakiset selänteet kerroksittain
  const m = Math.max(R ? smooth(lf + 60, lf + 900, ax) : smooth(520, 1500, ax), smooth(60, 480, -d), smooth(2300, 3400, d)); if (m > 0) { const wx = x + 170 * noise(x / 620, d / 620 + 8), wd = d + 170 * noise(x / 620 + 40, d / 620), r = ridged(wx / 1050 + 2.2, wd / 1050 + .7, oct), r2 = ridged(wx / 360 + 7.1, wd / 360 + 3.3, Math.max(3, oct - 2)); let p = 0; for (const [a, b, H, S, q] of KIRSIKKA) { const l = Math.hypot(wx - a, wd - b) / S; if (l < 1) p = Math.max(p, H * Math.pow(smooth(1, 0, l), 1.25) * (.85 + .15 * Math.cos(Math.atan2(wd - b, wx - a) * 4 + q)) + H * .3 * (r2 - .45) * l * (1 - l) * 2.4); }
    h += m * (90 + 330 * Math.pow(r, 1.4) + p + 30 * fbm(x / 150, d / 150, 3)) * (1 - .8 * smooth(1000, 300, Math.abs(x + 170)) * smooth(1700, 2300, d)) * (.04 + .96 * smooth(1700, 3300, Math.hypot(x + 170, d - 5200))); }
  // tulivuori: täydellinen kaareva kartio, leveä kraateri ja loivat uurteet
  { const a = x + 170, b = d - 5200, l = Math.hypot(a, b), S = 3300; if (l < S) { const an = Math.atan2(b, a), k = 1 - l / S, g = noise(Math.cos(an) * 7 + 9, Math.sin(an) * 7 + 4) - .5, g2 = noise(Math.cos(an) * 19 + 2, Math.sin(an) * 19 + 7) - .5; const top = 330 + 60 * g, c = 1 - Math.max(l, top) / S; h += 2700 * Math.pow(c, 1.95) * (1 + .055 * g * smooth(.92, .7, k) * smooth(.1, .4, k)) + 34 * (g + g2) * smooth(560, 330, l) - 210 * smooth(top - 20, top - 190, l); } }
  return h;
}

export const MAPS = [
  // Loojis Park: huippuharjanne, jyrkkä seinä, järvitasanne, rotko, laaksokulho, jääputous, isot hyppyrit ja kylä. Kaikki mitat oikeita metrejä (uusi: 1).
  { id: 'kaira', uusi: 1, tun: [], luola: [506, 676], cut: [], hyppyrimaki: [-49, 1052], big: [886, 1.75, 11, 92],
    bends: [[74, 88, -24, 'mutka'], [196, 112, 34, 'drop', .1, 14, 5], [312, 88, -28, 'mutka'], [474, 108, -28, 'gully'], [588, 108, 28, 'gully'], [706, 92, 18, 'mutka'], [1026, 84, -22, 'mutka'], [1200, 88, 24, 'mutka']],
    wid: [[0, 16], [50, 13], [84, 9.5], [150, 9.5], [184, 9], [300, 10], [335, 13], [376, 11.5], [420, 13], [462, 13], [510, 17], [670, 17], [704, 12.5], [752, 9], [800, 12], [850, 13], [890, 17], [985, 16], [1022, 10], [1092, 9.5], [1135, 14], [1190, 14], [1236, 9], [1284, 13], [1345, 13], [1400, 14], [1470, 15], [1505, 15]],
    // kaksi metsäreittiä, jotka erkanevat vasemmalle ja palaavat päärinteeseen
    haarat: [{ nimi: 'Korpikuru', a: 204, b: 462, x: [[204, -28], [262, -58], [312, -50], [334, -52], [360, -66], [392, -60], [462, -26]], w: [[204, 6], [240, 6], [300, 5], [350, 6.5], [392, 5.5], [462, 7]] },
      { nimi: 'Kelopolku', a: 694, b: 868, x: [[694, -18], [750, -47], [802, -41], [868, -6]], w: [[694, 6], [750, 5.5], [802, 5], [868, 7]] }], ryhmat: 1,
    loppu: { X: 60, d0: -46, L: 112, hissi: 54, portti: 48, mokki: [-22, 62, .2] },
    name: 'Loojis Park', fi: 'Huipulta rotkon ja jääputouksen läpi kylään', en: 'From the summit through a canyon and an icefall to the village', time: 'ilta', len: 1462,
    sl: [[-400, -.7], [-70, -.5], [-26, 0], [0, .04], [14, .27], [60, .2], [84, .3], [104, .12], [128, .3], [150, .16], [176, .24], [198, .56], [252, .6], [292, .42], [324, .13], [350, .1], [376, .12], [402, .3], [430, .4], [462, .3], [492, .24], [560, .32], [610, .22], [660, .28], [690, .34], [724, .2], [752, .32], [776, .16], [812, .33], [846, .24], [880, .15], [1010, .24], [1034, .36], [1060, .16], [1092, .32], [1130, .22], [1208, .28], [1232, .38], [1262, .16], [1310, .3], [1360, .2], [1420, .1], [1470, .03], [1560, .05], [1640, .5], [2100, .34], [2500, .06], [2900, 0], [20000, 0]],
    pilvi: [-515, 42],   // pilvimeri: pinnan korkeus ja kumpujen koko metreinä
    rosot: [470, 716], look: { trees: 1, crown: 46, birch: 1, rocks: 1, cross: [[430, 1], [835, -1]], lift: 1, hut: 1, rock: ['#1d1f24', '#565a60'] },
    tetonit: 1, land: loojis,
    build({ kicker, rail, cannon, gapRail, long, quarter, cx, pillow, reili, ryoppy, tolppa, siirtymat, punos, vulkaani, selka, silta, haara, hw }) {
      const X = (o, d) => cx(d) + o * Math.min(1, Math.max(.6, (hw(d) + 2) / 18)), K = (o, d, ...a) => kicker(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a), C = (o, d, ...a) => cannon(X(o, d), d, ...a), G = (k, o, d, ...a) => gapRail(k, X(o, d), d, ...a);
      const F = (k, o, d, L, f, ...a) => rail(k, X(o, d), d, curve(L, u => { const [h, w] = f(u); return [h, w + (cx(d + L * u * (k === 'box' ? 2.6 : 2)) - cx(d)) / 1.25]; }), ...a);   // reili kulkee mutkien mukana
      const at = (f, o, d, ...a) => f(X(o, d), d, ...a);
const H = (i, o, d) => haara(i, d) + o, M = (i, k, o, d, L, f, ...a) => rail(k, H(i, o, d), d, curve(L, u => { const [h, w] = f(u); return [h, w + (haara(i, d + L * u * (k === 'box' ? 2.6 : 2)) - haara(i, d)) / 1.25]; }), ...a), Hat = (f, i, o, d, ...a) => f(H(i, o, d), d, ...a);
      // 1 Huippuharjanne ja ensimmäinen kapea mutka
      T('box', -8, 42, line(8, .4, .55), 'Leveä boksi', 0); T('tube', 0, 46, snake(10, .55, 1.1), 'Huippureili', 1); T('tube', 8, 44, arc(8, .4, 1), 'Sateenkaari', 2);
      F('tube', 5, 92, 13, u => [.55 + .3 * Math.sin(Math.PI * u), 0], 'Harjareili', 1); F('tube', -6, 122, 12, u => [.6 + .35 * Math.sin(Math.PI * 3 * u) ** 2, 0], 'Aaltoreili', 0); K(1, 176, 6, 18, 'Lämppä', 8, 'tyrkky');
      // 2 Seinä: kalliodroppi ja lumityynyt
      for (const [o, d] of [[8, 270], [-5, 278], [4, 288]]) at(pillow, o, d);
      // 3 Järvitasanne
      at(vulkaani, -2, 322, 8, 2.4, 'Tulivuori', 'Kraaterikaari'); F('tube', -8, 340, 14, u => [.6 + .5 * Math.sin(Math.PI * u), 0], 'Rantakaari', 1);
      K(1, 402, 19, 25, 'Iso Jussi', 13, 'pudotus'); at(reili, 8, 350, 22, u => [.7 + .4 * Math.sin(Math.PI * 2 * u) ** 2], 'Rantakaide', 2); at(siirtymat, 9.5, 446, -1, 'Siirtymä', 0);
      // 3b Korpikuru: kapea metsäreitti, matalia hyppyjä ja reilejä puiden välissä
      Hat(pillow, 0, -2, 250); Hat(pillow, 0, 3, 266); M(0, 'tube', 0, 284, 12, u => [.55 + .3 * Math.sin(Math.PI * u), 0], 'Korpireili', 1); kicker(haara(0, 326) + 1, 326, 5, 19, 'Kantohyppy', 5.5, 'tyrkky');
      M(0, 'box', -2, 350, 9, u => [.5, 0], 'Pitkospuu', 0); M(0, 'tube', 2, 384, 13, u => [.6 + .5 * Math.sin(Math.PI * u), 0], 'Kelokaari', 2); Hat(pillow, 0, -2, 420);
      // 4 Jääluola: ryöppy, selkäranka ja reilit molemmin puolin
      at(ryoppy, -5, 500, 2.6, 30, 'Jääryöppy', 0, 0); F('tube', 7, 512, 14, u => [.55 + .5 * Math.sin(Math.PI * u), 0], 'Luolareili', 2); at(reili, -9, 546, 26, u => [.7 + .35 * Math.sin(Math.PI * 4 * u) ** 2], 'Jääkaide', 1);
      K(3, 580, 9, 21, 'Luolahyppyri', 9, 'iso'); F('tube', -10, 598, 13, u => [.65 + .8 * Math.sin(Math.PI * u), 0], 'Holvikaari', 0);
      at(selka, 6, 634, 40, 1.7, 1.6, 1, 'Selkäranka'); at(reili, -7, 640, 28, u => [.7, 1.4 * Math.sin(Math.PI * 2 * u) * Math.min(1, u * 5)], 'Lohireili', 2, { kind: 'box', half: .5 }); at(tolppa, 0, 690, 9, 2.6, 'Suuaukon tolppa', 1);
      // 5 Kanjonimutka ja iso kuilu
      F('tube', 5, 722, 15, u => [.6 + .35 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Kulhokaide', 0); K(0, 806, 13, 24, 'Kolmonen', 11, 'kuilu'); G('tube', 12, 838, 1.6, 10, 7, 34, 2.2, 2.4, 'Siirtokisko', 0); T('box', -11, 842, arc(9, .5, 1.1), 'Plaza', 1);
      // 5b Kelopolku
      M(1, 'tube', 0, 722, 11, u => [.55 + .35 * Math.sin(Math.PI * u), 0], 'Kelokisko', 1); kicker(haara(1, 768), 768, 5, 19, 'Latvahyppy', 5.5, 'tyrkky'); M(1, 'tube', -1, 806, 12, u => [.6 + .3 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Oksareili', 2); Hat(pillow, 1, 1, 842);
      // 6 Jääputous: silta sen yli, alla vapaa pudotus

      at(ryoppy, -9, 948, 3, 34, 'Ryöppy', 2); at(selka, 4, 984, 40, 1.8, 2, 1.5, 'Lumikäärme');
      // 7 Kapea mutka ja Loojis XL
      long(X(6, 1036), 1036, 54, -17, 'Lohikäärme', 'kaari'); T('box', -7, 1092, line(9, .45, .55), 'Mutkaboksi', 1);
      K(0, 1150, 24, 30, 'Loojis XL', 15, 'iso'); T('tube', 14, 1126, line(18, .5, .7), 'Pitkä teräs', 0); at(ryoppy, -15, 1132, 2.6, 30, 'Kyläryöppy', 1);
      F('tube', -5, 1226, 15, u => [.6 + .4 * Math.sin(Math.PI * u), 0], 'Kylän kaari', 2); F('box', 7, 1262, 7, u => [.45 + .1 * u, 0], 'Kyläboksi', 0); F('tube', 7, 1093, 9, u => [.5 + .25 * Math.sin(Math.PI * u), 0], 'Mutkareili', 1);
      K(-3, 1296, 13, 25, 'Tupla ykkönen', 11, 'kaksois'); at(reili, 13, 1284, 28, u => [.7 + .5 * Math.sin(Math.PI * 2 * u) ** 2], 'Tasakaide', 0); at(punos, -13, 1328, 22, 'Kaksoiskierre'); at(vulkaani, 1, 1338, 7.5, 2.3, 'Kylän tulivuori', 'Lauttakaari');
      // 8 Kylä
      K(-1, 1384, 17, 28, 'Loppuhyppyri', 14, 'iso'); T('tube', 14, 1362, arc(9, .5, 1), 'Viimeinen kaari', 2); 
    } },

  // Jääränni: jäätikön pinta, sininen ränni jään sisällä, jäätornit, jääputous, hirsikylän katu, isot hyppyrit ja jäätynyt järvi.
  { id: 'neulat', uusi: 1, tetonit: 1, vuoret: [1, 1.3], jatti: 1.3, lyhtyohi: [604, 738], tun: [], cut: [], railo: { tr: 546, d0: 626, dm: 658, K: 2.5, d1: 728, D: 12, H: 6, mam: 706, G: [7.5, 10.5, 13.5, 15.75, 18.75, 24], T: [1.4, 2.6, 3.8, 6, 7, 8] }, ranni: [168, 452], sillat: [262, 338, 420], rosot: [160, 462],
    bends: [[70, 92, -22, 'mutka'], [186, 104, -38, 'gully'], [312, 112, 48, 'gully'], [496, 92, -30, 'drop', .1, 13, 4.5], [752, 92, 34, 'mutka'], [884, 98, -34, 'mutka'], [990, 76, 16, 'mutka'], [1176, 92, 24, 'mutka']],
    wid: [[0, 17], [50, 13.5], [84, 11], [120, 12], [150, 11.5], [184, 17], [300, 16], [312, 16.5], [430, 16.5], [452, 13], [490, 11.5], [520, 10], [560, 9], [596, 11], [622, 10.5], [656, 10.5], [690, 12], [728, 13], [760, 10.5], [800, 11.5], [860, 11], [900, 11.5], [950, 10.5], [1000, 10], [1040, 13], [1100, 12.5], [1130, 16], [1196, 16], [1236, 11], [1262, 13], [1310, 10.5], [1344, 15], [1400, 15], [1440, 15], [1486, 14]],
    // Railopolku kiertää jäätornien taakse, Moreenipolku ison kuilun ohi
    haarat: [{ nimi: 'Railopolku', a: 464, b: 610, kivi: 1, x: [[464, -17], [524, -57], [562, -68], [610, -44]], w: [[464, 6], [500, 5.5], [540, 5], [566, 6.5], [610, 7]] },
      { nimi: 'Moreenipolku', a: 1010, b: 1240, x: [[1010, -40], [1068, -70], [1118, -76], [1170, -64], [1240, -14]], w: [[1010, 6], [1050, 5], [1096, 6.5], [1140, 5], [1180, 6], [1240, 7]] }], ryhmat: 1, puuraja: 652,
    loppu: { tyyppi: 'jarvi', X: 42, d0: -34, L: 104, hissi: 62, portti: 54, mokki: [-14, 98, .1], jarvi: [6, 76, 104, 88] },
    name: 'Jääränni', fi: 'Jäätikön sisään, kylän läpi ja järven jäälle', en: 'Into the glacier, through the village and onto the frozen lake', time: 'paiva', len: 1430,
    sl: [[-400, -.6], [-70, -.4], [-26, 0], [0, .04], [14, .28], [50, .24], [72, .13], [98, .33], [122, .17], [146, .16], [168, .26], [200, .42], [236, .22], [262, .3], [290, .24], [330, .38], [366, .22], [396, .3], [440, .24], [468, .36], [500, .36], [530, .17], [560, .26], [604, .17], [626, .21], [640, .27], [726, .27], [731, .42], [750, .42], [760, .22], [774, .17], [812, .28], [846, .18], [880, .27], [926, .2], [960, .32], [1000, .18], [1044, .18], [1110, .25], [1180, .27], [1222, .36], [1248, .25], [1290, .32], [1326, .24], [1386, .16], [1420, .05], [1440, .02], [1596, .02], [1650, .46], [2000, .3], [2400, .05], [2800, 0], [20000, 0]],
    look: { trees: .8, crown: 0, birch: 0, rocks: 1, lift: 1, hut: 1, cross: [[596, -1]], ice: 1, village: 1, rock: ['#1b2029', '#525a68'] },
    land: jaatikko,
    build({ kicker, rail, cannon, gapRail, long, quarter, cx, pillow, reili, ryoppy, tolppa, siirtymat, punos, vulkaani, selka, silta, stairs, haara, hw, huuli }) {
      const X = (o, d) => cx(d) + o * Math.min(1, Math.max(.6, (hw(d) + 2) / 18)), K = (o, d, ...a) => kicker(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a), C = (o, d, ...a) => cannon(X(o, d), d, ...a), G = (k, o, d, ...a) => gapRail(k, X(o, d), d, ...a), at = (f, o, d, ...a) => f(X(o, d), d, ...a);
      const F = (k, o, d, L, f, ...a) => rail(k, X(o, d), d, curve(L, u => { const [h, w] = f(u); return [h, w + (cx(d + L * u * (k === 'box' ? 2.6 : 2)) - cx(d)) / 1.25]; }), ...a);
      const H = (i, o, d) => haara(i, d) + o, M = (i, k, o, d, L, f, ...a) => rail(k, H(i, o, d), d, curve(L, u => { const [h, w] = f(u); return [h, w + (haara(i, d + L * u * (k === 'box' ? 2.6 : 2)) - haara(i, d)) / 1.25]; }), ...a), Hat = (f, i, o, d, ...a) => f(H(i, o, d), d, ...a);
      // 1 Jäätikön pinta: kapea väylä railojen ja jäälohkareiden välissä
      T('box', -9, 42, cork(9, .5, 1), 'Aamuboksi', 2); T('tube', 1, 46, arc(9, .4, 1.1), 'Jääkaari', 1); at(tolppa, 10, 50, 8, 2.4, 'Jääpuikko', 0);
      F('tube', -5, 88, 13, u => [.55 + .3 * Math.sin(Math.PI * u), 0], 'Köysikaide', 1); K(3, 136, 8, 20, 'Lumisilta', 10, 'tyrkky');
      // 2 Ränni: sinisen jään sisällä, aina jotain edessä
      at(reili, -3, 180, 23, u => [.7 + .45 * Math.sin(Math.PI * 2 * u) ** 2], 'Sukellus', 0); at(ryoppy, -3, 208, 2.4, 26, 'Railoryöppy', 2, 0);
      K(0, 284, 12, 21, 'Railo', 10, 'kuilu'); at(selka, 1, 322, 42, 1.6, 2, 1, 'Jääkäärme'); at(reili, -8, 326, 30, u => [.7 + 1 * Math.sin(Math.PI * u)], 'Sinikaari', 1);
      at(reili, -5, 388, 34, u => [.7 + .3 * Math.sin(Math.PI * 2 * u), 0], 'Ränniputki', 2, { half: .17 }); K(6, 412, 9, 21, 'Loppurako', 8, 'iso');
      // 3 Jäätornit
      F('tube', 6, 474, 13, u => [.6 + .4 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Tornikaide', 0); F('tube', -3, 512, 12, u => [.6 + .5 * Math.sin(Math.PI * u), 0], 'Torniaskel', 2);
      K(1, 566, 7, 20, 'Tornihyppy', 8.5, 'tyrkky');
      // 3b Railopolku
      M(0, 'tube', 0, 516, 11, u => [.55 + .35 * Math.sin(Math.PI * u), 0], 'Railoreili', 2); kicker(haara(0, 562), 562, 5, 19, 'Railoloikka', 5.5, 'tyrkky');
      // 4 Railo repeää: päällä kapea jääkansi, alla railon pohja omine reileineen
      huuli(cx(626) + 2.5, 626, 13, 4.1, 3.6, 'Railohyppy');
      F('tube', 5, 676, 14, u => [.55 + .4 * Math.sin(Math.PI * u), 0], 'Kansikaide', 0); F('box', -5, 694, 9, u => [.45 + .1 * u, 0], 'Kansiboksi', 2);
      reili(cx(666) - 2.6, 666, 20, u => [.22 + .8 * Math.sin(Math.PI * u), 0], 'Railon sydän', 1, { alla: 1 }); reili(cx(700) + 3, 700, 18, u => [.22 + .75 * Math.sin(Math.PI * u), 0], 'Mammuttikaari', 2, { alla: 1 });
      // 5 Hirsikylän katu: portaat, kaiteet ja lato
      stairs(X(0, 772), 772, 2.6, 6, 12, 'Kirkonportaat', [-6, 0, 6], [0, 2, 1], 18); F('tube', -7, 814, 14, u => [.6 + .4 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Kylän kaide', 0); T('box', 6, 826, arc(9, .5, 1), 'Torin penkki', 1);
      K(2, 872, 9, 22, 'Latohyppy', 9, 'nousu'); F('tube', 6, 922, 15, u => [.6 + .7 * Math.sin(Math.PI * u), 0], 'Lyhtykaari', 2); F('tube', -6, 944, 13, u => [.55 + .3 * Math.sin(Math.PI * 3 * u) ** 2, 0], 'Aitareili', 1); T('box', 1, 984, line(9, .45, .55), 'Kaupan tiski', 3);
      // 6 Isot hyppyrit
      K(2, 1048, 14, 25, 'Moreeni', 11, 'hip'); F('tube', -7, 1066, 14, u => [.6 + .5 * Math.sin(Math.PI * u), 0], 'Moreenikaide', 0);
      K(0, 1146, 25, 30, 'Neulansilmä', 15, 'kuilu'); T('tube', 13, 1126, line(17, .5, .7), 'Pitkä köysi', 2);
      F('tube', 5, 1212, 13, u => [.6 + .35 * Math.sin(Math.PI * u), 0], 'Harjakaide', 0); K(-1, 1264, 15, 25, 'Tuplaneula', 11, 'kaksois'); F('tube', 6, 1298, 13, u => [.6 + .4 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Mutkakaari', 1);
      // 6b Moreenipolku: kiviä, tyynyjä ja matalia hyppyjä
      Hat(pillow, 1, 1, 1052); M(1, 'tube', 0, 1078, 12, u => [.55 + .4 * Math.sin(Math.PI * u), 0], 'Kivireili', 1); kicker(haara(1, 1124), 1124, 5, 19, 'Lohkarehyppy', 5.5, 'tyrkky'); Hat(pillow, 1, -2, 1160); Hat(pillow, 1, 2, 1172); M(1, 'box', 0, 1190, 7, u => [.45, 0], 'Lankkusilta', 0);
      // 7 Rannalle
      K(-1, 1352, 18, 28, 'Rantahyppy', 14, 'iso'); T('tube', 12, 1338, arc(11, .5, 1.2), 'Rantakaari', 1); T('box', -8, 1380, line(9, .45, .55), 'Laituri', 0);
    } },

  // Takapiha: vuorikaupunki. Näköalapuisto, vanhakaupunki, ratasilta, asemahalli, ratapiha, neonkatu ja kellotorin aukio.
  { id: 'betoni', uusi: 1, tun: [], cut: [], halli: [372, 480], tetonit: 1, vuoret: [0, 1.35], raja: 1e4, lyhtyohi: [360, 486], kanaali: { a: 506, b: 700, H: 3.1, oa: 548, ob: 668, sillat: [562, 592, 648], veneet: [[534, -1, .1], [622, 1, -.15], [676, -1, .2]] }, katot: [1066, 1296], neon: [712, 1062], vaijeriAlku: 762, joulukuusi: [-8.5, 1462, 1.85],
    rata: { o: 3.3, o2: 8, a: 178, b: 298, nousu: 166, g: .245, loppu: 306, vuori: [258, 372], ulos: 367, sivu: 19.8, d0: -90, d1: 478, seis: 471, k0: 30, k1: 272, lahto: 46 },
    bends: [[82, 92, 22, 'mutka'], [186, 104, -30, 'mutka'], [484, 86, -32, 'mutka'], [584, 88, 36, 'mutka'], [692, 82, -28, 'mutka'], [788, 88, 32, 'mutka'], [892, 88, -34, 'mutka'], [992, 84, 26, 'mutka'], [1096, 110, -24, 'mutka'], [1224, 96, 26, 'mutka']],
    haarat: [{ nimi: 'Rantakatu', a: 500, b: 704, kivi: 0, x: [[500, -10], [540, -14], [566, -6], [600, -2], [640, 24], [668, 22], [704, -8]], w: [[500, 6], [530, 5.5], [600, 5], [660, 5.5], [704, 7]] }, { nimi: 'Kattoreitti', a: 1060, b: 1302, kivi: 0, katto: 1, x: [[1062, 8], [1086, 20.5], [1274, 20.5], [1300, 8]], w: [[1062, 6], [1086, 4.6], [1276, 4.6], [1300, 6]], suht: 1 }],
    wid: [[0, 17], [40, 14], [84, 12], [124, 14], [160, 11.5], [200, 14], [246, 16.5], [292, 15], [334, 14.5], [370, 14.5], [470, 14.5], [500, 13], [530, 11.5], [690, 11.5], [712, 14.5], [744, 12.5], [860, 12.5], [900, 14], [1040, 12.5], [1070, 15], [1130, 13.5], [1200, 13.5], [1262, 14], [1330, 14.5], [1400, 14.5], [1440, 16], [1486, 15]],
    loppu: { tyyppi: 'tori', X: 26, d0: -40, L: 108, hissi: 58, portti: 50, mokki: [-13, 78, .1] },
    name: 'Takapiha', fi: 'Vuorikaupunki: höyryjuna, jäätynyt kanaali ja kattojen yli kellotorille', en: 'Mountain city: a steam train, a frozen canal and rooftops to the clock square', time: 'yo', len: 1440,
    sl: [[-400, -.5], [-70, -.3], [-26, 0], [0, .04], [14, .3], [44, .27], [62, .15], [84, .18], [104, .32], [128, .24], [150, .2], [168, .24], [184, .4], [204, .42], [226, .29], [256, .22], [286, .26], [320, .34], [350, .2], [376, .13], [470, .16], [498, .32], [540, .25], [600, .27], [690, .23], [714, .33], [770, .25], [860, .22], [910, .28], [1000, .25], [1050, .22], [1100, .29], [1240, .29], [1330, .25], [1390, .12], [1430, .04], [1580, .02], [1650, .3], [2100, .16], [2700, .02], [20000, 0]],
    look: { trees: 0, crown: 0, birch: 0, rocks: 0, lift: 0, hut: 0, city: 1, rock: ['#23262e', '#585e6a'] },
    land: vuorikaupunki, puut: .5,
    build({ kicker, rail, cannon, gapRail, long, stairs, ledge, quarter, cx, reili, ryoppy, tolppa, siirtymat, punos, vulkaani, selka, katto, kattorinne, profile, hx }) {
      const X = (o, d) => cx(d) + o, K = (o, d, ...a) => kicker(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a), C = (o, d, ...a) => cannon(X(o, d), d, ...a), G = (k, o, d, ...a) => gapRail(k, X(o, d), d, ...a), at = (f, o, d, ...a) => f(X(o, d), d, ...a);
      const F = (k, o, d, L, f, ...a) => rail(k, X(o, d), d, curve(L, u => { const [h, w] = f(u); return [h, w + (cx(d + L * u * (k === 'box' ? 2.6 : 2)) - cx(d)) / 1.25]; }), ...a);
      // 1 Vuoriasema: juna lähtee samaan aikaan, ja ensimmäinen hyppyri vie vaunun katolle
      T('tube', 6, 42, arc(9, .5, 1.1), 'Asemakaide', 3); K(-7.6, 78, 6, 25, 'Junaan!', 8, 'tyrkky'); F('box', 4, 88, 9, u => [.5 + .5 * Math.sin(Math.PI * u), 0], 'Lyhtyboksi', 2);
      // 2 Vanha katu: talot kiinni rinteessä, toinen tilaisuus junaan
      F('tube', 7, 126, 13, u => [.6 + .4 * Math.sin(Math.PI * 2 * u) ** 2, 0], 'Kujakaide', 1); K(-6, 144, 6, 25, 'Junaan! 2', 8, 'tyrkky'); F('tube', 4, 176, 11, u => [.55 + .2 * Math.sin(Math.PI * u), 0], 'Porttikaide', 0);
      // 3 Kivisilta rinteen yli: alta kaarista tai junan katolla yli
      K(3, 326, 9, 22, 'Tunnelihyppy', 9, 'nousu');
      // 3 Asemahalli: laiturit, raiteet ja lähtevä putki
      T('box', -7, 366, line(10, .5, .6), 'Laituri', 3); at(reili, 6, 372, 34, u => [.75 + .4 * Math.sin(Math.PI * 2 * u) ** 2], 'Raide 1', 0); at(selka, -1, 412, 40, 1.4, 2, 2, 'Pikajuna'); K(9, 432, 6, 19, 'Laiturihyppy', 8); at(reili, -9, 440, 30, u => [.7 + .6 * Math.sin(Math.PI * u)], 'Raide 2', 1);
      // 4 Jäätynyt kanaali: jäällä siltojen alta tai rantakatua pitkin
      at(reili, 3, 508, 24, u => [.55 + .5 * Math.sin(Math.PI * u)], 'Laivakaide', 1); at(reili, -5, 556, 26, u => [.65 + .5 * Math.sin(Math.PI * u)], 'Jäärailo', 0); K(3, 606, 6, 19, 'Sulkuportti', 8, 'tyrkky'); at(reili, 5, 642, 28, u => [.7 + .35 * Math.sin(Math.PI * 2 * u) ** 2], 'Köysikaide', 3);
      { const RX = d => hx(0, d), r = (o, d, L, f, n, c) => reili(RX(d) + o, d, L, u => { const [h] = f(u); return [h, RX(d + L * u) - cx(d + L * u) - (RX(d) - cx(d))]; }, n, c); r(1.5, 562, 24, u => [.7 + .3 * Math.sin(Math.PI * u)], 'Rantakaide', 1); r(-1.5, 612, 30, u => [.65 + .5 * Math.sin(Math.PI * 2 * u) ** 2], 'Kahvilan aita', 2); }
      // 5 Neonkatu: kapea katu, kyltit molemmin puolin
      K(-3, 738, 11, 23, 'Neonhyppy', 10, 'iso'); at(reili, 5, 702, 22, u => [.55 + .6 * u * u], 'Neonkaide', 1); stairs(X(0, 848), 848, 2.4, 7, 13, 'Teatterin portaat', [-5, 0, 5], [3, 1, 2], 20);
      at(reili, 6, 790, 34, u => [.7 + .4 * Math.sin(Math.PI * 4 * u) ** 2], 'Ratikkakisko', 0); at(reili, -5.5, 804, 26, u => [.55 + .3 * u], 'Aaltopenkki', 3); K(1, 936, 11, 24, 'Kioski', 10, 'hip'); at(punos, -6, 990, 24, 'Kaapelit'); at(reili, 6, 996, 30, u => [.7 + .5 * Math.sin(Math.PI * u)], 'Valotaulu', 3);
      // 6 Kattojen yli tai kadun isot hyppyrit
      { const P = profile, x0 = d => X(20.5, d), k = (d, L, ya, yb, w, side, n) => { (side ? kattorinne : katto)(x0(d + L), d, L, ya, yb, w, side, n, (x0(d + L) - x0(d)) / L); return d + L + 4.5; };
        let d = k(1064, 34, P(1064) + .1, P(1064) - 2.3, 6.4, 5, 'Kattorinne'); d -= .5; [22, 21, 24, 22, 23].forEach((L, i) => d = k(d, L, P(d) + 5.8, P(d + L) + 6.9, 9.4, 0, 'Katto ' + (i + 1))); k(d, 32, P(d) + 5, P(d + 32) + .1, 9.4, 5, 'Alas kaduille'); }
      K(-4, 1124, 17, 27, 'Kortteli XL', 13, 'iso'); at(reili, 5, 1166, 30, u => [.6 + .5 * Math.sin(Math.PI * u)], 'Pitkä kaide', 2); K(-3, 1216, 13, 25, 'Tuplakortteli', 11, 'kaksois'); at(reili, 9, 1204, 30, u => [.75 + .5 * Math.sin(Math.PI * 3 * u) ** 2], 'Ratakisko', 0);
      // 7 Kellotorille: viimeisestä hyppyristä alkaa ilotulitus
      K(0, 1330, 17, 27, 'Ilotulitushyppy', 14, 'iso'); at(reili, 7, 1282, 24, u => [.5 + .7 * Math.sin(Math.PI * u)], 'Torikaari', 1); at(punos, -7, 1264, 24, 'Lyhtypunos'); T('box', -9, 1384, line(9, .45, .55), 'Toripenkki', 3);
    } },

  // Kirsikkapuisto: harjun suuri portti, punaisten porttien tunneli, bambusola, temppeliportin jyrkänne, kirsikkalaakso ja joki, tulivuoren hyppyrit ja linna.
  { id: 'kirsikka', uusi: 1, tun: [], cut: [], big: [652, 1.7, 11, 84], portit: [160, 300], rotko: [368, 556], sanmon: 612, kaari: 950,
    haarat: [{ nimi: 'Kattopolku', a: 676, b: 926, kivi: 0, katto: 1, x: [[678, 5], [706, 14.6], [896, 14.6], [924, 6]], w: [[678, 5], [706, 4.2], [896, 3.8], [924, 5]], suht: 1 }],
    bends: [[30, 62, 19, 'mutka'], [94, 62, -24, 'mutka'], [160, 66, 26, 'mutka'], [230, 66, -22, 'mutka'], [300, 62, 18, 'mutka'], [366, 100, -40, 'gully'], [468, 98, 36, 'gully'], [676, 62, -17, 'mutka'], [742, 66, 22, 'mutka'], [858, 64, -22, 'mutka'], [928, 64, 24, 'mutka'], [996, 66, -24, 'mutka'], [1066, 66, 26, 'mutka'], [1150, 70, -26, 'mutka'], [1226, 70, 24, 'mutka'], [1304, 66, -20, 'mutka']],
    jaa: { koko: [930, 972], laikut: [0, 0] }, kukkalumi: [20, 190, 690, 960],
    kyla: { a: 700, b: 934, torni: [792, -1], katot: [700, 928] },
    temppelivuori: { a: 950, b: 1330, tornit: [[1062, -46, 13, 34, 5, 1], [1108, 58, 15, 46, 3, 1.05], [1150, -92, 19, 62, 5, 1.25], [1188, 108, 20, 74, 5, 1.2], [1230, -44, 10, 24, 0, 1], [1262, 50, 11, 30, 3, .8], [1330, -120, 24, 92, 5, 1.5], [1390, 150, 26, 100, 3, 1.6]], sillat: [[0, 2], [1, 3]], portaat: [[1, 1000, 1046], [-1, 1066, 1112]], kaaret: [[1204, 40, 31]],
      saaret: [[150, -95, 17, 46, 5, 1.1, 2], [265, 128, 19, 66, 0, 1, 2], [330, -130, 22, 84, 5, 1.3, 2], [600, 105, 17, 58, 3, 1.1, 2], [655, -112, 21, 78, 5, 1.3, 2], [770, 150, 24, 96, 5, 1.4, 2], [850, -135, 20, 72, 0, 1, 2], [960, 120, 18, 60, 3, 1.1, 1], [1010, -128, 23, 88, 5, 1.4, 2],
        [1480, -118, 17, 56, 3, 1.1, 2], [1640, -86, 14, 34, 3, 1, 1], [1700, -150, 24, 92, 5, 1.5, 2], [1660, -235, 20, 66, 0, 1, 2], [1830, -250, 30, 138, 5, 1.7, 2], [1860, -95, 17, 58, 0, 1, 1], [1630, 122, 14, 38, 0, 1, 2], [1690, 165, 22, 84, 5, 1.4, 2], [1650, 250, 19, 62, 3, 1.2, 1], [1800, 262, 29, 128, 5, 1.7, 2], [1850, 118, 16, 52, 3, 1.1, 2], [1960, 60, 15, 40, 0, 1, 1]] },
    metsa: [[-10, 345, 1], [330, 370, .5], [560, 700, .9], [700, 934, .45], [934, 1010, .8], [1000, 1330, .3], [1320, 1500, .75]], mannyt: [[300, 620, .3], [940, 1340, .75], [1340, 1450, .3]], terat: [[-40, 330, 1], [360, 680, .35], [680, 960, .8], [960, 1500, .5]],
    wid: [[0, 12], [30, 11], [90, 10.5], [136, 11], [166, 12], [300, 12.5], [338, 22], [372, 20], [548, 20], [584, 26], [640, 24], [676, 14], [700, 9.5], [770, 9], [792, 11.5], [820, 9.5], [930, 9.5], [960, 12], [1000, 12], [1060, 13], [1110, 14], [1260, 15], [1360, 16], [1420, 23], [1450, 21], [1500, 15]],
    loppu: { tyyppi: 'tori', talo: 'linnake', X: 32, d0: -40, L: 108, hissi: 58, portti: 50, mokki: [-22, 84, .12] },
    name: 'Kirsikkapuisto', fi: 'Porttien tunneli, bambusola ja linna tulivuoren juurella', en: 'A tunnel of gates, a bamboo gorge and a castle below the volcano', time: 'aamu', len: 1450,
    sl: [[-400, -.55], [-70, -.4], [-26, 0], [0, .04], [14, .27], [80, .24], [140, .2], [230, .24], [300, .22], [340, .32], [372, .26], [470, .31], [548, .22], [580, .11], [640, .1], [664, .26], [740, .27], [800, .18], [900, .18], [960, .28], [1010, .2], [1110, .26], [1200, .25], [1300, .28], [1370, .15], [1420, .05], [1450, .02], [1600, .02], [1660, .3], [2100, .18], [2700, .02], [20000, 0]],
    look: { trees: .4, crown: 0, birch: .4, rocks: .5, lift: 1, hut: 0, cross: [[336, 1], [1150, -1]], japan: 1, rock: ['#2b2a30', '#6a6a74'] },
    land: tulivuori,
    build({ kicker, rail, cannon, gapRail, long, quarter, cx, pillow, reili, ryoppy, tolppa, siirtymat, punos, vulkaani, selka, silta, stairs, katto, kattorinne, profile, hx }) {
      const X = (o, d) => cx(d) + o, K = (o, d, ...a) => kicker(X(o, d), d, ...a), T = (k, o, d, ...a) => rail(k, X(o, d), d, ...a), C = (o, d, ...a) => cannon(X(o, d), d, ...a), G = (k, o, d, ...a) => gapRail(k, X(o, d), d, ...a), at = (f, o, d, ...a) => f(X(o, d), d, ...a);
      // 1 Harju
      T('tube', 5.5, 44, arc(10, .4, 1.1), 'Kaarisilta', 3); K(-4, 84, 8, 20, 'Terälehti', 8, 'tyrkky'); at(reili, 5, 92, 30, u => [.65 + .4 * Math.sin(Math.PI * 2 * u) ** 2], 'Harjun kaide', 2);
      // 2 Porttien tunneli: pitkät reilit porttien alla
      at(reili, -4.5, 172, 52, u => [.7 + .35 * Math.sin(Math.PI * 3 * u) ** 2], 'Tuhat porttia', 3); at(reili, 5, 196, 40, u => [.7 + .3 * u], 'Kettureili', 0, { half: .17 }); at(selka, -3, 246, 40, 1.2, 1.2, 1, 'Kettupolku'); at(reili, 5, 258, 30, u => [.65 + .7 * Math.sin(Math.PI * u)], 'Porttikaari', 1);
      // 3 Bambusola
      K(-3, 350, 13, 24, 'Solahyppy', 11, 'pudotus'); C(14, 350, 17, 4.6, 2.4, 'Bambutykki', 2, [3, 14, 32]);
      at(ryoppy, -8, 414, 2.6, 30, 'Bamburyöppy', 0, 0); at(reili, 8, 408, 36, u => [.7 + .45 * Math.sin(Math.PI * 4 * u) ** 2], 'Bambukaide', 3); at(selka, 0, 456, 46, 1.6, 2, 1, 'Lohikäärmeen selkä');
      at(punos, 10, 470, 24, 'Köysipunos'); at(reili, -10, 484, 30, u => [.7 + 1 * Math.sin(Math.PI * u)], 'Riippusilta', 1); K(3, 524, 9, 21, 'Solan suu', 10, 'iso');
      // 4 Temppelin piha ja jyrkänne
      T('box', -15, 586, line(9, .45, .55), 'Kivikäytävä', 1); T('tube', 15, 584, arc(9, .5, 1.2), 'Suitsuke', 2);
 C(18, 632, 18, 5, 2.6, 'Gongi', 1, [3.4, 15, 34]);
      // 5 Lyhtykylä: kuja tai kattojen yli
      { const P = profile, x0 = d => X(14.6, d), k = (d, L, ya, yb, w, side, n) => { (side ? kattorinne : katto)(x0(d + L), d, L, ya, yb, w, side, n, (x0(d + L) - x0(d)) / L); return d + L + 3.2; };
        let d = k(708, 33, P(708) + .1, P(741) + 6.6, 6, 4, 'Kattorinne'); d -= .5; [21, 23, 20, 24, 21].forEach((L, i) => d = k(d, L, P(d) + 5.4, P(d + L) + 6.4, 7.6, 0, 'Katto ' + (i + 1))); k(d, 30, P(d) + 4.6, P(d + 30) + .1, 7.6, 4, 'Alas kujalle'); }
      K(2.5, 752, 9, 20, 'Lyhtyhyppy', 8, 'nousu'); at(reili, -5, 712, 34, u => [.6 + .5 * Math.sin(Math.PI * u)], 'Oksareili', 4);
      K(-2.5, 814, 10, 21, 'Juhlahyppy', 8, 'tyrkky'); at(reili, 5, 786, 40, u => [.7 + .5 * Math.sin(Math.PI * 3 * u) ** 2], 'Lyhtyreili', 3); at(reili, -5, 850, 30, u => [.7 + .8 * Math.sin(Math.PI * u)], 'Kirsikkakaari', 4);
      stairs(X(0, 888), 888, 2.6, 6, 12, 'Pyhäkön portaat', [-5, 0, 5], [1, 3, 1], 22);
      // 6 Tulivuoren hyppyrit
      T('tube', -6, 984, arc(12, .5, 1.3), 'Käärme', 2); K(4, 1012, 11, 22, 'Sumuhyppy', 9, 'nousu'); at(reili, -6, 1044, 34, u => [.7 + .5 * Math.sin(Math.PI * u)], 'Temppelikaide', 1);
      K(-3, 1126, 16, 26, 'Pagodihyppy', 11, 'iso'); at(reili, 7.5, 1078, 30, u => [.65 + .45 * Math.sin(Math.PI * 2 * u) ** 2], 'Pitkä bambu', 2);
      K(-6, 1234, 16, 26, 'Kaksi kurkea', 12, 'kaksois'); at(reili, 10.5, 1212, 34, u => [.75 + .5 * Math.sin(Math.PI * 3 * u) ** 2], 'Aaltokaide', 0); at(vulkaani, 10, 1284, 7.5, 2.4, 'Pikkukraateri');
      // 7 Linnan alla
      K(-1, 1340, 19, 28, 'Kirsikankukka', 15, 'iso'); T('tube', 11.5, 1322, arc(11, .5, 1.2), 'Linnan kaari', 1); at(punos, -12, 1296, 24, 'Kimonovyö'); T('box', -13, 1388, line(9, .45, .55), 'Tatami', 1);
    } },

  { id: 'vuono', tun: [], cut: [[539, 630]], bends: [[99, 86, 30, 'drop', .1, 15, 6], [320, 90, -36, 'split', .45, 13, 7.5], [538, 92, 36, 'drop', .1, 18, 9], [843, 88, -30, 'split', .5, 14, 7]], name: 'Majakkaranta', fi: 'Meren yllä: majakka, kalliot ja jättihyppyrit', en: 'Above the sea: lighthouse, cliffs, giant jumps', time: 'ilta', len: 1480,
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
for (const m of MAPS) { if (m.uusi) { m.D = d => d; let c = 0; m.zones = m.bends.map(([d0, L, X, type, o, w, H]) => { const z = { d0, L, X, type, c0: c, o, w, H }; c += X; return z; }); m.side = c; continue; } if (m.plain) { m.D = d => d; let c = 0; m.zones = (m.wind || []).map(([d0, L, X]) => { const z = { d0, L, X, type: 'mutka', c0: c }; c += X; return z; }); m.side = c; continue; } for (const z of m.bends) { z[1] = Math.round(z[1] * KL); z[2] = Math.round(z[2] * 1.2); }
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
