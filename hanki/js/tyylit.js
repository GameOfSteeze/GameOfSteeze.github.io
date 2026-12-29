// Satumainen valo (Laurin valinta 29.12.2026): kulta aurinkopuolella, sininen ja violetti varjossa. Nämä korvaavat ulkomappien perusarvot (sky.js TIMES).
// A ja B = hajavalon sävy auringon ja varjon puolella, aur = revontulten voima
export const SATU = {
  aamu: { el: 10, az: 15, sun: '#ffb298', si: 9, exp: .7, amb: .75, top: '#2a62cc', mid: '#86a8ee', hor: '#ffc0c4', glow: '#ffae90', cloud: '#ffd2da', cloudD: '#8488d6', fog: '#aebcf4', fogS: '#ffc6c0', cov: .5, size: 3.4, gr: [1.2, '#06082c', '#fff6f2'], A: [1, .9, 1.12], B: [.42, .68, 1.65], bn: '#dce2fa', bk: .56, ed: .5 },
  sumu: { sun: '#b8c8ff', si: 1.1, top: '#26346e', mid: '#465ea6', hor: '#7a8ed0', glow: '#aebcf0', cloud: '#8c9ad8', cloudD: '#2c3872', fog: '#566eb2', fogS: '#8494da', gr: [1.2, '#040826', '#f6f8ff'], A: [.95, 1, 1.2], B: [.7, .85, 1.4] },
  ilta: { el: 10, az: 13, sun: '#ffa24e', si: 8.5, exp: .74, amb: .8, top: '#2a34b4', mid: '#b06cc8', hor: '#ffb070', glow: '#ff9a40', cloud: '#ff9a7c', cloudD: '#6a4ab8', fog: '#8a8ae6', fogS: '#ffb478', cov: .46, size: 4.6, gr: [1.2, '#060a30', '#fff8ea'], A: [1, .88, 1.08], B: [.34, .6, 1.75], bn: '#d8dcfa', bk: .56, ed: .5 },
  yo: { el: 34, az: 78, sun: '#8fa4ff', si: 2.2, amb: .2, top: '#0b0838', mid: '#242a80', hor: '#2c7aa0', glow: '#a4b4ff', cloud: '#4a4c9c', cloudD: '#1a1650', fog: '#2c3f90', fogS: '#3c78b0', exp: 1.15, gr: [1.32, '#0a0630', '#ffffff'], A: [.9, .95, 1.4], B: [.6, .66, 1.8], aur: 3.6 },
  paiva: { exp: .66, el: 15, az: 20, sun: '#ffcfa6', si: 6, top: '#1b3cb8', mid: '#3fa0ee', hor: '#ffd9d4', fog: '#a9c4f8', cloud: '#fff0ee', cloudD: '#a4a8f0', gr: [1.28, '#080626', '#fff6f0'], A: [.95, .92, 1.25], B: [.55, .72, 1.7] },
};
