import {
  TOP
} from "./part-QM752ERP.js";

// js/story/night1.js
function* talk(api, line, options, replies) {
  yield api.say(line);
  const i = yield api.choice(options.map((o) => o[1]), { timeout: 10 });
  if (i >= 0) {
    (api.state.run.flags.said ||= []).push(options[i][0]);
    yield 0.4;
    yield api.say(replies[i]);
  }
  return i;
}
function* knocks(api, n = 3, { under = false, quiet = false } = {}) {
  const { ctx, state } = api, p = new ctx.THREE.Vector3(1.6, TOP - 0.4, 1.4);
  ctx.sys.tower?.anchor?.("trapdoor", p);
  if (under) p.y -= 1.2;
  ctx.sys.audio?.duck?.(quiet ? 5 : 8);
  yield 1.5;
  const four = n === 3 && state.run.seedRoll?.four && !state.run.scares.includes(36);
  if (four) {
    n = 4;
    state.run.scares.push(36);
    ctx.bus.emit("scare", { n: 36 });
  }
  for (let i = 0; i < n; i++) {
    api.sound("knock_cellar", { pos: p, gain: under ? 0.9 : 1.1, ref: 6, rate: under ? 0.68 : 1 });
    if (under) {
      api.sound("bubbles", { pos: p, gain: 0.5, ref: 4, delay: 0.15 });
      ctx.sys.particles?.burst?.("bubbles", p, { n: 10, spread: 0.6 });
    }
    ctx.bus.emit("knock", { n: i + 1, of: n, under });
    if (!i) api.caption(under ? (n === 4 ? "four" : "three") + " knocks, from under the water" : n === 4 ? "four knocks, below" : "three knocks, below");
    yield 1.7;
  }
  state.run.flags.knocking = ctx.time.now + 75;
}
function* annieOnDock(api) {
  const { ctx, state } = api;
  ctx.bus.emit("annie", { x: -6, y: 1.65, z: 47.4, night: 1 });
  const V = ctx.THREE.Vector3, at = new V(-6, 1.65, 47.4);
  ctx.sys.places?.anchor?.("dock.end", at);
  const a = ctx.sys.humans?.spawn?.("annie", { pos: at, yaw: Math.PI, lod: 0 });
  a?.pose?.("sit_edge");
  let drip = 0, t = 0, near = 0, gone = false;
  const head = new V(at.x, at.y + 0.75, at.z), P = state.player;
  api.onEnd(() => a?.dispose?.());
  const dist = () => Math.hypot(P.x - at.x, P.z - at.z), facing = () => {
    const dx = at.x - P.x, dz = at.z - P.z, d = Math.hypot(dx, dz) || 1;
    return (Math.sin(P.yaw) * dx - Math.cos(P.yaw) * dz) / d;
  };
  const water = api.run((function* () {
    for (; ; ) {
      ctx.sys.particles?.burst?.("drip", head, { n: 2, spread: 0.25, y: -0.3 });
      if (dist() < 14) api.sound("drip", { pos: head, gain: 0.5 });
      yield 0.35 + ctx.rng() * 0.3;
    }
  })(), "annie water");
  const hum = api.run((function* () {
    for (; ; ) {
      if (dist() > 9) {
        api.sound("tune", { pos: head, gain: 0.22, rate: 1.5, ref: 8 });
        if (t++ === 0) api.caption("a child humming, outside");
      }
      yield 16;
    }
  })(), "annie hum");
  const limit = ctx.time.now + 95;
  yield () => dist() < 5 || ctx.time.now > limit;
  hum.stop();
  if (dist() < 5) {
    state.run.flags.metAnnie = true;
    if (!P.coat) {
      api.caption("she does not turn round");
      state.run.flags.annieSilent = 1;
      yield 6;
    } else {
      yield 1.2;
      yield api.say("annie.n1.dad", { pos: head });
      const i = yield api.choice(["What does he look like?", "You shouldn’t be out here."], { timeout: 9 });
      yield 0.6;
      yield api.say(i === 1 ? "annie.n1.re.b" : "annie.n1.re.a", { pos: head });
      api.log("A girl on the dock. She wanted her dad. The water never stops running out of her sleeves.");
    }
    yield () => facing() < -0.1 || dist() > 16;
  }
  water.stop();
  a?.dispose?.();
  ctx.sys.audio?.play?.("splash_small", { pos: at, gain: 0.25 });
  ctx.sys.places?.wet?.(at.x, at.z, 1.2);
}
function* jossFinger(api) {
  const { ctx, state } = api, P = state.player;
  let b = null;
  yield () => (b = state.bodies.find((q) => q.who === 13)) && (b.phase === "logged" || b.phase === "slab") || state.clock.h > 9.6;
  if (!b) return;
  const ang = () => {
    const dx = b.x - P.x, dz = b.z - P.z;
    let a = Math.atan2(dx, -dz) - P.yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    return Math.abs(a);
  };
  yield () => {
    const d = Math.hypot(b.x - P.x, b.z - P.z);
    return d > 1.6 && d < 7 && ang() > 0.5 && ang() < 1.05;
  };
  const h = ctx.sys.bodies?.humanOf?.(b) ?? b.human;
  ctx.sys.audio?.hush?.(3);
  h?.play?.("finger_curl", { loop: false });
  api.sound("cloth", { pos: new ctx.THREE.Vector3(b.x, b.y + 0.2, b.z), gain: 0.25 });
  ctx.bus.emit("scare", { id: "joss_finger" });
  yield () => ang() < 0.45 || ang() > 2;
  h?.pose?.("hands_folded");
}
var night1_default = {
  title: "First Watch",
  setup(api) {
    const f = api.state.run.flags;
    f.soup = false;
    f.asked = false;
  },
  events: [
    { h: 0.03, id: "greeting", *run(api) {
      yield 3;
      yield* talk(api, "june.n1.greeting", [["a", "Good evening, June."], ["b", "Who is this?"], ["c", "Where’s Elias?"]], ["june.n1.re.a", "june.n1.re.b", "june.n1.re.c"]);
      yield 2;
      yield api.say("june.n1.list");
      api.log("June’s list: Ardent Star about eleven. Kittiwake after four.");
      yield 6;
      yield api.say("june.n1.forecast");
    } },
    { h: 1, id: "ship1", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "ardent" });
      yield 2;
      yield api.say("june.n1.ship1");
      yield 1;
      yield api.say("june.n1.checks");
    } },
    { h: 2, id: "bell1", *run(api) {
      const b = api.ctx.sys.bodies?.spawn?.("maud", "dead");
      yield () => !b || b.phase !== "washing";
      yield 3;
      yield api.say("june.n1.bell1");
      if (!b) return;
      yield () => b.touched || b.phase === "lost";
      if (b.touched) {
        yield 0.8;
        yield api.say("june.n1.body");
      }
      yield () => b.phase === "logged" || b.phase === "lost";
      if (b.phase === "logged") api.log("Maud Ellery, stewardess. Six life jackets over one arm. None on her.");
    } },
    { h: 3.17, id: "knocks", *run(api) {
      if (!api.state.run.flags.knockedBack) yield* knocks(api);
      yield 6;
      yield api.say("june.n1.cellar");
      api.log("Three knocks from the cellar at ten past one. June says it is vacant.");
    } },
    { h: 3.75, id: "lull", *run(api) {
      yield api.say("june.n1.lull");
    } },
    { h: 4, id: "annie", *run(api) {
      yield* annieOnDock(api);
    } },
    { h: 4.75, id: "bell2", *run(api) {
      const b = api.ctx.sys.bodies?.spawn?.(null, "dead");
      yield () => !b || b.phase !== "washing";
      yield 2;
      yield api.say("june.sys.bell2");
    } },
    { h: 5.5, id: "push", *run(api) {
      yield* api.push(2);
      yield 9;
      yield api.say("june.n1.push");
    } },
    { h: 6.25, id: "ship2", *run(api) {
      api.ctx.sys.ships?.spawn?.({ id: "kittiwake" });
      yield 4;
      yield api.say("june.n1.ship2");
    } },
    { h: 6.8, id: "island", *run(api) {
      yield () => {
        const P = api.state.player;
        return P.room === "lamp" || P.room === "outside" || api.state.clock.h > 7.2;
      };
      yield api.say("june.n1.island");
    } },
    { h: 7.25, id: "joss", *run(api) {
      const b = api.ctx.sys.bodies?.spawn?.("joss", "dead");
      yield () => !b || b.phase !== "washing";
      yield 2;
      yield api.say("june.sys.bell3");
      if (!b) return;
      yield () => b.phase === "logged" || b.phase === "lost";
      if (b.phase === "logged") api.log("Joss Tarrant, deckhand. He was pointing at the lamp.");
    } },
    { h: 7.5, id: "finger", *run(api) {
      yield* jossFinger(api);
    } },
    { h: 9.55, id: "handprint", *run(api) {
      api.ctx.sys.tower?.handprint?.(true);
      api.state.run.flags.handprint = true;
    } }
  ]
};

export {
  talk,
  knocks,
  night1_default
};
