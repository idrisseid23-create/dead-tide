// The last minute of his night, as the radio heard it: his steps, the doors, the lamp, the bell, the flashlight. Only names and times, never real sound.
// makeTape(ctx) -> { door(open 0..1) every step; take() -> [{name, gain, gap}] the minute squeezed to about fifteen seconds, oldest first }
const STEP = { sand: 'sand', shell: 'shell', rock: 'rock', grass: 'grass', wood: 'wood', metal: 'metal', grating: 'metal', water: 'water', dirt: 'grass' };
export function makeTape(ctx) {
  const N = 120, ring = Array.from({ length: N }, () => ({ name: '', gain: 0, t: -999 })), bus = ctx.bus, now = () => ctx.time.now; let i = 0;
  const put = (name, gain) => { const r = ring[i++ % N]; r.name = name; r.gain = gain; r.t = now(); };
  bus.on('step', (d) => put('step_' + (STEP[d?.surface] || 'stone'), d?.run ? .8 : .6)); bus.on('lamp:on', () => put('lamp_on', .8)); bus.on('lamp:off', () => put('lamp_off', .8)); bus.on('bell', (d) => { if (!d?.fake) put('bell_beach', .5); }); bus.on('player:flash', () => put('click', .7)); bus.on('bulb:in', () => put('bulb_screw', .7)); bus.on('body:stored', () => put('sheet', .8));
  let was = 0;
  return {
    door(k) { const o = k > .5 ? 1 : 0; if (o !== was) { was = o; put(o ? 'door_open' : 'door_close', .9); } },
    take() {
      const t0 = now() - 60, all = ring.filter(r => r.t > t0).sort((a, b) => a.t - b.t), keep = []; let walk = 0; for (const r of all) { if (/^step/.test(r.name)) { if (++walk > 5) continue; } else walk = 0; keep.push(r); }   // five steps, then the next thing that was not a step
      const list = keep.slice(-24); return list.map((r, k) => ({ name: r.name, gain: r.gain, gap: k ? Math.min(1.1, Math.max(.28, r.t - list[k - 1].t)) : .6 }));
    },
  };
}
