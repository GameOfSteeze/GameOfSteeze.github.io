// Satumainen valo (Laurin valinta 29.12.2026): kulta aurinkopuolella, sininen ja violetti varjossa. Nämä korvaavat ulkomappien perusarvot (sky.js TIMES).
// A ja B = hajavalon sävy auringon ja varjon puolella, aur = revontulten voima
// Uudistetut mapit (Loojis Park ja Jääränni): halo ja myrsky saavat oman valonsa. Muut mapit pysyvät ennallaan, kunnes ne tehdään uusiksi.
// Halo: matala aurinko laakson aukossa, jääkiteitä ilmassa, valokehä vuorten edessä. Myrsky: pilvien raosta murtautuva lämmin valo.
export const UUSI = {
  kartat: ['kaira', 'neulat'],
  paiva: { el: 8.6, az: 17, sun: '#ffeed2', si: 13, exp: .5, amb: .8, top: '#123cc0', mid: '#3f94f0', hor: '#dce9ff', glow: '#ffeed0', cloud: '#fff4ea', cloudD: '#a9b6f4', fog: '#a9cdf8', fogS: '#fff0da', cov: .6, size: 2.2, glit: 3.4, halo: 2.4, flare: .3, gr: [1.34, '#04104a', '#fcfbff'] },
  sumu: { el: 10, az: 17, sun: '#ffbe80', si: 5.2, exp: .74, amb: .78, top: '#141f4c', mid: '#2c3f7c', hor: '#c98a72', glow: '#ffa864', cloud: '#8f9fd6', cloudD: '#1d2856', fog: '#4c64a4', fogS: '#e6a27c', fd: .0024, mist: [-300, 160, .0012], night: .3, cov: .3, shade: '#5676c4', flare: .25, glit: 1.6, gr: [1.24, '#040a2c', '#fff6ea'], A: [.85, .95, 1.25], B: [.5, .7, 1.5] },
};
export const SATU = {
  aamu: { el: 12, az: -32, sun: '#ffa468', si: 15, exp: .54, amb: .75, top: '#2a62cc', mid: '#86a8ee', hor: '#ffc8b4', glow: '#ffa866', cloud: '#ffd2da', cloudD: '#8488d6', fog: '#9ab8f4', fogS: '#ffc79c', cov: .5, size: 2.4, gr: [1.24, '#05082c', '#fff6ea'], A: [.75, .88, 1.3], B: [.34, .62, 1.65], bn: '#ffe0cc', bk: .85, ed: .5 },
  sumu: { sun: '#b8c8ff', si: 1.1, top: '#26346e', mid: '#465ea6', hor: '#7a8ed0', glow: '#aebcf0', cloud: '#8c9ad8', cloudD: '#2c3872', fog: '#566eb2', fogS: '#8494da', gr: [1.2, '#040826', '#f6f8ff'], A: [.95, 1, 1.2], B: [.7, .85, 1.4] },
  ilta: { el: 8, az: 30, sun: '#ff8a3c', si: 17, exp: .56, amb: .8, top: '#2a34b4', mid: '#b06cc8', hor: '#ffa668', glow: '#ff8c3c', cloud: '#ff9a7c', cloudD: '#6a4ab8', fog: '#8f9cec', fogS: '#ffb070', cov: .46, size: 3.4, gr: [1.24, '#060830', '#fff4e6'], A: [.72, .82, 1.35], B: [.32, .55, 1.7], bn: '#ffd8c4', bk: .75, ed: .5 },
  yo: { el: 25, az: 33, sun: '#b4c4ff', si: 3, amb: .21, top: '#030216', mid: '#0a0e40', hor: '#17456e', glow: '#b4c4ff', cloud: '#383a80', cloudD: '#0e0c36', fog: '#1e2f7a', fogS: '#3470a8', exp: .98, glit: 2.4, gr: [1.34, '#080528', '#ffffff'], A: [.75, .9, 1.45], B: [.42, .6, 1.8], aur: 3.2 },
  paiva: { exp: .56, el: 18, az: 30, sun: '#ffe4bc', si: 12.5, amb: .72, top: '#1b3cb8', mid: '#3fa0ee', hor: '#dfeafb', fog: '#a4cdf6', cloud: '#fff0ee', cloudD: '#a4a8f0', gr: [1.3, '#030a34', '#fffcf6'], A: [.8, .95, 1.3], B: [.42, .72, 1.55], bn: '#fff0dc', bk: .95 },
};
