// Laajis-logot tekstuureina. Kuvat ladataan ennen rinteen rakentamista.
import * as THREE from 'three';
import { a, b } from './logodata.js';
const T = {};
const load = (k, src) => new Promise(ok => { const i = new Image(); i.onload = () => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; T[k] = t; ok(); }; i.onerror = () => { const c = document.createElement('canvas'); c.width = 1024; c.height = 236; T[k] = new THREE.CanvasTexture(c); ok(); }; i.src = src; });
export const loadLogos = () => Promise.all([load('a', a), load('b', b)]);
export const LOGO = () => T;
