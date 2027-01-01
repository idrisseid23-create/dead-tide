// How brightly each room burns: lamp handles for the light system, glow of bulbs, coals and dials, and the scale of the baked light.
// A room follows the generator until set(id, 0..1) fixes it. set(id, null) lets it go again.
import * as THREE from 'three'; import { TILE_OF } from './tower-mats.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const FALL = { kitchen: [['light_kitchen', '#FFC58C', 11, 'bulb', .6]], workshop: [['light_workshop', '#FFC58C', 12, 'bulb', .6]], radio: [['light_radio', '#FFC58C', 6, 'bulb', .5]], bunk: [['light_night', '#6C93E8', 4.2, 0, .3]], watch: [['light_watch', '#FFC58C', 5.5, 'bulb', .5]], service: [['light_service', '#FFC58C', 9, 'gen', .6]], lamp: [] };
export function makeLight(ctx, { mats, info, anchors, parts, objects, api }) {
  const S = ctx.state, set = {}, cur = {}, lamps = [], U = mats?.U, inv = new THREE.Matrix4(), v = new THREE.Vector3(), L8 = ['cellar', 'kitchen', 'workshop', 'radio', 'bunk', 'watch', 'service', 'lamp'], maxL = new Array(8).fill(1.5), maxD = new Array(8).fill(.3), avgL = L8.map(() => new THREE.Vector3(.2, .14, .09)), avgD = L8.map(() => new THREE.Vector3(.1, .1, .1)), stoveAvg = new THREE.Vector3();
  let dimTo = 1, dimLeft = 0, dimNow = 1, power = 1, stove = null, seen = false; const src = {};
  if (info?.lamps) for (const r in info.lamps) src[r] = info.lamps[r].map(l => [l.at, l.color, l.cd, l.flicker, l.halo]); else Object.assign(src, FALL);
  if (info) { info.max_lit?.forEach((m, i) => { maxL[i] = m; }); info.max_dark?.forEach((m, i) => { maxD[i] = m; }); for (const r in info.rooms) { const i = TILE_OF[r], q = info.rooms[r]; if (q.lit) (r === 'cellar' ? stoveAvg : avgL[i]).fromArray(q.lit); if (q.dark) avgD[i].fromArray(q.dark); } avgL[0].set(0, 0, 0); }
  for (const r of L8) cur[r] = 0;

  function lampsIn() { // the light system starts after the tower, so ask at the first update
    seen = true; const mk = ctx.sys.lights?.practical; for (const r in src) for (const [at, color, cd, flicker, halo] of src[r]) { if (r === 'lamp') continue; const a = anchors.get(at); if (!a) continue; const b = parts.bulbs.find(q => 'light_' + q.n === at), pos = b ? b.light : a.p; lamps.push({ r, t: TILE_OF[r], cd, rest: a.p.clone(), h: mk ? mk({ pos, color, intensity: 0, flicker, room: r, range: 7, halo }) : null }); }
    const st = (info?.stove?.[0]) || { at: 'stove_light', color: '#FF7A30', cd: 5.5 }, a = anchors.get(st.at); if (a) stove = { r: 'kitchen', t: 1, cd: st.cd, rest: a.p.clone(), h: mk ? mk({ pos: a.p, color: st.color, intensity: 0, flicker: 'fire', room: 'kitchen', range: 6, halo: .35 }) : null };
    if (ctx.sys.lights?.lens) lamps.push({ r: 'lamp', t: 7, cd: 26, rest: new THREE.Vector3(0, ctx.map.LAMP_Y, 0), h: ctx.sys.lights.lens, own: false });
  }
  const wanted = (r) => { if (api.lightOff[r]) return 0; if (r in set) return set[r]; if (r === 'cellar' || r === 'lamp') return 0; return power; };
  function fixed(dt) {
    const L = S.lamp, run = L.gen !== false && L.fuel > 0 ? 1 : 0, t = ctx.time.now, bad = L.fault ? .55 + .45 * Math.sin(t * 9) * Math.sin(t * 2.3) : 1; power += (run * clamp(bad, .12, 1) - power) * Math.min(1, dt * (run ? 5 : 1.6));
    if (dimLeft > 0) { dimLeft -= dt; if (dimLeft <= 0) dimTo = 1; } dimNow += (dimTo - dimNow) * Math.min(1, dt * 12); for (let i = 0; i < 8; i++) { const r = L8[i]; cur[r] += (wanted(r) * dimNow - cur[r]) * Math.min(1, dt * 9); }
  }
  function update() {
    if (!seen) lampsIn(); const E = S.env, n = S.run.night || 1, fire = n === 5 || S.flood.on && S.flood.y > .5 ? 0 : (set.stove ?? 1);
    for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; if (l.own !== false && l.h) l.h.intensity = l.cd * cur[l.r]; } if (stove?.h) stove.h.intensity = stove.cd * fire;
    if (!mats) return; const t = ctx.time.now, flick = (l) => !l.h ? 1 : l.h.intensity > .003 && l.h.now !== undefined ? l.h.now / Math.max(.01, l.cd) : 0;
    for (let i = 0; i < 8; i++) { U.uL.value[i].set(0, 0, 0); U.uAvgL.value[i].set(0, 0, 0); U.uDk.value[i].setScalar(maxD[i]); U.uAvgD.value[i].copy(avgD[i]); }
    for (let i = 0; i < lamps.length; i++) { const l = lamps[i]; let k = ctx.sys.lights ? flick(l) : cur[l.r]; if (i && lamps[i - 1].t === l.t) continue; U.uL.value[l.t].setScalar(maxL[l.t] * k); U.uAvgL.value[l.t].copy(avgL[l.t]).multiplyScalar(k); }
    const f = stove ? (ctx.sys.lights ? flick(stove) : fire) * (stove.h ? 1 : .9) : 0; U.uStove.value.setScalar(maxL[0] * f); U.uAvgL.value[1].addScaledVector(stoveAvg, f);
    // sky through the windows, from the light system's own sky; lightning makes it jump
    const he = ctx.sys.lights?.hemi; if (he) U.uSky.value.set(he.color.r, he.color.g, he.color.b).multiplyScalar(he.intensity * .5); else U.uSky.value.set(.15, .3, .33).multiplyScalar(.05); U.uSky.value.multiplyScalar(S.player.room && S.player.room !== 'outside' ? 1.9 : 1); // that sky is turned down indoors; the baked one already is
    inv.copy(ctx.camera.matrixWorld).invert(); for (let i = 0; i < 4; i++) U.uRest.value[i].w = 0;
    for (let i = 0; i <= lamps.length; i++) { const l = i < lamps.length ? lamps[i] : stove, s = l?.h?.slot; if (s === undefined || s < 0 || s > 3) continue; v.copy(l.rest).applyMatrix4(inv); U.uRest.value[s].set(v.x, v.y, v.z, l.t + 1); }
    const G = mats.glow, me = UPof(S.player.room), b = me && me in cur ? cur[me] : .9; G.glow_bulb.setRGB(34, 20, 9).multiplyScalar(.0006 + Math.pow(b, 1.6)); G.glow_coal.setRGB(7.5, 1.7, .22).multiplyScalar(fire * (.8 + .25 * Math.sin(t * 2.1) * Math.sin(t * 3.7) + .12 * Math.sin(t * 11)) + .004);
    G.glow_radio.setRGB(2.6, 1.7, .8).multiplyScalar(.001 + cur.radio * (S.run.night === 4 ? .3 : 1)); G.glow_night.setRGB(3.2, 6.2, 16).multiplyScalar(.0004 + cur.bunk); const lv = S.lamp.shown ?? S.lamp.level; G.glow_lamp.setRGB(90, 76, 50).multiplyScalar(lv * lv); U.uLamp.value = Math.pow(clamp(lv), 1.2); { const b = S.lamp.beam, c = Math.cos(b.pitch || 0); U.uBeam.value.set(Math.sin(b.yaw || 0) * c, Math.sin(b.pitch || 0), -Math.cos(b.yaw || 0) * c); } G.glow_window.setRGB(.62, .36, .17); for (let i = 1; i < 7; i++) U.uWin.value[i - 1] = cur[L8[i]] * (i === 4 ? .12 : 1) + (i === 1 ? .22 * fire : 0);
    U.uFlood.value = S.flood.on ? ctx.map.TOP + S.flood.y : -99; U.uWet.value = S.weather.wet || 0; U.uTime.value = t; U.uRain.value = S.weather.rain || 0;
    const p = S.lamp.panes; if (p) for (let i = 0; i < 8; i++) U.uPanes.value[i] = clamp(p[i] + (S.lamp.dirt || 0) * .3);
  }
  const UPof = (r) => r;
  return { fixed, update, set(id, k) { if (k == null) delete set[id]; else set[id] = clamp(+k); }, level: (id) => id === 'lamp' ? S.lamp.level : cur[id] ?? 0, dim(to = .5, s = 1) { dimTo = clamp(to); dimLeft = s; }, reset() { for (const k in set) delete set[k]; dimTo = dimNow = 1; dimLeft = 0; }, lamps, cur };
}
