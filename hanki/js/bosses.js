// Mitä pomoa missäkin mapissa vastaan taistellaan
import { Silbon } from './silbon.js';
import { Hallan } from './hallan.js';
import { Lohi } from './lohi.js';
import { Kraken } from './kraken.js';
import { Hissi } from './hissi.js';
import { Krampus } from './krampus.js';
const CLS = [Silbon, Hallan, Hissi, Lohi, Kraken, Krampus];
export const makeBoss = (wild, me, L) => new (CLS[L - 1] || Silbon)(wild, me, L);
