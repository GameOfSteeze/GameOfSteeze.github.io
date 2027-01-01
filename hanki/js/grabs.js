// Grabit. Jokaisessa polvet nousevat rintaan ja suksi tulee käteen.
// z = otekohta suksella (- kärki, + kanta), x = kantti (1 ulko, -1 sisä), same = saman puolen suksi, bend = selän kumarrus, roll = kallistus käden puolelle.
// Kaksi arvoa jalkaa kohti (ote / toinen): up nosto, dz eteen(-)/taakse(+), dx käden puolelle(+), yaw ja tilt suunta ja kantti, pitch kärki ylös(+). pull = paljonko toinen suksi seuraa.
// tweak = pohjassa pidetty grabi: molemmat sukset viedään samaan suuntaan. tx käden puolelle, ty ylös, tz eteen(-), ta kierto, tp kärki ylös(+), ts = suksen pohja kääntyy ulospäin
// X = ristikkäinen tweak: c jalkojen paikka lantiosta, m kärkien suunta (käden puolelle, ylös, taakse), a puolikas ristikulma, b monojen väli, s suksien väli korkeussuunnassa
const g = o => ({ x: 1, same: 1, bend: .35, roll: .16, up: .12, up2: .08, dz: 0, dz2: 0, dx: 0, dx2: 0, yaw: 0, yaw2: 0, pitch: 0, pitch2: 0, tilt: .1, tilt2: .1, pull: .8, tx: 0, ty: .08, tz: 0, ta: 0, tp: 0, ts: .5, ...o });
export const GRABS = {
  safety: g({ z: .04, name: 'Safety', arm: .22, dx: .06, dx2: .03, tilt: -.35, tilt2: -.2, dz: -.05, dz2: -.02, tx: .17, ty: .12, tz: -.06, ta: .4 }),
  mute: g({ z: -.24, same: 0, name: 'Mute', arm: .3, roll: .08, yaw: -.5, yaw2: .35, dx: .1, dx2: -.02, dz: -.1, up2: .02, tilt: -.25, tilt2: .15, pull: .35, X: { c: [.3, -.32, -.42], m: [.8, .65, -.1], a: .5, b: .11, s: .05 } }),
  japan: g({ z: .12, x: -1, same: 0, behind: 1, name: 'Japan', bend: .15, roll: .26, dz: .26, dz2: .1, dx: .12, dx2: .1, pitch: -.45, pitch2: -.3, yaw: .3, yaw2: .2, tilt: -.5, tilt2: -.4, tx: .1, ty: .1, tz: .08, ta: .45 }),
  tail: g({ z: .66, x: .6, name: 'Tail', arm: -.02, bend: .12, roll: .2, dz: -.02, dz2: -.12, pitch: -.85, pitch2: .12, yaw: -.12, tilt: -.1, tilt2: 0, pull: .35, up2: .1, ty: .06, tp: -.15, ts: 0 }),
  blunt: g({ z: .42, x: 1, name: 'Blunt', bend: .2, roll: .24, dz: .04, dz2: -.04, dx: .1, dx2: .06, pitch: -.5, pitch2: -.3, yaw: .55, yaw2: .45, tilt: -.4, tilt2: -.3, tx: .14, ty: .1, ta: .35 }),
  nose: g({ z: -.68, x: .4, name: 'Nose', bend: .45, roll: .08, dz: .1, dz2: .12, pitch: .75, pitch2: .1, pull: .4, ty: .1, tz: -.06, tp: .15, ts: .2 }),
  // ostettavat erikoisgrabit (grabit.js). two = myös toinen käsi tarttuu omaan sukseensa, arvo = pisteiden kerroin
  stale: g({ z: .16, x: -1, behind: 1, name: 'Stale', arvo: 1.5, arm: .26, bend: .22, roll: .3, dz: .2, dz2: .06, dx: .1, dx2: .04, pitch: -.35, pitch2: -.15, yaw: -.22, yaw2: -.1, tilt: .25, tilt2: .1, tx: .14, ty: .1, tz: .06, ta: -.3, ts: .3 }),
  seatbelt: g({ z: .26, x: 1, same: 0, name: 'Seatbelt', arvo: 1.7, arm: .34, bend: .42, roll: .04, dz: -.06, dz2: -.02, dx: .14, dx2: .04, yaw: .2, yaw2: .2, pitch: -.15, pitch2: -.05, tilt: -.3, tilt2: -.2, pull: .9, tx: .12, ty: .1, ta: .35 }),
  method: g({ z: .1, x: 1, name: 'Method', arvo: 1.9, arm: .4, bend: -.06, roll: .2, up: .2, up2: .2, dz: .42, dz2: .4, dx: .05, dx2: .02, pitch: -.75, pitch2: -.7, yaw: .18, yaw2: .18, tilt: -.25, tilt2: -.2, pull: .95, tx: .12, ty: .12, tz: .1, ta: .3, tp: -.1, ts: 0 }),
  tuplatail: g({ z: .6, x: .8, two: 1, name: 'Double Tail', arvo: 2.2, bend: .02, roll: 0, up: .18, up2: .18, dz: .06, dz2: .06, pitch: -.95, pitch2: -.95, yaw: .1, yaw2: -.1, tilt: 0, tilt2: 0, pull: 1, ty: .08, tz: .06, tp: -.12, ts: 0 }),
  truck: g({ z: -.66, x: .8, two: 1, name: 'Truck Driver', arvo: 2.5, bend: .55, roll: 0, up: .16, up2: .16, dz: .14, dz2: .14, pitch: .8, pitch2: .8, yaw: -.05, yaw2: .05, tilt: 0, tilt2: 0, pull: 1, ty: .1, tz: -.05, tp: .1, ts: 0 }),
};
