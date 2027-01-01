// The only music in the game: five slow notes on an accordion that Joss used to play. Made by audio.js: createMusic(ctx, audio).
// Where it is: quietly on the title; June hums it once on Night 3, when nothing is happening; the five men of the Tangle have one note each of it;
// Annie hums it on the dock (js/story). It never comes home, except in Ending 2 after everybody has been let in, where it is played to the end.
export function createMusic(ctx, audio) {
  const { state, bus } = ctx; let wait = 7, playing = null, guest = false, full = false, tangleT = 16; const at = new ctx.THREE.Vector3();
  const stop = (f = 2) => { playing?.stop?.(f); playing = null; }, say = (id, o) => ctx.sys.voice?.say?.(id, o);
  bus.on('crowe:guest', () => { guest = true; }); bus.on('run:new', () => { guest = full = false; });
  return {
    reset() { stop(1.2); wait = 7; tangleT = 16; full = false; guest = false; },
    fixed(dt) {
      const M = state.mode;
      if (M === 'title') { wait -= dt; if (wait <= 0) { wait = 70; playing = audio.play('tune', { gain: .3 }); } return; }
      if (playing && !full && M !== 'title') { stop(2.5); wait = 7; }
      if (M === 'ending') { if (guest && !full) { full = true; playing = audio.play('tune_full', { gain: .7 }); } return; }
      if (M !== 'night') return; const f = state.run.flags, V = ctx.sys.voice, E = state.enemies;
      if (state.run.night === 3) {
        if (!f.hummed && state.clock.h > 2.3 && state.clock.h < 6.6 && !V?.busy && !state.paused && state.player.caught <= 0 && !E.some(quietly)) { f.hummed = true; say('june.hum', { wait: 2 }); }
        let t = null; for (let i = 0; i < E.length; i++) if (E[i].type === 'tangle' && !E[i].gone && E[i].state !== 'over') t = E[i];
        if (t && (tangleT -= dt) <= 0) { tangleT = 26; say('tangle.hum', { over: true, pos: at.set(t.x, t.y + 1, t.z), gain: .8 }); }
      }
    },
    update() {},
  };
  function quietly(e) { return !e.gone && e.type !== 'hermit' && e.state !== 'hide'; }
}
