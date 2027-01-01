// Hands on the controls. Fills state.input once per step for keyboard, mouse, drag-look, gamepad and touch.
//   mx (+ right), mz (+ forward), lookX (+ right), lookY (+ up), in radians since the last step; *Pressed are true for exactly one step.
//   slot is 1 to 4 for one step, wheel is -1, 0 or 1 for one step, walk means go slowly.
// Keys: WASD or arrows, mouse, Shift sprint, C crouch, E use, F flashlight, click swing, Space lock beam, 1 to 4, Tab book, Esc pause, X walk.
//   Ctrl, Alt and Meta are never used and keys pressed with them are left to the browser.
// Mouse: a click captures it. If the page refuses, hold the left button and drag to look and swing with the right button.
// API: capture() ask for the mouse (call from a click or a key)   release()   pause(on)   drive(obj|null) a bot or a test holds the controls:
//      {mx, mz, sprint, use, ...} stays until changed, *Pressed fields are used once   locked, dragMode, padActive, touchActive
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyC: 'crouch', KeyE: 'use', KeyX: 'walk' };
const ONCE = { KeyE: 'use', KeyF: 'flash', Space: 'lock', Tab: 'book', Digit1: 's1', Digit2: 's2', Digit3: 's3', Digit4: 's4' };
const PLAY = new Set(['opening', 'night', 'dawn', 'ending']), LOOK = .0021, PRESS = ['use', 'fire', 'lock', 'flash', 'book', 'crouch', 'sprint'];
import { createTouch } from './input_touch.js';

export default function create(ctx) {
  const I = ctx.state.input, S = ctx.state, held = Object.create(null), once = Object.create(null), look = { x: 0, y: 0 }; let locked = false, refused = 0, everLocked = false, drag = false, btn = 0, expecting = false, wheel = 0, pad = null, padOn = false, padBtn = [], toggles = { crouch: false, sprint: false }, bot = null, touch = null, wantLock = false, pausedByUs = false, lastTry = -9;
  const el = typeof document !== 'undefined' && document.getElementById ? document.getElementById('game') : null, playing = () => PLAY.has(S.mode) && !S.menu, now = () => (typeof performance !== 'undefined' ? performance.now() / 1000 : 0);
  Object.assign(I, { walk: false, wheel: 0, crouchPressed: false, sprintPressed: false, bookPressed: false });

  function tryLock() {
    if (!el?.requestPointerLock || drag) return; wantLock = true; lastTry = now(); let p; try { p = el.requestPointerLock(); } catch (e) { fail(e); return; }
    p?.catch?.(fail);
  }
  function fail() { // refused for good, or only too soon after Esc? A page that never allowed it once gets the drag controls
    if (!wantLock) return; wantLock = false; refused++; if (!everLocked || refused > 3) { drag = true; ctx.bus.emit('input:drag', { on: true }); }
  }
  const api = {
    get locked() { return locked; }, get dragMode() { return drag; }, get padActive() { return padOn; }, get touchActive() { return !!touch?.active; },
    capture() { if (!locked && !touch?.active) tryLock(); }, release() { expecting = true; if (locked) document.exitPointerLock?.(); },
    pause(on) { if (S.paused === on) return; S.paused = on; clear(); ctx.bus.emit('paused', { on }); }, drive(o) { bot = o; if (!o) clear(); },
    setDrag(on) { drag = on; refused = 0; if (on && locked) api.release(); },
    init() {
      if (!el) return; const W = window;
      W.addEventListener('keydown', e => { if (e.ctrlKey || e.altKey || e.metaKey) return; if (/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) return; padOn = false;
        if (e.code === 'Tab' || e.code === 'Space' && playing() || e.code.startsWith('Arrow') && playing()) e.preventDefault();
        if (e.code === 'Escape') { if (!e.repeat && playing() && !e.defaultPrevented && !locked) once.pause = true; return; } if (e.repeat) return; if (KEYS[e.code]) held[e.code] = true; if (ONCE[e.code]) once[ONCE[e.code]] = true; if (e.code === 'KeyC') once.crouch = true; if (e.code.startsWith('Shift')) once.sprint = true; });
      W.addEventListener('keyup', e => { delete held[e.code]; }); W.addEventListener('blur', () => { clear(); if (playing() && !S.paused && !ctx.flags.debug) api.pause(true); });
      const onUi = (t) => !!t?.closest?.('button,a,input,select,label,.screen,[data-ui]');
      W.addEventListener('mousedown', e => { if (onUi(e.target)) return; padOn = false; if (!playing() || S.paused) return; if (!locked && !drag) { if (e.button === 0) tryLock(); return; } btn |= 1 << e.button; if (locked ? e.button === 0 : e.button === 2) { once.fire = true; held.fire = true; } });
      W.addEventListener('mouseup', e => { btn &= ~(1 << e.button); if (locked ? e.button === 0 : e.button === 2) held.fire = false; }); W.addEventListener('contextmenu', e => { if (!onUi(e.target)) e.preventDefault(); });
      W.addEventListener('mousemove', e => { if (!locked && !(drag && btn & 1)) return; const k = LOOK * (ctx.settings.sens || 1); let x = e.movementX || 0, y = e.movementY || 0; if (Math.abs(x) > 400 || Math.abs(y) > 400) return; look.x += x * k * (drag ? 1.6 : 1); look.y -= y * k * (drag ? 1.6 : 1) * (ctx.settings.invert ? -1 : 1); });
      W.addEventListener('wheel', e => { if (playing()) wheel = Math.sign(e.deltaY); }, { passive: true });
      document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === el; if (locked) { everLocked = true; refused = 0; wantLock = false; expecting = false; } else if (was) { btn = 0; clear(); if (!expecting && playing() && !S.paused) api.pause(true); expecting = false; } });
      document.addEventListener('pointerlockerror', () => fail()); document.addEventListener('visibilitychange', () => { if (document.hidden && playing() && !S.paused && !ctx.flags.debug) api.pause(true); });
      W.addEventListener('gamepadconnected', e => { pad = e.gamepad.index; }); W.addEventListener('gamepaddisconnected', e => { if (pad === e.gamepad.index) { pad = null; padOn = false; if (playing() && !S.paused) api.pause(true); } });
      const startTouch = () => { if (!touch) touch = createTouch(ctx, once, held); touch.active = true; drag = false; padOn = false; }; if (ctx.flags.touch) startTouch(); W.addEventListener('touchstart', startTouch, { passive: true });
    },
    paused() { if (pad !== null) pollPad(0); if (once.pause || once.start) { once.pause = once.start = false; if (!S.menu || S.menu === 'pause') api.pause(false); } },   // main.js calls this every frame while paused
    fixed(dt) {
      if (pad !== null) pollPad(dt); if (S.menu && locked) api.release();
      const on = playing() && !S.paused, tap = ctx.settings.hold === false; if (once.start) { once.start = false; once.pause = true; } if (!on) { once.fire = false; if (S.menu) for (const k of PRESS) once[k] = false; }
      let x = 0, z = 0; for (const c in KEYS) if (held[c]) { const k = KEYS[c]; if (k === 'up') z += 1; else if (k === 'down') z -= 1; else if (k === 'left') x -= 1; else if (k === 'right') x += 1; } x = Math.max(-1, Math.min(1, x)); z = Math.max(-1, Math.min(1, z));
      I.walk = !!held.KeyX; if (x && z) { x *= Math.SQRT1_2; z *= Math.SQRT1_2; } if (padOn && !x && !z) { x = P.mx; z = P.mz; } if (touch?.active && (touch.mx || touch.mz)) { x = touch.mx; z = touch.mz; }
      if (tap) { if (once.crouch) toggles.crouch = !toggles.crouch; if (once.sprint) toggles.sprint = !toggles.sprint; if (!x && !z) toggles.sprint = false; } else toggles.crouch = toggles.sprint = false; if (once.padCrouch) { P.crouch = !P.crouch; once.padCrouch = false; }
      I.mx = on ? x : 0; I.mz = on ? z : 0; I.lookX = look.x + (touch?.lookX || 0); I.lookY = look.y + (touch?.lookY || 0); look.x = look.y = 0; if (touch) touch.lookX = touch.lookY = 0;
      I.sprint = tap ? toggles.sprint : !!(held.ShiftLeft || held.ShiftRight) || padOn && P.sprint || !!touch?.sprint; I.crouch = (tap ? toggles.crouch : !!held.KeyC) || P.crouch || !!touch?.crouch; I.use = !!held.KeyE || padOn && P.use || !!touch?.use; I.fire = !!held.fire || padOn && P.fire || !!touch?.fire;
      I.usePressed = !!once.use; I.firePressed = !!once.fire; I.lockPressed = !!once.lock; I.flashPressed = !!once.flash; I.bookPressed = I.book = !!once.book; I.crouchPressed = !!once.crouch; I.sprintPressed = !!once.sprint; I.slot = once.s1 ? 1 : once.s2 ? 2 : once.s3 ? 3 : once.s4 ? 4 : 0; I.wheel = wheel; wheel = 0;
      I.pause = !!once.pause; for (const k in once) once[k] = false; if (bot) { for (const k in bot) I[k] = bot[k]; for (const k in bot) if (k.endsWith('Pressed') || k === 'slot' || k === 'lookX' || k === 'lookY' || k === 'wheel' || k === 'pause') delete bot[k]; }
      if (I.pause && playing()) api.pause(true);
    },
    update() { // turn the newest mouse movement into the view at once, between steps
      if (look.x || look.y || touch?.lookX || touch?.lookY) { I.lookX += look.x + (touch?.lookX || 0); I.lookY += look.y + (touch?.lookY || 0); look.x = look.y = 0; if (touch) touch.lookX = touch.lookY = 0; } touch?.update(playing() && !S.paused);
    },
    reset() { clear(); P.crouch = false; toggles.crouch = toggles.sprint = false; },
  };
  function clear() { for (const k in held) held[k] = false; for (const k in once) once[k] = false; look.x = look.y = 0; btn = 0; touch?.clear(); }

  // ---- gamepad: left stick move, right stick look, A use, B crouch, X or right trigger swing, Y flashlight, left bumper lock beam, left stick click sprint, d-pad items, View book, Menu pause
  const P = { mx: 0, mz: 0, sprint: false, crouch: false, use: false, fire: false }, curve = (v) => { const a = Math.abs(v); return a < .14 ? 0 : Math.sign(v) * Math.pow((a - .14) / .86, 1.7); };
  const EDGE = { 0: 'use', 1: 'padCrouch', 2: 'fire', 3: 'flash', 4: 'lock', 7: 'fire', 8: 'book', 9: 'start', 12: 's1', 15: 's2', 13: 's3', 14: 's4' }; let run = false;
  function pollPad(dt) {
    const g = navigator.getGamepads?.()[pad]; if (!g) return; const a = g.axes, b = g.buttons; let any = false; for (let i = 0; i < b.length && i < 17; i++) { const d = b[i].pressed || b[i].value > .5; if (d && !padBtn[i]) { any = true; if (EDGE[i]) once[EDGE[i]] = true; if (i === 10) run = !run; } padBtn[i] = d; }
    const m = Math.hypot(a[0], a[1]), lx = curve(a[2] || 0), ly = curve(a[3] || 0); if (any || m > .25 || lx || ly) { padOn = true; if (touch) touch.active = false; } const k = m < .18 ? 0 : Math.min(1, (m - .18) / .75) / m; P.mx = a[0] * k; P.mz = -a[1] * k; if (!P.mx && !P.mz) run = false; P.sprint = run || !!padBtn[5]; P.use = !!padBtn[0]; P.fire = !!padBtn[2] || !!padBtn[7];
    const s = 2.9 * (ctx.settings.sens || 1) * dt; look.x += lx * s; look.y -= ly * s * .7 * (ctx.settings.invert ? -1 : 1);
  }
  return api;
}
