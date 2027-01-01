import {
  __export
} from "./part-M3WFDSJA.js";

// js/core/map.js
var map_exports = {};
__export(map_exports, {
  BEACH: () => BEACH,
  BREATH: () => BREATH,
  FAR_ISLAND: () => FAR_ISLAND,
  FLOOR_H: () => FLOOR_H,
  LAMP_Y: () => LAMP_Y,
  LOW_TIDE: () => LOW_TIDE,
  MIRROR_FLOORS: () => MIRROR_FLOORS,
  PATHS: () => PATHS,
  PLACES: () => PLACES,
  ROOMS: () => ROOMS,
  STAIR0: () => STAIR0,
  STAIR_W: () => STAIR_W,
  TOP: () => TOP,
  WRECK_ROW: () => WRECK_ROW,
  outerRadius: () => outerRadius
});
var TOP = 7.2;
var BEACH = { x: 39, z: 12, len: 33, width: 12 };
var PLACES = {
  tower: [0, 0, 7.2, 6.5],
  door: [0, 7, 7.2, 2],
  dockHead: [-6, 31, 1.9, 2.6],
  boat: [-6, 49, 0, 0],
  boathouse: [35, -9, 1.8, 6],
  shed: [-24, -3, 6.6, 4.6],
  horn: [25, 31, 4.2, 4],
  mast: [-13, 15, 7.8, 2],
  graves: [-22, -25, 7.8, 6],
  hole: [-7, -18, 7.5, 1.6],
  cottage: [18, -21, 6, 5.4],
  pools: [12, -39, 0.35, 0],
  throat: [-13, -40, 0.3, 0],
  derrick: [7, 22, 6.6, 2.2],
  wreck: [99, 99, 0, 0],
  beach: [39, 12, 1.2, 0],
  bell: [33.2, 5, 2.1, 0.8]
};
var PATHS = [
  [[0, 7], [-2, 15], [-5, 24], [-6, 31]],
  [[0, 7], [-6, 6], [-9.5, 2], [-17, -1], [-21, -2]],
  [[0, 7], [8, 9], [20, 10], [33, 12]],
  [[33, 12], [32.5, 3], [33, -3.5]],
  [[0, 7], [8, 9], [15, 20], [22.5, 29]],
  [[0, 7], [3.5, 15], [6.5, 20]],
  [[-2, 15], [-8, 15.5], [-12, 15]],
  [[-9.5, 2], [-9, -8], [-8.5, -16]],
  [[-9, -8], [-15, -17], [-20, -21]],
  [[8, 9], [10.5, 0], [13, -10], [16, -17]]
];
var ROOMS = [
  // id, floor y above the kitchen floor, inner radius
  ["cellar", -4.5, 3.7, 3.6],
  ["kitchen", 0, 3.7, 3.3],
  ["workshop", 3.6, 3.5, 3.3],
  ["radio", 7.2, 3.35, 3.3],
  ["bunk", 10.8, 3.15, 3.3],
  ["watch", 14.4, 2.95, 3.3],
  ["service", 18, 2.8, 3.3],
  ["lamp", 21.6, 2.6, 4.5]
].map(([id, y, r, h]) => ({ id, y: y + TOP, r, h }));
var LAMP_Y = TOP + 21.6 + 1.9;
var outerRadius = (y) => 3.4 + 1.1 * Math.pow(1 - Math.min(1, Math.max(0, (y - TOP) / 21.6)), 1.7);
var STAIR0 = Math.PI * 1.15;
var STAIR_W = 1.1;
var FLOOR_H = 3.6;
var MIRROR_FLOORS = ["workshop", "bunk", "service"];
var LOW_TIDE = { 1: [7.5, 9], 2: [6, 7.5], 3: null, 4: [3, 7], 5: [0, 2] };
var FAR_ISLAND = [0, 2e3, 1600, 900, 700, 400];
var BREATH = [0, 11, 11, 7, 20, 4];
var WRECK_ROW = { from: [-6, 50], to: [95, 93] };

export {
  TOP,
  PLACES,
  PATHS,
  ROOMS,
  LAMP_Y,
  outerRadius,
  STAIR0,
  FLOOR_H,
  MIRROR_FLOORS,
  LOW_TIDE,
  BREATH,
  map_exports
};
