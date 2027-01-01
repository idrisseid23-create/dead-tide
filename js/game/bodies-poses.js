// How the drowned lie. Added to the people system's own table (POSES), under names that begin with 'lie_'; a pose of that name made there wins.
// Same angles as js/actors/humans-pose.js. Hips at +90 = on the back with the head behind, -90 = on the front.
// At +90 the head points the opposite way to the facing, so a body on its back is turned half round: see TURN.
// Tipped left (hips z = 90) the head points to the left hand, so a body on its side is turned a quarter: TURN gives the angle for each.
export const TURN = { lie_back: Math.PI, lie_back2: Math.PI, lie_drag: Math.PI, lie_line: Math.PI, lie_folded: Math.PI, lie_curl: Math.PI / 2 };
export const LIE = {
  // rolled over: one arm flung out, the other across nothing, feet fallen outward
  lie_back: { hips: [90, 0, 0], spine: [-2, 3, 2], chest: [-2, -3, 3], neck: [-5, 9, 5], head: [-3, 20, 8], armL: [-6, 24, 24], foreL: [22, 0, 0], handL: [8, -12, 0], armR: [8, 16, 58], foreR: [52, 0, 0], handR: [6, 10, 0], thighL: [3, 18, 6], shinL: [-7, 0, 0], thighR: [10, 30, 13], shinR: [-27, 0, 0], foot: [-34, 0, 0], hand: 'dead', jaw: .38, lids: .22, eyes: [3, -4] },
  lie_back2: { hips: [90, 0, 0], spine: [-3, -4, -3], chest: [-2, 2, -4], neck: [-4, -12, -4], head: [-2, -26, -8], armL: [4, 30, 88], foreL: [34, 0, 0], handL: [10, 0, 0], armR: [-5, 18, 16], foreR: [16, 0, 0], handR: [4, -10, 0], thighL: [6, 26, 10], shinL: [-16, 0, 0], thighR: [2, 20, 5], shinR: [-5, 0, 0], foot: [-32, 0, 0], hand: 'dead', jaw: .3, lids: .3, eyes: [-2, 6] },
  // as the sea leaves them: on the front, face turned, one arm under
  lie_front: { hips: [-90, 0, 0], spine: [1, -3, -2], chest: [2, -4, -3], neck: [14, -18, -4], head: [10, -34, -8], armL: [24, 10, 46], foreL: [62, 0, 0], handL: [0, -30, 0], armR: [-12, -20, 14], foreR: [12, 0, 0], handR: [4, -26, 0], thighL: [6, 12, 10], shinL: [-14, 0, 0], thighR: [1, 8, 5], shinR: [-5, 0, 0], foot: [-44, 0, 0], hand: 'dead', jaw: .3, lids: .3 },
  lie_front2: { hips: [-90, 0, 0], spine: [2, 4, 3], chest: [2, 5, 2], neck: [12, 16, 5], head: [9, 36, 7], armL: [-14, -16, 10], foreL: [8, 0, 0], handL: [6, -20, 0], armR: [120, -20, 36], foreR: [48, 0, 0], handR: [-6, -40, 0], thighL: [2, 9, 6], shinL: [-8, 0, 0], thighR: [26, 20, 20], shinR: [-48, 0, 0], foot: [-42, 0, 0], hand: 'dead', jaw: .24, lids: .35 },
  // the collar in your fist: chest off the ground, head hanging back, arms trailing above
  lie_drag: { hips: [90, 0, 0], spine: [-7, 0, 1], chest: [-10, 0, 2], neck: [14, 8, 6], head: [20, 15, 12], armL: [14, 20, 40], foreL: [10, 0, 0], handL: [-14, 0, 0], armR: [10, 24, 54], foreR: [16, 0, 0], handR: [-10, 0, 0], thighL: [-2, 14, 4], shinL: [-3, 0, 0], thighR: [1, 20, 6], shinR: [-8, 0, 0], foot: [-36, 0, 0], hand: 'dead', jaw: .55, lids: .3 },
  // the ten in the storm and the six in the bunks: straight, arms at the sides. Somebody put them like this.
  lie_line: { hips: [90, 0, 0], neck: [-2, 0, 0], head: [-3, 0, 0], arm: [-3, 8, 9], fore: [8, 0, 0], thigh: [0, 6, 1.5], shin: [-2, 0, 0], foot: [-26, 0, 0], hand: 'dead', jaw: .12, lids: .55 },
  lie_folded: { hips: [90, 0, 0], neck: [-3, 0, 0], head: [-4, 3, 0], arm: [24, -34, 12], fore: [96, 0, 0], thigh: [0, 6, 1.5], shin: [-2, 0, 0], foot: [-28, 0, 0], hand: 'flat', jaw: .05, lids: .96 },
  // alive, cold, and keeping small
  lie_curl: { hips: [0, 0, 84], spine: [-22, 4, 0], chest: [-20, 4, 0], neck: [-14, 0, -6], head: [-12, 6, -8], armL: [58, -24, 8], foreL: [112, 0, 0], armR: [50, -20, 6], foreR: [118, 0, 0], thighL: [78, 2, 3], shinL: [-96, 0, 0], thighR: [66, 2, 3], shinR: [-88, 0, 0], foot: [-16, 0, 0], hand: 'fist', jaw: .15, lids: .7 },
};
export function addPoses(table) { if (table) for (const k in LIE) table[k] ??= LIE[k]; }
