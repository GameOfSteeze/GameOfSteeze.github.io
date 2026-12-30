// Muut laskijat rinteessä: vartalo, välineet, nimilappu ja lumipölly.
import * as THREE from 'three';
import { makeBody, makeSkis } from './body.js';
import { applyFrame, skisOnBack } from './anim.js';
import { STYLES } from './ui.js';
import { ride } from './lift.js';
import { shift } from './net.js';
import { faceOn, faceSync } from './rest.js';
import { seedOf } from './figure.js';

const COLORS = ['#25b5c9', '#f2b90f', '#1fd08a', '#ff7a1c', '#b27cff', '#ff6fb0', '#9fd0ff'];
export class Crew {
  constructor(o) { Object.assign(this, o); this.m = new Map(); this.tags = document.getElementById('tags'); this.v = new THREE.Vector3(); this.f = new THREE.Vector3(); }
  wear(p) {
    let c = this.m.get(p); if (!c) {
      const used = new Set([...this.m.keys()].map(x => x.col)); p.col = COLORS.find(x => !used.has(x)) || COLORS[0]; const body = makeBody(this.q, this.body), gear = makeSkis((STYLES.ski[p.look.ski] || STYLES.ski[0]).c, true), tag = document.createElement('b'); tag.style.borderColor = p.col; tag.hidden = true;
      const all = new THREE.Group(); all.add(body.group, ...gear.skis, ...gear.poles); all.visible = false; this.scene.add(all); this.tags.append(tag); c = { body, gear, all, tag, emit: 0 }; this.m.set(p, c);
    }
    c.tag.textContent = p.name; const k = JSON.stringify(p.look); if (k !== c.k) { c.k = k; this.dress(c.body, c.gear, p.look); if (c.inn) faceOn(c.body, seedOf(p.look, p.name.length + (p.i || 0)), true, false, true); }
  }
  // läpinäkö: kaverin hahmo hohtaa siltä osin kuin jokin on edessä
  ghost(c, p, on) { if (!on) { if (c.gh) for (const m of c.gh) m.visible = false; return; } if (!c.gh) { const M = new THREE.MeshBasicMaterial({ color: new THREE.Color(p.col).multiplyScalar(1.3), transparent: true, opacity: .55, depthFunc: THREE.GreaterDepth, depthWrite: false }); M.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 q = projectionMatrix * (mvPosition + vec4(0., 0., 1.1, 0.)); if (q.w > .1) gl_Position.z = q.z / q.w * gl_Position.w; }'); }; c.gh = ['jacket', 'pants', 'glove', 'boot', 'helmet', 'buff'].filter(k => c.body.mesh[k]).map(k => { const a = c.body.mesh[k], m = new THREE.SkinnedMesh(a.geometry, M); m.bindMode = 'detached'; m.bind(c.body.skeleton, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = 9; c.body.group.add(m); m.userData.of = a; return m; }); } for (const m of c.gh) { const a = m.userData.of; m.visible = a.visible; if (m.geometry !== a.geometry) m.geometry = a.geometry; } }
  drop(p) { const c = this.m.get(p); if (!c) return; this.m.delete(p); this.room?.dropPeer(p); this.free(c); }
  free(c) { c.all.removeFromParent(); c.tag.remove(); c.body.skeleton.dispose(); for (const m of Object.values(c.body.M)) m.dispose(); for (const o of c.gear.skis) o.children[0].material.dispose(); }
  // sisätilan ja rinteen välillä vaihtava hahmo
  inside(c, p, on) { if (c.inn === on) return; c.inn = on; (on ? this.room.scene : this.scene).add(c.all); for (const o of [...c.gear.skis, ...c.gear.poles]) o.visible = !on; if (on) faceOn(c.body, seedOf(p.look, p.name.length + (p.i || 0)), true, false, true); else { faceOn(c.body, 0, false); this.dress(c.body, c.gear, p.look); this.room?.dropPeer(p); } }
  home(scene, on) { if (!on) for (const [p, c] of this.m) if (c.inn) this.inside(c, p, false); }
  update(net, now, dt, map, spray, room, hideTags) { this.room = room || this.room;
    const cam = this.cam, w = innerWidth, h = innerHeight; ride.peers.length = 0; let near = 0; for (const [p, c] of this.m) {
      const ok = !!room || p.map === map; if (!ok) p.on = false; let F = ok ? p.sample(now) : null; const st = F && !room ? this.fleet?.sit(p) : undefined; if (st !== undefined) F = st; const in8 = !!(p.flags & 8), show = !!F && in8 === !!room && ok, up = show && !!(p.flags & 2); c.all.visible = show; if (c.inn && !in8) this.inside(c, p, false); if (!show) { c.tag.hidden = true; continue; }
      if (up) { if (ride.on && Math.abs(p.s - ride.s) < 1.3) ride.beside(F, ++near, shift); else ride.peers.push(p.s); }
      if (up !== c.up) { c.up = up; for (const o of [...c.gear.skis, ...c.gear.poles]) o.visible = !up || ride.skis; } if (in8 !== !!c.inn) this.inside(c, p, in8);
      const dist = this.v.set(F[0], F[1], F[2]).distanceTo(cam.position); if (dist > 420) { c.all.visible = false; c.tag.hidden = true; continue; } c.gear.loose = !!(p.flags & 1); applyFrame(F, c.body, c.gear); this.ghost(c, p, this.xray !== false && !p.r && !room && st === undefined); const seated = st !== undefined; if (seated !== !!c.seated) { c.seated = seated; for (const o of [...c.gear.skis, ...c.gear.poles]) o.visible = !seated; } if (seated) c.foot = false; const foot = !seated && p.s > .5 && !(p.flags & 11) && !p.r; if (p.foot) { for (const o of [...c.gear.skis, ...c.gear.poles]) o.visible = false; if (p.seatS != null) ride.peers.push(p.seatS); } if (foot) skisOnBack(F, c.gear, c.body); else if (c.foot) for (const o of c.gear.poles) o.visible = true; c.foot = foot; if (c.inn) { faceSync(c.body); room.peerTray(p, F); }
      const close = dist < 45; if (close !== c.near) { c.near = close; c.all.traverse(o => { if (o.isMesh) o.castShadow = close; }); }
      if (p.flags & 4 && dist < 90 && !seated) { c.emit += dt * p.fx * 200; while (c.emit > 1) { c.emit--; const s = Math.random() < .5 ? 51 : 58; this.f.set(0, 0, (Math.random() - .25) * .8).applyQuaternion(c.gear.skis[s === 51 ? 0 : 1].quaternion); spray.emit(F[s] + this.f.x, F[s + 1] + .04, F[s + 2] + this.f.z, p.vx * .4 + (Math.random() - .5) * 2.4, .7 + Math.random() * 1.8, p.vz * .4 + (Math.random() - .5) * 2.4, .16 + Math.random() * .3, .45 + Math.random() * .6, .24, 2.1, 2.6); } }
      const v = this.v.set(F[14], F[15] + .42, F[16]).project(cam), vis = !hideTags && (p.vip || this.names !== false && !p.r) && !!p.name && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && dist < 260; c.tag.hidden = !vis; if (vis) c.tag.style.transform = `translate(${((v.x * .5 + .5) * w).toFixed(1)}px,${((.5 - v.y * .5) * h).toFixed(1)}px) translate(-50%,-100%) scale(${Math.max(.72, Math.min(1, 14 / dist)).toFixed(3)})`;
    }
  }
  spots(map) { const o = []; for (const p of this.m.keys()) if (p.on && p.map === map) o.push({ x: p.out[0], d: -p.out[2], name: p.name, col: p.col }); return o; }
}
