// The title screen is the game's cover, live: Joss half in the water, arm stretched up the sand, your flashlight on him, the beam going over.
import { groundHeight } from '../world/ground.js';
export function createTitle(ctx, api) {
  const { THREE, state } = ctx; let on = false, t = 0, joss = null, moved = false; const hold = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
  const X = 41.6, Z = 10.5;                       // his hips, at the edge of the wash
  return {
    show() {
      on = true; t = 0; moved = false; state.clock.h = 3; state.run.night = 1; ctx.sys.weather?.set?.('calm', 0); const y = groundHeight(X, Z); joss?.dispose?.(); joss = ctx.sys.humans?.spawn?.('joss', { pos: new THREE.Vector3(X, y, Z), yaw: -1.25, lod: 0, lying: true }); joss?.pose?.('joss'); joss?.ground?.();
      hold.pos.set(X - 3.1, groundHeight(X - 3.1, Z + 1.5) + 1.05, Z + 1.5); hold.look.set(X - .1, y + .12, Z - .75); hold.flashAt = hold.flashAt || new THREE.Vector3(); hold.flashAt.set(X - .55, y + .22, Z - .1); ctx.camHold = hold; ctx.sys.player?.teleport?.(X - 3.1, groundHeight(X - 3.1, Z + 1.5), Z + 1.5, 1.9); ctx.sys.player?.freeze?.(true); state.player.flash = true; state.lamp.on = true; state.lamp.beam.locked = true; ctx.sys.body?.show?.(false);
    },
    hide() { if (!on) return; on = false; joss?.dispose?.(); joss = null; ctx.camHold = null; state.player.flash = false; ctx.sys.body?.show?.(true); },
    fixed(dt) { if (!on) return; t += dt; const b = state.lamp.beam; b.yaw = 1.05 + ((t * .16) % 1.3); b.pitch = -.62; b.locked = true; if (!moved && t > 120) { moved = true; ctx.sys.render?.fade?.(.92, .05); ctx.after(.12, () => { joss?.pose?.('joss_moved'); ctx.sys.render?.fade?.(0, .3); }); } },
    update() { if (!on) return; hold.look.y += Math.sin(ctx.time.now * .7) * .0004; },
  };
}
