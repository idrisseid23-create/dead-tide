// 3D sound. Plays the packed effects in assets/audio/fx (fx.json: name -> [file, start, length, loop]).
// play(name,{pos,gain,rate,bus,loop,delay,ref}) -> handle{stop(fade),gain,pos,rate}; amb(name,gain); duck(s); hush(s); playBuffer(buf,{offset,duration,pos,gain,bus,loop})
// "step_sand" picks one of step_sand1..5, never the same twice running. With no sound device everything still returns a dummy handle.
// hush(s) takes sounds away in order: the gulls at once, then the wind and the sea, then the lamp's hum. beds {gull, wind, hum} 0..1 says how much is left.
// Loud scares (bus 'scare') are loud once a run each: the first grab, the Diver's face, the first broken window. After that they are ordinary sounds.
// Breath, heart, gulls, dragging and knocks are in audio-life.js, the accordion tune in music.js. With ?debug, log [{t,n,g,b}] lists every sound asked for, heard or not.
import { createLife } from './audio-life.js'; import { createMusic } from './music.js';
const BUSES = ['fx', 'amb', 'voice', 'scare', 'ui'];
// names other systems may use -> names that exist
const ALIAS = { footstep: 'step_rock', knuckles: 'wood_knock', door_knock: 'knock_door', knock: 'knock_door', knock_floor: 'knock_cellar', cellar_knock: 'knock_cellar', bell: 'bell_beach', beach_bell: 'bell_beach', splash: 'splash_small', fuel_pour: 'pour', pour_fuel: 'pour', starter: 'starter', starter_pull: 'starter', generator_start: 'gen_start', gen_stop: 'gen_die', generator_die: 'gen_die', foghorn: 'horn_fog', fog_horn: 'horn_fog', ship_horn: 'horn_ship', echo: 'horn_echo', horn_fake: 'horn_wrong', thunder: 'thunder_far', bulb_pop: 'bulb_break', bulb_burst: 'bulb_break', bulb_change: 'bulb_screw', glass_clean: 'wipe', clean_glass: 'wipe', write: 'pen', page: 'page', shop_buy: 'coin', cash: 'coin', money: 'coin', hit: 'hit_wet', body_hit: 'hit_wet', swing: 'swing', gun: 'shotgun', drag: 'drag_sand', body_drag: 'drag_sand', climber_click: 'climb', climb_click: 'climb', climber: 'dead_moan', gull: 'gull', flashlight: 'click', lever: 'switch', lock: 'switch', unlock: 'switch', wheel: 'winch', padlock: 'chain', sheets: 'sheet', eat: 'can', heartbeat: 'heart', whale: 'deep_breath', oars: 'oar', hurt: 'gasp', lamp_switch: 'lamp_on', tide_whistle: 'whistle', water_under: 'bubbles', hit_body: 'body_drop', drag_start: 'cloth', door_front: 'door_open', sheets_up: 'sheet' };
const REF = { whistle: 14, wave_burst: 12, wave_big: 24, bell_hand: 5, fall_sea: 8, bell_beach: 9, horn_ship: 26, tower_groan: 20, crowd_panic: 5, door_iron: 4, hammer: 3.5, splash_big: 5 }, LOUD = { sting_grab: 1, sting_diver: 1, glass_break: 1 };   // how far off a sound is still near
const SIDE = 6;   // dB taken from the ear turned away, for a sound straight out to the side. The browser's HRTF alone leaves only 2 dB between the ears below 300 Hz (knocks, steps, engines, the lamp) and 5 for the bell: true to life, but too little to point at with your eyes shut
export default function create(ctx) {
  const { state, bus, settings, THREE } = ctx, off = !!ctx.flags.nodraw && !ctx.flags.hear;
  let ac = null, master, lim, ambLP, idx = {}, count = {}, bufs = {}, bus_ = {}, irs = {}, curIR = null, hushT = 0, hushAge = 0, hushLen = 0, duckT = 0, ready = false, life = null, music = null; const H = { gull: 1, wind: 1, hum: 1 }, log = [];
  const last = {}, live = [], ambs = new Map(), unknown = new Set(), heard = {}, L = { p: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3(), r: new THREE.Vector3() }, tmp = new THREE.Vector3(); // note: the listener is the camera
  const dummy = () => ({ stop() {}, set gain(v) {}, get gain() { return 0; }, set rate(v) {}, set pos(v) {}, dead: true });
  const mulberry = ctx.rng; let soundSeed = 7; const rnd = () => (soundSeed = (soundSeed * 16807) % 2147483647) / 2147483647; // its own stream, so sound never changes the night
  function start() {
    if (ac || off) return;
    const AC = window.AudioContext || window.webkitAudioContext; try { ac = new AC({ latencyHint: 'interactive', sampleRate: 48000 }); } catch { try { ac = new AC(); } catch { ac = null; return; } }   // 48000 on every machine: at the low rates of a phone headset the HRTF loses the near ear
    master = ac.createGain(); lim = ac.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .18; lim.knee.value = 6; const out = ac.createGain(), soft = ac.createWaveShaper(), bend = new Float32Array(4097); out.gain.value = .5 * .71;   // .71: the limiter adds 3 to 4 dB of its own; taken off again, a quiet night is near -20 LUFS
    for (let i = 0; i < 4097; i++) { const x = (i - 2048) / 1024, q = Math.abs(x); bend[i] = q <= .8 ? x : Math.sign(x) * (.8 + .17 * Math.tanh((q - .8) / .17)); } soft.curve = bend;   // what slips past the limiter in its first two milliseconds bends over at .97 instead of being cut off at 1; below .8 nothing is touched (the curve covers -2 to 2, hence the .5)
    master.connect(lim).connect(out).connect(soft).connect(ac.destination);
    ambLP = ac.createBiquadFilter(); ambLP.type = 'lowpass'; ambLP.frequency.value = 18000; ambLP.connect(master);
    for (const b of BUSES) { bus_[b] = ac.createGain(); bus_[b].connect(b === 'amb' ? ambLP : master); }
    for (const [k, d, cut, g] of [['stone', 1.5, 2600, .32], ['cellar', 2.6, 1100, .5], ['wood', .5, 4200, .2], ['small', .7, 3200, .24], ['outside', .9, 900, .05]]) { // room echoes made from noise
      const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const a = b.getChannelData(c); let y = 0; const k1 = 1 - Math.exp(-6.283 * cut / ac.sampleRate); for (let i = 0; i < n; i++) { y += ((rnd() * 2 - 1) - y) * k1; a[i] = y * Math.exp(-6.9 * i / n) * (i < 200 ? i / 200 : 1); } }
      const cv = ac.createConvolver(); cv.buffer = b; const o = ac.createGain(); o.gain.value = g; cv.connect(o); irs[k] = { cv, o, on: false };
    }
    volumes();
  }
  const volumes = () => { if (!ac) return; master.gain.value = settings.master; bus_.voice.gain.value = settings.voice * .74; bus_.scare.gain.value = settings.scareVol; bus_.fx.gain.value = .9; bus_.ui.gain.value = .5; };
  function room(k) { if (!ac || curIR === k) return; const a = irs[curIR], b = irs[k]; if (a) { bus_.fx.disconnect(a.cv); bus_.voice.disconnect(a.cv); const o = a.o; setTimeout(() => { if (curIR !== a.k) try { o.disconnect(); } catch {} }, 3000); } bus_.fx.connect(b.cv); bus_.voice.connect(b.cv); b.o.connect(master); b.k = k; curIR = k; }
  const resolve = (n) => { if (idx[n]) return n; let c = count[n]; if (!c && ALIAS[n]) { n = ALIAS[n]; if (idx[n]) return n; c = count[n]; } if (!c) { const b = n.replace(/\d+$/, ''); if (idx[b]) return b; if (count[b]) { n = b; c = count[b]; } else return null; } let k = 1 + Math.floor(rnd() * c); if (k === last[n] && c > 1) k = k % c + 1; last[n] = k; return n + k; };
  const IN = (r) => r && r !== 'outside'; // inside the tower
  function muffle(pos) { // how much the walls take off: returns a low-pass cut-off in Hz
    const here = state.player.room, there = ctx.sys.tower?.roomAt?.(pos) ?? 'outside'; if (here === there) return 20000;
    if (IN(here) && IN(there)) { const dy = Math.abs(pos.y - L.p.y); return dy < 5.5 ? 2600 : dy < 9 ? 1100 : 500; } // through floors and the shaft
    if (here === 'lamp' || there === 'lamp') return 2600; return state.door.open > .3 && (here === 'kitchen' || there === 'kitchen') ? 5000 : 650;
  }
  function ears(v, tc) { // the head's shadow: the ear turned away hears less, at every pitch
    const s = ((v.p.x - L.p.x) * L.r.x + (v.p.y - L.p.y) * L.r.y + (v.p.z - L.p.z) * L.r.z) / Math.max(.6, v.p.distanceTo(L.p)); if (tc && Math.abs(s - v.side) < .01) return; v.side = s;
    const k = 10 ** (-SIDE * Math.abs(s) / 20), l = s > 0 ? k : 1, r = s > 0 ? 1 : k; if (tc) { const t = ac.currentTime; v.el.gain.setTargetAtTime(l, t, tc); v.er.gain.setTargetAtTime(r, t, tc); } else { v.el.gain.value = l; v.er.gain.value = r; }
  }
  function spawn(buffer, off_, dur, loop, o) {
    const src = ac.createBufferSource(); src.buffer = buffer; const g = ac.createGain(), v = { src, g, want: o.gain ?? 1, p: null, pn: null, lp: null, until: 0, dead: false };
    src.playbackRate.value = o.rate ?? 1; if (loop) { src.loop = true; src.loopStart = off_; src.loopEnd = off_ + dur; } src.connect(g); g.gain.value = v.want;
    let out = g, delay = o.delay || 0; const b = bus_[o.bus || 'fx'] || bus_.fx;
    if (o.pos) {
      v.p = new THREE.Vector3().copy(o.pos); const pn = v.pn = ac.createPanner(); pn.panningModel = 'HRTF'; pn.distanceModel = 'inverse'; pn.refDistance = o.ref ?? 3; pn.rolloffFactor = o.roll ?? 1.1; pn.maxDistance = 4000; pn.positionX.value = v.p.x; pn.positionY.value = v.p.y; pn.positionZ.value = v.p.z;
      const lp = v.lp = ac.createBiquadFilter(); lp.type = 'lowpass'; const d = v.p.distanceTo(L.p); lp.frequency.value = Math.min(muffle(v.p), 22000 / (1 + d / 90)); g.connect(lp); lp.connect(pn); const sp = ac.createChannelSplitter(2), m = ac.createChannelMerger(2), el = v.el = ac.createGain(), er = v.er = ac.createGain(); pn.connect(sp); sp.connect(el, 0); sp.connect(er, 1); el.connect(m, 0, 0); er.connect(m, 0, 1); ears(v, 0); out = m; if (!loop && d > 15) delay += d / 343;
    }
    out.connect(b); const t = ac.currentTime + delay; if (loop) src.start(t, off_ + rnd() * dur * .9); else { src.start(t, off_, dur); }
    v.end = loop ? 1e9 : t + dur / (o.rate ?? 1) + .05; src.onended = () => { v.dead = true; try { out.disconnect(); g.disconnect(); } catch {} };
    live.push(v); if (live.length > 48) { const k = live.findIndex(x => !x.src.loop); if (k >= 0) { try { live[k].src.stop(); } catch {} live.splice(k, 1); } }
    return {
      stop(f = .08) { if (v.dead) return; v.dead = true; const n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + f); try { src.stop(n + f + .02); } catch {} },
      get gain() { return v.want; }, set gain(x) { v.want = x; g.gain.setTargetAtTime(x, ac.currentTime, .05); }, set rate(x) { src.playbackRate.setTargetAtTime(x, ac.currentTime, .05); }, set pos(p) { v.p?.copy(p); }, get dead() { return v.dead; },
    };
  }
  const api = {
    loudDone: (b) => !!(heard[b] || state.run.loud?.[b]), unknown, beds: H, log, get layers() { const o = {}; for (const [k, h] of ambs) o[k] = h.gain; for (const k in loops) o[k] = loops[k].gain; return o; }, get context() { return ac; }, get buses() { return bus_; }, resolve,
    async init() {
      idx = (await ctx.assets.json('assets/audio/fx/fx.json')) || {}; const files = new Set();
      for (const k in idx) { files.add(idx[k][0]); const m = k.match(/^(.*?)(\d+)$/); if (m) count[m[1]] = Math.max(count[m[1]] || 0, +m[2]); }
      start(); if (!ac) return;
      const load = (g) => ctx.assets.track(fetch(`assets/audio/fx/${g}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { bufs[g] = b; }).catch(e => { ctx.assets.missing.push('sound ' + g); }));
      await Promise.all([...files].map(load)); ready = true;
      const wake = () => { if (ac.state !== 'running') ac.resume().catch(() => {}); }; for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, wake, { passive: true }); wake();
      document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend().catch(() => {}); else wake(); });   // the page is hidden: the game waits, and so does its sound
    },
    play(name, o = {}) {
      const n = resolve(name); if (!n) { if (!unknown.has(name)) { unknown.add(name); console.warn('[audio] no sound called', name); } return dummy(); }
      if (o.bus === 'scare') { const b = n.replace(/\d+$/, ''); if (LOUD[b] && !api.loudDone(b)) (state.run.loud ||= {})[b] = heard[b] = 1; else o = { ...o, bus: 'fx', gain: (o.gain ?? 1) * .4 }; }
      if (ctx.flags.debug && log.length < 20000) log.push({ t: +ctx.time.now.toFixed(2), n, g: o.gain ?? 1, b: o.bus || 'fx' });
      const [f, s, d, lo] = idx[n]; if (!ready || !bufs[f]) return dummy(); if (o.pos && o.ref === undefined) { const q = REF[n.replace(/\d+$/, '')]; if (q) o = { ...o, ref: q }; } const vary = o.rate ?? (/^(step|climb|drip|hit|splash|knock_door|cloth|creak)/.test(n) ? .94 + rnd() * .12 : 1); return spawn(bufs[f], s, d, o.loop ?? !!lo, { ...o, rate: vary });
    },
    playBuffer(buffer, o = {}) { if (!ac || !buffer) return dummy(); const q = o.offset || 0; return spawn(buffer, q, o.duration ?? buffer.duration - q, !!o.loop, o); },
    amb(name, gain) { // a looping bed that is always running; only its loudness changes
      let h = ambs.get(name); if (!h) { if (gain <= .002 || !ready) return; h = api.play(name, { bus: 'amb', gain: 0, loop: true }); if (h.dead) return; ambs.set(name, h); } if (Math.abs(h.gain - gain) > .004) h.gain = gain;
    },
    duck(s = 2) { duckT = Math.max(duckT, s); }, hush(s = 3) { if (hushT <= 0) { hushAge = 0; hushLen = s; } hushT = Math.max(hushT, s); life?.still(); }, hushed: () => hushT > 0,
    update(dt) {
      if (!ready) return; const cam = ctx.camera, l = ac.listener, t = ac.currentTime; cam.getWorldPosition(L.p); const e = cam.matrixWorld.elements; L.f.set(-e[8], -e[9], -e[10]).normalize(); L.u.set(e[4], e[5], e[6]).normalize(); L.r.set(e[0], e[1], e[2]).normalize();   // his eyes, wherever the camera hangs
      if (l.positionX) { l.positionX.value = L.p.x; l.positionY.value = L.p.y; l.positionZ.value = L.p.z; l.forwardX.value = L.f.x; l.forwardY.value = L.f.y; l.forwardZ.value = L.f.z; l.upX.value = L.u.x; l.upY.value = L.u.y; l.upZ.value = L.u.z; } else { l.setPosition(L.p.x, L.p.y, L.p.z); l.setOrientation(L.f.x, L.f.y, L.f.z, L.u.x, L.u.y, L.u.z); }
      for (let i = live.length - 1; i >= 0; i--) { const v = live[i]; if (v.dead || t > v.end) { live.splice(i, 1); continue; } if (v.pn) ears(v, .02); if (v.pn && (i + ctx.time.frame) % 6 === 0) { v.pn.positionX.value = v.p.x; v.pn.positionY.value = v.p.y; v.pn.positionZ.value = v.p.z; v.lp.frequency.setTargetAtTime(Math.min(muffle(v.p), 22000 / (1 + v.p.distanceTo(L.p) / 90)), t, .12); } }
      // ---- beds follow the weather brain and where you stand. trim: measured, so that a quiet night sits near -20 LUFS and a storm is louder without drowning the voices
      const w = state.weather, P = state.player, r = P.room, inT = IN(r), lampR = r === 'lamp', under = P.inWater > .9 || P.caught > 0, quiet = duckT > 0 ? .45 : 1, paused = state.paused ? .25 : 1;
      room(under ? 'cellar' : r === 'cellar' ? 'cellar' : r === 'boathouse' || r === 'shed' || r === 'cottage' ? 'wood' : lampR || r === 'radio' ? 'small' : inT ? 'stone' : 'outside');
      ambLP.frequency.setTargetAtTime(under ? 240 : lampR ? 2600 : inT ? 750 : r === 'boathouse' || r === 'shed' ? 1500 : 18000, t, .15); bus_.fx.gain.setTargetAtTime((under ? .35 : .9) * (paused), t, .1);
      const h = Math.max(0, L.p.y), near = 1 / (1 + Math.max(0, h - 4) / 22), st = w.storm, trim = .85 * (1 - .42 * st), q = trim * quiet * paused * H.wind, sea = trim * quiet * paused * (.06 + .94 * (.3 * H.hum + .7 * H.wind)), A = api.amb, wd = Math.min(1, (w.wind + (w.gust || 0)) / 26);
      A('sea_calm', (1 - st) * .75 * near * sea); A('sea_storm', st * .95 * near * sea); A('wind_low', (.12 + wd * .8) * q); A('wind_howl', Math.max(0, wd - .25) * 1.1 * (h > 12 ? 1.2 : .8) * q); A('wind_gap', inT && !lampR ? wd * .5 * q : 0);
      A('rain_light', Math.min(1, w.rain * 2) * (1 - w.rain * .6) * (inT ? .3 : .7) * q); A('rain_heavy', w.rain ** 1.5 * (inT ? .3 : .9) * q); A('rain_glass', inT ? w.rain * (lampR ? 1 : .5) * q : 0); A('room_tone', inT ? .6 * quiet * paused * H.hum : 0); A('underwater', under ? .9 : 0); A('tower_groan', inT ? (.1 + st * .7) * q : 0);
      loopAt('hum', 'lamp_hum', lampPos, state.lamp.level > .01 ? .12 + .42 * state.lamp.level : 0, .62 + .38 * state.lamp.level, 2.2); loopAt('gen', 'generator', shedPos, state.lamp.gen !== false && state.lamp.fuel > 0 && state.lamp.on ? 1 : 0, 1, 4); loopAt('fire', 'fire', firePos, state.flood.on ? 0 : .8, 1, 1.5); life.update(dt); music.update(dt);
    },
    reset() { hushT = duckT = 0; H.gull = H.wind = H.hum = 1; log.length = 0; life.reset(); music.reset(); },
  };
  const M = ctx.map, lampPos = new THREE.Vector3(0, M.LAMP_Y, 0), shedPos = new THREE.Vector3(M.PLACES.shed[0], 7.4, M.PLACES.shed[1]), firePos = new THREE.Vector3(-2.4, M.TOP + .8, -1.6), loops = {};
  function loopAt(k, name, pos, gain, rate, ref) { let h = loops[k]; gain *= .03 + .97 * H.hum; if (!h || h.dead) { if (gain <= 0) return; h = loops[k] = api.play(name, { pos, gain: 0, loop: true, ref, rate }); if (h.dead) return; } if (Math.abs(h.gain - gain) > .005) h.gain = gain; if (Math.abs((h._r || 0) - rate) > .004) { h.rate = rate; h._r = rate; } }
  // ---- things that always make the same sound
  bus.on('step', (d) => { const s = d.surface, k = d.wet > .6 && s === 'sand' ? 'wetsand' : ({ sand: 'sand', shell: 'shell', rock: 'rock', grass: 'grass', wood: 'wood', metal: 'metal', grating: 'metal', stone: 'stone', water: 'water', floor: 'stone', stair: 'stone', dirt: 'grass' }[s] || 'rock'); api.play('step_' + k, { pos: d.pos, gain: d.run ? .75 : .45, ref: 1.6 }); });
  bus.on('run:new', () => { for (const k in heard) delete heard[k]; });   // dying goes back to a save that may not know about them, so they are remembered here too
  bus.on('bell', (d) => api.play('bell_beach', { pos: tmp.set(M.PLACES.bell[0], 3.4, M.PLACES.bell[1]), gain: 1, ref: 9 }));
  bus.on('thunder', (d) => { const n = (d?.dist ?? 2000) < 900; api.play(n ? 'thunder_near' : 'thunder_far', { gain: n ? .9 : Math.min(.8, 2500 / (d?.dist ?? 2500) * .6), bus: 'fx' }); });
  bus.on('lamp:on', () => api.play('lamp_on', { pos: lampPos, ref: 5 })); bus.on('lamp:off', () => api.play('lamp_off', { pos: lampPos, ref: 5 })); bus.on('bulb:out', () => api.play('bulb_break', { pos: lampPos, ref: 4 }));
  bus.on('enemy:glass', () => api.play('glass_break', { pos: lampPos, ref: 4, bus: 'scare' }));
  bus.on('shop:buy', () => api.play('coin', { bus: 'ui' })); bus.on('gen:fault', () => api.play('gen_die', { pos: shedPos, ref: 6 }));
  let shore = 0; const wp = new THREE.Vector3();
  const away = (k, on, dt) => { H[k] += Math.max(-dt / .5, Math.min(dt / 2.5, (on ? 0 : 1) - H[k])); };   // half a second to go, two and a half to come back
  api.fixed = (dt) => {
    duckT = Math.max(0, duckT - dt); if (hushT > 0) { hushT = Math.max(0, hushT - dt); hushAge += dt; } const on = hushT > 0, gap = Math.min(1.8, hushLen * .2); away('gull', on, dt); away('wind', on && hushAge > gap, dt); away('hum', on && hushAge > gap * 2, dt);
    life.fixed(dt); music.fixed(dt); if (!ready) return; shore -= dt; if (shore <= 0) { shore = 2.6 + rnd() * 2.6 - state.weather.storm * 1.2; const B = M.PLACES.beach; wp.set(B[0] + 4, .2, B[1] + (rnd() - .5) * 26); if (wp.distanceTo(L.p) < 70 && hushT <= 0) api.play('wash', { pos: wp, gain: .5 + state.weather.storm * .4, ref: 6, bus: 'amb' }); } };
  life = createLife(ctx, api, rnd); music = createMusic(ctx, api); bus.on('settings', volumes); start();
  return api;
}
