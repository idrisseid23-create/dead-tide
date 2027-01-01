// Where each picture sits on the 2048 prop sheet. Same table as tools/blender/tower_atlas.py.
const AT = { portraits: [0, 0, 1280, 1024], hand: [1536, 1920, 128, 128], scratch: [1536, 1792, 512, 128], tally: [0, 1792, 1024, 256] };
// inset trims a share of every side, so neighbours never bleed in
export function rect(n, inset = 0) { let [x, y, w, h] = AT[n]; x += w * inset; y += h * inset; w *= 1 - 2 * inset; h *= 1 - 2 * inset; return [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]; }
