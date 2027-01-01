import {
  note
} from "../core/part-KDRHLFE6.js";
import {
  coast,
  groundHeight
} from "../core/part-XLOGB446.js";
import {
  FLOOR_H,
  ROOMS,
  STAIR0,
  TOP,
  outerRadius
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/actors/enemies-limp.js
var OUT = [0, 0];
function limp(ctx, e, vx = 0, vy = 0, vz = 0) {
  const h = e.human;
  if (!h?.ragdoll || !h.bones?.hips || !ctx.sys.physics?.ragdoll) return false;
  if (h.driven) return true;
  h.reach?.("L", null);
  h.reach?.("R", null);
  h.look?.(null);
  return !!h.ragdoll(true, { mass: 84, damp: 1.15, groove: e.y < 4, vel: { x: vx, y: vy, z: vz } });
}
function stand(e, clip, o) {
  const h = e.human;
  if (!h) return;
  if (h.driven) {
    h.ragdoll(false, { y: e.y });
    const d = e.d;
    if (d) {
      d.ox = h.root.position.x - e.x;
      d.oz = h.root.position.z - e.z;
      d.oy = 0;
      d.yaw = h.yaw;
      d.slow = 2.6;
    }
  }
  if (clip) h.play?.(clip, o);
}
function away(e, P, v = 1) {
  const x = e.x - P.x, z = e.z - P.z, l = Math.hypot(x, z) || 1;
  OUT[0] = x / l * v;
  OUT[1] = z / l * v;
  return OUT;
}

// js/actors/enemies-climber.js
var BEAM_TIME = 3;
var GRAB = 15;
var DECK = TOP + 21.6;
var R_STAIR = 2.35;
var R_RAIL = 3.95;
var R_PANE = 3.55;
var DOOR_A = -Math.PI / 2;
var HIDE = [-1.15, TOP + 10.8, 1.5];
var ang = (e) => Math.atan2(e.x, -e.z);
var put = (e, a, r) => {
  e.x = Math.sin(a) * r;
  e.z = -Math.cos(a) * r;
};
var wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var stairAngle = (y) => STAIR0 + (y - TOP) / FLOOR_H * Math.PI;
var turn = (e, to, dt, k = 7) => {
  e.yaw += wrap(to - e.yaw) * Math.min(1, dt * k);
};
var slideR = (e, to, dt, v = 1.3) => {
  const r = Math.hypot(e.x, e.z), n = r + Math.sign(to - r) * Math.min(Math.abs(to - r), v * dt);
  put(e, e.a, n);
};
var enemies_climber_default = {
  hp: 100,
  model: "climber",
  burnt: BEAM_TIME,
  start(e, api, ctx) {
    e.warned = false;
    if (e.o.late) {
      [e.x, e.y, e.z] = HIDE;
      e.yaw = -Math.PI / 2;
      e.inside = true;
      e.to = "lamp";
      e.a = 0;
      return api.go(e, "hide");
    }
    const a = e.o.angle ?? ctx.rng() * 6.28;
    e.a = a;
    let r = 62;
    while (r > 20 && coast(Math.sin(a) * r, -Math.cos(a) * r) < -2.5) r -= 0.5;
    put(e, a, r);
    e.y = -1.2;
    e.yaw = a + Math.PI;
    e.burst = 0;
    e.looks = 0;
    e.warned = false;
    api.go(e, "swim");
  },
  pose(e, api, ctx, s) {
    const h = e.human;
    if (!h) return;
    if ((s ?? e.state) === "hide") {
      h.pose?.("back");
      return;
    }
    if (s === "down") {
      const q = away(e, ctx.state.player, 1.1);
      if (limp(ctx, e, q[0], 0.2, q[1])) return;
    }
    if (h.driven) {
      if (s === "leave" && !e.inside) return;
      stand(e);
    }
    const c = { swim: "crawl", walk: "walk_dead", climb: "climb", cling: "cling", over: "climb_over", glass: "hands_up", inside: "walk_dead", stove: "hands_out", chase: "walk_dead", hold: "grab", round: "walk_dead", fall: "fall", down: "fall", up: "get_up", leave: e.inside ? "walk_dead" : "crawl", sink: "lie" }[s ?? e.state];
    h.play?.(c, { loop: !["climb_over", "get_up", "fall", "lie"].includes(c), fade: 0.25 });
  },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, c = ctx.sys.lamp?.climb || { speed: 0.8, breakGlass: false, mode: "safe" }, out2 = !e.inside, calm = c.mode === "peace" || e.calm && e.inside;
    if (c.mode === "peace") e.calm = true;
    if (out2 && !["fall", "sink", "leave"].includes(e.state) && api.burn(e, dt, BEAM_TIME)) {
      if (e.state === "down") {
        ctx.bus.emit("enemy:letgo", { e });
        return api.go(e, "leave");
      }
      return api.fall(e);
    }
    e.sound -= dt;
    switch (e.state) {
      case "hide": {
        const d = Math.hypot(P.x - e.x, P.y - e.y, P.z - e.z);
        if (d < 2.1) e.seen += dt;
        if (e.sound <= 0) {
          e.sound = 7 + ctx.rng() * 6;
          api.sound(e, "drip", { gain: 0.5 });
        }
        if (e.seen > 1.6 || S.clock.h > (e.o.until ?? 3.4) && d > 3) {
          api.sound(e, "dead_gasp", { gain: 0.7 });
          ctx.bus.emit("late:up", { e, found: e.seen > 1.6 });
          e.seen = 0;
          api.go(e, "up");
        }
        break;
      }
      case "swim": {
        const d = api.walk(e, 0, 0, 1.3, dt);
        if (coast(e.x, e.z) > 1.5 || d < 20) {
          api.sound(e, "splash_small", { gain: 0.5 });
          api.go(e, "walk");
        }
        break;
      }
      case "walk": {
        if (api.lure.t > 0 && Math.hypot(api.lure.x - e.x, api.lure.z - e.z) > 3) {
          api.walk(e, api.lure.x, api.lure.z, 1.8, dt);
          break;
        }
        if (!calm && P.room === "outside" && P.caught <= 0 && api.seePlayer(e, api.notice()) && !e.o.tutorial) {
          api.go(e, "chase");
          break;
        }
        const a = ang(e), r = outerRadius(e.y + 0.3) + 0.34;
        e.a = a;
        if (!e.o.tutorial || e.o.warn) api.fx?.passing(e, c.speed, Math.max(0, Math.hypot(e.x, e.z) - r) / 2.6);
        api.walk(e, 0, 0, 2.6, dt);
        if (Math.hypot(e.x, e.z) < r + 0.25) {
          e.a = a;
          put(e, a, r);
          e.y = Math.max(e.y, groundHeight(e.x, e.z));
          e.yaw = a + Math.PI;
          const door = c.speed > 1 && Math.abs(wrap(a - Math.PI)) < 0.9 && ctx.rng.chance(0.5);
          api.go(e, door ? "door" : "climb");
        }
        if (e.sound <= 0) {
          e.sound = 0.5;
          api.sound(e, "step_rock", { gain: 0.35 });
        }
        break;
      }
      case "door": {
        const D = S.door;
        api.walk(e, 0, 5.1, 1.6, dt);
        if (Math.hypot(e.x, e.z - 5.1) < 0.6) {
          e.sound <= 0 && (e.sound = 1.7, D.open > 0.5 ? 0 : (D.hp -= D.barred ? 12 : 30, api.sound(e, "door_hit", { gain: 0.9 }), ctx.bus.emit("door:hit", { hp: D.hp })));
          if (D.hp <= 0 || D.open > 0.5) {
            D.hp = Math.max(0, D.hp);
            D.open = D.want = 1;
            ctx.sys.tower?.openDoor?.("front", 1);
            e.inside = true;
            e.y = TOP;
            e.to = "stove";
            api.go(e, "inside");
          }
        }
        break;
      }
      case "climb": {
        e.yaw = e.a + Math.PI;
        e.burst -= dt;
        if (e.burst <= 0) {
          e.burst = 1.5 + ctx.rng() * 1.4;
          if (ctx.rng.chance(0.55)) {
            api.go(e, "cling");
            e.hang = 0.35 + ctx.rng() * 0.7;
            break;
          }
        }
        api.fx?.passing(e, c.speed);
        if (e.lit > 0.05) {
          e.hang = 0.5;
          api.go(e, "cling");
          break;
        }
        e.y += c.speed * 1.28 * dt;
        e.a += Math.sin(e.id * 9 + e.y * 0.5) * 0.05 * dt;
        put(e, e.a, outerRadius(e.y) + 0.3);
        if (e.sound <= 0) {
          e.sound = 0.28 + ctx.rng() * 0.3;
          api.sound(e, "climb", { gain: 0.6, ref: 3.5 });
        }
        if (e.y > DECK - 0.55) api.go(e, "over");
        break;
      }
      case "cling": {
        e.hang -= dt;
        if (e.lit > 0.05) e.hang = Math.max(e.hang, 0.3);
        if (e.human) e.human.look?.(api.v.set(0, DECK + 2, 0));
        if (e.hang <= 0) api.go(e, "climb");
        break;
      }
      case "over": {
        if (e.t < dt * 1.5 || !e.r0) e.r0 = Math.hypot(e.x, e.z);
        const k = Math.min(1, e.t / 1.7);
        e.y = DECK - 0.55 + 0.55 * k + Math.sin(k * 3.14) * 0.9;
        put(e, e.a, e.r0 + (R_RAIL - e.r0) * k);
        if (k >= 1) {
          e.y = DECK;
          api.go(e, "glass");
          api.sound(e, "step_metal", { gain: 0.7 });
        }
        break;
      }
      case "glass": {
        const near = P.room === "balcony" || P.y > DECK - 1 && Math.hypot(P.x, P.z) > 3.2;
        if (near && !calm && P.caught <= 0) {
          const pa = Math.atan2(P.x, -P.z), d = wrap(pa - ang(e));
          if (Math.abs(d) < 0.28) {
            api.go(e, "hold");
            break;
          }
          e.a += Math.sign(d) * dt * 0.32;
          slideR(e, 3.9, dt);
          turn(e, e.a + Math.sign(d) * Math.PI / 2, dt);
          break;
        }
        slideR(e, R_PANE, dt);
        turn(e, e.a + Math.PI, dt);
        if (e.sound <= 0) {
          e.sound = 2.4;
          api.sound(e, "wipe", { gain: 0.3 });
          const i = Math.floor((e.a / 6.283 % 1 + 1) % 1 * 8);
          S.lamp.panes[i] = Math.min(1, S.lamp.panes[i] + 0.22);
        }
        if (c.breakGlass && e.t > 2.5) {
          ctx.bus.emit("enemy:glass", { e });
          ctx.sys.tower?.breakPane?.(Math.floor((e.a / 6.283 % 1 + 1) % 1 * 8));
          e.inside = true;
          e.y = DECK;
          api.go(e, "inside");
          e.to = "you";
        } else if (e.t > 13 - Math.abs(wrap(DOOR_A - e.a)) * R_RAIL / 1.5) api.go(e, "round");
        break;
      }
      case "round": {
        const d = wrap(DOOR_A - e.a);
        slideR(e, 3.9, dt);
        if (P.room === "balcony" && !calm && P.caught <= 0 && Math.hypot(P.x - e.x, P.z - e.z) < 1.3) {
          api.go(e, "hold");
          break;
        }
        if (Math.abs(d) > 0.05) {
          e.a += Math.sign(d) * Math.min(Math.abs(d), 1.5 / 3.9 * dt);
          put(e, e.a, Math.hypot(e.x, e.z));
          turn(e, e.a + Math.sign(d) * Math.PI / 2, dt);
          break;
        }
        api.sound(e, "door_open", { gain: 0.5 });
        ctx.sys.tower?.openDoor?.("balcony", 1);
        ctx.after(4, () => {
          if (P.room !== "balcony") ctx.sys.tower?.openDoor?.("balcony", 0);
        });
        e.inside = true;
        e.y = DECK;
        e.to = P.room === "lamp" ? "you" : ctx.rng.chance(0.45) ? "lamp" : "stove";
        api.go(e, "inside");
        break;
      }
      case "inside": {
        const r = Math.hypot(e.x, e.z), same = Math.abs(P.y - e.y) < 1.6 && P.room !== "outside";
        if (same && !calm && P.caught <= 0 && (e.to === "you" || e.seen > 2.2)) {
          api.go(e, "chase");
          break;
        }
        if (same && Math.hypot(P.x - e.x, P.z - e.z) < 3) e.seen += dt;
        if (calm) e.to = "stove";
        if (e.to === "lamp" && e.y > DECK - 0.5) {
          e.x += (0.9 - e.x) * dt * 0.8;
          e.z += (0.2 - e.z) * dt * 0.8;
          if (e.t > 5) {
            if (ctx.time.now > (api.nextBulb || 0)) {
              ctx.sys.lamp?.breakBulb?.();
              api.nextBulb = ctx.time.now + (S.run.night < 4 ? 70 : 40);
            }
            e.to = "stove";
            e.t = 0;
          }
          break;
        }
        const goal = TOP;
        if (e.y > goal + 0.05) {
          const a = stairAngle(e.y), tr = R_STAIR;
          if (r > tr + 0.4 || r < tr - 0.4) {
            const q = tr / (r || 1);
            e.x += (e.x * q - e.x) * dt * 2 + (r < 0.2 ? dt : 0);
            e.z += (e.z * q - e.z) * dt * 2;
          }
          const d = wrap(a - ang(e));
          if (Math.abs(d) > 0.25) {
            const na = ang(e) + Math.sign(d) * dt * 0.8;
            put(e, na, Math.max(0.6, r));
            turn(e, na + Math.sign(d) * Math.PI / 2, dt);
          } else {
            e.y -= 0.62 * dt;
            const na = ang(e), w = wrap(stairAngle(e.y) - na);
            put(e, na + Math.sign(w) * Math.min(Math.abs(w), 1.4 * dt), r + Math.sign(tr - r) * Math.min(Math.abs(tr - r), 0.8 * dt));
            turn(e, stairAngle(e.y) - Math.PI / 2, dt);
          }
          if (e.sound <= 0) {
            e.sound = 0.8;
            api.sound(e, "step_stone", { gain: 0.4 });
          }
        } else {
          e.y = goal;
          const sx = -1.5, sz = -1, d = Math.hypot(sx - e.x, sz - e.z);
          if (d > 0.35) {
            e.x += (sx - e.x) / d * dt;
            e.z += (sz - e.z) / d * dt;
            turn(e, Math.atan2(sx - e.x, -(sz - e.z)), dt);
          } else {
            e.seen = 0;
            api.go(e, "stove");
          }
        }
        break;
      }
      case "stove": {
        turn(e, Math.atan2(-2.4 - e.x, 1.6 + e.z), dt, 3);
        if (!calm && api.seePlayer(e, 2.3) && P.caught <= 0) {
          e.seen += dt;
          if (e.seen > 2.5) api.go(e, "chase");
        }
        if (c.mode === "peace") break;
        if (calm || e.t > 40) api.go(e, "leave");
        break;
      }
      case "chase": {
        const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), sp = e.inside ? 1.7 : 2.6;
        if (calm || P.caught > 0 || Math.abs(P.y - e.y) > 3.5 || d > api.notice() * 1.5) {
          if (e.inside) {
            e.to = "stove";
            e.seen = 0;
            api.go(e, "inside");
          } else api.go(e, "walk");
          break;
        }
        if (d < 0.95) {
          api.go(e, "hold");
          break;
        }
        if (e.inside) {
          e.x += dx / d * sp * dt;
          e.z += dz / d * sp * dt;
          turn(e, Math.atan2(dx, -dz), dt, 9);
          e.y += (P.y - e.y) * Math.min(1, dt * 3);
        } else api.walk(e, P.x, P.z, sp, dt);
        if (e.sound <= 0) {
          e.sound = 2.5 + ctx.rng() * 2;
          api.sound(e, "dead_moan", { gain: 0.7 });
        }
        break;
      }
      case "hold": {
        const d = Math.hypot(P.x - e.x, P.z - e.z);
        turn(e, Math.atan2(P.x - e.x, -(P.z - e.z)), dt, 12);
        if (!e.gasp) {
          e.gasp = true;
          api.wind(e, "dead_gasp", { gain: 0.9 });
        }
        if (P.coat && !e.cloth && e.t > 0.22) {
          e.cloth = true;
          api.sound(e, "cloth", { gain: 0.9 });
          ctx.bus.emit("enemy:coat", { e });
        }
        if (d > 1.5 || P.caught > 0) {
          api.go(e, "chase");
          break;
        }
        if (e.t > 0.55 && !e.bit) {
          e.bit = true;
          api.grabPlayer(e, GRAB);
        }
        if (e.t > 1.7) {
          e.bit = e.gasp = e.cloth = false;
          e.t = 0;
        }
        break;
      }
      case "fall": {
        const r0 = Math.hypot(e.x, e.z);
        if (e.y > DECK - 0.7 && r0 < 5.05) {
          put(e, ang(e), r0 + 3.2 * dt);
          const k = Math.min(1, (r0 - 3.5) / 1.5);
          e.y = Math.max(e.y, DECK + Math.sin(Math.max(0, k) * Math.PI * 0.75) * 1.15);
          break;
        }
        e.fallV = (e.fallV || 0) + 9.81 * dt;
        e.y -= e.fallV * dt;
        const r = Math.hypot(e.x, e.z);
        if (r < 14) {
          e.x *= 1 + 0.28 * dt;
          e.z *= 1 + 0.28 * dt;
        }
        const g = Math.max(-1, groundHeight(e.x, e.z));
        if (e.y <= g) {
          e.y = g;
          if (e.fallV > 4) api.sound(e, "body_drop", { gain: 0.8 });
          api.go(e, "leave");
        }
        break;
      }
      case "leave": {
        if (e.inside) {
          if (e.y > TOP + 0.6) {
            e.calm = true;
            e.to = "stove";
            api.go(e, "inside");
            break;
          }
          const D = S.door, d = Math.hypot(e.x, e.z - 4.9);
          if (D.open < 0.5 && D.hp > 0 && Math.hypot(e.x, e.z - 3.1) < 0.5) {
            if (e.t > 3) {
              D.barred = false;
              D.want = 1;
            }
            turn(e, Math.PI, dt);
            break;
          }
          api.to(e, e.x * 0.6, Math.abs(e.x) > 0.5 && e.z < 2.6 ? 2.8 : 5.2, 1.15, dt);
          if (e.z > 4.9 || d < 0.3 || e.t > 30) {
            e.inside = false;
            api.go(e, "leave");
          }
          break;
        }
        if (e.t < 2.5) break;
        const a = ang(e);
        api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 1.5, dt);
        if (coast(e.x, e.z) < -2 || e.t > 50) {
          api.sound(e, "splash_small", { gain: 0.4 });
          api.remove(e);
        }
        break;
      }
      case "down": {
        if (e.t > (e.downFor || 8)) {
          e.hp = Math.max(e.hp, e.max * 0.5);
          api.go(e, "up");
        }
        break;
      }
      case "up":
        if (e.t > 1.6) api.go(e, e.inside ? "inside" : "walk");
        break;
    }
  },
  hit(e, dmg, api, ctx, weapon) {
    if (e.state === "down" || e.state === "fall") return;
    e.hp -= dmg;
    if (e.state === "hide") {
      e.seen = 9;
      return;
    }
    if (["climb", "cling", "over", "glass", "round", "sill"].includes(e.state) && (e.hitN >= 2 || e.hp <= 0)) {
      if (weapon === "harpoon") {
        e.nailed = true;
        return api.pin(e, 6);
      }
      return api.fall(e);
    }
    if (e.hp <= 0) {
      e.hp = e.max;
      e.downFor = 45;
      ctx.bus.emit("enemy:down", { e });
      return api.go(e, "down");
    }
    if (e.hitN % 2 === 0) {
      e.downFor = 8;
      ctx.bus.emit("enemy:down", { e });
      return api.go(e, "down");
    }
    api.knock(e, 0.5);
    e.bit = e.gasp = false;
    if (["climb", "cling", "over", "glass", "round", "sill"].includes(e.state)) return;
    api.go(e, "chase");
    e.t = -0.6;
  },
  unpin(e, api) {
    if (e.nailed) {
      e.nailed = false;
      api.fall(e);
    }
  },
  draw(e, dt, api, ctx) {
    const h = e.human, P = ctx.state.player;
    if (!h) return;
    if (e.state === "fall" && e.fallV > 0.3 && !h.driven) {
      const r = Math.hypot(e.x, e.z) || 1;
      limp(ctx, e, e.x / r * 1.5, -e.fallV, e.z / r * 1.5);
    }
    if (h.driven) {
      if (e.state === "leave" && e.t > 2.4) stand(e, "crawl", { loop: true, fade: 1.1 });
      else return;
    }
    if (e.state === "chase" || e.state === "hold" || e.state === "glass") h.look?.(ctx.camera.position);
    else if (e.state !== "cling" && e.looked) h.look?.(null);
    e.looked = e.state === "chase" || e.state === "hold" || e.state === "glass" || e.state === "cling";
    if (e.state === "hold" && e.t > 0.1) {
      const s = Math.sin(P.yaw), c = -Math.cos(P.yaw);
      h.reach?.("L", api.v.set(P.x + s * 0.22 - c * 0.12, P.y + 1.28, P.z + c * 0.22 + s * 0.12), Math.min(1, e.t * 3));
      h.reach?.("R", api.v.set(P.x + s * 0.2 + c * 0.14, P.y + 1.12, P.z + c * 0.2 - s * 0.14), Math.min(1, e.t * 3));
      e.reached = true;
    } else if (e.reached) {
      e.reached = false;
      h.reach?.("L", null);
      h.reach?.("R", null);
    }
    if ((e.dripT = (e.dripT || 0) - dt) <= 0) {
      e.dripT = 0.5;
      ctx.sys.particles?.burst?.("drip", api.v.set(e.x, e.y + 1, e.z), DRIP);
    }
  }
};
var DRIP = { n: 1, spread: 0.2, speed: 0.2 };

// js/actors/enemies-more.js
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var DOOR_Z = 5;
var anim = (e, c, o) => e.human?.play?.(c, { loop: true, fade: 0.3, ...o });
var shore = (a) => {
  let r = 62;
  while (r > 20 && coast(Math.sin(a) * r, -Math.cos(a) * r) < -2.5) r -= 0.5;
  return [Math.sin(a) * r, -Math.cos(a) * r];
};
var out = (e, api, sp, dt) => {
  const a = Math.atan2(e.x, -e.z);
  api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, sp, dt);
  if (coast(e.x, e.z) < -2 || e.t > 60) {
    api.sound(e, "splash_small", { gain: 0.5 });
    api.remove(e);
  }
};
var grabber = {
  hp: 80,
  model: null,
  start(e, api) {
    api.go(e, "hold");
    e.tick = 0;
  },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, B = ctx.sys.bodies, b = B?.byId?.(e.o.body);
    if (!b || b.quiet || b.held <= 0 || P.caught > 0) {
      api.remove(e);
      return;
    }
    const d = Math.hypot(P.x - b.x, P.z - b.z);
    if (d > 2.6) {
      b.held = 0;
      api.remove(e);
      return;
    }
    if (api.burn(e, dt, 1.5, 0.3)) {
      b.beam = 9;
      B.strike(b);
      api.remove(e);
      return;
    }
    b.held = Math.max(b.held, 0.2);
    const wet = coast(P.x, P.z) < -1;
    let nx = coast(P.x - 0.5, P.z) - coast(P.x + 0.5, P.z), nz = coast(P.x, P.z - 0.5) - coast(P.x, P.z + 0.5);
    const q = Math.hypot(nx, nz) || 1;
    nx /= q;
    nz /= q;
    ctx.sys.player?.push?.(nx * 0.8 * dt * 6, nz * 0.8 * dt * 6);
    b.x += nx * 0.8 * dt;
    b.z += nz * 0.8 * dt;
    b.y = Math.max(groundHeight(b.x, b.z), -1);
    e.x = b.x;
    e.y = b.y;
    e.z = b.z;
    e.tick += dt;
    if (e.tick > 0.5) {
      e.tick -= 0.5;
      api.grabPlayer(e, 2.5, true);
      if (wet) P.wet = 1;
    }
    if (e.sound <= 0) {
      e.sound = 1.1;
      api.sound(e, "drag_sand", { gain: 0.6 });
    }
    e.sound -= dt;
  },
  hit(e, dmg, api, ctx) {
    const b = ctx.sys.bodies?.byId?.(e.o.body);
    if (b) ctx.sys.bodies.strike(b);
    e.hp -= dmg;
    api.remove(e);
  }
};
var hermit = {
  hp: 160,
  model: "hermit",
  burnt: 3,
  start(e, api) {
    e.side = e.id % 2 ? 1 : -1;
    e.bare = !!e.o.bare;
    api.go(e, e.o.still ? "pretend" : e.o.flee ? "flee" : "rise");
  },
  pose(e, api, ctx, s) {
    anim(e, { pretend: "hermit_lie", rise: "hermit_rise", circle: "hermit_scuttle", strike: "hermit_strike", flee: "hermit_scuttle", stand: "hermit_wave", down: "hermit_lie", hide: "hermit_lie" }[s ?? e.state], { loop: (s ?? e.state) !== "rise" });
  },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, d = Math.hypot(P.x - e.x, P.z - e.z);
    e.sound -= dt;
    if (e.sound <= 0 && e.state !== "hide") {
      e.sound = 0.9 + ctx.rng() * 1.6;
      api.sound(e, "knuckles", { gain: 0.7 });
    }
    if (e.state !== "flee" && e.state !== "hide" && api.burn(e, dt, 3, 0.6)) {
      ctx.bus.emit("enemy:down", { e });
      e.burnt = true;
      drop(e, ctx);
      return api.go(e, "flee");
    }
    switch (e.state) {
      case "pretend":
        if (d < 2.2 && e.t > 1) api.go(e, "rise");
        break;
      case "rise":
        if (e.t > 1.3) api.go(e, "circle");
        break;
      case "circle": {
        const a = Math.atan2(e.x - P.x, -(e.z - P.z)) + e.side * 3.2 / Math.max(2.4, d) * dt, r = d + (Math.max(1.6, 4.2 - e.t * 0.7) - d) * dt * 1.5, q = P.x + Math.sin(a) * r - e.x, w = P.z - Math.cos(a) * r - e.z, far = Math.max(1, Math.hypot(q, w) / (3.2 * dt)), x = e.x + q / far, z = e.z + w / far;
        if (P.room !== "outside" && Math.hypot(x, z) < 5.3 || d > 22 || P.caught > 0) {
          api.go(e, "stand");
          break;
        }
        const salt = ctx.sys.money?.trapAt?.(x, e.y, z, 1.4);
        if (salt?.kind === "salt") {
          e.side *= -1;
          break;
        }
        e.x = x;
        e.z = z;
        e.y = Math.max(groundHeight(x, z), -0.4);
        e.yaw = Math.atan2(P.x - x, -(P.z - z)) + 1.4 * e.side;
        if (d < 2 && e.t > 2.5) {
          api.wind(e, "knuckles", { gain: 1.1 });
          api.go(e, "strike");
        }
        break;
      }
      case "strike":
        e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z));
        if (e.t > 0.5 && !e.bit) {
          e.bit = true;
          if (d < 2.3) api.grabPlayer(e, 20);
        }
        if (e.t > 1.1) {
          e.bit = false;
          e.side *= -1;
          api.go(e, "circle");
        }
        break;
      case "stand":
        if (d < 9 && P.room === "outside") api.go(e, "circle");
        break;
      // in the dark, trying to wave
      case "flee": {
        const a = Math.atan2(e.x, -e.z);
        api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 3.2, dt);
        if (coast(e.x, e.z) < 0.5) {
          if (e.burnt) return api.remove(e);
          api.go(e, "hide");
        }
        break;
      }
      // not burnt: it waits in the wash, and comes in under a sheet at dawn
      case "down":
        if (e.t > 8) {
          e.hp = e.max;
          api.go(e, "circle");
        }
        break;
    }
  },
  hit(e, dmg, api, ctx) {
    if (e.state === "pretend") return api.go(e, "rise");
    e.hp -= dmg;
    if (e.hp <= 0) {
      ctx.bus.emit("enemy:down", { e });
      api.go(e, drop(e, ctx) ? "flee" : "down");
    } else {
      api.knock(e, 0.8);
      api.go(e, "circle");
    }
  },
  draw(e, dt, api, ctx) {
    const h = e.human;
    if (h && e.bare && !e.shed) {
      e.shed = true;
      for (const m of h.skinned) if (!/shell/.test(m.name)) {
        m.userData.hide = true;
        m.visible = false;
      }
      h.autoLOD = false;
      h.lod = -1;
      h.setLOD(1);
    }
  }
  /* only the crab is left: the man lies where it dropped him */
};
function drop(e, ctx) {
  const b = e.o.body && ctx.sys.bodies?.unwear?.(e.o.body, e);
  e.bare = true;
  return b;
}
var bloated = {
  hp: 140,
  model: "bloated",
  burnt: 4,
  start(e, api, ctx) {
    const [x, z] = shore(e.o.angle ?? ctx.rng() * 6.28);
    e.x = x;
    e.z = z;
    e.y = -1.1;
    api.go(e, "walk");
  },
  pose(e) {
    anim(e, "bloated_walk");
  },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, P.z - e.z);
    e.sound -= dt;
    if (e.sound <= 0) {
      e.sound = 1.25;
      api.sound(e, "slosh", { gain: 0.75, rate: 0.8 });
    }
    if (api.burn(e, dt, 4)) return burst(e, api, ctx);
    let tx = 0, tz = DOOR_Z + 0.6, best = 99;
    for (const q of LAMPS(ctx)) {
      const k2 = Math.hypot(q[0] - e.x, q[1] - e.z);
      if (k2 < best) {
        best = k2;
        tx = q[0];
        tz = q[1];
      }
    }
    const mine = P.room === "outside" && P.light > 0.1 && d < 26;
    if (mine) {
      tx = P.x;
      tz = P.z;
    }
    const k = Math.hypot(tx - e.x, tz - e.z);
    if (k < 7 && !e.warned) {
      e.warned = true;
      ctx.bus.emit("lights:flicker", { x: tx, z: tz, n: 2 });
    }
    if (mine ? d < 1.3 : k < 1.1) {
      if (!e.o.angle && !mine) e.stay = (e.stay || 0) + dt;
      else e.stay = (e.stay || 0) + dt;
      if (e.stay > (mine ? 0.5 : 3)) return burst(e, api, ctx);
    } else api.walk(e, tx, tz, 1.4, dt);
    if (e.t > 120) burst(e, api, ctx);
  },
  hit(e, dmg, api, ctx) {
    e.hp -= dmg;
    burst(e, api, ctx);
  }
};
var LAMPS = (ctx) => {
  const M = ctx.map.PLACES;
  return [[0, DOOR_Z + 0.6], [M.shed[0] + 3.4, M.shed[1]], [-7.4, 46.5], [M.boathouse[0] - 2, M.boathouse[1] + 4.2]];
};
function burst(e, api, ctx) {
  if (e.gone) return;
  const P = ctx.state.player, d = Math.hypot(P.x - e.x, P.z - e.z), p = api.v.set(e.x, e.y + 1, e.z);
  api.sound(e, "burst", { gain: 1.1 });
  ctx.sys.particles?.burst?.("burst", p, { n: 90, speed: 5 });
  ctx.sys.particles?.burst?.("fish", p, { n: 12, speed: 3 });
  ctx.sys.ground?.puddle?.(e.x, e.z, 2.2);
  ctx.bus.emit("lights:out", { x: e.x, y: e.y + 1, z: e.z, r: 6, s: 8 });
  if (d < 6) P.lightOut = 8;
  if (d < 3.4 && Math.abs(P.y - e.y) < 3) {
    api.grabPlayer(e, 10);
    P.wet = 1;
  }
  if (Math.hypot(e.x, e.z - DOOR_Z) < 2.6) {
    const D = ctx.state.door;
    D.hp = Math.max(0, D.hp - 60);
    ctx.bus.emit("door:hit", { hp: D.hp });
  }
  api.remove(e);
}
var FIVE = [14, 15, 16, 17, 18];
var tangle = {
  hp: 600,
  model: "tangle",
  burnt: 9,
  start(e, api) {
    e.x = 1.4;
    e.z = 1.4;
    e.y = TOP;
    e.freed = 0;
    e.cut = 0;
    e.men = FIVE.slice();
    e.inside = true;
    api.go(e, "up");
    e.solid = null;
  },
  pose(e, api, ctx, s) {
    anim(e, { up: "tangle_roll", wedge: "tangle_wedge", reach: "tangle_reach", free: "tangle_loosen", over: "tangle_loosen" }[s ?? e.state]);
  },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, (P.y - e.y) * 1.2, P.z - e.z);
    e.sound -= dt;
    if (e.sound <= 0) {
      e.sound = 9 + ctx.rng() * 7;
      ctx.sys.voice?.say?.("tangle." + ctx.rng.int(1, 3), { pos: api.v.set(e.x, e.y + 1, e.z) });
      api.sound(e, "rope", { gain: 0.9 });
    }
    const fire = ctx.sys.money?.trapAt?.(e.x, e.y, e.z, 1.5);
    if (fire?.lit > 0) {
      e.hp -= 60 * dt;
      if (e.hp <= 0) return over(e, api, ctx, true);
    }
    if (api.burn(e, dt, 9)) return over(e, api, ctx, true);
    if (e.state !== "over") block(e, P, ctx);
    switch (e.state) {
      case "up": {
        const top = Y.service, near = d < 2.1 && Math.abs(P.y - e.y) < 2;
        if (near) {
          api.go(e, "wedge");
          break;
        }
        api.stairs(e, top, 1.6 * 0.62 * (1 + 0.8 * Math.sin(e.t * 2.7)), dt);
        if (Math.abs(e.y - top) < 0.05) {
          if (e.fused !== true) {
            e.fused = true;
            ctx.sys.lamp?.tripFuse?.();
          }
          api.go(e, "wedge");
        }
        break;
      }
      case "wedge":
        if (d < 2.2 && e.t > 1.4 && ctx.time.now > (e.tired || 0)) {
          api.wind(e, "rope", { gain: 1.1 });
          api.go(e, "reach");
        } else if (d > 5 && e.t > 9) api.go(e, "up");
        break;
      case "reach":
        if (e.t > 0.7 && !e.bit) {
          e.bit = true;
          if (d < 2.3) {
            api.grabPlayer(e, 30);
            const a = Math.atan2(P.x - e.x, -(P.z - e.z));
            ctx.sys.player?.push?.(Math.sin(a) * 3, -Math.cos(a) * 3);
          }
        }
        if (e.t > 1.6) {
          e.bit = false;
          api.go(e, "wedge");
        }
        break;
      case "free":
        if (e.t > 1.5) api.go(e, e.men.length ? "wedge" : "over");
        break;
      case "over":
        if (e.t > 4) api.remove(e);
        break;
    }
  },
  hit(e, dmg, api, ctx, weapon) {
    const n = weapon === "axe" ? dmg * 3 : dmg * 0.25;
    e.hp -= n;
    if (weapon !== "axe") {
      api.sound(e, "rope", { gain: 0.8 });
      return;
    }
    e.cut += n;
    while (e.cut >= 120 && e.men.length) {
      e.cut -= 120;
      const who = e.men.shift();
      e.freed++;
      ctx.bus.emit("tangle:free", { who, e, x: e.x, y: e.y, z: e.z });
      ctx.sys.voice?.say?.("tangle.free", { pos: api.v.set(e.x, e.y + 0.6, e.z) });
      ctx.sys.bodies?.name?.(who, "tangle");
    }
    api.go(e, "free");
    if (!e.men.length) over(e, api, ctx, false);
  }
};
var SOLID = 1.15;
function block(e, P, ctx) {
  const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz);
  if (d > SOLID || Math.abs(P.y - e.y) > 1.9 || P.caught > 0) {
    if (d > SOLID + 0.3) e.side = 0;
    return;
  }
  if (!e.side) {
    e.sx = dx / (d || 1);
    e.sz = dz / (d || 1);
    e.side = 1;
  }
  const k = (SOLID - d) * 4.5;
  ctx.sys.player?.push?.(e.sx * k, e.sz * k);
  ctx.bus.emit("tangle:block", BLOCK);
}
var BLOCK = {};
function over(e, api, ctx, burnt) {
  ctx.bus.emit("tangle:over", { burnt, freed: e.freed });
  api.go(e, "over");
}
var passenger = {
  hp: 120,
  model: "passenger",
  burnt: 2,
  start(e, api) {
    e.x = 0;
    e.z = 5.7;
    e.y = TOP;
    e.yaw = 0;
    e.fuse = 0;
    api.go(e, "door");
  },
  pose(e, api, ctx, s) {
    if (s === "fall" && limp(ctx, e)) return;
    anim(e, { door: "stand", in: "walk_slow", fuses: "work_bench", away: "walk_slow", fall: "fall" }[s ?? e.state]);
  },
  step(e, dt, api, ctx) {
    const say = (id) => ctx.sys.voice?.say?.(id, { pos: api.v.set(e.x, e.y + 1.6, e.z) });
    if (e.state !== "away" && e.state !== "fall" && api.burn(e, dt, 2)) {
      say("passenger.caught");
      return api.go(e, "fall");
    }
    switch (e.state) {
      case "door":
        break;
      // the night's script talks for him, then calls e.enter() or e.leave()
      case "in": {
        e.inside = true;
        if ((e.leg || 0) < 2) {
          if (ctx.state.door.open < 0.4 && e.z > 3.9) break;
          if (e.leg ? api.to(e, 1.2, 1.7, 1.6, dt) : api.to(e, 0.1, 3, 1.6, dt)) e.leg = (e.leg || 0) + 1;
          break;
        }
        if (e.leg === 2) {
          if (api.stairs(e, Y.service, 1.6, dt)) e.leg = 3;
          break;
        }
        if (api.to(e, 1.5, -0.7, 1.2, dt)) api.go(e, "fuses");
        break;
      }
      case "fuses":
        e.yaw = Math.PI / 2;
        if (e.t > 6) {
          e.t = 0;
          if (e.fuse++ === 0) say("passenger.tired");
          else if (e.fuse === 3) say("passenger.fuse");
          const left = ctx.sys.lamp?.tripFuse?.() ?? 0;
          api.sound(e, "switch");
          if (left <= 0) {
            e.done = true;
            ctx.bus.emit("passenger:done", {});
            api.go(e, "away");
          }
        }
        break;
      case "away":
        if (e.y > TOP + 0.05 && e.inside) {
          api.stairs(e, TOP, 1.6, dt);
          break;
        }
        if (e.inside) {
          if (api.to(e, 0, 5.6, 1.6, dt)) {
            e.inside = false;
            e.t = 0;
          }
          break;
        }
        out(e, api, 1.6, dt);
        break;
      case "fall":
        e.y -= 0;
        if (e.t > 2.2) {
          ctx.sys.particles?.burst?.("burst", api.v.set(e.x, e.y + 0.7, e.z), { n: 40, speed: 2 });
          ctx.sys.places?.wet?.(e.x, e.z, 1);
          api.remove(e);
        }
        break;
    }
  },
  hit(e, dmg, api, ctx) {
    if (e.state === "fall") return;
    e.hp -= dmg;
    if (e.hp <= 0 || e.hitN >= 3) {
      ctx.sys.voice?.say?.("passenger.caught", { pos: api.v.set(e.x, e.y + 1.6, e.z) });
      ctx.bus.emit("passenger:hit", {});
      api.go(e, "fall");
    }
  }
};

// js/actors/enemies-deep.js
var anim2 = (e, c, o) => e.human?.play?.(c, { loop: true, fade: 0.3, ...o });
var diver = {
  hp: 400,
  model: "diver",
  start(e, api) {
    e.helmet = 240;
    e.path = e.o.path || [[e.x, e.z]];
    e.k = 0;
    api.go(e, "patrol");
  },
  pose(e, api, ctx, s) {
    anim2(e, { patrol: "diver_walk", hunt: "diver_walk", hold: "grab", open: "diver_fall" }[s ?? e.state]);
  },
  step(e, dt, api, ctx) {
    const P = ctx.state.player, dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), same = Math.abs(P.y - e.y) < 2.2, lit = same && P.light > 0.05 && d < 16;
    e.sound -= dt;
    if (e.sound <= 0) {
      e.sound = 1.6;
      api.sound(e, "diver", { gain: 0.8, ref: 4 });
    }
    P.bubbles = e.state === "open" ? 0 : same && d < 20 ? Math.min(1, 1.15 - d / 20) : d < 9 ? 0.25 : 0;
    const go = (x, z, sp) => {
      const a = x - e.x, b = z - e.z, l = Math.hypot(a, b);
      if (l < 1e-4) return 0;
      e.x += a / l * sp * dt;
      e.z += b / l * sp * dt;
      e.yaw += Math.atan2(Math.sin(Math.atan2(a, -b) - e.yaw), Math.cos(Math.atan2(a, -b) - e.yaw)) * Math.min(1, dt * 2.5);
      const f = ctx.sys.wreck?.floorY?.(e.x, e.z, e.y + 0.3), y = f && Math.abs(f - e.y) < 1.5 ? f : groundHeight(e.x, e.z);
      if (!e.inside && Math.abs(y - e.y) < 1.5) e.y += (y - e.y) * Math.min(1, dt * 6);
      return l;
    };
    switch (e.state) {
      case "patrol": {
        if (lit || same && d < 3 && P.speed > 0.6) {
          api.go(e, "hunt");
          break;
        }
        const q = e.path[e.k];
        if (go(q[0], q[1], 0.8) < 0.4) e.k = (e.k + 1) % e.path.length;
        break;
      }
      case "hunt": {
        if (lit || same && P.speed > 0.6 && d < 5) {
          e.lx = P.x;
          e.lz = P.z;
          e.lost = 0;
        } else e.lost = (e.lost || 0) + dt;
        if (d < 1.05 && (lit || P.speed > 0.6)) {
          api.wind(e, "diver", { gain: 1.1 });
          if (!e.face) {
            e.face = true;
            ctx.sys.audio?.play?.("sting_diver", { bus: "scare" });
            ctx.bus.emit("diver:face", { e });
          }
          api.go(e, "hold");
          break;
        }
        if (go(e.lx ?? P.x, e.lz ?? P.z, 1.1) < 0.5 && e.lost > 2) api.go(e, "patrol");
        break;
      }
      case "hold":
        e.yaw = Math.atan2(dx, -dz);
        if (e.t > 0.7 && !e.bit) {
          e.bit = true;
          if (d < 1.7) api.grabPlayer(e, 40);
        }
        if (e.t > 2.4) {
          e.bit = false;
          api.go(e, "hunt");
        }
        break;
      case "open":
        if (e.t > 7) {
          e.still = true;
        }
        break;
    }
  },
  hit(e, dmg, api, ctx, weapon) {
    if (e.state === "open") return;
    api.sound(e, "step_metal", { gain: 1 });
    if (weapon !== "harpoon" && weapon !== "shotgun") return;
    e.helmet -= dmg;
    if (e.helmet <= 0) {
      ctx.bus.emit("diver:open", { e });
      ctx.sys.particles?.burst?.("burst", api.v.set(e.x, e.y + 1.7, e.z), { n: 60, speed: 3 });
      api.sound(e, "splash_big");
      api.go(e, "open");
    }
  }
};
var CROWE = { floor: 30, slow: 8, total: 24, lens: 10, swing: 3, wind: 1.5 };
var MIRROR = ["workshop", "bunk", "service"];
var FLOORS = ["kitchen", "workshop", "radio", "bunk", "watch", "service", "lamp"];
var crowe = {
  hp: 9999,
  model: "crowe",
  start(e, api) {
    e.x = 0;
    e.z = 5.9;
    e.y = TOP;
    e.yaw = 0;
    e.floor = 0;
    e.light = 0;
    e.slow = 0;
    e.at = 0;
    e.hits = {};
    api.go(e, "door");
  },
  pose(e, api, ctx, s) {
    anim2(e, { door: "stand", guest: "stand", break: "crowe_strike", climb: "crowe_climb", stop: "stand", lamp: "crowe_walk", wind: "crowe_wind", swing: "crowe_strike", lens: "hands_out", stagger: "crowe_stagger", leave: "crowe_climb" }[s ?? e.state]);
  },
  step(e, dt, api, ctx) {
    const S = ctx.state, P = S.player, d = Math.hypot(P.x - e.x, P.z - e.z), same = Math.abs(P.y - e.y) < 2, bell = () => {
      if (e.sound <= 0) {
        e.sound = e.state === "lamp" ? 1.4 : 1.15;
        api.sound(e, "bell_crowe", { gain: 1, ref: 6 });
      }
    };
    e.sound -= dt;
    switch (e.state) {
      case "door":
      case "guest":
        break;
      case "break":
        if (e.t > 3.2) {
          const D = S.door;
          D.hp = 0;
          D.barred = false;
          D.want = 1;
          ctx.sys.tower?.openDoor?.("front", 1);
          e.inside = true;
          api.to(e, 1.1, 1.8, 1.7, dt);
          if (Math.hypot(e.x - 1.1, e.z - 1.8) < 0.4) {
            e.at = 0;
            api.go(e, "climb");
            ctx.bus.emit("crowe:floor", { floor: 0, room: "kitchen" });
          }
        } else if (e.sound <= 0) {
          e.sound = 1;
          api.sound(e, "door_hit", { gain: 1.3 });
          ctx.sys.player?.shake?.(0.25);
        }
        break;
      case "climb": {
        if (e.slow > 0) {
          e.slow -= dt;
          break;
        }
        e.at += dt;
        const f = e.floor, stop = 12, y0 = TOP + f * FLOOR_H;
        if (e.at > stop) {
          bell();
          api.stairs(e, y0 + FLOOR_H, FLOOR_H / (CROWE.floor - stop) / 0.44 * 1.12, dt);
        } else if (e.at > 2 && e.at < 3 && e.sound <= 0) bell();
        if (same && d < CROWE.swing && P.caught <= 0) {
          api.wind(e);
          api.go(e, "wind");
          e.back = "climb";
          break;
        }
        if (e.at >= CROWE.floor) {
          e.at = 0;
          e.floor++;
          e.y = y0 + FLOOR_H;
          ctx.bus.emit("crowe:floor", { floor: e.floor, room: FLOORS[e.floor] });
          if (e.floor >= 6) {
            ctx.bus.emit("crowe:lamp", { e });
            e.lensT = 0;
            api.go(e, "lamp");
          }
        }
        break;
      }
      case "lamp": {
        bell();
        if (lampLight(e, dt, ctx)) return end(e, api, ctx);
        const r = Math.hypot(e.x, e.z);
        if (same && d < CROWE.swing && e.t > 2.2 && P.caught <= 0) {
          api.wind(e);
          api.go(e, "wind");
          e.back = "lamp";
          break;
        }
        if (r > 1.5) api.to(e, 0, 0, 0.9 * (e.lit > 0.2 ? 0.35 : 1), dt);
        else api.go(e, "lens");
        break;
      }
      case "lens": {
        if (lampLight(e, dt, ctx)) return end(e, api, ctx);
        e.lensT += dt * (e.lit > 0.2 ? 0 : 1);
        e.yaw = Math.atan2(-e.x, e.z);
        if (e.lit > 0.2 && e.t > 1.2) {
          api.go(e, "stagger");
          break;
        }
        if (same && d < 1.9 && e.t > 2.5) {
          api.wind(e);
          api.go(e, "wind");
          e.back = "lens";
          break;
        }
        if (e.lensT >= CROWE.lens) {
          S.lamp.on = false;
          ctx.bus.emit("crowe:dark", {});
          api.go(e, "stop");
        }
        break;
      }
      case "wind":
        if (e.back !== "climb") lampLight(e, dt, ctx);
        e.yaw = Math.atan2(P.x - e.x, -(P.z - e.z));
        if (e.t >= CROWE.wind) {
          api.go(e, "swing");
          api.sound(e, "chain", { gain: 1.2 });
        }
        break;
      // his bell goes quiet first: that is the warning
      case "swing":
        if (e.t > 0.22 && !e.bit) {
          e.bit = true;
          if (same && d < CROWE.swing) api.grabPlayer(e, 50);
        }
        if (e.t > 1.3) {
          e.bit = false;
          api.go(e, e.back || "lamp");
        }
        break;
      case "stagger":
        if (lampLight(e, dt, ctx)) return end(e, api, ctx);
        {
          const a = Math.atan2(e.x, -e.z);
          if (Math.hypot(e.x, e.z) < 2.7) {
            e.x += Math.sin(a) * 0.5 * dt;
            e.z -= Math.cos(a) * 0.5 * dt;
          }
        }
        if (e.t > 2.6 && e.lit < 0.1) api.go(e, "lamp");
        break;
      case "stop":
        break;
      case "leave":
        if (e.t < 5) break;
        bell();
        if (e.y > TOP + 0.05) api.stairs(e, TOP, 0.9, dt);
        else if (api.to(e, 0, 5.8, 1.2, dt)) {
          ctx.bus.emit("crowe:gone", {});
          api.remove(e);
        }
        break;
    }
  },
  hit(e, dmg, api) {
    api.sound(e, "step_metal", { gain: 0.7 });
  },
  mirror(e, room, seconds, api, ctx) {
    const i = MIRROR.indexOf(room);
    if (i < 0 || e.hits[room] || FLOORS[e.floor] !== room) return false;
    e.hits[room] = true;
    e.light += seconds;
    e.slow += CROWE.slow;
    ctx.bus.emit("crowe:hit", { room, light: e.light });
    api.sound(e, "dead_moan", { gain: 1.2, rate: 0.6 });
    if (e.light >= CROWE.total) end(e, api, ctx);
    return true;
  }
};
function lampLight(e, dt, ctx) {
  const k = ctx.sys.lamp?.lensHits?.(e.x, e.z) ?? ctx.sys.lamp?.beamHits?.({ x: e.x, y: e.y + 1.2, z: e.z }, 0.8) ?? 0;
  e.lit = k;
  if (k > 0.03 && ctx.state.lamp.level > 0) e.light += dt * k;
  return e.light >= CROWE.total;
}
function end(e, api, ctx) {
  if (e.beaten) return;
  e.beaten = true;
  ctx.bus.emit("crowe:beaten", { e });
  api.go(e, "leave");
}

// js/actors/enemies-castaway.js
var COST = 100;
var anim3 = (e, c, o) => e.human?.play?.(c, { loop: true, fade: 0.35, ...o });
function juneQuiet(S) {
  const q = S.run.flags.juneQuiet;
  if (!q) return false;
  const n = S.run.night, h = S.clock.h;
  return n === q.night && h >= q.h || n === q.night + 1 && h < q.h;
}
var enemies_castaway_default = {
  hp: 100,
  model: "sailor4",
  skin: "live",
  start(e, api) {
    e.x = 0;
    e.z = 5.7;
    e.y = TOP;
    e.yaw = 0;
    e.calm = true;
    e.drips = 0;
    e.wetT = 0;
    api.go(e, "door");
  },
  pose(e, api, ctx, s) {
    anim3(e, { door: "stand", in: "walk_slow", warm: "hands_out", away: "walk_slow", struck: "cover_face" }[s ?? e.state]);
    if (e.human) {
      e.human.breath = 1.1;
      e.human.sway = 1;
    }
  },
  step(e, dt, api, ctx) {
    const D = ctx.state.door;
    e.sound -= dt;
    if (e.sound <= 0 && (e.state === "in" || e.state === "away")) {
      e.sound = 0.62;
      api.sound(e, "step_stone", { gain: 0.4 });
    }
    if ((e.wetT -= dt) <= 0) {
      e.wetT = 0.28;
      e.drips++;
      const p = api.v.set(e.x + Math.sin(e.drips * 2.4) * 0.2, e.y + 0.9 + 0.5 * Math.abs(Math.sin(e.drips)), e.z + Math.cos(e.drips * 2.4) * 0.16);
      ctx.sys.particles?.burst?.("drip", p, DRIP2);
      if (e.drips % 4 === 0) api.sound(e, "drip", { gain: 0.45 });
      if (e.drips % 9 === 1) ctx.sys.tower?.puddle?.(e.x, e.y, e.z);
    }
    switch (e.state) {
      case "in": {
        e.inside = true;
        const s = e.leg || 0;
        if (D.open < 0.5 && e.z > 3.4) break;
        if (s === 0 ? api.to(e, -0.1, 2.6, 1.1, dt) : api.to(e, -1.35, -0.55, 1, dt)) {
          e.leg = s + 1;
          if (s) {
            api.go(e, "warm");
            ctx.bus.emit("castaway:in", { e });
          }
        }
        break;
      }
      case "warm": {
        const a = Math.atan2(-2.4 - e.x, 1.6 + e.z) - e.yaw;
        e.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 3);
        break;
      }
      case "struck":
        if (e.t > 3.4) {
          e.leg = 0;
          api.go(e, "away");
        }
        break;
      case "away":
        if (e.inside) {
          if (D.open < 0.5) {
            D.barred = false;
            D.want = 1;
            ctx.sys.tower?.openDoor?.("front", 1);
          }
          if (!e.leg ? api.to(e, -0.1, 2.6, 1.3, dt) : api.to(e, 0, 5.8, 1.3, dt)) {
            if (e.leg) {
              e.inside = false;
              e.t = 0;
            } else e.leg = 1;
          }
          break;
        }
        {
          const a = Math.atan2(e.x, -e.z);
          api.walk(e, Math.sin(a) * 90, -Math.cos(a) * 90, 1.3, dt);
          if (coast(e.x, e.z) < -0.5 || e.t > 60) api.remove(e);
        }
        break;
    }
  },
  hit(e, dmg, api, ctx) {
    if (e.state === "struck" || e.struck) return;
    e.struck = true;
    const S = ctx.state, n = Math.min(COST, S.run.cash);
    S.run.cash -= n;
    ctx.bus.emit("money", { n: -n, why: "castaway", cash: S.run.cash });
    S.run.flags.juneQuiet = { night: S.run.night, h: S.clock.h };
    S.run.flags.hitCastaway = true;
    api.sound(e, "dead_gasp", { gain: 0.8 });
    note(ctx, "He was warm. He was breathing.");
    ctx.after(5, () => note(ctx, "The radio has gone quiet."));
    ctx.bus.emit("castaway:hit", { e });
    ctx.bus.emit("june:quiet", { on: true });
    api.go(e, "struck");
  }
};
var DRIP2 = { n: 2, spread: 0.2, speed: 0.25 };

// js/actors/enemies-fx.js
var DECK2 = TOP + 21.6;
var EARLY = 5;
var wrap2 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
var DIP = (t) => t < 0.16 || t > 0.55 && t < 0.78;
function makeFx(ctx, api) {
  const S = ctx.state, P = S.player, bus = ctx.bus, T = ctx.THREE, V = T.Vector3, v = new V(), w = new V(), zones = [], drops = [], freed = [], off = /* @__PURE__ */ new Map(), rooms = /* @__PURE__ */ new Map();
  let was = false, dipped = false, wins = null, bub = 0, helm = null;
  const DROP = { n: 2, spread: 0.25, speed: 0.5 }, BUB = { n: 1, speed: 0.18, spread: 1, size: 0.035, life: 2.6, alpha: 0.8 }, UPD = new V(0, 1, 0);
  const near = (z, p, y) => (p.x - z.x) ** 2 + (p.z - z.z) ** 2 + ((y ?? p.y) - z.y) ** 2 < z.r * z.r;
  bus.on("lights:flicker", ({ x, y = TOP + 1, z }) => zones.push({ x, y, z, r: 6.5, t: 0, end: 0.8, dip: true }));
  bus.on("lights:out", ({ x, y, z, r = 6, s = 8 }) => {
    zones.push({ x, y, z, r, t: 0, end: s, dip: false });
  });
  bus.on("tangle:free", ({ who, e }) => free(who, e));
  bus.on("diver:open", ({ e }) => {
    if (e) e.pour = 7;
  });
  bus.on("diver:face", ({ e }) => {
    if (e) e.seenFace = true;
  });
  function windows() {
    if (wins?.length) return wins;
    wins = [];
    for (const r of ROOMS) for (const k of ["a", "b"]) {
      const p = ctx.sys.tower?.anchor?.(`window_${r.id}_${k}_out`, w);
      if (p) wins.push({ a: Math.atan2(p.x, -p.z), x: p.x, y: p.y, z: p.z });
    }
    return wins;
  }
  const fx = {
    zones,
    freed,
    drops,
    has: (h) => off.has(h),
    dark(x, y, z) {
      for (const q of zones) if (!q.dip && near(q, v.set(x, y, z))) return true;
      return false;
    },
    warn(x, y, z, e) {
      drops.push({ x, y, z, t: 0, s: 0 });
      ctx.sys.audio?.play?.("drip", { pos: v.set(x, y, z), gain: 0.55 });
      bus.emit("enemy:warn", { x, y, z, e, in: EARLY });
    },
    // called every step for somebody on the wall, or walking up to it. left: seconds before he even starts to climb
    passing(e, speed, left = 0) {
      const rise = speed * 1.28 * 0.85, a = e.a, W = windows(), wide = ctx.sys.lamp?.climb?.breakGlass ? 1.25 : 0.5;
      e.told ??= 0;
      for (let i = 0; i < W.length; i++) {
        const q = W[i];
        if (e.told & 1 << i || q.y < e.y || Math.abs(wrap2(q.a - a)) > wide) continue;
        if (left + (q.y - e.y) / rise <= EARLY + 0.2) {
          e.told |= 1 << i;
          fx.warn(q.x, q.y + 0.2, q.z, e);
        }
      }
      if (!(e.told & 1 << 30) && left + (DECK2 - 0.55 - e.y) / rise + 1.7 <= EARLY + 0.2) {
        e.told |= 1 << 30;
        fx.warn(Math.sin(a) * 3.05, DECK2 + 0.9, -Math.cos(a) * 3.05, e);
      }
    },
    fixed(dt) {
      P.light = P.flash && P.battery > 0 && !P.noLight && P.caught <= 0 ? 1 : 0;
      if (P.lightOut > 0) {
        if (!was) {
          was = true;
          fx.on = P.flash;
          bus.emit("light:lost", { on: false });
        }
        P.lightOut -= dt;
        P.flash = P.lightOut > 0.35 ? false : fx.on && Math.sin(P.lightOut * 60) > 0;
        if (P.lightOut <= 0) {
          P.lightOut = 0;
          was = false;
          P.flash = !!fx.on && P.caught <= 0;
          bus.emit("light:lost", { on: true });
        }
      }
      let low = false;
      for (const q of zones) if (q.dip && DIP(q.t) && near(q, v.set(P.x, P.y + 1, P.z))) low = true;
      if (low && P.flash) {
        dipped = true;
        P.flash = false;
      } else if (!low && dipped) {
        dipped = false;
        if (!(P.lightOut > 0) && P.caught <= 0) P.flash = true;
        else fx.on = true;
      }
      for (let i = zones.length - 1; i >= 0; i--) if ((zones[i].t += dt) >= zones[i].end) zones.splice(i, 1);
      if (!zones.length && !off.size && !rooms.size) return;
      const H = ctx.sys.lights?.handles, tw = ctx.sys.tower;
      if (H) for (const h of H) {
        let dead = false;
        if (!h.pos) continue;
        for (const q of zones) if ((!q.dip || DIP(q.t)) && near(q, h.pos)) {
          dead = true;
          break;
        }
        if (dead) {
          if (!off.has(h)) off.set(h, h.on);
          h.on = false;
        } else if (off.has(h)) {
          h.on = off.get(h);
          off.delete(h);
        }
      }
      if (tw?.lightOff) for (const r of ROOMS) {
        let dead = false;
        if (r.id === "lamp" || r.id === "cellar") continue;
        for (const q of zones) if ((!q.dip || DIP(q.t)) && near(q, v.set(0, r.y + 2.2, 0))) {
          dead = true;
          break;
        }
        if (dead && !rooms.has(r.id)) {
          rooms.set(r.id, tw.lightOff[r.id]);
          tw.lightOff[r.id] = true;
        } else if (!dead && rooms.has(r.id)) {
          const o = rooms.get(r.id);
          rooms.delete(r.id);
          if (o) tw.lightOff[r.id] = o;
          else delete tw.lightOff[r.id];
        }
      }
    },
    update(dt) {
      if (!ctx.renderer) return;
      const B = ctx.sys.particles;
      if (off.size) {
        const R = ctx.sys.places?.parts;
        if (R) for (const k2 in R) {
          const m = R[k2];
          if (m?.mat?.emissiveIntensity !== void 0 && m.light && off.has(m.light)) m.mat.emissiveIntensity = 0.02;
        }
      }
      for (let i = drops.length - 1; i >= 0; i--) {
        const q = drops[i];
        q.t += dt;
        if (q.t > 4.2) {
          drops.splice(i, 1);
          continue;
        }
        if ((q.s -= dt) <= 0) {
          q.s = 0.09 + 0.12 * Math.abs(Math.sin(q.t * 13));
          v.set(q.x + Math.sin(q.t * 31) * 0.22, q.y - 0.7 + Math.sin(q.t * 47) * 0.2, q.z + Math.cos(q.t * 27) * 0.22);
          B?.burst?.("drip_up", v, DROP);
        }
      }
      const k = P.bubbles || 0;
      if (k > 0.01 && P.flash) {
        bub += dt * (5 + 26 * k);
        ctx.camera.getWorldDirection(w);
        while (bub > 1) {
          bub -= 1;
          const r = 1 + 3.4 * Math.abs(Math.sin(bub * 91 + ctx.time.now * 13)), a = ctx.time.now * 37 + bub * 9;
          v.copy(ctx.camera.position).addScaledVector(w, r);
          v.x += Math.cos(a) * r * 0.2;
          v.z += Math.sin(a) * r * 0.2;
          v.y += Math.sin(a * 1.7) * r * 0.2 - 0.15;
          BUB.dir = UPD;
          BUB.size = 0.012 + 0.03 * Math.abs(Math.sin(a));
          B?.burst?.("bubbles", v, BUB);
        }
      }
      for (const e of S.enemies) if (e.pour > 0 && !e.gone) {
        e.pour -= dt;
        if ((e.pourS = (e.pourS || 0) - dt) <= 0) {
          e.pourS = 0.05;
          w.set(Math.sin(e.yaw), -0.15, -Math.cos(e.yaw));
          v.set(e.x + w.x * 0.2, e.y + Math.max(0.35, 1.66 - Math.max(0, 5.4 - e.pour) * 0.32), e.z + w.z * 0.2);
          B?.burst?.("drip", v, { n: Math.ceil(5 * Math.min(1, e.pour / 3)), dir: w, speed: 1.5, spread: 0.3, size: 0.035 });
        }
      }
      for (const f of freed) {
        f.t += dt;
        if (!f.h) continue;
        if (f.t < 1.3) {
          const q = f.t / 1.3, s = q * q * (3 - 2 * q);
          f.h.root.position.set(f.x0 + (f.x - f.x0) * s, f.y0 + (f.y - f.y0) * s, f.z0 + (f.z - f.z0) * s);
        } else if (!f.laid) {
          f.laid = true;
          f.h.lyingPose = f.pose;
          f.h.play("fall", { loop: false, fade: 0.5 });
        } else if (!f.set && f.t > 3.2) {
          f.set = true;
          f.h.pose(f.pose, 0.5);
        }
      }
    },
    reset() {
      for (const [h, o] of off) h.on = o;
      off.clear();
      const tw = ctx.sys.tower;
      for (const [r, o] of rooms) if (tw?.lightOff) {
        if (o) tw.lightOff[r] = o;
        else delete tw.lightOff[r];
      }
      rooms.clear();
      zones.length = 0;
      drops.length = 0;
      P.lightOut = 0;
      P.bubbles = 0;
      was = dipped = false;
      for (const f of freed) f.h?.dispose?.();
      freed.length = 0;
    }
  };
  function free(who, e) {
    const B = ctx.sys.bodies, i = freed.length, p = B?.people?.[who - 1];
    let fl = TOP;
    for (const r2 of ROOMS) if (r2.id !== "cellar" && r2.y <= e.y + 0.4) fl = r2.y;
    const a = Math.atan2(e.x, -e.z) + Math.PI * 0.8 + i * 0.62, r = 1.55 + i % 2 * 0.35, f = { who, x: Math.sin(a) * r, y: fl, z: -Math.cos(a) * r, x0: e.x, y0: e.y, z0: e.z, t: 0, h: null, pose: i % 2 ? "lie_line" : "hands_folded" };
    freed.push(f);
    ctx.after(1.6, () => note(ctx, B?.line?.(who) ?? ""));
    const men = e.human?.men;
    if (men) {
      const k = Math.max(0, Math.min(men.length - 1, 5 - e.men.length - 1)), m = men[k];
      if (m) {
        m.root.visible = false;
      }
    }
    if (ctx.renderer && p) {
      const h = ctx.sys.humans?.spawn?.(p.model, { pos: v.set(e.x, e.y, e.z), yaw: a + Math.PI / 2, seed: who * 31 });
      if (h) {
        h.play("walk_slow", { loop: true, fade: 0 });
        h.root.name = "freed " + who;
        f.h = h;
      }
    }
  }
  return fx;
}

// js/actors/enemies.js
var TYPES = { climber: enemies_climber_default, grabber, hermit, bloated, tangle, passenger, castaway: enemies_castaway_default, diver, crowe };
var MAX_CLIMB = 5;
var wrap3 = (a) => Math.atan2(Math.sin(a), Math.cos(a));
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, v = new V(), wind = { e: null }, bite = { e: null, n: 0 };
  let fx = null, nextId = 1, free = 0, queue = [], lure = { x: 0, z: 0, t: 0 }, quiet = 0, holding = 0;
  const api = {
    TYPES,
    v,
    lure,
    MAX_CLIMB,
    active,
    get rush() {
      let n = 0;
      for (const e of S.enemies) if (!e.gone && e.state !== "down" && e.type !== "hermit" && e.type !== "castaway" && e.state !== "hide") n++;
      return n + queue.length;
    },
    get quietFor() {
      return quiet;
    },
    get holding() {
      return holding;
    },
    get fx() {
      return fx;
    },
    get juneQuiet() {
      return juneQuiet(S);
    },
    spawn(type, o = {}) {
      const T = TYPES[type];
      if (!T) return null;
      const e = { id: nextId++, type, x: o.x ?? 0, y: o.y ?? 0, z: o.z ?? 0, yaw: o.yaw ?? 0, state: "", t: 0, hp: T.hp, max: T.hp, beam: 0, gone: false, human: null, o, next: 0, seen: 0, vx: 0, vy: 0, vz: 0, hitN: 0, sound: 0, lit: 0, pin: 0, kt: 0, kx: 0, kz: 0, d: null };
      S.enemies.push(e);
      T.start(e, api, ctx);
      const m = o.model ?? T.model;
      if (ctx.renderer && m) {
        const k = o.skin ?? T.skin, h = ctx.sys.humans?.spawn?.(m, { pos: v.set(e.x, e.y, e.z), yaw: e.yaw, ...k ? { skin: k } : {} });
        e.human = h || null;
      }
      T.pose?.(e, api, ctx);
      if (type !== "climber") room();
      bus.emit("enemy:spawn", { e });
      return e;
    },
    push(n = 2, o = {}) {
      const a = ctx.rng() * 6.28;
      for (let i = 0; i < n; i++) queue.push({ t: i * (2.5 + ctx.rng() * 3), type: o.bloated && i === n - 1 ? "bloated" : "climber", o: { angle: a + (i - (n - 1) / 2) * 0.55, planned: true } });
    },
    go(e, state) {
      e.state = state;
      e.t = 0;
      TYPES[e.type].pose?.(e, api, ctx, state);
    },
    clear(silent) {
      for (const e of S.enemies) {
        e.human?.dispose?.();
        e.gone = true;
        if (!silent) bus.emit("enemy:gone", { e });
      }
      S.enemies.length = 0;
      queue.length = 0;
    },
    distract(x, z, s = 15) {
      lure.x = x;
      lure.z = z;
      lure.t = s;
    },
    remove(e) {
      if (e.gone) return;
      e.gone = true;
      e.human?.dispose?.();
      e.human = null;
      bus.emit("enemy:gone", { e });
    },
    sound(e, n, o) {
      ctx.sys.audio?.play?.(n, { pos: v.set(e.x, e.y + 1, e.z), ...o });
    },
    knock(e, m) {
      const P2 = P, d = Math.hypot(e.x - P2.x, e.z - P2.z) || 1;
      e.kt = 0.34;
      e.kx = (e.x - P2.x) / d * m / 0.34;
      e.kz = (e.z - P2.z) / d * m / 0.34;
    },
    pin(e, s) {
      e.pin = s;
      e.human?.play?.("cling", { loop: true, fade: 0.2 });
      api.sound(e, "step_metal", { gain: 0.8 });
      bus.emit("enemy:pin", { e, s });
    },
    wind(e, n, o) {
      wind.e = e;
      bus.emit("enemy:wind", wind);
      if (n) api.sound(e, n, o);
    },
    // the sound that comes before every blow
    // how far off they notice you: the coat is what they look for
    notice: () => (P.coat ? 18 : 10) * (P.sheltered ? 0.1 : P.crouch ? 0.7 : 1),
    seePlayer(e, r) {
      const dx = P.x - e.x, dy = P.y - e.y, dz = P.z - e.z;
      return dx * dx + dz * dz < r * r && Math.abs(dy) < 3.2;
    },
    // light from the lens on this spot, 0..1. Seconds at full power add up; they fade slowly when the beam leaves.
    burn(e, dt, need, h = 0.9) {
      const k = ctx.sys.lamp?.beamHits?.(v.set(e.x, e.y + h, e.z), 0.7) ?? 0;
      e.lit = k;
      if (k > 0.04) e.beam += dt * k;
      else e.beam = Math.max(0, e.beam - dt * 0.25);
      return e.beam >= need;
    },
    walk(e, tx, tz, sp, dt) {
      let dx = tx - e.x, dz = tz - e.z;
      const d = Math.hypot(dx, dz) || 1;
      dx /= d;
      dz /= d;
      const R = 5.1, r = Math.hypot(e.x, e.z);
      if (r < R + 1.4 && Math.hypot(tx, tz) > 0.1 && dx * e.x + dz * e.z < 0 && !e.inside) {
        const s = Math.sign(e.x * dz - e.z * dx) || 1, ox = -e.z / r * s, oz = e.x / r * s;
        dx = dx * 0.25 + ox;
        dz = dz * 0.25 + oz;
        const q = Math.hypot(dx, dz);
        dx /= q;
        dz /= q;
      }
      const y0 = groundHeight(e.x, e.z), y1 = groundHeight(e.x + dx * 0.5, e.z + dz * 0.5), k = y1 - y0 > 0.7 ? 0.35 : y1 - y0 > 0.35 ? 0.6 : 1;
      e.x += dx * sp * k * dt;
      e.z += dz * sp * k * dt;
      if (!e.inside) e.y += (Math.max(groundHeight(e.x, e.z), -1.1) - e.y) * Math.min(1, dt * 10);
      let a = Math.atan2(dx, -dz) - e.yaw;
      a = Math.atan2(Math.sin(a), Math.cos(a));
      e.yaw += a * Math.min(1, dt * 7);
      return d;
    },
    // the inside stair: a helix, half a turn a floor. Moves e along it to height ty; true when there
    stairs(e, ty, sp, dt, tr = 2.35) {
      const up = Math.sign(ty - e.y), r = Math.hypot(e.x, e.z) || 0.01, at = Math.atan2(e.x, -e.z), want = STAIR0 + (e.y - TOP) / FLOOR_H * Math.PI, d = wrap3(want - at);
      let ok = true;
      if (Math.abs(r - tr) > 0.12) {
        const nr = r + Math.sign(tr - r) * Math.min(Math.abs(tr - r), sp * dt);
        e.x = Math.sin(at) * nr;
        e.z = -Math.cos(at) * nr;
        ok = false;
      } else if (Math.abs(d) > 0.12 && Math.abs(ty - e.y) > 0.02) {
        const na2 = at + Math.sign(d) * Math.min(Math.abs(d), sp / tr * dt);
        e.x = Math.sin(na2) * tr;
        e.z = -Math.cos(na2) * tr;
        e.yaw = na2 + Math.sign(d) * Math.PI / 2;
        ok = false;
      }
      if (!ok) return false;
      if (Math.abs(ty - e.y) < 0.03) {
        e.y = ty;
        return true;
      }
      const dy = Math.min(Math.abs(ty - e.y), sp * 0.44 * dt) * up;
      e.y += dy;
      const na = STAIR0 + (e.y - TOP) / FLOOR_H * Math.PI;
      e.x = Math.sin(na) * tr;
      e.z = -Math.cos(na) * tr;
      e.yaw = na + up * Math.PI / 2;
      return false;
    },
    to(e, x, z, sp, dt) {
      const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz);
      if (d < 0.04) return true;
      const k = Math.min(1, sp * dt / d);
      e.x += dx * k;
      e.z += dz * k;
      let a = Math.atan2(dx, -dz) - e.yaw;
      e.yaw += wrap3(a) * Math.min(1, dt * 7);
      return d < 0.2;
    },
    grabPlayer(e, dmg, steady) {
      if (P.caught > 0 || P.hp <= 0 || !steady && ctx.time.now < (api.nextGrab || 0)) return;
      if (!steady) api.nextGrab = ctx.time.now + 1.25;
      bite.e = e;
      bite.n = dmg;
      bus.emit("enemy:bite", bite);
      ctx.sys.player?.damage?.(dmg, e);
      if (!ctx.sys.player?.damage) {
        P.hp = Math.max(0, P.hp - dmg);
        bus.emit("player:hurt", { n: dmg });
      }
      ctx.sys.player?.shake?.(0.35);
    },
    fall(e, hard) {
      e.fallV = 0;
      api.go(e, "fall");
      bus.emit("enemy:letgo", { e });
    },
    hit(ray, dmg, { reach = 1.9, arc = 0.55, weapon = "club" } = {}) {
      let best = null, bd = 1e9;
      for (const e of S.enemies) {
        if (e.gone || !TYPES[e.type].hit || e.state === "door" && !e.inside && P.room === "kitchen" && S.door.open < 0.3) continue;
        const dx = e.x - ray.origin.x, dy = e.y + 1 - ray.origin.y, dz = e.z - ray.origin.z, d = Math.hypot(dx, dy, dz);
        if (d > reach + 0.5) continue;
        const c = (dx * ray.dir.x + dy * ray.dir.y + dz * ray.dir.z) / (d || 1);
        if (c < 1 - arc * (reach > 4 ? 0.05 : 1)) continue;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
      if (best) {
        best.hitN++;
        api.sound(best, "hit_wet", { gain: 1 });
        TYPES[best.type].hit(best, dmg, api, ctx, weapon);
      }
      return best;
    },
    init() {
      fx = makeFx(ctx, api);
    },
    reset() {
      api.clear(true);
      fx?.reset();
      nextId = 1;
      free = 8;
      queue = [];
      lure.t = 0;
      quiet = 0;
      holding = 0;
    },
    fixed(dt) {
      if (lure.t > 0) lure.t -= dt;
      const live = S.mode === "night" || S.mode === "opening" || S.mode === "dawn";
      for (let i = queue.length - 1; i >= 0; i--) {
        const q = queue[i];
        q.t -= dt;
        if (q.t <= 0 && active() < MAX_CLIMB) {
          queue.splice(i, 1);
          api.spawn(q.type, q.o);
        }
      }
      if (S.mode === "night" && S.clock.running) {
        const c = ctx.sys.lamp?.climb;
        if (c?.every > 0) {
          free -= dt;
          if (free <= 0) {
            free = c.every * (0.85 + ctx.rng() * 0.3);
            if (active() < MAX_CLIMB) api.spawn("climber", { angle: ctx.rng() * 6.28 });
          }
        } else free = Math.min(free + dt * 0.5, 8);
      }
      quiet = api.rush ? 0 : quiet + dt;
      holding = 0;
      fx.fixed(dt);
      if (!live) return;
      for (let i = S.enemies.length - 1; i >= 0; i--) {
        const e = S.enemies[i];
        if (e.gone) {
          S.enemies.splice(i, 1);
          continue;
        }
        if (e.kt > 0) shove(e, Math.min(dt, e.kt));
        if (e.pin > 0) {
          e.pin -= dt;
          if (e.pin <= 0) {
            e.pin = 0;
            TYPES[e.type].pose?.(e, api, ctx, e.state);
            TYPES[e.type].unpin?.(e, api, ctx);
          } else {
            if (TYPES[e.type].burnt && api.burn(e, dt, TYPES[e.type].burnt)) {
              e.pin = 0;
            } else continue;
          }
        }
        e.t += dt;
        TYPES[e.type].step(e, dt, api, ctx);
        if (e.state === "hold") holding++;
      }
      if (holding >= 3 && P.caught <= 0) {
        ctx.sys.player?.caught?.() ?? bus.emit("player:caught");
      }
    },
    update(dt) {
      fx.update(dt);
      for (const e of S.enemies) {
        const h = e.human;
        if (!h?.root) continue;
        show(e, h, dt);
        TYPES[e.type].draw?.(e, dt, api, ctx);
      }
    },
    snapshot: () => ({ n: S.enemies.filter((e) => !e.gone && e.type === "climber").length }),
    restore() {
    }
  };
  function active(going = true) {
    let n = 0;
    for (const e of S.enemies) if (!e.gone && e.state !== "down" && e.state !== "hide" && e.type !== "castaway" && (going || e.state !== "leave" && e.state !== "flee" && e.state !== "away")) n++;
    return n;
  }
  function room() {
    if (active(false) <= MAX_CLIMB) return;
    let b = null, d = -1;
    for (const e of S.enemies) if (e.type === "climber" && !e.gone && (e.state === "swim" || e.state === "walk")) {
      const q = (e.x - P.x) ** 2 + (e.z - P.z) ** 2;
      if (q > d) {
        d = q;
        b = e;
      }
    }
    if (b) api.go(b, "leave");
  }
  function show(e, h, dt) {
    const d = e.d ??= { x: e.x, y: e.y, z: e.z, ox: 0, oy: 0, oz: 0, yaw: e.yaw, slow: 0 };
    if (h.driven) {
      d.x = e.x;
      d.y = e.y;
      d.z = e.z;
      return;
    }
    const jx = d.x - e.x, jy = d.y - e.y, jz = d.z - e.z, j = Math.hypot(jx, e.state === "fall" ? 0 : jy, jz);
    if (j > 0.07 + dt * 4 && j < 4) {
      d.ox += jx;
      d.oy += jy;
      d.oz += jz;
    }
    d.x = e.x;
    d.y = e.y;
    d.z = e.z;
    if (d.slow > 0) d.slow -= dt;
    const k = Math.exp((d.slow > 0 ? -1.3 : -7) * dt);
    d.ox *= k;
    d.oy *= k;
    d.oz *= k;
    d.yaw += wrap3(e.yaw - d.yaw) * (1 - Math.exp((d.slow > 0 ? -1.6 : -11) * dt));
    h.root.position.set(e.x + d.ox, e.y + d.oy, e.z + d.oz);
    h.root.rotation.y = -d.yaw;
  }
  function shove(e, s) {
    e.kt -= s;
    const x = e.x + e.kx * s, z = e.z + e.kz * s, r = Math.hypot(x, z), top = e.y > TOP + 20.5, lo = e.inside ? 0 : top ? 3.2 : e.y > TOP - 1 ? 4.9 : 0, hi = e.inside ? 3.35 - Math.max(0, e.y - TOP) * 0.05 : top ? 4.5 : 1e9, now = Math.hypot(e.x, e.z);
    if (r < lo && r < now || r > hi && r > now) return;
    e.x = x;
    e.z = z;
  }
  bus.on("horn", () => api.distract(ctx.map.PLACES.horn[0], ctx.map.PLACES.horn[1], 15));
  bus.on("player:free", () => {
    for (const e of S.enemies) if (e.type === "tangle") e.tired = ctx.time.now + 14;
    else if (e.type === "climber" && !e.gone && ["hold", "chase", "inside", "stove", "walk", "up", "door"].includes(e.state) && Math.hypot(e.x - P.x, e.z - P.z) < 16) api.go(e, "leave");
  });
  bus.on("player:caught", () => {
    for (const e of S.enemies) if (e.type === "climber" && e.state === "hold") api.go(e, "leave");
  });
  return api;
}
export {
  TYPES,
  create as default
};
