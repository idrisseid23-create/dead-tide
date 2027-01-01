// Saving: 'perm' (the Book, achievements) and one run slot (dawn or night checkpoint).
import { store } from './settings.js'; import { freshPerm, freshRun } from './state.js';
const P = 'deadtide.perm.v1', R = 'deadtide.run.v1';
export function createSave(state) {
  let mem = null; // still works for this visit if storage is blocked
  return {
    get blocked() { return !store.ok; },
    loadPerm() { try { const v = JSON.parse(store.get(P) || 'null'); if (v) state.perm = { ...freshPerm(), ...v }; } catch {} },
    savePerm() { store.set(P, JSON.stringify(state.perm)); },
    saveRun(at) { mem = JSON.stringify({ v: 1, at, run: state.run }); store.set(R, mem); this.savePerm(); },   // at: {night, h}
    peekRun() { try { return JSON.parse(mem || store.get(R) || 'null'); } catch { return null; } },
    loadRun() { const v = this.peekRun(); if (!v) return null; state.run = { ...freshRun(1), ...structuredClone(v.run) }; return v.at; },
    clearRun() { mem = null; store.del(R); },
  };
}
