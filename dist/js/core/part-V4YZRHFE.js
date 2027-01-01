// js/story/script.js
function createRunner(ctx) {
  const list = [];
  const run = (gen, name = "scene") => {
    const t = { gen, name, wait: 0, test: null, dead: false, value: void 0, busy: false };
    list.push(t);
    return { stop() {
      t.dead = true;
      try {
        gen.return();
      } catch {
      }
    }, get done() {
      return t.dead;
    } };
  };
  return {
    run,
    get active() {
      return list.length;
    },
    stopAll() {
      for (const t of list) {
        t.dead = true;
      }
      list.length = 0;
    },
    step(dt) {
      for (let i = 0; i < list.length; i++) {
        const t = list[i];
        if (t.dead) {
          list.splice(i--, 1);
          continue;
        }
        if (t.busy) continue;
        if (t.wait > 0) {
          t.wait -= dt;
          if (t.wait > 0) continue;
        }
        if (t.test) {
          if (!t.test()) continue;
          t.test = null;
        }
        let r;
        try {
          r = t.gen.next(t.value);
        } catch (e) {
          console.error("[story] " + t.name, e);
          ctx.errors.push("story " + t.name + ": " + (e.stack || e));
          t.dead = true;
          continue;
        }
        t.value = void 0;
        if (r.done) {
          t.dead = true;
          continue;
        }
        const v = r.value;
        if (typeof v === "number") t.wait = v;
        else if (typeof v === "function") t.test = v;
        else if (v?.then) {
          t.busy = true;
          v.then((x) => {
            t.value = x;
            t.busy = false;
          }, () => {
            t.busy = false;
          });
        }
      }
    }
  };
}

export {
  createRunner
};
