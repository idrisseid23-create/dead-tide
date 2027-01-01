// Poses as plain angles (degrees) from standing with arms hanging, palms to the thighs.
// Body bones: +x leans or looks up/back, +y turns left, +z tips left. Limbs: [x, y, z], x + swings forward (knees bend with -x),
// y + turns outward, z + lifts away from the body, the same for both sides. `arm` sets both, `armL` one. `up` moves the hips (metres on a 1.75 m body).
// Lying poses point the head along the yaw direction. Call human.ground() after placing one: it rests every part on the real sand.
// Sitting poses ('sit', 'sit_edge', 'row'): put the root on the SEAT surface; the floor is .44 m below.
export { CLIPS } from './humans-clips.js';
// curl: thumb..little finger, three joints each. spread: degrees at the knuckle.
export const HANDS = {
  rest: { curl: [[8, 10, 12], [14, 20, 14], [18, 24, 16], [22, 27, 18], [26, 30, 20]] },
  flat: { curl: [[-6, 2, 4], [2, 4, 3], [2, 5, 3], [3, 6, 4], [5, 8, 5]], spread: [0, 4, 1, -2, -6] },
  press: { curl: [[-10, 0, 2], [-4, 6, 10], [-5, 6, 10], [-4, 6, 10], [-3, 8, 10]], spread: [-8, 10, 3, -5, -13] },
  claw: { curl: [[10, 26, 30], [8, 52, 42], [10, 55, 44], [12, 55, 44], [16, 54, 42]], spread: [-6, 8, 2, -5, -12] },
  dead: { curl: [[2, 16, 18], [10, 32, 22], [20, 40, 26], [26, 42, 28], [30, 40, 28]], spread: [0, 5, 1, -3, -8] },
  sand: { curl: [[-4, 14, 22], [0, 22, 20], [-2, 26, 24], [2, 28, 24], [6, 26, 22]], spread: [-10, 9, 2, -6, -13] },
  fist: { curl: [[22, 38, 44], [68, 92, 62], [72, 96, 64], [74, 96, 64], [74, 94, 62]] },
  grip: { curl: [[16, 30, 30], [46, 62, 40], [50, 64, 42], [54, 66, 44], [58, 66, 44]] },
  point: { curl: [[20, 30, 30], [4, 6, 4], [58, 80, 50], [64, 84, 52], [66, 84, 52]] },
};
const LEGS_SIT = { thigh: [84, 6, 7], shin: [-82, 0, 0], foot: [0, 0, 0], up: [0, -.86, 0] };
export const POSES = {
  stand: { arm: [4, 0, 7], fore: [14, 0, 0], thigh: [1, 2, 1.5], shin: [-3, 0, 0], foot: [2, 0, 0], hand: 'rest', up: [0, -.002, 0] },
  limp: { spine: [-5, 0, 0], chest: [-9, 0, 2], neck: [-12, 4, 4], head: [-14, 6, 7], arm: [6, -4, 5], fore: [8, 0, 0], handL: [6, -10, 0], handR: [10, -6, 0], thigh: [7, 3, 2], shin: [-13, 0, 0], foot: [6, 0, 0], hand: 'dead', up: [0, -.012, 0], jaw: .25, lids: .1 },
  // ---- on the sand ----
  // on his front, one arm stretched up the sand, head low, chin in the sand, mouth open, looking past you
  joss: { hips: [-90, 0, 0], spine: [2, 2, 3], chest: [3, 5, 5], neck: [31, 4, 5], head: [33, 5, 12], armR: [170, -34, 14], foreR: [10, 0, 0], handR: [-8, -58, 0], armL: [-10, -24, 24], foreL: [18, 0, 0], handL: [6, -30, 0], thighL: [2, 6, 7], shinL: [-9, 0, 0], thighR: [14, 14, 17], shinR: [-30, 0, 0], foot: [-42, 0, 0], handPoseR: 'sand', handPoseL: 'fist', jaw: .8, lids: .04, eyes: [6, 10], meta: 1 },
  joss_moved: { base: 'joss', neck: [31, 14, 5], head: [34, 20, 6], armR: [172, -34, 8], foreR: [4, 0, 0], eyes: [7, 22], jaw: .62 },
  drowned: { hips: [-90, 0, 0], spine: [1, -2, -2], chest: [2, -5, -3], neck: [6, -26, 2], head: [6, -38, 6], armL: [150, -40, 34], foreL: [44, 0, 0], handL: [-4, -40, 0], armR: [-8, -20, 20], foreR: [16, 0, 0], handR: [8, -34, 0], thighL: [3, 4, 6], shinL: [-7, 0, 0], thighR: [24, 20, 22], shinR: [-46, 0, 0], foot: [-44, 0, 0], handPoseL: 'sand', handPoseR: 'dead', jaw: .45, lids: .25, eyes: [-4, -8] },
  face_down: { hips: [-90, 0, 0], neck: [-4, 5, 0], head: [-5, 8, 4], arm: [-12, -26, 26], fore: [14, 0, 0], hand: 'dead', handL: [6, -36, 0], handR: [6, -30, 0], thigh: [0, 5, 6], shin: [-6, 0, 0], foot: [-46, 0, 0], lids: .5, jaw: .3 },
  back: { hips: [-90, 180, 0], spine: [-2, 0, 2], chest: [4, 3, 3], neck: [-4, 10, 0], head: [2, 24, 8], armL: [-6, 30, 40], foreL: [24, 0, 0], armR: [-4, 20, 62], foreR: [58, 0, 0], handL: [0, 24, 0], thigh: [4, 16, 8], shin: [-8, 0, 0], foot: [-24, 0, 0], hand: 'dead', jaw: .5, lids: .18, eyes: [8, 4] },
  hands_folded: { hips: [-90, 180, 0], neck: [-5, 0, 0], head: [-6, 0, 0], armL: [20, -38, 9], armR: [20, -38, 9], foreL: [86, 0, 0], foreR: [80, 0, 0], handL: [6, -24, 0], handR: [0, -24, 0], thigh: [1, 7, 2], shin: [-2, 0, 0], foot: [-30, 0, 0], hand: 'flat', jaw: .05, lids: 1 },
  side: { hips: [-90, 84, 0], spine: [-9, 0, 4], chest: [-14, 6, 6], neck: [-12, 4, 10], head: [-8, 6, 12], armL: [78, -8, -4], foreL: [42, 0, 0], armR: [44, -30, -16], foreR: [36, 0, 0], thighL: [38, 0, 4], shinL: [-58, 0, 0], thighR: [20, -4, -6], shinR: [-44, 0, 0], foot: [-26, 0, 0], hand: 'dead', jaw: .35, lids: .3 },
  curled: { hips: [-90, 84, 0], spine: [-20, 0, 2], chest: [-24, 0, 4], neck: [-22, 0, 6], head: [-16, 0, 8], armL: [62, -24, -6], foreL: [112, 0, 0], armR: [58, -24, -8], foreR: [104, 0, 0], thighL: [98, 0, 3], shinL: [-112, 0, 0], thighR: [86, 0, -3], shinR: [-106, 0, 0], foot: [-16, 0, 0], hand: 'fist', jaw: .1, lids: .8 },
  slumped: { hips: [14, 0, 4], spine: [-16, 0, 5], chest: [-20, 0, 7], neck: [-20, 6, 9], head: [-18, 10, 10], armL: [10, -8, 10], foreL: [22, 0, 0], armR: [4, -14, 16], foreR: [14, 0, 0], thighL: [72, 12, 9], shinL: [-16, 0, 0], thighR: [70, 16, 16], shinR: [-30, 0, 0], foot: [-16, 0, 0], hand: 'dead', up: [0, -.90, 0], jaw: .3, lids: .45 },
  hauled: { hips: [-90, 0, 0], neck: [-6, 8, 2], head: [-10, 10, 4], armL: [172, -20, 9], armR: [174, -20, 9], fore: [8, 0, 0], hand: [-6, -50, 0], thigh: [0, 5, 4], shin: [-5, 0, 0], foot: [-46, 0, 0], handPoseL: 'dead', handPoseR: 'dead', jaw: .4, lids: .2 }, // dragged by the wrists
  back_sit: { base: 'hands_folded', hips: [90, 0, 0] }, // the same, feet along the yaw direction: where sit_up starts
  // ---- sitting ----
  sit: { ...LEGS_SIT, spine: [-3, 0, 0], chest: [-5, 0, 0], neck: [2, 0, 0], head: [3, 0, 0], arm: [22, -12, 5], fore: [58, 0, 0], handL: [0, -38, 0], handR: [0, -38, 0], hand: 'rest' },
  sit_edge: { thigh: [80, 4, 5], shin: [-66, 0, 0], foot: [-16, 0, 0], up: [0, -.86, 0], spine: [-7, 0, 0], chest: [-8, 0, 0], neck: [-3, 0, 0], head: [-5, 0, 0], armL: [10, -6, 9], armR: [10, -6, 9], foreL: [22, 0, 0], foreR: [22, 0, 0], handL: [-28, -40, 0], handR: [-28, -40, 0], hand: 'flat' },
  row: { ...LEGS_SIT, thigh: [72, 8, 9], shin: [-58, 0, 0], spine: [-8, 0, 0], chest: [-8, 0, 0], arm: [48, -14, 10], fore: [42, 0, 0], handL: [0, -66, 0], handR: [0, -66, 0], hand: 'grip' },
  kneel: { thigh: [-4, 4, 6], shin: [-96, 0, 0], foot: [-40, 0, 0], up: [0, -.43, 0], spine: [-6, 0, 0], arm: [14, 0, 8], fore: [24, 0, 0], hand: 'rest' },
  hang: { arm: [176, -10, 8], fore: [12, 0, 0], neck: [-14, 0, 4], head: [-18, 0, 6], thigh: [3, 4, 3], shin: [-9, 0, 0], foot: [-38, 0, 0], hand: 'claw', jaw: .3 },
};
