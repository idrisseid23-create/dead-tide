// Work spots: one place to register everything the keeper can do with E.
// Spots go to ctx.sys.interact when it exists. A plain copy is kept in ctx.workSpots so bots and tests
// can use them with no player, no interact system and no drawing.
//   add({ id, pos, radius, label, hold, when, use, needLook }) -> remove()
//   useSpot(ctx, id) -> true if it was allowed and done. Hold time is the caller's job (see holdOf).
export function makeSpots(ctx) {
  const map = ctx.workSpots || (ctx.workSpots = new Map());
  return {
    add(def) {
      const d = { radius: 1.6, hold: 0, needLook: true, when: always, ...def };
      map.set(d.id, d);
      const off = ctx.sys.interact?.add?.(d);
      return () => { map.delete(d.id); off?.(); };
    },
  };
}
const always = () => true;
export function canUse(ctx, id) { const d = ctx.workSpots?.get(id); return !!d && !!d.when(); }
export const holdOf = (ctx, id) => ctx.workSpots?.get(id)?.hold ?? 0;
export function useSpot(ctx, id) { const d = ctx.workSpots?.get(id); if (!d || !d.when()) return false; d.use(); return true; }

// A spot position: a named anchor of another system when it has one, else the fallback given here.
// names: one anchor name or several to try. Found anchors are kept, they never move.
export function anchorPos(ctx, sys, names, x, y, z) {
  const list = Array.isArray(names) ? names : [names], keep = { x, y, z, done: false, tries: 0 };
  const tmp = new ctx.THREE.Vector3();
  return (out) => {
    if (!keep.done && keep.tries < 3) {
      const a = ctx.sys[sys]?.anchor; if (a) { keep.tries++; for (const n of list) { let r = null; try { r = a(n, tmp); } catch { r = null; } if (r) { keep.x = tmp.x; keep.y = tmp.y; keep.z = tmp.z; keep.done = true; break; } } }
    }
    return out.set(keep.x, keep.y, keep.z);
  };
}

// What the keeper carries. The player system owns the real thing; without it we write the state directly.
export function setCarry(ctx, kind) {
  if (ctx.sys.player?.carry) ctx.sys.player.carry(kind); else ctx.state.player.carry = kind;
  if (ctx.state.player.carry !== kind) ctx.state.player.carry = kind;
}
// Short on-screen text for a check, a find or a refusal. The UI shows it like a sound subtitle.
export const note = (ctx, text) => ctx.bus.emit('sound:key', { text });
