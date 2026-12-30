// Taustasäie: tekee mallista kevyemmät versiot kauempaa katsottavaksi. Peli ei odota näitä.
import { MeshoptSimplifier as S } from '../lib/meshopt_simplifier.js';
onmessage = async e => {
  const { id, idx, pos, nor, levels } = e.data; const out = []; let I = idx;
  try {
    await S.ready;
    for (const [err, w, flags] of levels) { const [r] = nor && w ? S.simplifyWithAttributes(I, pos, 3, nor, 3, [w, w, w], null, 0, err, ['ErrorAbsolute', ...flags]) : S.simplify(I, pos, 3, 0, err, ['ErrorAbsolute', ...flags]); I = r.slice(); out.push(I); }
    postMessage({ id, out }, out.map(a => a.buffer));
  } catch (x) { postMessage({ id, fail: String(x) }); }
};
