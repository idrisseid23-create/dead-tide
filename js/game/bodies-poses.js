// A few more ways the drowned lie, next to those in js/actors/humans-pose.js (same angles, same rule: lying down, the head points where the
// person faces). Added to that table under names that begin with 'lie_'; a pose of that name made there wins.
export const LIE = {
  // rolled over: one arm flung out, feet fallen outward
  lie_back2: { hips: [-90, 180, 0], spine: [-3, -4, -3], chest: [-2, 2, -4], neck: [-4, -12, -4], head: [-2, -26, -8], armL: [4, 30, 88], foreL: [34, 0, 0], handL: [10, 0, 0], armR: [-5, 18, 16], foreR: [16, 0, 0], handR: [4, -10, 0], thighL: [6, 26, 10], shinL: [-16, 0, 0], thighR: [2, 20, 5], shinR: [-5, 0, 0], foot: [-32, 0, 0], hand: 'dead', jaw: .3, lids: .3, eyes: [-2, 6] },
  // as the sea leaves them: on the front, face turned, one arm up the sand
  lie_front2: { hips: [-90, 0, 0], spine: [2, 4, 3], chest: [2, 5, 2], neck: [12, 16, 5], head: [9, 36, 7], armL: [-14, -16, 10], foreL: [8, 0, 0], handL: [6, -20, 0], armR: [120, -20, 36], foreR: [48, 0, 0], handR: [-6, -40, 0], thighL: [2, 9, 6], shinL: [-8, 0, 0], thighR: [26, 20, 20], shinR: [-48, 0, 0], foot: [-42, 0, 0], hand: 'dead', jaw: .24, lids: .35 },
  // the collar in your fist: chest off the ground, head hanging back, arms trailing above
  lie_drag: { hips: [-90, 180, 0], spine: [-7, 0, 1], chest: [-10, 0, 2], neck: [14, 8, 6], head: [20, 15, 12], armL: [14, 20, 40], foreL: [10, 0, 0], handL: [-14, 0, 0], armR: [10, 24, 54], foreR: [16, 0, 0], handR: [-10, 0, 0], thighL: [-2, 14, 4], shinL: [-3, 0, 0], thighR: [1, 20, 6], shinR: [-8, 0, 0], foot: [-36, 0, 0], hand: 'dead', jaw: .55, lids: .3 },
  // the ten in the storm and the six in the bunks: straight, arms at the sides. Somebody put them like this.
  lie_line: { hips: [-90, 180, 0], neck: [-2, 0, 0], head: [-3, 0, 0], arm: [-3, 8, 9], fore: [8, 0, 0], thigh: [0, 6, 1.5], shin: [-2, 0, 0], foot: [-26, 0, 0], hand: 'dead', jaw: .12, lids: .55 },
};
export function addPoses(table) { if (table) for (const k in LIE) table[k] ??= LIE[k]; }
