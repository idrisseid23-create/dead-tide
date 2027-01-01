// js/game/lamp-spots.js
function makeSpots(ctx) {
  const map = ctx.workSpots || (ctx.workSpots = /* @__PURE__ */ new Map());
  return {
    add(def) {
      const d = { radius: 1.6, hold: 0, needLook: true, when: always, ...def };
      map.set(d.id, d);
      const off = ctx.sys.interact?.add?.(d);
      return () => {
        map.delete(d.id);
        off?.();
      };
    }
  };
}
var always = () => true;
function anchorPos(ctx, sys, names, x, y, z) {
  const list = Array.isArray(names) ? names : [names], keep = { x, y, z, done: false, tries: 0 };
  const tmp = new ctx.THREE.Vector3();
  return (out) => {
    if (!keep.done && keep.tries < 3) {
      const a = ctx.sys[sys]?.anchor;
      if (a) {
        keep.tries++;
        for (const n of list) {
          let r = null;
          try {
            r = a(n, tmp);
          } catch {
            r = null;
          }
          if (r) {
            keep.x = tmp.x;
            keep.y = tmp.y;
            keep.z = tmp.z;
            keep.done = true;
            break;
          }
        }
      }
    }
    return out.set(keep.x, keep.y, keep.z);
  };
}
function setCarry(ctx, kind) {
  if (ctx.sys.player?.carry) ctx.sys.player.carry(kind);
  else ctx.state.player.carry = kind;
  if (ctx.state.player.carry !== kind) ctx.state.player.carry = kind;
}
var note = (ctx, text) => ctx.bus.emit("sound:key", { text });

export {
  makeSpots,
  anchorPos,
  setCarry,
  note
};
