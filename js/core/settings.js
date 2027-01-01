// Options, kept on this device. Storage may be missing or throw.
const KEY = 'deadtide.settings.v1';
export const DEFAULTS = { quality: 'auto', subs: true, textSize: 1, sway: 1, flashes: true, scareVol: 1, master: .9, voice: 1, grain: 1, fov: 75, bright: 1, hold: true, sens: 1, invert: false, benched: false };
export const store = {
  ok: true,
  get(k) { try { return localStorage.getItem(k); } catch { this.ok = false; return null; } },
  set(k, v) { try { localStorage.setItem(k, v); return true; } catch { this.ok = false; return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { this.ok = false; } },
};
export function createSettings(bus) {
  let s = { ...DEFAULTS };
  try { s = { ...s, ...JSON.parse(store.get(KEY) || '{}') }; } catch {}
  s.change = (k, v) => { s[k] = v; store.set(KEY, JSON.stringify(s)); bus.emit('settings', { key: k, value: v }); };
  return s;
}
