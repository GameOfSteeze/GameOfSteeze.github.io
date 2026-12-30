// Moninpeli: selaimet yhdistyvät suoraan toisiinsa (WebRTC), omaa palvelinta ei ole.
// Jokainen lähettää valmiin asennon noin 15 kertaa sekunnissa ja muut piirtävät sen pienellä viiveellä pehmeänä liikkeenä.
import { FR } from './anim.js';
import { MAPS } from './maps.js';
import { clamp } from './util.js';

export const SIZE = 24 + (FR - 3) * 2, SEATS = 8, HOME = 'https://gameofsteeze.github.io/hanki/';
const APP = 'gameofsteeze-hanki-1', HEAD = 24, DELAY = 130, KEEP = 24, SHIFT = 'ABCDEFGHJKLMNPRSTUVXYZ23456789';
// paikat keskivartalosta mitattuna, kierrot kvaternioina, suksen taipuma lopussa
const QS = [3, 10, 17, 54, 61, 68, 75], isQ = new Uint8Array(FR); for (const s of QS) isQ.fill(1, s, s + 4); const FLEX = FR - 4, isD = new Uint8Array(FR).fill(1, 33, 39);   // 33-38 ovat käsien suuntia, eivät paikkoja
const scale = i => isQ[i] || isD[i] ? 32767 : i >= FLEX ? 8000 : 1800;

export const cleanName = s => String(s ?? '').normalize('NFC').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().slice(0, 14);
export const cleanCode = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const newCode = () => { const a = crypto.getRandomValues(new Uint32Array(5)); return [...a].map(v => SHIFT[v % SHIFT.length]).join(''); };
const text = (s, n) => String(s ?? '').replace(/[\p{C}<>]/gu, '').slice(0, n), num = (v, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : a;

export function pack(f, t, flags, fx, s = 0) {
  const b = new ArrayBuffer(SIZE), v = new DataView(b); v.setFloat64(0, t); for (let i = 0; i < 3; i++) v.setFloat32(8 + i * 4, f[i]); v.setUint8(20, flags & 255); v.setUint8(21, Math.round(clamp(fx, 0, 1) * 63) << 2 | flags >> 8 & 3); v.setUint16(22, clamp(Math.round(s * 20), 0, 65535));
  for (let i = 3; i < FR; i++) { const x = isQ[i] || isD[i] || i >= FLEX ? f[i] : f[i] - f[POS[i]]; v.setInt16(HEAD + (i - 3) * 2, clamp(Math.round(x * scale(i)), -32767, 32767)); } return b;
}
export function unpack(b) {
  const u = b instanceof ArrayBuffer ? new DataView(b) : ArrayBuffer.isView(b) ? new DataView(b.buffer, b.byteOffset, b.byteLength) : null; if (!u || u.byteLength !== SIZE) return null;
  const f = new Float32Array(FR), t = u.getFloat64(0); for (let i = 0; i < 3; i++) f[i] = u.getFloat32(8 + i * 4); if (!isFinite(t + f[0] + f[1] + f[2]) || Math.abs(f[0]) > 2000 || Math.abs(f[1]) > 3000 || Math.abs(f[2]) > 4000) return null;
  for (let i = 3; i < FR; i++) { const x = u.getInt16(HEAD + (i - 3) * 2) / scale(i); f[i] = isQ[i] || isD[i] || i >= FLEX ? x : x + f[POS[i]]; }
  for (const s of QS) { const l = Math.hypot(f[s], f[s + 1], f[s + 2], f[s + 3]); if (l < .5) { f[s] = f[s + 1] = f[s + 2] = 0; f[s + 3] = 1; } } return { t, f, flags: u.getUint8(20) | (u.getUint8(21) & 3) << 8, fx: (u.getUint8(21) >> 2) / 63, s: u.getUint16(22) / 20 };
}
// mihin akseliin (x, y, z) kukin paikkaluku kuuluu
const POS = new Uint8Array(FR); { let a = 0; for (let i = 0; i < FLEX; i++) if (!isQ[i]) { POS[i] = a; a = (a + 1) % 3; } }
// siirtää koko asennon toiseen kohtaan
export function shift(f, ...o) { for (let i = 0; i < FLEX; i++) if (!isQ[i] && !isD[i]) f[i] += o[POS[i]]; }

// kiertää asennon koneen mukana: ensin kierto, sitten siirto
export function turn(f, q, p) {
  const { x, y, z, w } = q; for (let i = 0; i < FLEX;) {
    const a = f[i], b = f[i + 1], c = f[i + 2]; if (isQ[i]) { const d = f[i + 3]; f[i] = w * a + x * d + y * c - z * b; f[i + 1] = w * b - x * c + y * d + z * a; f[i + 2] = w * c + x * b - y * a + z * d; f[i + 3] = w * d - x * a - y * b - z * c; i += 4; continue; }
    const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a), dir = isD[i]; f[i] = a + w * tx + y * tz - z * ty + (dir ? 0 : p.x); f[i + 1] = b + w * ty + z * tx - x * tz + (dir ? 0 : p.y); f[i + 2] = c + w * tz + x * ty - y * tx + (dir ? 0 : p.z); i += 3;
  } return f;
}

export class Peer {
  constructor(id) { this.id = id; this.name = ''; this.map = ''; this.look = null; this.best = 0; this.trick = ''; this.trickT = -1e9; this.buf = []; this.off = null; this.seen = 0; this.out = new Float32Array(FR); this.flags = 0; this.fx = 0; this.on = false; this.vx = 0; this.vz = 0; this.s = this.code = 0; this.uid = ''; this.k = null; this.ride = 0; }
  push(p, now) { const o = now - p.t; this.off = this.off == null || Math.abs(o - this.off) > 1500 ? o : o < this.off ? o : this.off + Math.min(o - this.off, 2) * .05; const l = this.buf[this.buf.length - 1]; if (l && p.t <= l.t) { if (l.t - p.t < 1000) return; this.buf.length = 0; } this.buf.push(p); if (this.buf.length > KEEP) this.buf.shift(); this.seen = now; }
  // asento hetkellä now: kahden vastaanotetun asennon väliltä
  sample(now) {
    const B = this.buf; this.on = B.length > 0 && now - this.seen < 12000; if (!this.on) return null; const t = now - this.off - DELAY; let i = B.length - 1; while (i > 0 && B[i].t > t) i--; const a = B[i], b = B[i + 1] || a, o = this.out; this.flags = a.flags; this.code = a.flags & 10 ? 0 : a.s; this.fx = now - this.seen < 400 ? a.fx : 0;
    const dt = b.t - a.t, k = dt > 0 ? clamp((t - a.t) / dt, 0, 1) : 0, jump = dt > 900 || Math.hypot(b.f[0] - a.f[0], b.f[1] - a.f[1], b.f[2] - a.f[2]) > Math.max(5, dt * .05); this.vx = dt && !jump ? (b.f[0] - a.f[0]) / dt * 1000 : 0; this.vz = dt && !jump ? (b.f[2] - a.f[2]) / dt * 1000 : 0;
    this.s = jump ? b.s : a.s + (b.s - a.s) * k; if (a === b || jump) { o.set(k > .5 ? b.f : a.f); return o; } for (let j = 0; j < FR; j++) o[j] = a.f[j] + (b.f[j] - a.f[j]) * k;
    for (const s of QS) { let d = 0; for (let j = 0; j < 4; j++) d += a.f[s + j] * b.f[s + j]; if (d < 0) for (let j = 0; j < 4; j++) o[s + j] = a.f[s + j] + (-b.f[s + j] - a.f[s + j]) * k; } return o;
  }
}

export class Net {
  constructor(h) { this.h = h; this.peers = new Map(); this.state = 'off'; this.code = ''; this.open = false; this.me = {}; this.sendT = 0; this.run = 0; this.best = 0; this.line = 0; this.count = 0; this.error = ''; }
  get on() { return this.state !== 'off'; }
  static get blocked() { try { return self.top !== self; } catch { return true; } }      // upotettuna toiselle sivulle yhteydet ovat estettyjä
  async join(code, open = false, n = 1) {
    await this.leave(true); const run = ++this.run; this.state = 'wait'; this.error = ''; this.open = open; this.code = open ? '' : code; this.h.change(); let lib; try { lib = await import('../lib/trystero.js'); } catch { if (run === this.run) this.fail('neterr'); return; } if (run !== this.run) return;
    const relay = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('relay'), cfg = { appId: APP, identity: 'none', maxUsers: SEATS, maxReceiveBytes: 4096 }; if (relay) cfg.relayConfig = { urls: [relay] };
    let room; try { room = lib.joinRoom(cfg, open ? 'avoin-' + n : 'huone-' + code); } catch (e) { console.warn(e); this.fail('neterr'); return; } this.room = room; const live = () => run === this.run;
    const pose = room.makeAction('p'), info = room.makeAction('i'); this.pose = pose; this.info = info; const safe = p => p?.catch?.(() => { /* yhteys katkesi kesken lähetyksen */ });
    this.tell = target => safe(info.send(this.card(), target ? { target } : undefined));
    const fight = this.fight = room.makeAction('b'); fight.onMessage((m, { peerId }) => { const p = live() && this.peers.get(peerId); if (p) this.h.boss(p, m); });
    const tbl = this.tbl = room.makeAction('j'); tbl.onMessage((m, { peerId }) => { const p = live() && this.peers.get(peerId); if (p) this.h.table?.(p, m); });
    const ev = this.ev = room.makeAction('e'); ev.onMessage((m, { peerId }) => { const p = live() && this.peers.get(peerId); if (p) this.h.event?.(p, m); });
    const cop = this.cop = room.makeAction('c'); cop.onMessage((b, { peerId }) => { const p = live() && this.peers.get(peerId); if (p) this.h.cops?.(p, b); });
    const bump = this.bump = room.makeAction('h'); bump.onMessage((m, { peerId }) => { const p = live() && this.peers.get(peerId); if (p) this.h.hit(p, m > 100 && m <= 200 ? Math.round(m) : m === 2 ? 135 : m === 3 ? 3 : 1); });
    room.onPeerJoin(({ peerId }) => { if (!live()) return; if (!this.peers.has(peerId)) this.peers.set(peerId, new Peer(peerId)); this.tell(peerId); this.h.change(); });
    room.onPeerLeave(({ peerId }) => { if (!live()) return; const p = this.peers.get(peerId); if (!p) return; this.peers.delete(peerId); this.h.left(p); this.h.change(); });
    pose.onMessage((b, { peerId }) => { const p = live() && this.peers.get(peerId), u = p && unpack(b); if (u) p.push(u, performance.now()); });
    info.onMessage((m, { peerId }) => { const p = live() && this.peers.get(peerId); if (!p || !m || typeof m !== 'object') return; const first = !p.name; p.name = cleanName(m.n) || 'Laskija'; const map = MAPS.some(x => x.id === m.m) ? m.m : ''; if (map !== p.map) { p.map = map; p.buf.length = 0; } p.best = Math.round(num(m.b, 0, 1e9)); const l = m.l || {}; p.look = Object.fromEntries(['jacket', 'pants', 'ski', 'head', 'fit', 'pack', 'boot', 'lens', 'frame', 'glove', 'pole', 'tube', 'who', 'chain', 'hat', 'smoke'].map(k => [k, Math.round(num(l[k], 0, 99))])); const tr = text(m.t, 40); if (tr && m.c !== p.count) { p.trick = tr; p.trickT = performance.now(); } p.count = m.c; this.take?.(p, m); this.h.info(p, first); this.h.change(); });
    room.onError(e => { if (!live()) return; if (e.code === 'room-full' && !this.peers.size) { if (open && n < 9) this.join('', true, n + 1); else this.fail('netfull'); } else if (e.code === 'peer-connect-failed') this.h.toast('netpeer'); else console.warn('moninpeli', e.code); });
    this.count = 0; this.best = 0; this.line = 0; this.trick = ''; room.ready.then(() => { if (live() && this.state === 'wait') { this.state = 'on'; this.h.change(); } }, () => live() && this.fail('neterr'));
    this.watch = setInterval(() => { const ok = Object.values(lib.getRelaySockets()).some(s => s?.readyState === 1); this.lost = !ok && !this.peers.size; this.h.change(); }, 4000);
  }
  fail(k) { this.leave(true); this.error = k; this.h.change(); }
  async leave(quiet) { this.run++; clearInterval(this.watch); const r = this.room; this.room = this.pose = this.info = this.bump = this.fight = this.tbl = this.ev = this.cop = null; this.state = 'off'; this.lost = false; for (const p of this.peers.values()) this.h.left(p, true); this.peers.clear(); if (!quiet) this.h.change(); if (r) await Promise.race([r.leave().catch(() => 0), new Promise(ok => setTimeout(ok, 1500))]); }
  card() { return { n: this.me.name, m: this.me.map, l: this.me.look, b: this.best || 0, t: this.trick || '', c: this.count || 0, ...this.extra?.() }; }
  update(me) { this.me = me; if (this.room) this.tell(); }
  // Huoneen pisteet kertyvät koko ajan: jokainen temppu heti, linjan kerroin kun linja päättyy. Kaatuminen tai hissi ei nollaa.
  fell() { this.line = 0; }
  hit(p, k = 1) { this.bump?.send(k, { target: p.id })?.catch?.(() => 0); }
  table(m, id) { this.tbl?.send(m, { target: id })?.catch?.(() => 0); }
  event(m, id) { this.ev?.send(m, id ? { target: id } : undefined)?.catch?.(() => 0); }
  stream(b) { this.cop?.send(b)?.catch?.(() => 0); }
  boss(m) { this.fight?.send(m)?.catch?.(() => 0); }
  scored(trick, pts, bank) { if (trick) { this.trick = trick; this.count++; } if (bank) { this.best += Math.max(0, pts - this.line); this.line = 0; } else { this.best += pts || 0; this.line += pts || 0; } if (this.room) this.tell(); this.h.change(); }
  // oma asento muille: liikkeessä 15 kertaa sekunnissa, paikallaan harvemmin
  send(f, now, flags, fx, moving, s) { if (!this.pose || !this.peers.size || now - this.sendT < (moving ? 64 : 240)) return; this.sendT = now; this.pose.send(pack(f, now, flags, fx, s)).catch(() => { /* vastaanottaja ehti lähteä */ }); }
}
