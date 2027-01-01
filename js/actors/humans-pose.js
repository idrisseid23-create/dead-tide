// Poses and clips as plain angles (degrees) from standing with arms hanging, palms to the thighs.
// Body bones: +x leans or looks up/back, +y turns left, +z tips left. Limbs: [x, y, z], x + swings forward (knees bend with -x),
// y + turns outward, z + lifts away from the body, the same for both sides. `arm` sets both, `armL` one. `up` moves the hips (metres on a 1.75 m body).
// curl: thumb..little finger, three joints each.
export const HANDS = {
  rest: { curl: [[8, 10, 12], [14, 20, 14], [18, 24, 16], [22, 27, 18], [26, 30, 20]] },
  flat: { curl: [[-6, 2, 4], [2, 4, 3], [2, 5, 3], [3, 6, 4], [5, 8, 5]], spread: [0, 4, 1, -2, -6] },
  claw: { curl: [[10, 26, 30], [8, 52, 42], [10, 55, 44], [12, 55, 44], [16, 54, 42]], spread: [-6, 8, 2, -5, -12] },
  dead: { curl: [[2, 16, 18], [10, 32, 22], [20, 40, 26], [26, 42, 28], [30, 40, 28]], spread: [0, 5, 1, -3, -8] },
  sand: { curl: [[-4, 14, 22], [0, 22, 20], [-2, 26, 24], [2, 28, 24], [6, 26, 22]], spread: [-10, 9, 2, -6, -13] },
  fist: { curl: [[22, 38, 44], [68, 92, 62], [72, 96, 64], [74, 96, 64], [74, 94, 62]] },
  grip: { curl: [[16, 30, 30], [46, 62, 40], [50, 64, 42], [54, 66, 44], [58, 66, 44]] },
  point: { curl: [[20, 30, 30], [4, 6, 4], [58, 80, 50], [64, 84, 52], [66, 84, 52]] },
};
export const POSES = {
  stand: { arm: [4, 0, 7], fore: [14, 0, 0], thigh: [0, 2, 1.5], hand: 'rest' },
  // on his front, one arm stretched up the sand, head low, cheek in the sand, mouth open
  joss: { hips: [-90, 0, 0], spine: [2, 2, 3], chest: [3, 5, 5], neck: [31, 4, 5], head: [33, 5, 12], armR: [170, -34, 14], foreR: [10, 0, 0], handR: [-8, -58, 0], armL: [-10, -24, 24], foreL: [18, 0, 0], handL: [6, -30, 0], thighL: [2, 6, 7], shinL: [-9, 0, 0], thighR: [14, 14, 17], shinR: [-30, 0, 0], foot: [-42, 0, 0], handPoseR: 'sand', handPoseL: 'dead', jaw: .8, lids: .04, eyes: [6, 10] },
};
export const CLIPS = {};
