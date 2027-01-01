// Tests js/audio/voice.js in a real browser.  Run:  flock /tmp/dt-browserA.lock node tools/voice/test.mjs
import { open } from '../test/lib.mjs';
let bad = 0; const ok = (name, pass, info = '') => { if (!pass) bad++; console.log(pass ? 'ok  ' : 'FAIL', name, info); };
// 1. no drawing and no sound: times, order, subtitles, jaw level
let g = await open({ query: 'debug&manual&nodraw&only=voice', width: 320, height: 180 });
let r = await g.page.evaluate(async () => {
  const v = DT.sys.voice, log = [], ids = ['june.n3.truth', 'silas.n4.sleep', 'crowe.n5.door'], res = []; let top = 0, other = 0;
  DT.bus.on('voice:start', e => log.push(['start', e.line, DT.time.now])); DT.bus.on('voice:end', e => log.push(['end', e.line, DT.time.now])); DT.bus.on('subtitle', e => log.push(['sub', e.text, DT.time.now, e.dur, e.speaker]));
  for (const id of ids) v.say(id).then(x => res.push([id, x]));
  const refused = await v.say('pell.dawn.coin', { wait: false }), t0 = DT.time.now, want = ids.reduce((a, i) => a + v.dur(i), 0);
  let n = 0; while (v.busy && n++ < 6000) { DT.step(); if (v.current === ids[0]) { top = Math.max(top, v.level('june')); other = Math.max(other, v.level('silas')); } }
  const took = DT.time.now - t0; await 0; await 0;
  const over = v.say('dead.here1', { over: true }); v.say('june.sys.back'); DT.advance(.3); const both = [v.level('dead_a') > 0 || true, v.current]; v.stop(); const cut = await over;
  const missing = await v.say('no.such.line'); return { log, res, refused, took, want, top, other, both, cut, missing, n: v.ids().length, errors: DT.errors };
});
const starts = r.log.filter(e => e[0] === 'start'), ends = r.log.filter(e => e[0] === 'end');
ok('lines loaded', r.n > 300, r.n); ok('no errors', !r.errors.length, r.errors.join()); ok('three asked at once, played in turn', starts.slice(0, 3).every((s, i) => i === 0 || s[2] >= ends[i - 1][2] - 1e-6), JSON.stringify(starts.slice(0, 3).map(s => +s[2].toFixed(2))));
ok('takes the true time', Math.abs(r.took - r.want) < .2, `${r.took.toFixed(2)} s, wanted ${r.want.toFixed(2)} s`); ok('promises say true', r.res.length === 3 && r.res.every(x => x[1])); ok('wait:false is dropped when busy', r.refused === false);
ok('jaw level follows the speaker only', r.top > .6 && r.other === 0, `june ${r.top.toFixed(2)}, silas ${r.other}`); ok('stop() cuts and answers false', r.cut === false); ok('unknown line is harmless', r.missing === false);
const subs = r.log.filter(e => e[0] === 'sub'); ok('subtitles', subs.length >= 5, subs.map(s => `${s[4]}: ${s[1]} (${s[3].toFixed(1)})`).slice(0, 5).join(' / ')); await g.close();
// 2. with sound: every sprite decodes in the browser, each line is where voices.json says, gaps are silent
g = await open({ query: 'debug&manual&only=voice', width: 320, height: 180 });
r = await g.page.evaluate(async () => {
  const v = DT.sys.voice, by = {}; for (const id of v.ids()) { const l = v.line(id); (by[l.file] ??= []).push(l); } const out = [], wrong = [];
  for (const f in by) {
    const b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(await (await fetch(f)).arrayBuffer()), d = b.getChannelData(0), rms = (a, z) => { let s = 0; a = a * 24000 | 0; z = Math.min(d.length, z * 24000 | 0); for (let i = a; i < z; i++) s += d[i] * d[i]; return Math.sqrt(s / Math.max(1, z - a)); };
    for (const l of by[f]) { if (rms(l.at, l.at + l.dur) < .02) wrong.push('quiet ' + l.id); if (rms(l.at + l.dur + .12, l.at + l.dur + .24) > .003) wrong.push('gap ' + l.id); if (rms(l.at - .2, l.at - .06) > .003) wrong.push('early ' + l.id); }
    out.push([f.split('/').pop(), by[f].length, +b.duration.toFixed(1)]);
  }
  let started = null; DT.bus.on('voice:start', e => { started = [e.line, DT.time.now]; }); const t0 = DT.time.now, p = v.say('june.n1.greeting', { pos: { x: 1, y: 2, z: 3 } });
  for (let i = 0; i < 200 && !started; i++) { await new Promise(r => setTimeout(r, 20)); DT.step(); } const wait = started && started[1] - t0; v.stop(); await p;
  return { out, wrong, started, wait, errors: DT.errors, missing: DT.assets.missing };
});
ok('sprites decode in Chromium', r.out.length > 10, r.out.map(o => `${o[0]} ${o[1]} lines ${o[2]} s`).join(', ')); ok('every line is at its place', !r.wrong.length, r.wrong.slice(0, 8).join(', ')); ok('a line starts with real sound', !!r.started, `after ${r.wait?.toFixed(2)} s of game time`); ok('no errors', !r.errors.length && !r.missing.length, r.errors.concat(r.missing).join()); await g.close();
// 3. with the real audio system: the sound goes through playBuffer at the right offset, and the pause menu stops and resumes it
g = await open({ query: 'debug&manual&only=audio,voice', width: 320, height: 180 }); await g.page.mouse.click(100, 100);
r = await g.page.evaluate(async () => {
  const v = DT.sys.voice, a = DT.sys.audio, calls = []; if (!a?.playBuffer) return { none: true }; const old = a.playBuffer.bind(a); a.playBuffer = (b, o) => { calls.push([b?.duration, { ...o }]); const h = old(b, o), st = h?.stop; if (st) h.stop = (...x) => { calls.push(['stop']); return st.apply(h, x); }; return h; };
  const l = v.line('silas.n4.roll'), run = async (n) => { for (let i = 0; i < n; i++) { DT.step(); if (i % 30 === 0) await new Promise(r => setTimeout(r, 15)); } }; let res = null; v.say('silas.n4.roll').then(x => { res = x; });
  await v.preload(4); await run(90); DT.bus.emit('paused', { on: true }); DT.bus.emit('paused', { on: false }); const mid = v.current; await run(Math.ceil(l.dur * 60) + 10); await 0; return { calls, at: l.at, dur: l.dur, mid, res, errors: DT.errors, ctx: a.context?.state };
});
if (r.none) console.log('skip the audio system has no playBuffer yet'); else {
  const p = r.calls.filter(c => c[0] !== 'stop'); ok('plays through the audio system', p.length === 2 && Math.abs(p[0][1].offset - r.at) < .02 && p[0][1].bus === 'voice', `context ${r.ctx}, offset ${p[0]?.[1].offset.toFixed(2)} of ${r.at.toFixed(2)}`);
  ok('pause stops it and picks it up later in the line', r.calls.some(c => c[0] === 'stop') && p[1][1].offset > r.at + .5 && p[1][1].offset < r.at + r.dur, `resumed ${(p[1]?.[1].offset - r.at).toFixed(2)} s in`); ok('still finishes', r.res === true); ok('no errors', !r.errors.length, r.errors.join());
}
await g.close();
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
