// Keilailun fysiikka: pallo ja kymmenen keilaa oikeilla mitoilla ja massoilla. s = matka rikkoviivalta, x = sivuun.
export const LW = 1.066, PIN0 = 11.4, PINR = .0605, PINH = .381, BALL = .108, GUT = LW / 2 + .02;
const MP = 1.55, MB = 6.6, ROW = .264, HX = .1524;
export const DECK = []; for (let r = 0; r < 4; r++) for (let i = 0; i <= r; i++) DECK.push([(i * 2 - r) * HX, PIN0 + r * ROW]);
export class Lane {
  constructor() { this.pins = DECK.map(([x, s]) => ({ x, s, hx: x, hs: s })); this.ball = { x: 0, s: 0, y: 0, vx: 0, vs: 0, spin: 0, roll: 0, on: false }; this.rack(); }
  rack() { for (const p of this.pins) Object.assign(p, { x: p.hx, s: p.hs, y: 0, vx: 0, vs: 0, a: 0, w: 0, dx: 0, ds: 1, yaw: 0, hit: false, gone: false }); }
  // kaatuneet pois, pystyssä olevat jäävät siihen, missä seisovat
  sweep() { for (const p of this.pins) if (p.hit) p.gone = true; }
  get up() { return this.pins.reduce((n, p) => n + (p.hit || p.gone ? 0 : 1), 0); }
  throw(x, ang, v) { Object.assign(this.ball, { x, s: 0, y: 0, vx: Math.sin(ang) * v, vs: Math.cos(ang) * v, spin: 0, on: true, gut: 0, out: false }); this.hits = 0; this.t = 0; }
  tip(p, v) { if (!p.hit) { p.hit = true; const l = Math.hypot(p.vx, p.vs) || 1; p.dx = p.vx / l; p.ds = p.vs / l; } p.w = Math.max(p.w, Math.min(13, 2.2 + v * 3.4)); this.hits = Math.max(this.hits, v); }
  // kaatuvan keilan varsi lattian tasossa: tyvestä kärkeen
  near(p, x, s) { const L = PINH * Math.sin(p.a), u = L < .02 ? 0 : Math.max(0, Math.min(1, ((x - p.x) * p.dx + (s - p.s) * p.ds) / L)); return [p.x + p.dx * L * u, p.s + p.ds * L * u, u]; }
  step(dt, curve = 0) {
    const n = Math.max(1, Math.ceil(dt * 500)), h = dt / n; this.hits = 0; this.t += dt; for (let i = 0; i < n; i++) this.sub(h, curve);
  }
  sub(h, curve) {
    const b = this.ball, P = this.pins; if (b.on) {
      b.spin += (curve - b.spin) * Math.min(1, h * 6); if (!b.gut) b.vx += b.spin * 1.15 * h; b.x += b.vx * h; b.s += b.vs * h; b.roll += b.vs * h / BALL; b.vs -= .12 * h;
      if (!b.gut && Math.abs(b.x) > LW / 2 && b.s < PIN0 + 1) { b.gut = Math.sign(b.x); b.vx = 0; } if (b.gut) { b.x += (b.gut * (LW / 2 + .125) - b.x) * Math.min(1, h * 16); b.y += (-.075 - b.y) * Math.min(1, h * 16); }
      if (b.s > PIN0 + 1.25) { b.y -= 2.4 * h; if (b.s > PIN0 + 1.9) { b.on = false; b.out = true; } }
      if (!b.gut) for (const p of P) { if (p.gone || p.y < -.05) continue; const [qx, qs, u] = p.hit ? this.near(p, b.x, b.s) : [p.x, p.s, 0], ex = qx - b.x, es = qs - b.s, d = Math.hypot(ex, es), R = BALL + PINR * (p.hit ? .8 : .93); if (d >= R || d < 1e-6) continue; const nx = ex / d, ns = es / d, rv = (b.vx - p.vx) * nx + (b.vs - p.vs) * ns, o = R - d; p.x += nx * o; p.s += ns * o; if (rv <= 0) continue; const j = 1.68 * rv / (1 / MB + 1 / MP) * (1 - .45 * u); b.vx -= j / MB * nx; b.vs -= j / MB * ns; p.vx += j / MP * nx; p.vs += j / MP * ns; this.tip(p, rv); }
    }
    for (let i = 0; i < 10; i++) { const p = P[i]; if (p.gone || !p.hit) continue;
      if (p.a < Math.PI / 2) { p.w += (14 * Math.sin(p.a) + 1) * h; p.a += p.w * h; if (p.a >= Math.PI / 2) { p.a = Math.PI / 2; p.w *= -.22; if (p.w > -1.2) p.w = 0; } } else if (p.w < 0) { p.a += p.w * h; p.w += 18 * h; }
      p.x += p.vx * h; p.s += p.vs * h; const v = Math.hypot(p.vx, p.vs), k = Math.max(0, 1 - (p.a > 1.4 ? 2.6 : 1.1) * h / Math.max(v, .05)); p.vx *= k; p.vs *= k;
      { const W = LW / 2 + .26; if (Math.abs(p.x) > W) { p.x = Math.sign(p.x) * W; p.vx *= -.55; p.dx *= -1; } if (p.s > PIN0 + 1.3) { p.y -= 2.6 * h; } else if (Math.abs(p.x) > LW / 2 + .05) p.y = Math.max(-.07, p.y - 1.4 * h); if (p.s > PIN0 + 1.95) { p.s = PIN0 + 1.95; p.vs *= -.2; } }
      if (p.y < -.09) continue;
      for (let j = 0; j < 10; j++) { const q = P[j]; if (j === i || q.gone || q.y < -.05 || (q.hit && q.a > .9)) continue; const [cx, cs, u] = this.near(p, q.x, q.s), ex = q.x - cx, es = q.s - cs, d = Math.hypot(ex, es), R = PINR * 1.9; if (d >= R || d < 1e-6) continue; const nx = ex / d, ns = es / d, tip = u * PINH * Math.cos(p.a) * p.w, rv = (p.vx + p.dx * tip - q.vx) * nx + (p.vs + p.ds * tip - q.vs) * ns, o = (R - d) * .5; q.x += nx * o * (q.hit ? 1 : .4); q.s += ns * o * (q.hit ? 1 : .4); p.x -= nx * o; p.s -= ns * o; if (rv <= .05) continue; const J = .76 * rv; p.vx -= J * nx * .8; p.vs -= J * ns * .8; q.vx += J * nx; q.vs += J * ns; if (rv > .22 || q.hit) this.tip(q, rv); }
    }
  }
  get still() { return !this.ball.on && this.pins.every(p => p.gone || !p.hit || p.y < -.09 || (p.a >= 1.55 && Math.hypot(p.vx, p.vs) < .06)); }
}
// Oikea pistelasku: kaato = kaksi seuraavaa heittoa, paikko = seuraava heitto lisää
export const score = F => { const r = F.flat(); let i = 0; return F.map(f => { const a = i; i += f.length; const s = f.reduce((x, y) => x + y, 0); return s + (f[0] === 10 ? (r[a + 1] || 0) + (r[a + 2] || 0) : s === 10 ? r[a + 2] || 0 : 0); }); };
