// The title screen is the game's cover, live: Joss half in the water, arm stretched up the sand, your flashlight on him, the beam going over.
import { groundHeight } from '../world/ground.js';
export function createTitle(ctx, api) {
  const { THREE, state } = ctx; let on = false, t = 0, joss = null, moved = false; 
  let X = 41.6; const Z = 10.5, at = new THREE.Vector3();                       // his hips, in the edge of the wash
  return {
    show() {
      on = true; t = 0; moved = false; state.clock.h = 3; state.run.night = 1; ctx.sys.weather?.set?.('calm', 0); const sea = state.tide.level ?? -1.2; for (X = 39; X < 50 && groundHeight(X, Z) > sea + .1; X += .1); X -= .15;
      const y = groundHeight(X, Z); joss?.dispose?.(); joss = ctx.sys.humans?.spawn?.('joss', { pos: new THREE.Vector3(X, y, Z), yaw: -1.25, lod: 0, lying: true }); joss?.pose?.('joss'); joss?.ground?.();
      // you, standing over him with the torch: the same eyes, arm and yellow sleeve as in the game
      const px = X - 2.35, pz = Z + 1.75, py = groundHeight(px, pz), dx = X - .75 - px, dz = Z - .95 - pz; ctx.camHold = null; ctx.titleShot = at.set(X - .5, y + .35, Z - .15); ctx.sys.player?.freeze?.(true); ctx.sys.player?.teleport?.(px, py, pz, Math.atan2(dx, -dz), -.4); state.player.coat = true; state.player.flash = true; state.lamp.on = true; state.lamp.beam.locked = true; ctx.sys.body?.show?.(true);
    },
    hide() { if (!on) return; on = false; joss?.dispose?.(); joss = null; ctx.titleShot = null; state.player.flash = false; state.player.coat = false; ctx.sys.body?.show?.(true); },
    fixed(dt) { if (!on) return; t += dt; const b = state.lamp.beam; b.yaw = 1.05 + ((t * .16) % 1.3); b.pitch = -.62; b.locked = true; if (!moved && t > 120) { moved = true; ctx.sys.render?.fade?.(.92, .05); ctx.after(.12, () => { joss?.pose?.('joss_moved'); ctx.sys.render?.fade?.(0, .3); }); } },
    update() {},
  };
}
