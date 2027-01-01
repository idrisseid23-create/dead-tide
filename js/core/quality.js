// Quality levels. Budgets are from PROMPT.md B12. `render/governor.js` moves `scale`, `vol` and friends at run time.
export const LEVELS = {
  low: { name: 'low', scale: .7, minScale: .6, maxDpr: 1, vol: 16, volScale: .25, shadows: 1, beamMap: 1024, flashMap: 512, moonMap: 0, rain: 1500, sand: 1, sea: 96, ssr: false, bloom: true, cloth: false, skinned: 4, grass: .25, far: 260, calls: 200, tris: 350e3 },
  medium: { name: 'medium', scale: .9, minScale: .75, maxDpr: 1.25, vol: 22, volScale: .5, shadows: 2, beamMap: 2048, flashMap: 1024, moonMap: 1024, rain: 3500, sand: 2, sea: 160, ssr: false, bloom: true, cloth: true, skinned: 6, grass: .6, far: 400, calls: 350, tris: 800e3 },
  high: { name: 'high', scale: 1, minScale: .8, maxDpr: 1.5, vol: 32, volScale: .5, shadows: 3, beamMap: 2048, flashMap: 1024, moonMap: 2048, rain: 6000, sand: 2, sea: 224, ssr: true, bloom: true, cloth: true, skinned: 10, grass: 1, far: 600, calls: 600, tris: 1.8e6 },
};
