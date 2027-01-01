// Where each picture sits on the 2048 prop sheet. Same table as tools/blender/tower_atlas.py.
const AT = { portraits: [0, 0, 1280, 1024], hand: [1536, 1920, 128, 128], scratch: [1536, 1792, 512, 128], tally: [0, 1792, 1024, 256] };
export function rect(n) { const [x, y, w, h] = AT[n]; return [x / 2048, 1 - (y + h) / 2048, (x + w) / 2048, 1 - y / 2048]; }
