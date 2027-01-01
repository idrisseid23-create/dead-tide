// Voices: says the lines in voices.json, one at a time, with subtitles and a loudness value for jaws.
// Timing follows game time, so the story runs the same with no sound, no drawing, or at 10x speed.
//
// API (INTERFACES.md): say(id, opts) -> Promise(true when heard to the end, false if skipped or cut), level(speaker) 0..1
//   opts: pos      Vector3 or {x,y,z}: where it comes from. Left out = in your ear (radio, tapes)
//         wait     true (default): takes its turn. A number: that many seconds of quiet first. false: dropped if someone is talking
//         over     true: plays at once beside the main talk (crowd answers, the Tangle). Never use it for two people talking
//         now      true: cuts whoever is talking and clears the queue
//         gain     loudness, default 1
// Added here: queue(ids, opts) says several in a row. stop() cuts everything. busy, current, has(id), text(id), dur(id), line(id),
//   preload(night). The ships, June's lists and the five-note tune are data in voice-ships.js.
// Lines whose id starts with reply., question. or copy. are the keeper's own voice. It is only ever heard when something copies him.
// Events: voice:start {line,speaker}, voice:end {line,speaker,done}, subtitle {speaker,text,dur}. Long lines send several subtitles.
const RATE = 20, MAX_SPRITES = 8, LATE = 2.5, ASIDES = 5;
const LEVEL = new Float32Array(128); for (let i = 0; i < 36; i++) LEVEL[i.toString(36).charCodeAt(0)] = i / 35;

export default function create(ctx) {
  const { bus, state } = ctx, lines = new Map(), waiting = [], sprites = new Map();   // sprites: file -> {buffer, used, promise}
  const silent = ctx.flags.nodraw && !ctx.flags.hear || ctx.flags.speed > 1; let levels = {}, own = null, useTick = 0;
  const channel = () => ({ on: false, row: null, opts: null, t: 0, dur: 0, cue: 0, env: '', handle: null, started: false, late: 0, hush: 0, done: null });
  const main = channel(), asides = Array.from({ length: ASIDES }, channel);

  // ---- files: each sprite holds many lines; only the last few used are kept decoded (24 kHz, so about 0.1 MB a second)
  function load(file) {
    let s = sprites.get(file); if (s) { s.used = ++useTick; return s; }
    s = { buffer: null, failed: false, used: ++useTick, promise: null }; sprites.set(file, s);
    s.promise = (async () => {
      try { const r = await fetch(file); if (!r.ok) throw new Error(r.status); const Off = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext; s.buffer = await new Off(1, 1, 24000).decodeAudioData(await r.arrayBuffer()); }
      catch (e) { s.failed = true; ctx.assets.missing.push('voice ' + file); console.warn('[voice] no sound file', file, e?.message); }
      drop();
    })();
    return s;
  }
  function drop() { // forget the sprite used longest ago
    while (sprites.size > MAX_SPRITES) { let old = null, k = null; for (const [f, s] of sprites) if (s.buffer && !inUse(f) && (!old || s.used < old.used)) { old = s; k = f; } if (!k) return; sprites.delete(k); }
  }
  const inUse = (f) => main.on && main.row.file === f || asides.some(c => c.on && c.row.file === f);
  async function preload(night) { // one after another, so the page is never choked
    if (silent) return; const files = new Set([...lines.values()].filter(r => r.speaker === 'june' && (r.night === night || r.id.startsWith('june.sys'))).map(r => r.file));
    for (const r of lines.values()) if (r.night === night && r.speaker !== 'keeper') files.add(r.file);
    let n = 0; for (const f of files) { if (n++ >= MAX_SPRITES - 1) break; await load(f).promise; }
  }

  // ---- sound out: the audio system if it is there, else a small path of our own
  function ownAudio() {
    if (own) return own; const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return null;
    try { const a = new AC(), g = a.createGain(); g.connect(a.destination); own = { a, g }; } catch { return null; } return own;
  }
  function play(c, buffer) {
    const o = { offset: c.row.at + c.t, duration: Math.max(.05, c.dur - c.t), pos: c.opts.pos || null, gain: c.opts.gain ?? 1, bus: 'voice' };
    if (ctx.sys.audio?.playBuffer) { try { return ctx.sys.audio.playBuffer(buffer, o) || null; } catch (e) { console.warn('[voice] playBuffer', e); } }
    const w = ownAudio(); if (!w) return null; if (w.a.state === 'suspended' && !state.paused) w.a.resume().catch(() => {});
    const s = w.a.createBufferSource(), g = w.a.createGain(); s.buffer = buffer; g.gain.value = o.gain * ctx.settings.voice * ctx.settings.master; s.connect(g); let end = g, p = null;
    if (o.pos) { p = w.a.createPanner(); p.panningModel = 'HRTF'; p.refDistance = 1.5; p.rolloffFactor = 1.1; p.positionX.value = o.pos.x; p.positionY.value = o.pos.y; p.positionZ.value = o.pos.z; g.connect(p); end = p; }
    end.connect(w.g); s.start(0, o.offset, o.duration); return { stop() { try { s.stop(); } catch {} } };
  }

  // ---- one line from start to end
  function begin(c, job) {
    c.on = true; c.row = job.row; c.opts = job.opts; c.done = job.done; c.t = 0; c.cue = 0; c.late = 0; c.started = false; c.handle = null; c.dur = job.row.dur || guess(job.row.text); c.env = levels[job.row.id] || '';
    c.hush = typeof job.opts.wait === 'number' ? job.opts.wait : 0; if (!silent) load(job.row.file);
  }
  function run(c, dt) {
    if (c.hush > 0) { c.hush -= dt; return; }
    if (!c.started) { // wait a moment for the file; after that the words are shown without it
      if (!silent) { const s = load(c.row.file); if (!s.buffer && !s.failed && (c.late += dt) < LATE) return; if (s.buffer) c.handle = play(c, s.buffer); }
      c.started = true; bus.emit('voice:start', { line: c.row.id, speaker: c.row.speaker });
    }
    const cues = c.row.cues; while (c.cue < cues.length && c.t >= cues[c.cue][0]) { const k = cues[c.cue], next = cues[++c.cue]; bus.emit('subtitle', { speaker: c.row.name, text: k[1], dur: (next ? next[0] : c.dur) - k[0] }); }
    c.t += dt; if (c.t >= c.dur) end(c, true);
  }
  function end(c, done) {
    if (!c.on) return; const { row, done: res } = c; c.on = false; if (!done) try { c.handle?.stop?.(); } catch {} c.handle = null; c.row = null; c.done = null; c.env = '';
    if (c.started) bus.emit('voice:end', { line: row.id, speaker: row.speaker, done }); res(done);
  }
  function hold(c, on) { // pause menu: stop the sound, then pick it up at the same word
    if (!c.on || !c.started || silent) return; if (on) { try { c.handle?.stop?.(); } catch {} c.handle = null; } else if (!c.handle) { const b = load(c.row.file).buffer; if (b) c.handle = play(c, b); }
  }
  const guess = (t) => 1 + t.length * .07;

  const api = {
    async init() {
      const [list, lv] = await Promise.all([ctx.assets.json('voices.json'), ctx.assets.json('assets/audio/voices/levels.json')]); levels = lv || {};
      for (const r of list || []) { if (!r.cues?.length) r.cues = [[0, r.text]]; if (r.at == null) r.at = 0; lines.set(r.id, r); }
      bus.on('ready', () => preload(state.run.night)); bus.on('night:start', ({ n }) => preload(n)); bus.on('paused', ({ on }) => { hold(main, on); asides.forEach(c => hold(c, on)); });
    },
    say(id, opts = {}) {
      const row = lines.get(id); if (!row) { console.warn('[voice] no line', id); (ctx.missingLines ??= new Set()).add(id); return Promise.resolve(false); }
      if (row.speaker === 'june' && ctx.sys.enemies?.juneQuiet) return Promise.resolve(false);   // you hit a living man at the door: she says nothing for a night
      if (opts.now) api.stop(); if (opts.wait === false && api.busy && !opts.over) return Promise.resolve(false);
      return new Promise(done => {
        const job = { row, opts, done };
        if (opts.over) { const c = asides.find(a => !a.on); if (c) begin(c, job); else done(false); return; }
        if (main.on || waiting.length) { waiting.push(job); if (!silent) load(row.file); } else begin(main, job);
      });
    },
    async queue(ids, opts = {}) { const r = await Promise.all(ids.map((id, i) => api.say(id, i ? { ...opts, now: false } : opts))); return r.every(Boolean); },
    stop() { const w = waiting.splice(0); end(main, false); for (const a of asides) end(a, false); for (const j of w) j.done(false); },
    level(speaker) { // 0..1 loudness of this speaker right now
      let v = 0; if (main.on && main.started && main.row.speaker === speaker) v = at(main); else for (let i = 0; i < ASIDES; i++) { const a = asides[i]; if (a.on && a.started && a.row.speaker === speaker) v = Math.max(v, at(a)); } return v;
    },
    get busy() { return main.on || waiting.length > 0; }, get current() { return main.on && main.started ? main.row.id : null; },
    has: (id) => lines.has(id), line: (id) => lines.get(id) || null, text: (id) => lines.get(id)?.text || '', dur: (id) => lines.get(id)?.dur || 0, ids: () => [...lines.keys()], preload,
    fixed(dt) { if (main.on) run(main, dt); if (!main.on && waiting.length) begin(main, waiting.shift()); for (let i = 0; i < ASIDES; i++) if (asides[i].on) run(asides[i], dt); },
    update() { // our own ears, only when the audio system is missing
      if (!own) return; const l = own.a.listener, e = ctx.camera.matrixWorld.elements; if (!l.positionX) return;
      l.positionX.value = e[12]; l.positionY.value = e[13]; l.positionZ.value = e[14]; l.forwardX.value = -e[8]; l.forwardY.value = -e[9]; l.forwardZ.value = -e[10]; l.upX.value = e[4]; l.upY.value = e[5]; l.upZ.value = e[6];
    },
    reset() { api.stop(); },
  };
  function at(c) { const k = c.t * RATE, i = k | 0, f = k - i, s = c.env; if (i >= s.length) return 0; const a = LEVEL[s.charCodeAt(i)]; return a + ((i + 1 < s.length ? LEVEL[s.charCodeAt(i + 1)] : 0) - a) * f; }
  return api;
}
