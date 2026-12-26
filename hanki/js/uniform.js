// Virkapuvun ja kaluston tekstit
import { canvasTex } from './shared.js';
export const uniform = (() => { const L = {}; return kind => L[kind] ||= canvasTex(1024, 236, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 210px "Archivo Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = kind === 'cop' ? 'SKI PATROL' : 'ARMEIJA', k = 980 / c.measureText(s).width; c.scale(k, 1); c.fillText(s, w / 2 / k, h / 2 + 10); }); })();
