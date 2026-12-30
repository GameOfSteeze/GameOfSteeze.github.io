// Satumainen valo (Laurin valinta 29.12.2026): kulta aurinkopuolella, sininen ja violetti varjossa. Nämä korvaavat ulkomappien perusarvot (sky.js TIMES).
// A ja B = hajavalon sävy auringon ja varjon puolella, aur = revontulten voima
export const SATU = {
  aamu: { el: 12, az: -32, sun: '#ffa468', si: 15, exp: .54, amb: .75, top: '#2a62cc', mid: '#86a8ee', hor: '#ffc8b4', glow: '#ffa866', cloud: '#ffd2da', cloudD: '#8488d6', fog: '#9ab8f4', fogS: '#ffc79c', cov: .5, size: 2.4, gr: [1.24, '#05082c', '#fff6ea'], A: [.75, .88, 1.3], B: [.34, .62, 1.65], bn: '#ffe0cc', bk: .85, ed: .5 },
  sumu: { sun: '#b8c8ff', si: 1.1, top: '#26346e', mid: '#465ea6', hor: '#7a8ed0', glow: '#aebcf0', cloud: '#8c9ad8', cloudD: '#2c3872', fog: '#566eb2', fogS: '#8494da', gr: [1.2, '#040826', '#f6f8ff'], A: [.95, 1, 1.2], B: [.7, .85, 1.4] },
  ilta: { el: 8, az: 30, sun: '#ff8a3c', si: 17, exp: .56, amb: .8, top: '#2a34b4', mid: '#b06cc8', hor: '#ffa668', glow: '#ff8c3c', cloud: '#ff9a7c', cloudD: '#6a4ab8', fog: '#8f9cec', fogS: '#ffb070', cov: .46, size: 3.4, gr: [1.24, '#060830', '#fff4e6'], A: [.72, .82, 1.35], B: [.32, .55, 1.7], bn: '#ffd8c4', bk: .75, ed: .5 },
  yo: { el: 27, az: 48, sun: '#93a8ff', si: 3.4, amb: .3, top: '#0b0838', mid: '#242a80', hor: '#2c7aa0', glow: '#a4b4ff', cloud: '#4a4c9c', cloudD: '#1a1650', fog: '#2c3f90', fogS: '#3c78b0', exp: .98, gr: [1.32, '#0a0630', '#ffffff'], A: [.75, .9, 1.45], B: [.45, .62, 1.8], aur: 3.6 },
  paiva: { exp: .55, el: 18, az: 30, sun: '#ffe6c2', si: 11, top: '#1b3cb8', mid: '#3fa0ee', hor: '#dfeafb', fog: '#a4cdf6', cloud: '#fff0ee', cloudD: '#a4a8f0', gr: [1.22, '#04082a', '#fffaf2'], A: [.8, .95, 1.3], B: [.42, .72, 1.55], bn: '#fff0dc', bk: .95 },
};
