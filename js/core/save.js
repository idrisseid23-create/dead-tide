// Saving: 'perm' (the Book, achievements, options that are not settings) and one run slot each for the five nights and for the Long Watch.
// use('run' | 'long' | 'daily') chooses the slot that saveRun, peekRun, loadRun and clearRun work on. peekRun(slot) looks without choosing. 'daily' is never written to disk.
// blocked: the browser will not keep anything. Everything still works for this visit.   onSaved(at, kept): set by ui.js, which says at every save what became of it.
import { store } from './settings.js'; import { freshPerm, freshRun } from './state.js';
const P = 'deadtide.perm.v1', KEYS = { run: 'deadtide.run.v1', long: 'deadtide.long.v1', daily: null };
export function createSave(state) {
  const mem = {}; let slot = 'run'; // mem: still works for this visit if storage is blocked
  const text = (k) => mem[k] || (KEYS[k] ? store.get(KEYS[k]) : null);
  return {
    get blocked() { return !store.ok; }, get slot() { return slot; }, use(k) { slot = k in KEYS ? k : 'run'; },
    loadPerm() { try { const v = JSON.parse(store.get(P) || 'null'); if (v) state.perm = { ...freshPerm(), ...v }; } catch {} },
    savePerm() { return store.set(P, JSON.stringify(state.perm)); },
    onSaved: null,
    saveRun(at) { mem[slot] = JSON.stringify({ v: 1, at, run: state.run }); const kept = KEYS[slot] ? store.set(KEYS[slot], mem[slot]) : true; this.savePerm(); if (KEYS[slot]) this.onSaved?.(at, kept); },   // at: {night, h}
    peekRun(k = slot) { try { return JSON.parse(text(k) || 'null'); } catch { return null; } },
    loadRun() { const v = this.peekRun(); if (!v?.run || !v.at) return null; state.run = { ...freshRun(1), ...structuredClone(v.run) }; return v.at; },
    clearRun() { mem[slot] = null; if (KEYS[slot]) store.del(KEYS[slot]); },
  };
}
