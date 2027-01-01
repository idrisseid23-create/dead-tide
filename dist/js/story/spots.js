import {
  anchorPos,
  makeSpots
} from "../core/part-KDRHLFE6.js";
import {
  PLACES,
  ROOMS,
  TOP
} from "../core/part-QM752ERP.js";
import "../core/part-M3WFDSJA.js";

// js/story/spots.js
var Y = Object.fromEntries(ROOMS.map((r) => [r.id, r.y]));
var TAPES = [[1, 1, "kitchen", ["drawer", "kitchen.drawer"], 2.3, 0.8, -1.8, "Open the drawer"], [2, 1, "workshop", ["paint_tin", "workshop.tin", "tin"], -2, 1.3, 1.9, "Open the paint tin"], [3, 2, "radio", ["passenger_list", "radio.tape", "map"], 1.9, 1, 1.9, "Move the list on the wall"], [4, 2, "bunk", ["pillow", "bunk.pillow"], -1.9, 0.6, 1.3, "Lift the pillow"], [5, 3, "watch", ["desk", "watch.desk"], 1.6, 0.9, -1.5, "Open the desk"], [6, 3, "service", ["fusebox_back", "fusebox", "service.fusebox"], -1.9, 1.3, -1.2, "Reach behind the fuse box"]];
var PAGES = [["page.silas1", 1], ["page.dunmore", 2], ["page.board", 2], ["page.silas2", 3], ["page.voll", 3]];
var QUESTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
function create(ctx) {
  const S = ctx.state, bus = ctx.bus, P = S.player, V = ctx.THREE.Vector3, D = S.door;
  let doorT = 0, asking = false, snd = (n, o) => ctx.sys.audio?.play?.(n, o);
  const say = (id, o) => ctx.sys.voice?.say?.(id, o) ?? Promise.resolve(), f = () => S.run.flags, pop = new V();
  const inside = () => P.room !== "outside", log = (t) => (S.run.log ||= []).push(t), note = (t) => bus.emit("sound:key", { text: t });
  const api = {
    async init() {
      const add = makeSpots(ctx).add, tw = (n, x, y, z) => anchorPos(ctx, "tower", n, x, y, z), pl = (n, x, y, z) => anchorPos(ctx, "places", n, x, y, z);
      add({ id: "soup", pos: tw(["pot", "soup", "stove"], -2.3, Y.kitchen + 1, -1.5), label: "Eat some soup", hold: 2.5, when: () => !f().soup && !P.carry && !S.flood.on, use() {
        f().soup = true;
        P.hp = Math.min(100, P.hp + 25);
        P.cold = 0;
        note("it is hot. That is the best you can say");
      } });
      const handle = tw(["door.handle", "front_door", "door"], 0.45, Y.kitchen + 1.1, 4.1), leaf = (o) => D.open > 0.5 ? o.set(0, Y.kitchen + 1.1, 4.25) : typeof handle === "function" ? handle(o) : o.copy(handle);
      add({ id: "door", pos: leaf, radius: 2.3, label: () => D.open > 0.5 ? "Shut the door" : "Open the door", when: () => !D.barred && D.hp > 0, use() {
        api.door(D.open > 0.5 ? 0 : 1);
      } });
      add({ id: "door.mend", pos: leaf, radius: 2.3, label: "Nail the door back up", hold: 7, when: () => D.hp <= 0 && !P.carry, use() {
        D.hp = D.max * 0.4;
        D.want = 0;
        for (let i = 0; i < 3; i++) ctx.after(i * 0.22, () => snd("hammer", { pos: pop.set(0, TOP + 1.1, 4) }));
      } });
      add({ id: "door.bar", pos: tw(["door.bar", "bar"], -0.5, Y.kitchen + 1.35, 3.6), radius: 1.9, label: () => D.barred ? "Lift the bar" : "Bar the door", hold: 2, when: () => inside() && D.open < 0.1 && D.hp > 0, use() {
        D.barred = !D.barred;
        snd("door_bar", { pos: pop.set(0, TOP + 1.3, 3.9) });
        ctx.sys.tower?.bar?.(D.barred);
      } });
      add({ id: "trapdoor", pos: tw(["trapdoor"], 1.4, Y.kitchen + 0.1, 1.4), radius: 1.9, label: () => f().knocking > ctx.time.now ? "Knock back" : "Listen", hold: 0.6, when: () => S.run.night < 4, use() {
        if (f().knocking > ctx.time.now) {
          f().knocking = 0;
          for (let i = 0; i < 3; i++) ctx.after(i * 0.55, () => snd("knock_door", { pos: pop.set(1.4, TOP, 1.4), gain: 0.8 }));
          if (S.run.night < 3) f().knockedBack = true;
          ctx.after(5, () => say("silas.goodnight", { pos: pop.set(1.4, TOP - 1.5, 1.4) }));
        } else {
          ctx.sys.audio?.hush?.(4);
          ctx.after(1.2, () => {
            snd("deep_breath", { pos: pop.set(1.4, TOP - 3, 1.4), loop: false, gain: 0.7 });
            note("something down there is almost breathing. It smells like a coin held in your mouth");
          });
        }
      } });
      for (const [n, night, room, names, x, y, z, label] of TAPES) add({ id: "tape" + n, pos: tw(names, x, Y[room] + y, z), label, hold: 0.8, when: () => S.run.night >= night && !S.run.tapes.includes(n), use() {
        S.run.tapes.push(n);
        if (!S.perm.tapes.includes(n)) S.perm.tapes.push(n);
        ctx.save.savePerm();
        snd("click");
        bus.emit("tape:found", { n });
      } });
      add({ id: "radio.ask", pos: tw(["radio", "radio.set", "headphones"], -1.9, Y.radio + 1.1, -1.5), label: "Ask June something", when: () => !f().asked && !asking && !ctx.sys.voice?.busy, async use() {
        asking = true;
        const ship = S.ships.find((s) => !s.gone && ["near", "far", "lost"].includes(s.phase)), used = f().questions ||= [], free = QUESTIONS.filter((q) => !used.includes(q)), a = [], text = (i2) => ctx.sys.voice?.line?.(i2)?.text ?? i2;
        for (let i2 = 0; i2 < 2 && free.length; i2++) a.push(free.splice(ctx.rng.int(0, free.length - 1), 1)[0]);
        const opts = [...ship ? [{ label: text("question.ship"), ship }] : [], ...a.map((q) => ({ label: text("question." + q), q }))];
        const i = await ctx.sys.ui?.choice?.(opts, { timeout: 15 });
        asking = false;
        if (i == null || i < 0) return;
        f().asked = true;
        (f().said ||= []).push("question." + (opts[i].q ?? "ship"));
        if (opts[i].ship) ctx.sys.ships.ask(opts[i].ship);
        else {
          used.push(opts[i].q);
          say("june.answer." + opts[i].q);
        }
      } });
      add({ id: "coat", pos: tw(["coat_hook", "bunk.hook", "hook"], 2.2, Y.bunk + 1.6, 0.6), label: () => P.coat ? "Take the coat off" : "Put the coat on", hold: 1, use() {
        P.coat = !P.coat;
        S.run.coat = P.coat;
        snd("cloth");
      } });
      add({ id: "book", pos: tw(["book", "bookstand", "book_stand"], 1.3, Y.watch + 1.1, 1.4), label: "Open the Book", use() {
        ctx.sys.ui?.open?.("book", { tab: "names" });
      } });
      add({ id: "pages", pos: tw(["papers", "desk", "watch.desk"], -1.6, Y.watch + 0.9, -1.3), label: "Read a loose page", hold: 0.4, when: () => !!nextPage(), use() {
        const p = nextPage();
        S.run.pages.push(p);
        if (!S.perm.pages.includes(p)) S.perm.pages.push(p);
        ctx.save.savePerm();
        ctx.sys.ui?.open?.("page", { text: ctx.sys.voice?.line?.(p)?.text ?? p });
      } });
      add({ id: "hole", pos: pl(["hole"], PLACES.hole[0], PLACES.hole[2] + 0.3, PLACES.hole[1]), radius: 2.6, label: "Listen", hold: 1, use() {
        const b = ctx.sys.stir?.breath?.() ?? 11;
        ctx.sys.audio?.hush?.(5);
        note(b === 0 ? "nothing. It has stopped" : b > 15 ? "a very long breath, a very long way down" : b > 9 ? "a breath, and then you count to eleven" : b > 5 ? "the breaths are closer together" : "quick, shallow breaths");
      } });
      add({ id: "joss.note", pos: (o) => {
        const b = ctx.sys.bodies?.current;
        return b && b.who === 13 ? o.set(b.x - Math.sin(b.yaw) * 0.85, b.y + 0.15, b.z + Math.cos(b.yaw) * 0.85) : o.set(0, -99, 0);
      }, radius: 2.2, label: "There is paper in his boot", hold: 1, when: () => {
        const b = ctx.sys.bodies?.current;
        return !!b && b.who === 13 && b.tagged && !S.run.pages.includes("page.joss");
      }, use() {
        S.run.pages.push("page.joss");
        if (!S.perm.pages.includes("page.joss")) S.perm.pages.push("page.joss");
        ctx.save.savePerm();
        ctx.sys.ui?.open?.("page", { text: ctx.sys.voice?.line?.("page.joss")?.text ?? "" });
      } });
      const STONES = ["Silas Ward. 1962. No second date.", "R. Dunmore, 1971. He counted.", "A. Voll, 1988. Somebody has left a folded blanket.", "Ned Farrow, 1959. The earth here is soft.", "One of them is blank. The grass in front of it is pressed flat."];
      let stone = 0;
      add({ id: "graves", pos: pl(["graves"], PLACES.graves[0], PLACES.graves[2] + 0.6, PLACES.graves[1]), radius: 3.6, label: "Read a stone", use() {
        note(STONES[stone++ % STONES.length]);
      } });
    },
    door(open) {
      if (D.barred && open) {
        snd("handle", { pos: pop.set(0, TOP + 1.1, 4) });
        return;
      }
      D.want = open;
      snd(open ? "door_open" : "door_close", { pos: pop.set(0, TOP + 1.2, 4), gain: 0.9 });
    },
    reset() {
      D.want = 0;
      D.open = 0;
      D.barred = false;
      D.hp = D.max;
      asking = false;
      ctx.sys.tower?.openDoor?.("front", 0);
      ctx.sys.tower?.bar?.(false);
    },
    fixed(dt) {
      if (D.hp <= 0) {
        D.want = 1;
        D.barred = false;
      }
      const w = D.want ?? 0;
      if (Math.abs(D.open - w) > 1e-3) {
        D.open += Math.sign(w - D.open) * Math.min(Math.abs(w - D.open), dt / 0.9);
        ctx.sys.tower?.openDoor?.("front", D.open * D.open * (3 - 2 * D.open));
      }
    },
    snapshot: () => ({ hp: D.hp, barred: D.barred, secrets: ctx.sys.secrets?.snapshot?.() }),
    restore(o) {
      if (o) {
        D.hp = o.hp;
        D.barred = o.barred;
        ctx.sys.secrets?.restore?.(o.secrets);
      }
    }
    // the places outside are saved along with the door
  };
  function nextPage() {
    for (const [id, n] of PAGES) if (S.run.night >= n && !S.run.pages.includes(id)) return id;
    return null;
  }
  bus.on("tape:found", ({ n }) => {
    ctx.after(0.8, () => {
      const h = snd("tape_hiss", { gain: 0.4, loop: true });
      say("elias.tape" + n).then(() => h?.stop?.(1));
    });
  });
  return api;
}
export {
  create as default
};
