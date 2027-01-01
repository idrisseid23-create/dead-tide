// The places the looks tests stand at.
// name: [night, hour, x, y (null = ground), z, yaw, pitch, options]
export const VIEWS = {
  beachback: [1, .5, 43, null, 16, -72, 12], beachsea: [1, .5, 33.5, null, 14, 85, -5], dock: [1, .5, -6, null, 30, 180, -4], dockback: [1, .5, -6, 1.9, 44, 8, 16], kitchen: [1, .5, 1.9, 7.2, 1.9, -46, -5], door: [1, .5, 1.5, null, 15, -8, 8],
  lamp: [1, .5, 1.9, 28.8, .9, 97, -12], balcony: [1, .5, 3.4, 28.8, 1.2, 75, -24], path: [1, .5, 12, null, 13, 100, -3], far: [1, .5, 24, null, 30, -40, 12], bunk: [1, .5, -1.2, 18, 1, 52, -5], radio: [1, .5, -1.2, 14.4, 1, 52, -5],
  storm: [3, 3, 33.5, null, 16, 40, -6, { storm: 1, bodies: 10 }], stormback: [3, 3, 41, null, 18, -65, 6, { storm: 1, bodies: 10 }], stormlamp: [3, 3, 1.9, 28.8, .9, 97, -20, { storm: 1, bodies: 10 }],
  graves: [2, 2, -16, null, -19, -43, -3], cliffs: [2, 2, -34, null, 8, -20, -3], boathouse: [2, 2, 30, null, -2, 135, 1],
};
