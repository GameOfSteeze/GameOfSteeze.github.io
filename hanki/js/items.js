// Repun tavarat: juomat ja pussi. Aseet tulevat guns.js:stä.
import * as THREE from 'three';
import { std, canvasTex } from './shared.js';
import { mergeGeo, box, cyl } from './props.js';
import { makeDrink } from './food.js';
export const ITEMS = {
  olut: { fi: 'Olut', en: 'Beer', w: .22 }, shotti: { fi: 'Minttushotti', en: 'Mint shot', w: .4 }, koka: { fi: 'Kokaiini', en: 'Cocaine' },
};
let M; export function itemMesh(id) {
  if (id === 'olut') { // tölkki: olut kulkee mukana rinteessä
    const m = M ||= {}; m.can ||= std({ map: canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#e9e4d8'; c.fillRect(0, 0, w, h); c.fillStyle = '#c80d15'; c.fillRect(0, h * .16, w, h * .5); c.fillStyle = '#fff'; c.font = '900 92px "Archivo Black", Impact, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const x of [.25, .75]) c.fillText('OLUT', w * x, h * .42); c.fillStyle = '#17181a'; c.font = '600 30px "Archivo Narrow", sans-serif'; for (const x of [.25, .75]) c.fillText('5,2 %   0,5 l', w * x, h * .8); }), roughness: .3, metalness: .35 }, { key: 'canm' }); m.al ||= std({ color: '#c9cdd1', roughness: .25, metalness: .85 }, { key: 'gun' });
    const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, .13, 28, 1, true).translate(0, .02, 0), m.can), b = new THREE.Mesh(mergeGeo([new THREE.CylinderGeometry(.027, .034, .014, 28).translate(0, .092, 0), new THREE.CylinderGeometry(.034, .026, .014, 28).translate(0, -.052, 0), box(.012, .003, .022, 0, .1, .004)]), m.al); a.castShadow = b.castShadow = true; g.add(a, b); return g;
  }
  if (id === 'koka') { const m = M ||= {}; m.bag ||= std({ color: '#dfe8ee', roughness: .15, transparent: true, opacity: .35, side: THREE.DoubleSide }, { key: 'gun' }); m.pow ||= std({ color: '#f7f6f2', roughness: .95, emissive: '#55544f' }, { key: 'gun' }); m.zip ||= std({ color: '#c80d15', roughness: .5 }, { key: 'gun' }); const g = new THREE.Group(), s = new THREE.SphereGeometry(.03, 18, 12).scale(1, .72, .32).translate(0, -.012, 0); g.add(new THREE.Mesh(s, m.pow), new THREE.Mesh(box(.074, .092, .014, 0, .008, 0), m.bag), new THREE.Mesh(box(.076, .007, .016, 0, .05, 0), m.zip)); return g; }
  return makeDrink(id);
}
