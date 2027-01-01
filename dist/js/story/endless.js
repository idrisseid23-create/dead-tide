import {
  PASSENGER,
  annie,
  bell,
  caller,
  dawn,
  night2_default,
  night5_default
} from "../core/part-YIZZRW3I.js";
import "../core/part-MPFG2EII.js";
import {
  FAKE,
  REAL
} from "../core/part-XP4RZKFZ.js";
import {
  DRAWABLE,
  MIX
} from "../core/part-XTEPFF34.js";
import "../core/part-VIKSDVXI.js";
import "../core/part-KDRHLFE6.js";
import "../core/part-6NO47MMP.js";
import {
  freshRun
} from "../core/part-LPT7VQXK.js";
import "../core/part-XLOGB446.js";
import {
  ROOMS,
  TOP
} from "../core/part-QM752ERP.js";
import {
  makeRng
} from "../core/part-2SAEKNQP.js";
import "../core/part-M3WFDSJA.js";

// js/story/weekly-pages.js
var PAGE = Object.freeze({
  2: ["Harold Finch", "He set his watch by the ship’s clock every noon and wrote the difference in a little book. The book goes back nineteen years. The difference is never more than four seconds.\n\nThe last line says: *2:11. Will check again.*"],
  3: ["Owen Pugh", "The sugar was for the horses at the top of his road. He had been away seven weeks. He had told them, out loud, the day he would be back.\n\nA neighbour went up with carrots. She said they stood at the gate until Christmas."],
  5: ["Magnus Reid", "A letter from the engine makers, asking if he would come and teach. Good money. A desk.\n\nHe has written on the back, in pencil: *Who would listen to her, if I went?* He meant the engine."],
  6: ["Colin Baptiste", "He took the ring off for work and hung it where he could feel it. His wife had asked him to. She had seen what a flywheel does to a man’s hand.\n\nShe still sets his place on Fridays. She says it is only habit."],
  7: ["Wat Skerry", "There is a list of whistles, for teaching boys. One long, all hands. Two short, let go. Three, stand by me.\n\nSomebody in the forward boat swore he heard three, over and over, for most of an hour."],
  8: ["Amos Lyle", "He had made a chair for his daughter’s doll and carried it aboard to finish the legs. It is on the list of things washed up at Gannet, in December. *Chair, small. Good work.*\n\nNobody claimed it. It is on the shelf in the watch room."],
  9: ["Teddy Marsh", "Menu for the ninth. Pea soup, mutton, treacle pudding.\n\nUnder it: *Keep some back for the lad in the lifeboat cover. He thinks I don’t know.*"],
  10: ["Peter Voss", "He never could tie a bow behind his own back. The cook did it every morning, and called him a grown man while he did it.\n\nEighteen on the second of November. There was a cake. It had one candle, because that was all they had."],
  11: ["Leonard Quill", "He kept four pairs of gloves, and washed a pair each night in the hand basin. On the last night he put on the clean pair first. Then he went along the cabins and knocked, and waited at each door to be told to come in."],
  12: ["Maud Ellery", "A page from the cabin list. Seven names have a tick, and beside each tick she has written *on deck*.\n\nThe eighth is a child’s cabin. There is no tick. There is a wet thumbprint, as if she had stood a long time with the pencil."],
  13: ["Joss Tarrant", "He learned the accordion from a book with the middle pages gone. So he knew the start of every tune, and the end, and made up the rest.\n\nThere was one he made up all the way through. Five notes. He said it was for somebody small."],
  19: ["Arthur Penhale", "Orders, written by the captain, in a good hand. *Hold her on the light.*\n\nArthur has signed for it. Then he has written the time, and *light seen*, and the time, and *light seen*, and the time."],
  20: ["Davy Croft", "He was paid an extra shilling to look. He drew what he saw on slow nights. Birds. A whale’s back. The moon on a flat sea.\n\nThe last drawing is only a line, for the water, and above it a great many small lines, all going up."],
  21: ["Bernard Moyle", "He sent half his pay to a school. They did not know who he was. They wrote every spring to say how the boys were getting on, and began each letter *Dear Sir*.\n\nHe kept them flat under his mattress. He could hear them, he said, when he turned over."],
  22: ["Patrick Tully", "The other half of the letter came ashore at Gannet.\n\n*...and if it’s a girl you may call her what you like, only not after my mother, and tell her I’ll be home before she knows I was gone.*"],
  23: ["Gus Lind", "He cheated at cards, and everybody knew, and everybody let him. He only ever won matches. On the last day of a trip he gave them all back, counted out, each man’s own.\n\nThe fourth queen was in the cook’s apron."],
  24: ["Raymond Sato", "He read to the stokers at the end of a watch. Sea stories, mostly. They made him leave out the storms.\n\nThere is a bus ticket in the book, two pages from the end."],
  25: ["Hugh Pell", "Two boys, one saw, one plank. That was the summer they were nine and eleven. They told their mother it was a door.\n\nHe signed on as greaser because his brother had the boat, and the boat only wanted one."],
  26: ["Clement Rudd", "His rounds, every hour, every door. *Locked. Locked. Locked.* At midnight he has written: *Knocking from No. 2 hold. Empty. Locked it again.*\n\nAt one: *Knocking.*\n\nAt two he has written nothing at all."],
  28: ["Dr. Evelyn Sarn", "She wrote to the Lights Board in the spring to ask for a lamp and a bed on every rock. *A keeper should have something to hold to a man’s mouth,* she wrote, *so that he need not guess.*\n\nThe mirror in your kit is her pattern."],
  29: ["Bridget Lowe", "She was going home to be married and had told nobody aboard. The stewardess guessed. It was the way she folded things.\n\nFive numbers in ink, on the inside of her wrist, a minute apart. She was a good nurse. She was still taking them down."],
  30: ["Rev. Thomas Ainslie", "He had not been able to pray for two years. He told a stoker so, at the rail, because the man had asked him for a light and had a kind face.\n\nThe stoker said, *Well, just say who’s here, then.* He had got as far as thirty."],
  31: ["Constance Vane", "The coat was her husband’s last present, and she had never liked it. She wore it every day, in June, in church. She told her sister that it was like being leaned on."],
  32: ["Dorothy Vane", "They bought one pair of gloves between them, the winter there was no money. The left was Constance’s. When they walked out they held the bare hands together in the one pocket.\n\nThere was money after that. They kept on with it."],
  33: ["Cyril Botham", "Order book. *One blue, left, for a boy of six. He is to choose it himself. Take the whole tray so that he can see.*\n\nIt is the last order. He had gone out of his way for it. The boy lived on the mainland, just across from here."],
  34: ["Anton Weiss", "He sold the violin in October. He told nobody, and brought the case aboard, and kept it under his bunk with a brick in it.\n\nWhen they asked him to play he said *tomorrow*. They asked every night. He had begun to think he might buy it back."],
  35: ["Lewis Holt", "They swapped tags for a joke, and then for a bet, and then because each was afraid the other would be sent for and go alone.\n\nIf you have this one, look for his brother. They were never further apart than a shout."],
  36: ["Martin Holt", "Their mother could tell them by their walk. Nobody else ever could.\n\nShe is ninety-one. When the telephone rings at night she says, *Which one?*"],
  37: ["Prof. Alaric Stroud", "*Sample 9, from the landing at Black Rock. Not basalt. Not granite. It does not cool.*\n\n*I have slept with the jar on my chest for a week. It is a great comfort. I have been trying to think what else is that temperature, and I have thought of it.*"],
  38: ["Gilbert Nash", "The report is typed and signed. *Oil missing, forty gallons. Keeper to be dismissed.*\n\nIn the margin, by hand, later: *Find out first what he is burning it for.*"],
  39: ["Ned Farrow", "He kept the light for eleven years, and then asked for a shore job, and did not say why. He dreamed about a door. So he was going back to make sure of it.\n\n*I know I locked it,* he wrote to his wife. *I only want to put my hand on it.*"],
  40: ["Ida Brandt", "She sewed for the whole ship that week. Buttons, mostly. A yellow one for the captain’s girl, with double thread, because it was always coming off.\n\nIn her own coat she sewed up every pocket. She had been cold for years, she said, from putting things down and not finding them."],
  41: ["Callum Reeve", "He had a ticket home in his shoe the whole time. He was only going to see if it could be done.\n\nThe cook left a plate by the lifeboat each night. On the last night there is a note under the plate. *Come in and eat it hot. Nobody will shout.*"]
});

// js/story/endless-plan.js
var C = (id, name, text) => Object.freeze({ id, name, text });
var WEATHER = Object.freeze([C("fog", "Fog", "You will hear them first."), C("storm", "Storm", "It does not let up."), C("ice", "Ice on the glass", "Wipe it. It grows back."), C("calm", "Dead calm", "Ships hardly move."), C("dark", "No moon", "Nothing to see by but yours.")]);
var TROUBLE = Object.freeze([C("double", "Two to a bell", "It rings once. There are two."), C("radio", "The radio is lying", "The list is wrong tonight."), C("blind", "Blind on one side", "The lamp does not reach the"), C("doors", "Every door unlocked", "The bar will not stay down."), C("diver", "The Diver is inside", "Put your light out. Stand still.")]);
var RULES = Object.freeze([
  C("shift", "Silas’s Shift", "The light will not go over seventy."),
  C("dry", "Dry Night", "You cannot hear water. Any water."),
  C("hands", "Quiet Hands", "No weapons."),
  C("oil", "Short Oil", "Half a tank, and one can."),
  C("list", "Nobody on the List", "June has no ships tonight."),
  C("old", "Old Glass", "The glass dirties twice as fast.")
]);
var CARD = Object.freeze(Object.fromEntries([...WEATHER, ...TROUBLE, ...RULES].map((c) => [c.id, c])));
var SIDES = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];
var LINKS = 28;
var mix = (a, b) => {
  let h = (a ^ Math.imul(b + 1, 2654435761)) >>> 0;
  h = Math.imul(h ^ h >>> 16, 2246822507);
  return (h ^ h >>> 13) >>> 0;
};
function shuffled(list, r) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const k = r.int(0, i);
    [a[i], a[k]] = [a[k], a[i]];
  }
  return a;
}
var PAIRS = [];
for (let i = 0; i < 5; i++) for (let k = i + 1; k < 5; k++) if (!(WEATHER[i].id === "storm" && WEATHER[k].id === "calm")) PAIRS.push([WEATHER[i].id, WEATHER[k].id]);
var deal = (seed, n, list, salt) => {
  const k = list.length, b = Math.floor((n - 1) / k), now = shuffled(list, makeRng(mix(seed ^ salt, b))), before = b ? shuffled(list, makeRng(mix(seed ^ salt, b - 1))) : null;
  if (before && String(before.at(-1)) === String(now[0])) now.push(now.shift());
  return now[(n - 1) % k];
};
function plan(seed, n, rule = null) {
  const r = makeRng(mix(seed, n * 31 + 7)), j = (h, w = 0.3) => +(h + r.range(-w, w)).toFixed(3), crowe = n % 5 === 0, eye = n % 10 === 0, weather = deal(seed, n, PAIRS, 20977), trouble = deal(seed, n, TROUBLE.map((t) => t.id), 41239), has = (k) => weather.includes(k);
  const names = { fog: "fog", storm: "storm", calm: "eye" }, sky = weather.filter((k) => names[k]).map((k) => names[k]);
  const line = !sky.length ? [[0, has("dark") ? "clear" : "calm", 0]] : sky.length === 1 ? [[0, sky[0], 0]] : has("calm") ? [[0, "fog", 0]] : [[0, sky[0], 0], [j(4.6), sky[1], 60]];
  const real = shuffled(REAL, r), fakes = shuffled(FAKE, r), times = crowe ? [j(0.9), j(3)] : n < 3 ? [j(1), j(6.6)] : [j(0.9), j(3.7), j(7.1)], ships = [];
  let f = 0;
  times.forEach((h, i) => {
    const fake = f < 2 && (i > 0 || n > 3) && r.chance(0.5), s = fake ? fakes[f++] : real[i];
    ships.push({ h, id: s.id, name: s.name, fake });
  });
  if (!ships.some((s) => s.fake) && r.chance(0.6)) {
    const s = ships.at(-1), q = fakes[0];
    Object.assign(s, { id: q.id, name: q.name, fake: true });
  }
  if (ships.every((s) => s.fake)) Object.assign(ships[0], { id: real[0].id, name: real[0].name, fake: false });
  const due = ships.filter((s) => !s.fake).map((s) => s.name), list = trouble === "radio" ? [...ships.filter((s) => s.fake).map((s) => s.name), ...due.slice(1), real[4].name] : rule === "list" ? [] : due.slice();
  for (const s of ships) s.tells = !s.fake ? [] : trouble === "radio" || n < 3 ? ["echo", r.chance(0.5) ? "lights" : "talk"] : [r.chance(0.5) ? "echo" : "lights", ...list.includes(s.name) ? [] : ["name"]];
  const bells = (crowe ? [j(1.6), j(4, 0.2)] : [j(1.7), j(4.4), j(7.9)]).map((h, i) => ({ h, who: null, kind: r.chance(Math.min(0.55, 0.2 + n * 0.03)) ? r.pick(MIX) : "dead", two: trouble === "double", line: i }));
  if (rule) {
    const who = shuffled(DRAWABLE, r);
    for (const b of bells) {
      b.who = who.pop();
      b.and = who.pop();
      b.z = j(12, 7);
    }
  }
  const size = Math.min(5, 2 + Math.floor((n - 1) / 3)), pushes = (crowe ? [j(2.3), j(9, 0.1)] : [j(2.3), j(5.5), j(8.6, 0.2)]).map((h, i, a) => ({ h, n: size + (i === a.length - 1 && n > 2 ? 1 : 0), bloated: i === a.length - 1 }));
  return { n, rule, base: eye ? 5 : 2, weather, trouble, list: shuffled(list, r), sky: line, ships, bells, pushes, visitor: !crowe && r.chance(0.34) ? j(3.1, 0.2) : 0, annie: !crowe && r.chance(0.3) ? j(6, 0.5) : 0, crowe: crowe ? 5 : 0, eye: eye ? 7.3 : 0, blind: trouble === "blind" ? r.int(0, 7) : -1, links: Math.max(1, LINKS - n + 1) };
}
var sideName = (i) => SIDES[i] || "";
var cardText = (id, p) => {
  const c = CARD[id];
  return c ? id === "blind" ? `${c.text} ${sideName(p?.blind)}.` : c.text : "";
};
function today() {
  try {
    const q = new URLSearchParams(globalThis.location?.search || "").get("date");
    if (q && /^\d{4}-\d\d-\d\d$/.test(q)) {
      const [y, m, d] = q.split("-").map(Number);
      return new Date(y, m - 1, d, 12);
    }
  } catch {
  }
  return /* @__PURE__ */ new Date();
}
var days = (d) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
function dayOf(d = today()) {
  const n = days(d), week = Math.floor((n + 3) / 7), seed = mix(233494301, n), who = Object.keys(PAGE).map(Number), round = Math.floor(week / who.length);
  return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, seed, rule: shuffled(RULES, makeRng(mix(2001, Math.floor(n / RULES.length))))[n % RULES.length].id, week, weekly: shuffled(who, makeRng(mix(65, round)))[week % who.length], ninth: d.getMonth() === 10 && d.getDate() === 9 };
}

// js/story/endless-cards.js
var WATER = /^(sea_|rain_|underwater|wash|splash|bubble|drip|oar|slosh|burst|wave|step_(water|wetsand)|fall_sea|hit_wet|mud_suck|pour|pump)/;
var ORDER = ["kitchen", "workshop", "radio", "bunk", "watch", "service"];
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
function makeCards(ctx, plan2) {
  const S = ctx.state, L = S.lamp, D = S.door, sys = ctx.sys, dead = { stop() {
  }, gain: 0, rate: 1, pos: null, dead: true };
  let p = null, has = {}, diver = null, leg = 0, stay = 0, note = 0, silent = 0;
  const on = (k) => !!p && !!has[k], ships = /* @__PURE__ */ new Map();
  const api = {
    get blindSide() {
      return p ? p.blind : -1;
    },
    get diver() {
      return diver;
    },
    get silenced() {
      return silent;
    },
    has: on,
    init() {
      const A = sys.audio;
      if (A?.play) {
        const { play, amb } = A;
        A.play = (n, o) => on("dry") && WATER.test(n) ? (silent++, dead) : play.call(A, n, o);
        if (amb) A.amb = (n, g) => amb.call(A, n, on("dry") && WATER.test(n) ? 0 : g);
      }
      const H = sys.ships;
      if (H?.list) {
        const list = H.list;
        H.list = () => plan2() ? plan2().list : list();
      }
      const M = sys.money;
      if (M?.canBuy) {
        const can = M.canBuy;
        M.canBuy = (id) => on("hands") && M.shop.find((i) => i.id === id)?.group === "weapons" ? "Not today." : can(id);
      }
    },
    on(q) {
      p = q;
      has = Object.fromEntries([...q.weather, q.trouble, q.rule].filter(Boolean).map((k) => [k, true]));
      ships.clear();
      diver = null;
      leg = 0;
      stay = 0;
      L.cap = on("shift") ? 0.7 : 1;
      if (on("hands")) {
        const r = S.run;
        r.weapons = {};
        r.weapon = null;
        r.ammo = { flare: 0, bolt: 0, shell: 0 };
      }
      if (on("oil")) {
        L.fuel = L.fuelMax * 0.5;
        L.cans = 1;
      }
      if (on("blind")) paint();
      if (on("diver")) ctx.after(40, board);
    },
    off() {
      p = null;
      has = {};
      L.cap = 1;
      diver = null;
    },
    reset() {
      ships.clear();
      diver = null;
      if (!plan2()) api.off();
    },
    fixed(dt) {
      if (!p || !S.clock.running) return;
      const P = S.player, h = dt * S.clock.rate;
      if (note > 0) note -= dt;
      if (on("ice") || on("old")) {
        const r = (on("ice") ? 0.22 : 0) + (on("old") ? 0.04 : 0);
        for (let i = 0; i < 8; i++) L.panes[i] = Math.min(1, L.panes[i] + r * h);
        if (on("ice") && P.room === "outside" && P.cold < 96) P.cold += 0.18 * dt;
      }
      if (on("blind")) paint();
      if (on("calm")) for (const s of S.ships) {
        const q = ships.get(s.id ?? s);
        if (q && Math.hypot(s.x - q[0], s.z - q[1]) < 3) {
          s.x = q[0] + (s.x - q[0]) * 0.5;
          s.z = q[1] + (s.z - q[1]) * 0.5;
          q[0] = s.x;
          q[1] = s.z;
        } else ships.set(s.id ?? s, [s.x, s.z]);
      }
      if (on("dark")) {
        S.env.moon = 0;
        S.weather.moon = 0;
        if (S.env.moonDir[1] > -0.3) S.env.moonDir[1] = -0.35;
      }
      if (on("doors")) {
        if (D.barred) {
          D.barred = false;
          sys.tower?.bar?.(false);
          slip();
        }
        const G = S.morgue;
        if (G?.locked) {
          G.locked = false;
          slip();
        }
      }
      if (on("diver") && diver) walk(dt);
    }
  };
  function slip() {
    sys.audio?.play?.("handle", { gain: 0.7 });
    if (note <= 0) {
      note = 12;
      ctx.bus.emit("sound:key", { text: "the latch lifts itself again" });
    }
  }
  function paint() {
    for (let i = -1; i < 2; i++) L.panes[(p.blind + i + 8) % 8] = 1;
  }
  const clear = () => !S.enemies.some((e) => e.type === "crowe" && !e.gone);
  function board() {
    if (!on("diver") || diver || !clear()) return;
    const P = S.player, at = P.room === "kitchen" ? "radio" : "kitchen";
    diver = sys.enemies?.spawn?.("diver", { x: 1.1, y: Y[at], z: 1.1, path: [[1.1, 1.1]] }) || null;
    if (!diver) return;
    diver.inside = true;
    diver.y = Y[at];
    leg = ORDER.indexOf(at);
    stay = 22;
    ring();
    ctx.bus.emit("sound:key", { text: "lead boots, on the stairs inside" });
    ctx.bus.emit("diver:inside", { floor: at });
  }
  function ring() {
    diver.path = [0, 1, 2, 3, 4].map((i) => {
      const a = i * 1.256 + leg;
      return [Math.sin(a) * 1.35, -Math.cos(a) * 1.35];
    });
    diver.k = 0;
  }
  function walk(dt) {
    const e = diver, E = sys.enemies;
    if (e.gone || e.state === "open") {
      if (e.gone) diver = null;
      return;
    }
    if (e.state !== "patrol") {
      stay = Math.max(stay, 8);
      return;
    }
    const to = Y[ORDER[leg]];
    if (Math.abs(e.y - to) > 0.04) {
      if (e.sx !== void 0) {
        e.x = e.sx;
        e.z = e.sz;
      }
      const y = e.yaw;
      if (E.stairs) E.stairs(e, to, 0.55, dt);
      if (e.sx === void 0) e.yaw = y;
      e.path = [[e.sx = e.x, e.sz = e.z]];
      e.k = 0;
      if (!E.stairs) e.y += Math.sign(to - e.y) * Math.min(Math.abs(to - e.y), 0.5 * dt);
      if (Math.abs(e.y - to) <= 0.04) {
        e.y = to;
        e.sx = void 0;
        stay = 24;
        ring();
        ctx.bus.emit("diver:inside", { floor: ORDER[leg] });
      }
      return;
    }
    if ((stay -= dt) > 0) return;
    leg = leg === 0 ? 1 : leg === 5 ? 4 : leg + (ctx.rng.chance(0.5) ? 1 : -1);
  }
  return api;
}

// js/story/ninth.js
var AT = 3.25;
var LAST = 95;
var FAR = 330;
var SPAN = 420;
function makeCrossing(ctx, day) {
  const S = ctx.state;
  let t = -1, done = false, moved = false;
  const due = () => day.ninth && S.mode === "night" && S.run.night !== 5;
  const api = {
    get on() {
      return t >= 0;
    },
    get k() {
      return t < 0 ? 0 : t / LAST;
    },
    init() {
      const E = ctx.sys.enemies;
      if (!E?.spawn) return;
      const { spawn, push } = E;
      E.spawn = (...a) => t >= 0 ? null : spawn.apply(E, a);
      if (push) E.push = (...a) => t >= 0 ? null : push.apply(E, a);
    },
    start() {
      if (t >= 0) return;
      t = 0;
      done = true;
      ctx.bus.emit("marigold:crossing", { on: true });
      ctx.sys.audio?.hush?.(5);
      ctx.after(4, () => {
        ctx.sys.audio?.play?.("horn_ship", { pos: new ctx.THREE.Vector3(300, 8, -120), gain: 0.7, ref: 60, rate: 0.8 });
        ctx.bus.emit("sound:key", { text: "a ship, far out. Every window lit. She does not call" });
      });
      (S.run.log ||= []).push("9 November. A passenger ship went by to the east, all lit up. I did not see her on any list.");
    },
    reset() {
      t = -1;
      done = false;
      if (moved) {
        moved = false;
        const r = ctx.sys.marigold?.root?.();
        if (r) {
          r.visible = false;
          r.scale.setScalar(1);
        }
      }
    },
    fixed(dt) {
      if (t < 0) {
        if (!done && due() && S.clock.running && S.clock.h >= AT && S.clock.h < AT + 1) api.start();
        return;
      }
      t += dt;
      const E = ctx.sys.enemies;
      for (let i = 0; i < S.enemies.length; i++) {
        const e = S.enemies[i];
        if (e.gone || e.type === "diver") continue;
        if (e.type === "climber" && !["leave", "swim", "fall"].includes(e.state)) E?.go?.(e, "leave");
        else if (e.type !== "climber") e.t = Math.min(e.t, 0);
      }
      if (S.player.caught > 0) ctx.sys.player?.release?.();
      if (t >= LAST || S.mode !== "night") {
        t = -1;
        ctx.bus.emit("marigold:crossing", { on: false });
      }
    },
    update() {
      const r = ctx.sys.marigold?.root?.();
      if (!r) return;
      if (t < 0) {
        if (moved) {
          moved = false;
          r.visible = false;
        }
        return;
      }
      moved = true;
      const k = t / LAST, z = -SPAN + k * SPAN * 2;
      r.visible = true;
      r.position.set(FAR + Math.sin(k * Math.PI) * 30, (ctx.sys.ocean?.height?.(FAR, z) ?? 0) * 0.4, z);
      r.rotation.set(0, Math.PI, Math.sin(ctx.time.now * 0.4) * 0.012);
      r.updateMatrixWorld();
    }
  };
  return api;
}

// js/story/endless.js
var WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
var NIGHT_S = 540;
var wordFor = (n) => WORDS[n] || String(n);
var RATE = 1 / 72;
var LAMP_Y = ROOMS.find((r) => r.id === "lamp").y;
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, lent = /* @__PURE__ */ new Map();
  let N = null, tonight = null, wrapped = false;
  const D = dayOf(today()), cards = makeCards(ctx, () => api.on ? tonight : null), crossing = makeCrossing(ctx, D);
  const run = () => S.run, E = () => S.run.endless;
  const api = {
    get on() {
      return !!E() && !E().over && (S.mode === "night" || S.mode === "dawn");
    },
    get open() {
      return Object.keys(S.perm.endings || {}).length > 0;
    },
    get n() {
      return E()?.n || 0;
    },
    get tonight() {
      return tonight;
    },
    get links() {
      return E() ? tonight?.links ?? 28 : 28;
    },
    day: D,
    get weekly() {
      return D.weekly;
    },
    get best() {
      return S.perm.endless || null;
    },
    get saved() {
      const v = ctx.save.peekRun?.("long");
      return v?.run?.endless ? { n: v.run.endless.n, names: v.run.named?.length || 0 } : null;
    },
    hand: (p = tonight) => p ? [...p.weather, p.trouble, ...p.rule ? [p.rule] : []].map((id) => ({ id, name: CARD[id].name, text: cardText(id, p), kind: p.rule === id ? "rule" : p.trouble === id ? "trouble" : "weather" })) : [],
    word: wordFor,
    ruleName: (id) => CARD[id]?.name || "",
    dayHand: () => api.hand(plan(D.seed, 1, D.rule)),
    weeklyPage: (n) => PAGE[n] && (S.perm.weekly || []).includes(n) ? { name: PAGE[n][0], text: PAGE[n][1] } : null,
    score: () => ({ nights: E()?.done || 0, names: run().named.length }),
    start({ seed } = {}) {
      if (!api.open) return false;
      api.leave();
      ctx.save.use?.("long");
      fresh(seed ?? (ctx.flags.seed || ctx.rng() * 4294967295), null);
      ctx.save.saveRun({ night: 2, h: 0 });
      night(1);
      return true;
    },
    resume() {
      api.leave();
      ctx.save.use?.("long");
      if (!ctx.save.loadRun() || !E()) {
        ctx.save.use?.("run");
        return false;
      }
      ctx.rng.seed(run().seed);
      night(E().n);
      return true;
    },
    startDaily() {
      api.leave();
      ctx.save.use?.("daily");
      fresh(D.seed, D);
      night(1);
      return true;
    },
    leave() {
      give();
      tonight = null;
      S.clock.rate = RATE;
      ctx.save.use?.("run");
      cards.off();
    },
    init() {
      N = ctx.sys.night;
      if (!N) return;
      for (const k of ["toTitle", "newRun", "continueRun"]) {
        const f = N[k];
        if (f) N[k] = (...a) => {
          api.leave();
          return f.apply(N, a);
        };
      }
      const three = N.endingThree;
      N.endingThree = () => api.on ? N.lost("") : three?.();
      const B = ctx.sys.bodies;
      if (B?.draw && !wrapped) {
        wrapped = true;
        const draw = B.draw;
        B.draw = () => {
          const w = run().weekly;
          if (w && !(run().used || used()).includes(w)) return w;
          return draw();
        };
      }
      cards.init();
      crossing.init();
    },
    reset() {
      chain();
      cards.reset();
      crossing.reset();
    },
    fixed(dt) {
      crossing.fixed(dt);
      if (api.on) cards.fixed(dt);
    },
    update(dt) {
      crossing.update(dt);
    }
  };
  const used = () => S.bodies.map((b) => b.who).concat(run().stored.map((q) => q.n), run().lost.map((q) => q?.n ?? q), run().named);
  function fresh(seed, day) {
    seed = seed >>> 0 || 1;
    S.run = freshRun(seed);
    run().endless = { n: 1, done: 0, cards: [], daily: day ? day.key : null, rule: day ? day.rule : null };
    ctx.rng.seed(seed);
    bus.emit("run:new", { seed });
  }
  function give() {
    for (const [o, was] of lent) {
      for (const k in o) delete o[k];
      Object.assign(o, was);
    }
    lent.clear();
  }
  function lend(o, def) {
    give();
    lent.set(o, { ...o });
    for (const k in o) delete o[k];
    Object.assign(o, def);
  }
  function night(n) {
    const e = E();
    e.n = n;
    tonight = plan(run().seed, n, e.rule);
    const p = tonight;
    e.cards[n - 1] = [...p.weather, p.trouble];
    lend(p.base === 5 ? night5_default : night2_default, script(p));
    N.start(p.base);
    S.clock.rate = 10 / NIGHT_S;
    ctx.sys.ui?.card?.(e.daily ? "The Daily Tide" : "Night " + wordFor(n), e.daily ? CARD[e.rule].name : n % 10 === 0 ? "The eye opens" : n % 5 === 0 ? "Crowe comes for the door" : "The Long Watch", 5);
    bus.emit("endless:night", { n, plan: p });
  }
  const V3 = (x, y, z) => new ctx.THREE.Vector3(x, y, z);
  function script(p) {
    const ev = [], add = (h, id, run2) => ev.push({ h, id, run: run2 }), sh = () => ctx.sys.ships;
    p.ships.forEach((s, i) => add(s.h, "ship" + i, function* () {
      const q = sh()?.spawn?.({ id: s.id, name: s.name, fake: s.fake, tells: s.fake ? s.tells : void 0 });
      if (!q || !s.fake) return;
      yield () => q.gone || q.phase === "landed" || q.phase === "refused";
      yield 2;
      yield api_.say(q.phase === "landed" ? "june.sys.fakein" : "june.sys.refused");
      if (q.phase === "landed") yield* api_.push(3);
    }));
    p.bells.forEach((b, i) => add(b.h, "bell" + i, function* () {
      if (b.two) ctx.after(1.2, () => ctx.sys.bodies?.spawn?.(b.and || null, "dead", b.z ? { z: b.z + 3 } : {}));
      yield* bell(api_, b.who, b.kind, { opts: b.z ? { z: b.z } : {}, line: "june.sys.bell" + (1 + (i + p.n) % 3) });
    }));
    p.pushes.forEach((q, i) => add(q.h, "push" + i, function* () {
      yield* api_.push(q.n, { bloated: q.bloated });
    }));
    if (p.visitor) add(p.visitor, "visitor", function* () {
      const r = yield* caller(api_, { who: "passenger", lines: PASSENGER(p.weather.includes("storm") || p.n % 2 > 0) });
      bus.emit("achievement", { id: r.out === "away" ? "we_dont_want_any" : r.out === "in" ? "good_evening" : "" });
    });
    if (p.annie) add(p.annie, "annie", function* () {
      const P = S.player;
      yield () => P.room === "outside" || S.clock.h > p.annie + 1.4;
      if (P.room === "outside") yield* annie(api_, { x: 0.9, y: TOP, z: 7.4, yaw: Math.PI, pose: "sit_edge", line: null, near: 5, until: 40, hum: true });
    });
    if (p.crowe) add(p.crowe, "crowe", () => captain());
    if (p.eye) add(p.eye, "eye", () => eye());
    return { title: api.hand(p).map((c) => c.name).join(". ") + ".", weather: p.sky, checkpoint: 99, events: ev.sort((a, b) => a.h - b.h), before(a) {
      api_ = a;
      ctx.rng.seed((run().seed ^ p.n * 7919) >>> 0);
    }, setup() {
      const f = run().flags;
      f.soup = f.asked = f.atDoor = false;
      f.passenger = true;
      cards.on(p);
      chain();
      if (p.links < 28) run().log = [...run().log || [], `Counted the chain on the cellar door. ${p.links} links.`];
    }, dawn: () => over_(p) };
  }
  let api_ = null;
  function* captain() {
    const D_ = S.door, mouth = V3(0, TOP + 2.35, 5.6), X = ctx.sys.enemies, was = D_.barred, e = X?.spawn?.("crowe", {});
    for (let i = 0; i < 3; i++) {
      api_.sound("knock_door", { pos: V3(0, TOP + 1.8, 4.2), gain: 1.3, rate: 0.72 });
      if (!i) api_.caption("three knocks at the front door. Slow. Polite");
      yield 2.1;
    }
    yield 6;
    if (D_.open > 0.5 || was && !D_.barred && tonight.trouble !== "doors") return N.lost("");
    yield api_.say("crowe.break", { pos: mouth });
    if (e) X.go(e, "break");
    yield () => !e || e.gone || e.state === "lamp" || e.beaten;
    if (e && e.state === "lamp") yield api_.say("crowe.lamp", { pos: V3(e.x, e.y + 2, e.z) });
  }
  function* eye() {
    const W = ctx.sys.north;
    ctx.sys.audio?.hush?.(4);
    api_.sound("tower_groan", { gain: 1.2, rate: 0.5 });
    api_.caption("the horizon opens, to the north");
    bus.emit("endless:eye", { n: tonight.n });
    for (let t = 0; t < 14; t += 1 / 30) {
      if (W) {
        W.open = 0.42 * Math.min(1, t / 9);
        W.bend = Math.min(0.55, t / 20);
      }
      yield 1 / 30;
    }
    while (S.clock.h < 9.6) {
      if (S.lamp.level > 0 && (ctx.sys.lamp?.beamOnDeep?.() ?? 0) < 0.2) ctx.sys.stir?.add?.(0.5);
      yield 1;
    }
    for (let t = 0; t < 6; t += 1 / 30) {
      if (W) W.open = 0.42 * (1 - t / 6);
      yield 1 / 30;
    }
    if (W) W.open = 0;
  }
  function* over_(p) {
    const e = E();
    e.done = p.n;
    keep();
    bus.emit("endless:dawn", { n: p.n });
    if (e.done >= 10 && !e.daily) ctx.sys.awards?.give?.("long_watch") ?? bus.emit("achievement", { id: "long_watch" });
    if (e.daily) {
      ctx.sys.ui?.card?.("8 am", "You kept the light.", 4);
      ctx.sys.weather?.set?.("clear", 30);
      yield 5;
      api_.fade(1, 2.5);
      yield 3;
      finish(true);
      S.mode = "dead";
      ctx.sys.ui?.open?.("dead", { text: "" });
      return;
    }
    const a = Object.create(api_, { finishNight: { value: () => {
      delete run().cp;
      e.n = p.n + 1;
      ctx.save.saveRun({ night: 2, h: 0 });
      night(p.n + 1);
    } }, say: { value: (id, o) => /^june\.n\d|^pell\.(dawn[234]|hugh|oil|dawn\.(face|onetwo|still))/.test(id) ? Promise.resolve() : api_.say(id, o) } });
    yield* dawn(a);
  }
  const better = (a, b) => !b || a.nights > b.nights || a.nights === b.nights && a.names > b.names;
  function keep() {
    const e = E(), q = api.score(), P = S.perm;
    for (const n of run().named) if (!P.book.includes(n)) P.book.push(n);
    if (e.daily) {
      const d = P.daily ||= {};
      if (better(q, d[e.daily])) d[e.daily] = q;
      for (const k of Object.keys(d).sort().slice(0, -14)) delete d[k];
    } else if (better(q, P.endless)) {
      P.endless = { ...q, plays: P.endless?.plays || 0 };
      e.record = true;
    }
    ctx.save.savePerm();
  }
  function finish(won = false) {
    const e = E();
    if (!e || e.over) return;
    keep();
    e.over = true;
    e.won = won;
    if (!e.daily) {
      (S.perm.endless ||= { nights: 0, names: 0, plays: 0 }).plays++;
    }
    ctx.save.savePerm();
    ctx.save.clearRun();
    bus.emit("endless:over", { ...api.score(), best: api.best, daily: e.daily, won, record: !!e.record });
  }
  bus.on("lost", () => {
    if (E()) finish();
  });
  bus.on("crowe:dark", () => {
    if (api.on) ctx.after(3, () => {
      if (api.on) N.lost("");
    });
  });
  let mesh = null, per = 0;
  function chain() {
    if (!ctx.scene || S.mode === "title" && !mesh) return;
    if (!mesh) {
      ctx.scene.traverse((o) => {
        if (!mesh && o.name === "trapdoor_chain") o.traverse((q) => {
          if (!mesh && q.isMesh && q.geometry.index) mesh = q;
        });
      });
      if (!mesh) return;
      const L = [504, 540, 576, 480, 600].find((k2) => mesh.geometry.index.count % k2 === 0);
      per = L || 0;
      api.chainMesh = mesh;
      api.chainLinks = per ? mesh.geometry.index.count / per : 0;
    }
    if (!per) return;
    const all = api.chainLinks, k = E() ? Math.max(1, all - (E().n - 1)) : all;
    mesh.geometry.setDrawRange(0, k * per);
    api.chainShown = k;
  }
  bus.on("run:new", () => {
    run().weekly = E()?.daily ? 0 : D.weekly;
    run().ninth = D.ninth;
  });
  bus.on("name", ({ n }) => page(n));
  function page(n) {
    if (!n || n !== run().weekly || !run().named.includes(n)) return;
    const l = S.perm.weekly ||= [];
    if (run().flags.weeklyPage) return;
    run().flags.weeklyPage = true;
    if (!l.includes(n)) l.push(n);
    ctx.save.savePerm?.();
    bus.emit("weekly:page", { n });
    bus.emit("sound:key", { text: "there is a folded page in the coat" });
    ctx.after(2.5, () => {
      if (S.mode === "night") ctx.sys.ui?.open?.("page", { title: PAGE[n][0], text: PAGE[n][1], note: "Kept in the Book" });
    });
  }
  return api;
}
export {
  NIGHT_S,
  create as default,
  wordFor
};
