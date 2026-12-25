// Grabit. Jokaisessa polvet nousevat rintaan ja suksi tulee käteen.
// z = otekohta suksella (- kärki, + kanta), x = kantti (1 ulko, -1 sisä), same = saman puolen suksi, bend = selän kumarrus, roll = kallistus käden puolelle.
// Kaksi arvoa jalkaa kohti (ote / toinen): up nosto, dz eteen(-)/taakse(+), dx käden puolelle(+), yaw ja tilt suunta ja kantti, pitch kärki ylös(+). pull = paljonko toinen suksi seuraa.
const g = o => ({ x: 1, same: 1, bend: .35, roll: .16, up: .12, up2: .08, dz: 0, dz2: 0, dx: 0, dx2: 0, yaw: 0, yaw2: 0, pitch: 0, pitch2: 0, tilt: .1, tilt2: .1, pull: .8, ...o });
export const GRABS = {
  safety: g({ z: .04, name: 'Safety', arm: .02, dx: .06, dx2: .03, tilt: -.35, tilt2: -.2, dz: -.05, dz2: -.02 }),
  mute: g({ z: -.24, same: 0, name: 'Mute', arm: .3, roll: .08, yaw: -.5, yaw2: .35, dx: .1, dx2: -.02, dz: -.1, up2: .02, tilt: -.25, tilt2: .15, pull: .75 }),
  japan: g({ z: .12, x: -1, same: 0, behind: 1, name: 'Japan', bend: .15, roll: .26, dz: .26, dz2: .1, dx: .12, dx2: .1, pitch: -.45, pitch2: -.3, yaw: .3, yaw2: .2, tilt: -.5, tilt2: -.4 }),
  tail: g({ z: .66, x: .6, name: 'Tail', arm: -.02, bend: .12, roll: .2, dz: -.02, dz2: -.12, pitch: -.85, pitch2: .12, yaw: -.12, tilt: -.1, tilt2: 0, pull: .35, up2: .1 }),
  blunt: g({ z: .42, x: 1, name: 'Blunt', bend: .2, roll: .24, dz: .04, dz2: -.04, dx: .1, dx2: .06, pitch: -.5, pitch2: -.3, yaw: .55, yaw2: .45, tilt: -.4, tilt2: -.3 }),
  nose: g({ z: -.68, x: .4, name: 'Nose', bend: .45, roll: .08, dz: .1, dz2: .12, pitch: .75, pitch2: .1, pull: .4 }),
};
