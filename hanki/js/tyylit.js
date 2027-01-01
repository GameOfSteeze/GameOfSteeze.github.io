// Satumainen valo (Laurin valinta 29.12.2026): kulta aurinkopuolella, sininen ja violetti varjossa. Nämä korvaavat ulkomappien perusarvot (sky.js TIMES).
// A ja B = hajavalon sävy auringon ja varjon puolella, aur = revontulten voima
// Uudistetut mapit (Loojis Park ja Jääränni): halo ja myrsky saavat oman valonsa. Muut mapit pysyvät ennallaan, kunnes ne tehdään uusiksi.
// Halo: matala aurinko laakson aukossa, jääkiteitä ilmassa, valokehä vuorten edessä. Myrsky: pilvien raosta murtautuva lämmin valo.
export const UUSI = {
  kartat: ['kaira', 'neulat', 'betoni', 'kirsikka'],
  // Kirsikkapuisto: aurinko nousee tulivuoren olkapään takaa suoraan laskijan silmille, joka valossa
  kohta: { kirsikka: {
    aamu: { el: 10.5, az: 15, sun: '#ffb884', si: 13, exp: .5, amb: .95, top: '#2f5fd0', mid: '#9c9cf0', hor: '#ffc6c0', glow: '#ffb27c', cloud: '#ffd6de', cloudD: '#9488dc', fog: '#b0aef0', fogS: '#ffc4ae', cov: .5, size: 2.4, glit: 2.4, flare: .2, gr: [1.28, '#0a0630', '#fff8f0'], A: [.86, .84, 1.2], B: [.42, .6, 1.55] },
    paiva: { az: 15, el: 12 }, ilta: { az: 15, el: 9 }, sumu: { az: 15, el: 11 } } },
  paiva: { el: 9.5, az: 17, sun: '#fff0d6', si: 11, exp: .45, amb: .8, top: '#0c2ea8', mid: '#2478e4', hor: '#c4defc', glow: '#ffeed0', cloud: '#fff8f0', cloudD: '#9db2f4', fog: '#7fb0f2', fogS: '#e6e2ea', cov: .56, size: 2.1, glit: 3.4, halo: 2.4, flare: .16, gr: [1.44, '#020830', '#fffefb'], A: [.7, .9, 1.38], B: [.32, .62, 1.7] },
  // myrsky: sininen perusvalo; `repe` = arvot sillä hetkellä, kun pilvi repeää ja aurinko pääsee läpi (sky.js repeama)
  sumu: { el: 10, az: 17, sun: '#a9bcff', si: 1.5, exp: .84, amb: .8, top: '#101a48', mid: '#2a3f86', hor: '#5a72ba', glow: '#7e92d6', cloud: '#7688cc', cloudD: '#18234f', fog: '#40589e', fogS: '#6d84cc', fd: .0036, mist: [-300, 160, .0013], night: .3, cov: .34, shade: '#4f70c4', flare: .2, glit: 1.6, gr: [1.28, '#030926', '#f8f8ff'], A: [.82, .95, 1.28], B: [.5, .7, 1.5], repe: { sun: '#ffb870', si: 6, hor: '#c98a72', glow: '#ffa864', fogS: '#e6a27c' } },
  ilta: { sun: '#ffa35c', si: 10.5, amb: 1.15, mid: '#8e66d2', hor: '#ff9e6c', cloudD: '#5644b4', fog: '#8290ee', gr: [1.36, '#050730', '#fff6ea'], A: [.6, .76, 1.46], B: [.24, .48, 1.9] },
};
export const SATU = {
  aamu: { el: 12, az: -32, sun: '#ffa468', si: 15, exp: .54, amb: .75, top: '#2a62cc', mid: '#86a8ee', hor: '#ffc8b4', glow: '#ffa866', cloud: '#ffd2da', cloudD: '#8488d6', fog: '#9ab8f4', fogS: '#ffc79c', cov: .5, size: 2.4, gr: [1.24, '#05082c', '#fff6ea'], A: [.75, .88, 1.3], B: [.34, .62, 1.65], bn: '#ffe0cc', bk: .85, ed: .5 },
  sumu: { sun: '#b8c8ff', si: 1.1, top: '#26346e', mid: '#465ea6', hor: '#7a8ed0', glow: '#aebcf0', cloud: '#8c9ad8', cloudD: '#2c3872', fog: '#566eb2', fogS: '#8494da', gr: [1.2, '#040826', '#f6f8ff'], A: [.95, 1, 1.2], B: [.7, .85, 1.4] },
  ilta: { el: 8, az: 30, sun: '#ff8a3c', si: 17, exp: .56, amb: .8, top: '#2a34b4', mid: '#b06cc8', hor: '#ffa668', glow: '#ff8c3c', cloud: '#ff9a7c', cloudD: '#6a4ab8', fog: '#8f9cec', fogS: '#ffb070', cov: .46, size: 3.4, gr: [1.24, '#060830', '#fff4e6'], A: [.72, .82, 1.35], B: [.32, .55, 1.7], bn: '#ffd8c4', bk: .75, ed: .5 },
  yo: { el: 25, az: 33, sun: '#b4c4ff', si: 3, amb: .21, top: '#030216', mid: '#0a0e40', hor: '#17456e', glow: '#b4c4ff', cloud: '#383a80', cloudD: '#0e0c36', fog: '#1e2f7a', fogS: '#3470a8', exp: .98, glit: 2.4, gr: [1.34, '#080528', '#ffffff'], A: [.75, .9, 1.45], B: [.42, .6, 1.8], aur: 3.2 },
  paiva: { exp: .56, el: 18, az: 30, sun: '#ffe4bc', si: 12.5, amb: .72, top: '#1b3cb8', mid: '#3fa0ee', hor: '#dfeafb', fog: '#a4cdf6', cloud: '#fff0ee', cloudD: '#a4a8f0', gr: [1.3, '#030a34', '#fffcf6'], A: [.8, .95, 1.3], B: [.42, .72, 1.55], bn: '#fff0dc', bk: .95 },
};
