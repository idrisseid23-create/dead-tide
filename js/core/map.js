// Every fixed place on Black Rock, in metres. [east, south]. See PROMPT.md part C section 3.
export const TOP = 7.2;
export const BEACH = { x: 39, z: 12, len: 33, width: 12 };
// name: [x, z, ground height, flat pad radius]
export const PLACES = {
  tower: [0, 0, 7.2, 6.5], door: [0, 7, 7.2, 2], dockHead: [-6, 31, 1.9, 2.6], boat: [-6, 49, 0, 0],
  boathouse: [35, -9, 1.8, 6], shed: [-24, -3, 6.6, 4.6], horn: [25, 31, 4.2, 4], mast: [-13, 15, 7.8, 2],
  graves: [-22, -25, 7.8, 6], hole: [-7, -18, 7.5, 1.6], cottage: [18, -21, 6, 5.4], pools: [12, -39, 0.35, 0],
  throat: [-13, -40, 0.3, 0], derrick: [7, 22, 6.6, 2.2], wreck: [99, 99, 0, 0], beach: [39, 12, 1.2, 0], bell: [33.2, 5, 2.1, 0.8],
};
// Shell paths, 2.4 m wide, from the front door.
export const PATHS = [
  [[0, 7], [-2, 15], [-5, 24], [-6, 31]], [[0, 7], [-6, 6], [-9.5, 2], [-17, -1], [-21, -2]],
  [[0, 7], [8, 9], [20, 10], [33, 12]], [[33, 12], [32.5, 3], [33, -3.5]], [[0, 7], [8, 9], [15, 20], [22.5, 29]],
  [[0, 7], [3.5, 15], [6.5, 20]], [[-2, 15], [-8, 15.5], [-12, 15]], [[-9.5, 2], [-9, -8], [-8.5, -16]],
  [[-9, -8], [-15, -17], [-20, -21]], [[8, 9], [10.5, 0], [13, -10], [16, -17]],
];
export const ROOMS = [ // id, floor y above the kitchen floor, inner radius
  ['cellar', -4.5, 3.7, 3.6], ['kitchen', 0, 3.7, 3.3], ['workshop', 3.6, 3.5, 3.3], ['radio', 7.2, 3.35, 3.3],
  ['bunk', 10.8, 3.15, 3.3], ['watch', 14.4, 2.95, 3.3], ['service', 18, 2.8, 3.3], ['lamp', 21.6, 2.6, 4.5],
].map(([id, y, r, h]) => ({ id, y: y + TOP, r, h }));
export const LAMP_Y = TOP + 21.6 + 1.9;      // centre of the lens
export const outerRadius = (y) => 3.4 + 1.1 * Math.pow(1 - Math.min(1, Math.max(0, (y - TOP) / 21.6)), 1.7);
// Stairs: half a turn per floor, hugging the inner wall, turning clockwise seen from above. Angle 0 = north.
// The ramp from floor i to i+1 starts at angle STAIR0 + i*PI. Floor 0 is the kitchen.
export const STAIR0 = Math.PI * 1.15, STAIR_W = 1.1, FLOOR_H = 3.6;
export const MIRROR_FLOORS = ['workshop', 'bunk', 'service'];
export const LOW_TIDE = { 1: [7.5, 9], 2: [6, 7.5], 3: null, 4: [3, 7], 5: [0, 2] };
export const FAR_ISLAND = [0, 2000, 1600, 900, 700, 400];
export const BREATH = [0, 11, 11, 7, 20, 4];
export const WRECK_ROW = { from: [-6, 50], to: [95, 93] };
