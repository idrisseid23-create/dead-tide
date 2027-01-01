import "../core/part-M3WFDSJA.js";

// js/player/input_touch.js
var B = [["use", "USE", 84, 96, 64], ["fire", "HIT", 22, 150, 54], ["flash", "LIGHT", 150, 34, 46], ["lock", "LOCK", 92, 176, 44], ["crouch", "LOW", 218, 26, 44]];
var TOP = [["book", "BOOK", 74], ["pause", "II", 16]];
function createTouch(ctx, once, held) {
  const T = { active: true, mx: 0, mz: 0, lookX: 0, lookY: 0, use: false, fire: false, crouch: false, sprint: false }, root = document.createElement("div");
  root.dataset.ui = "touch";
  root.style.cssText = "position:fixed;inset:0;z-index:5;pointer-events:none;display:none;font:600 10px/1 system-ui;letter-spacing:.12em;color:#c9d6d4;user-select:none;-webkit-user-select:none;touch-action:none";
  const ring = (css) => {
    const d = document.createElement("div");
    d.style.cssText = "position:absolute;border:1px solid #9fb3b255;border-radius:50%;background:#0b131688;display:flex;align-items:center;justify-content:center;" + css;
    root.append(d);
    return d;
  };
  const pad = ring("width:120px;height:120px;display:none"), nub = ring("width:46px;height:46px;display:none;background:#9fb3b244");
  let move = null, look = null, shown = false;
  const r = { x: 0, y: 0 };
  const bind = (d, k) => {
    d.style.pointerEvents = "auto";
    const go = (on) => (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (on) {
        once[k] = true;
        d.style.background = "#9fb3b255";
        if (k === "crouch") T.crouch = !T.crouch;
      } else d.style.background = "#0b131688";
      if (k === "use" || k === "fire") T[k] = on;
    };
    d.addEventListener("touchstart", go(true), { passive: false });
    d.addEventListener("touchend", go(false), { passive: false });
    d.addEventListener("touchcancel", go(false), { passive: false });
  };
  for (const [k, t, x, y, s] of B) {
    const d = ring(`right:calc(${x}px + env(safe-area-inset-right));bottom:calc(${y}px + env(safe-area-inset-bottom));width:${s}px;height:${s}px`);
    d.textContent = t;
    bind(d, k);
  }
  for (const [k, t, x] of TOP) {
    const d = ring(`right:${x}px;top:14px;width:44px;height:44px`);
    d.textContent = t;
    bind(d, k);
  }
  (document.getElementById("ui") || document.body).append(root);
  const ui = (t) => t.target?.closest?.("button,a,input,select,label,.screen");
  addEventListener("touchstart", (e) => {
    if (!shown) return;
    for (const t of e.changedTouches) {
      if (ui(t)) continue;
      if (t.clientX < innerWidth * 0.42 && move === null) {
        move = t.identifier;
        r.x = t.clientX;
        r.y = t.clientY;
        for (const [d, s] of [[pad, 60], [nub, 23]]) {
          d.style.display = "flex";
          d.style.left = r.x - s + "px";
          d.style.top = r.y - s + "px";
        }
      } else if (look === null) {
        look = t.identifier;
        T.px = t.clientX;
        T.py = t.clientY;
      }
    }
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === move) {
        let x = (t.clientX - r.x) / 52, y = (t.clientY - r.y) / 52;
        const l = Math.hypot(x, y);
        T.sprint = l > 1.5 && y < -1;
        if (l > 1) {
          x /= l;
          y /= l;
        }
        nub.style.left = r.x + x * 52 - 23 + "px";
        nub.style.top = r.y + y * 52 - 23 + "px";
        T.mx = Math.abs(x) < 0.12 ? 0 : x;
        T.mz = Math.abs(y) < 0.12 ? 0 : -y;
      } else if (t.identifier === look) {
        const k = 52e-4 * (ctx.settings.sens || 1);
        T.lookX += (t.clientX - T.px) * k;
        T.lookY -= (t.clientY - T.py) * k * (ctx.settings.invert ? -1 : 1);
        T.px = t.clientX;
        T.py = t.clientY;
      }
    }
    if (shown && e.cancelable && !ui(e)) e.preventDefault();
  }, { passive: false });
  const end = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === move) {
        move = null;
        T.mx = T.mz = 0;
        T.sprint = false;
        pad.style.display = nub.style.display = "none";
      }
      if (t.identifier === look) look = null;
    }
  };
  addEventListener("touchend", end);
  addEventListener("touchcancel", end);
  T.update = (on) => {
    on = on && T.active;
    if (on !== shown) {
      shown = on;
      root.style.display = on ? "block" : "none";
    }
  };
  T.clear = () => {
    T.mx = T.mz = T.lookX = T.lookY = 0;
    T.use = T.fire = T.sprint = false;
    move = look = null;
    pad.style.display = nub.style.display = "none";
  };
  return T;
}

// js/player/input.js
var KEYS = { KeyW: "up", ArrowUp: "up", KeyS: "down", ArrowDown: "down", KeyA: "left", ArrowLeft: "left", KeyD: "right", ArrowRight: "right", ShiftLeft: "sprint", ShiftRight: "sprint", KeyC: "crouch", KeyE: "use", KeyX: "walk" };
var ONCE = { KeyE: "use", KeyF: "flash", Space: "lock", Tab: "book", Digit1: "s1", Digit2: "s2", Digit3: "s3", Digit4: "s4" };
var PLAY = /* @__PURE__ */ new Set(["opening", "night", "dawn", "ending"]);
var LOOK = 21e-4;
var PRESS = ["use", "fire", "lock", "flash", "book", "crouch", "sprint"];
function create(ctx) {
  const I = ctx.state.input, S = ctx.state, held = /* @__PURE__ */ Object.create(null), once = /* @__PURE__ */ Object.create(null), look = { x: 0, y: 0 };
  let locked = false, refused = 0, everLocked = false, drag = false, btn = 0, expecting = false, wheel = 0, pad = null, padOn = false, padBtn = [], toggles = { crouch: false, sprint: false }, bot = null, touch = null, wantLock = false, pausedByUs = false, lastTry = -9;
  const el = typeof document !== "undefined" && document.getElementById ? document.getElementById("game") : null, playing = () => PLAY.has(S.mode) && !S.menu, now = () => typeof performance !== "undefined" ? performance.now() / 1e3 : 0;
  Object.assign(I, { walk: false, wheel: 0, crouchPressed: false, sprintPressed: false, bookPressed: false });
  function tryLock() {
    if (!el?.requestPointerLock || drag) return;
    wantLock = true;
    lastTry = now();
    let p;
    try {
      p = el.requestPointerLock();
    } catch (e) {
      fail(e);
      return;
    }
    p?.catch?.(fail);
  }
  function fail() {
    if (!wantLock) return;
    wantLock = false;
    refused++;
    if (!everLocked || refused > 3) {
      drag = true;
      ctx.bus.emit("input:drag", { on: true });
    }
  }
  const api = {
    get locked() {
      return locked;
    },
    get dragMode() {
      return drag;
    },
    get padActive() {
      return padOn;
    },
    get touchActive() {
      return !!touch?.active;
    },
    capture() {
      if (!locked && !touch?.active) tryLock();
    },
    release() {
      expecting = true;
      if (locked) document.exitPointerLock?.();
    },
    pause(on) {
      if (S.paused === on) return;
      S.paused = on;
      clear();
      ctx.bus.emit("paused", { on });
    },
    drive(o) {
      bot = o;
      if (!o) clear();
    },
    setDrag(on) {
      drag = on;
      refused = 0;
      if (on && locked) api.release();
    },
    init() {
      if (!el) return;
      const W = window;
      W.addEventListener("keydown", (e) => {
        if (e.ctrlKey || e.altKey || e.metaKey) return;
        if (/INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || "")) return;
        padOn = false;
        if (e.code === "Tab" || e.code === "Space" && playing() || e.code.startsWith("Arrow") && playing()) e.preventDefault();
        if (e.code === "Escape") {
          if (!e.repeat && playing() && !e.defaultPrevented && !locked) once.pause = true;
          return;
        }
        if (e.repeat) return;
        if (KEYS[e.code]) held[e.code] = true;
        if (ONCE[e.code]) once[ONCE[e.code]] = true;
        if (e.code === "KeyC") once.crouch = true;
        if (e.code.startsWith("Shift")) once.sprint = true;
      });
      W.addEventListener("keyup", (e) => {
        delete held[e.code];
      });
      W.addEventListener("blur", () => {
        clear();
        if (playing() && !S.paused && !ctx.flags.debug) api.pause(true);
      });
      const onUi = (t) => !!t?.closest?.("button,a,input,select,label,.screen,[data-ui]");
      W.addEventListener("mousedown", (e) => {
        if (onUi(e.target)) return;
        padOn = false;
        if (!playing() || S.paused) return;
        if (!locked && !drag) {
          if (e.button === 0) tryLock();
          return;
        }
        btn |= 1 << e.button;
        if (locked ? e.button === 0 : e.button === 2) {
          once.fire = true;
          held.fire = true;
        }
      });
      W.addEventListener("mouseup", (e) => {
        btn &= ~(1 << e.button);
        if (locked ? e.button === 0 : e.button === 2) held.fire = false;
      });
      W.addEventListener("contextmenu", (e) => {
        if (!onUi(e.target)) e.preventDefault();
      });
      W.addEventListener("mousemove", (e) => {
        if (!locked && !(drag && btn & 1)) return;
        const k = LOOK * (ctx.settings.sens || 1);
        let x = e.movementX || 0, y = e.movementY || 0;
        if (Math.abs(x) > 400 || Math.abs(y) > 400) return;
        look.x += x * k * (drag ? 1.6 : 1);
        look.y -= y * k * (drag ? 1.6 : 1) * (ctx.settings.invert ? -1 : 1);
      });
      W.addEventListener("wheel", (e) => {
        if (playing()) wheel = Math.sign(e.deltaY);
      }, { passive: true });
      document.addEventListener("pointerlockchange", () => {
        const was = locked;
        locked = document.pointerLockElement === el;
        if (locked) {
          everLocked = true;
          refused = 0;
          wantLock = false;
          expecting = false;
        } else if (was) {
          btn = 0;
          clear();
          if (!expecting && playing() && !S.paused) api.pause(true);
          expecting = false;
        }
      });
      document.addEventListener("pointerlockerror", () => fail());
      document.addEventListener("visibilitychange", () => {
        if (document.hidden && playing() && !S.paused && !ctx.flags.debug) api.pause(true);
      });
      W.addEventListener("gamepadconnected", (e) => {
        pad = e.gamepad.index;
      });
      W.addEventListener("gamepaddisconnected", (e) => {
        if (pad === e.gamepad.index) {
          pad = null;
          padOn = false;
          if (playing() && !S.paused) api.pause(true);
        }
      });
      const startTouch = () => {
        if (!touch) touch = createTouch(ctx, once, held);
        touch.active = true;
        drag = false;
        padOn = false;
      };
      if (ctx.flags.touch) startTouch();
      W.addEventListener("touchstart", startTouch, { passive: true });
    },
    paused() {
      if (pad !== null) pollPad(0);
      if (once.pause || once.start) {
        once.pause = once.start = false;
        if (!S.menu || S.menu === "pause") api.pause(false);
      }
    },
    // main.js calls this every frame while paused
    fixed(dt) {
      if (pad !== null) pollPad(dt);
      if (S.menu && locked) api.release();
      const on = playing() && !S.paused, tap = ctx.settings.hold === false;
      if (once.start) {
        once.start = false;
        once.pause = true;
      }
      if (!on) {
        once.fire = false;
        if (S.menu) for (const k of PRESS) once[k] = false;
      }
      let x = 0, z = 0;
      for (const c in KEYS) if (held[c]) {
        const k = KEYS[c];
        if (k === "up") z += 1;
        else if (k === "down") z -= 1;
        else if (k === "left") x -= 1;
        else if (k === "right") x += 1;
      }
      x = Math.max(-1, Math.min(1, x));
      z = Math.max(-1, Math.min(1, z));
      I.walk = !!held.KeyX;
      if (x && z) {
        x *= Math.SQRT1_2;
        z *= Math.SQRT1_2;
      }
      if (padOn && !x && !z) {
        x = P.mx;
        z = P.mz;
      }
      if (touch?.active && (touch.mx || touch.mz)) {
        x = touch.mx;
        z = touch.mz;
      }
      if (tap) {
        if (once.crouch) toggles.crouch = !toggles.crouch;
        if (once.sprint) toggles.sprint = !toggles.sprint;
        if (!x && !z) toggles.sprint = false;
      } else toggles.crouch = toggles.sprint = false;
      if (once.padCrouch) {
        P.crouch = !P.crouch;
        once.padCrouch = false;
      }
      I.mx = on ? x : 0;
      I.mz = on ? z : 0;
      I.lookX = look.x + (touch?.lookX || 0);
      I.lookY = look.y + (touch?.lookY || 0);
      look.x = look.y = 0;
      if (touch) touch.lookX = touch.lookY = 0;
      I.sprint = tap ? toggles.sprint : !!(held.ShiftLeft || held.ShiftRight) || padOn && P.sprint || !!touch?.sprint;
      I.crouch = (tap ? toggles.crouch : !!held.KeyC) || P.crouch || !!touch?.crouch;
      I.use = !!held.KeyE || padOn && P.use || !!touch?.use;
      I.fire = !!held.fire || padOn && P.fire || !!touch?.fire;
      I.usePressed = !!once.use;
      I.firePressed = !!once.fire;
      I.lockPressed = !!once.lock;
      I.flashPressed = !!once.flash;
      I.bookPressed = I.book = !!once.book;
      I.crouchPressed = !!once.crouch;
      I.sprintPressed = !!once.sprint;
      I.slot = once.s1 ? 1 : once.s2 ? 2 : once.s3 ? 3 : once.s4 ? 4 : 0;
      I.wheel = wheel;
      wheel = 0;
      I.pause = !!once.pause;
      for (const k in once) once[k] = false;
      if (bot) {
        for (const k in bot) I[k] = bot[k];
        for (const k in bot) if (k.endsWith("Pressed") || k === "slot" || k === "lookX" || k === "lookY" || k === "wheel" || k === "pause") delete bot[k];
      }
      if (I.pause && playing()) api.pause(true);
    },
    update() {
      if (look.x || look.y || touch?.lookX || touch?.lookY) {
        I.lookX += look.x + (touch?.lookX || 0);
        I.lookY += look.y + (touch?.lookY || 0);
        look.x = look.y = 0;
        if (touch) touch.lookX = touch.lookY = 0;
      }
      touch?.update(playing() && !S.paused);
    },
    reset() {
      clear();
      P.crouch = false;
      toggles.crouch = toggles.sprint = false;
    }
  };
  function clear() {
    for (const k in held) held[k] = false;
    for (const k in once) once[k] = false;
    look.x = look.y = 0;
    btn = 0;
    touch?.clear();
  }
  const P = { mx: 0, mz: 0, sprint: false, crouch: false, use: false, fire: false }, curve = (v) => {
    const a = Math.abs(v);
    return a < 0.14 ? 0 : Math.sign(v) * Math.pow((a - 0.14) / 0.86, 1.7);
  };
  const EDGE = { 0: "use", 1: "padCrouch", 2: "fire", 3: "flash", 4: "lock", 7: "fire", 8: "book", 9: "start", 12: "s1", 15: "s2", 13: "s3", 14: "s4" };
  let run = false;
  function pollPad(dt) {
    const g = navigator.getGamepads?.()[pad];
    if (!g) return;
    const a = g.axes, b = g.buttons;
    let any = false;
    for (let i = 0; i < b.length && i < 17; i++) {
      const d = b[i].pressed || b[i].value > 0.5;
      if (d && !padBtn[i]) {
        any = true;
        if (EDGE[i]) once[EDGE[i]] = true;
        if (i === 10) run = !run;
      }
      padBtn[i] = d;
    }
    const m = Math.hypot(a[0], a[1]), lx = curve(a[2] || 0), ly = curve(a[3] || 0);
    if (any || m > 0.25 || lx || ly) {
      padOn = true;
      if (touch) touch.active = false;
    }
    const k = m < 0.18 ? 0 : Math.min(1, (m - 0.18) / 0.75) / m;
    P.mx = a[0] * k;
    P.mz = -a[1] * k;
    if (!P.mx && !P.mz) run = false;
    P.sprint = run || !!padBtn[5];
    P.use = !!padBtn[0];
    P.fire = !!padBtn[2] || !!padBtn[7];
    const s = 2.9 * (ctx.settings.sens || 1) * dt;
    look.x += lx * s;
    look.y -= ly * s * 0.7 * (ctx.settings.invert ? -1 : 1);
  }
  return api;
}
export {
  create as default
};
