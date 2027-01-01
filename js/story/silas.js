// Silas Ward: on the stairs on Night 4, then in his chair by the well. At the kitchen table on Night 5. He is alive. He is only tired.
import { TOP } from '../core/map.js';
const spotOf = (api, d) => { const f = api.ctx.sys.interact?.add?.(d) ?? (api.ctx.workSpots?.set(d.id, d), () => api.ctx.workSpots?.delete(d.id)); api.onEnd(() => f?.()); return f; };
// Somebody sitting somewhere you can talk to. lines: ids said in order, then the last one again.
export function sitter(api, { at, yaw, pose = 'sit', lines, label = 'Talk to him', id = 'silas.talk', model = 'silas', menu = null, radius = 2.4 }) {
  const V = api.ctx.THREE.Vector3, h = api.ctx.sys.humans?.spawn?.(model, { pos: at.clone(), yaw, lod: 0 }); h?.pose?.(pose); h?.play?.(pose, { loop: true }); api.onEnd(() => h?.dispose?.()); const mouth = new V(at.x, at.y + 1.15, at.z); let i = 0, busy = false, asked = false;
  const off = spotOf(api, { id, pos: mouth, radius, label, when: () => !busy, use() { busy = true; h?.look?.(api.ctx.camera.position); api.run((function* () { if (menu && !asked) { asked = true; const k = yield api.choice(menu.map(m => m[1]), { timeout: 12 }); if (k >= 0) { (api.state.run.flags.said ||= []).push(menu[k][0]); yield .5; yield api.say(menu[k][2], { pos: mouth }); } else asked = false; } else { yield api.say(lines[Math.min(i, lines.length - 1)], { pos: mouth }); i++; } busy = false; })(), 'sitter'); } });
  return { h, mouth, off, say: (line) => api.say(line, { pos: mouth }), gone() { off?.(); h?.dispose?.(); } };
}
// 6:45. He is standing on the stairs with his hands over his face. He goes down when you have heard him.
export function* stairs(api) {
  const { ctx, state } = api, V = ctx.THREE.Vector3, P = state.player, a = Math.PI * 1.15 + .55, y = TOP + .63, at = new V(Math.sin(a) * 2.55, y, -Math.cos(a) * 2.55), head = new V(at.x, at.y + 1.6, at.z), h = ctx.sys.humans?.spawn?.('silas', { pos: at, yaw: a - Math.PI / 2, lod: 0 }); h?.pose?.('cover_face'); h?.play?.('cover_face', { loop: true }); api.onEnd(() => h?.dispose?.());
  const end = ctx.time.now + 120; yield () => Math.hypot(P.x - at.x, P.y - at.y, P.z - at.z) < 4.2 || ctx.time.now > end; if (ctx.time.now > end) { h?.dispose?.(); return; } ctx.sys.audio?.duck?.(8); yield .6; yield api.say('silas.n4.stairs', { pos: head }); yield 2.5; yield () => { const dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz) || 1; return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d < .2 || d > 6; }; h?.dispose?.(); api.sound('step_stone', { pos: at, gain: .4 }); state.run.flags.metSilas = true; api.log('A man on my stairs with his hands over his eyes. Hair to his waist. He asked me to leave it on.'); ctx.bus.emit('achievement', { id: 'silas' });
}
export function inCellar(api) { // his chair faces the well
  const V = api.ctx.THREE.Vector3, at = new V(-1.3, TOP - 4.5, .5); api.ctx.sys.tower?.anchor?.('chair_cellar', at); return sitter(api, { at, yaw: Math.atan2(-at.x, at.z), lines: ['silas.n4.hear', 'silas.n4.eleven', 'silas.n4.sleep', 'silas.n4.hear'], menu: [['reply.silas.a', 'Who are you?', 'silas.n4.re.a'], ['reply.silas.b', 'How long have you been down there?', 'silas.n4.re.b']] });
}
