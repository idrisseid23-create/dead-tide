import "../core/part-M3WFDSJA.js";

// js/ui/goods.js
var COLS = 7;
var ROWS = 7;
var AT = { "aid": [0, 0], "ammo.bolt": [1, 0], "ammo.flare": [2, 0], "ammo.shell": [3, 0], "axe": [4, 0], "barbed": [5, 0], "bat": [6, 0], "bigBattery": [0, 1], "bigTank": [1, 1], "binoculars": [2, 1], "blanket": [3, 1], "boards": [4, 1], "boots": [5, 1], "bulb": [6, 1], "can": [0, 2], "care": [1, 2], "club": [2, 2], "collar": [3, 2], "door": [4, 2], "flare": [5, 2], "frontKey": [6, 2], "gearing": [0, 3], "glassEye": [1, 3], "gloves": [2, 3], "harpoon": [3, 3], "hull": [4, 3], "jumper": [5, 3], "lantern": [6, 3], "mirrors": [0, 4], "oars": [1, 4], "oil": [2, 4], "photo": [3, 4], "pilchards": [4, 4], "rattle": [5, 4], "ring": [6, 4], "rope": [0, 5], "salt": [1, 5], "shotgun": [2, 5], "smallCoat": [3, 5], "toughBulbs": [4, 5], "tuesday": [5, 5], "wax": [6, 5], "wideLens": [0, 6] };

// js/ui/ui-kit.js
var ROMAN = ["", "One", "Two", "Three", "Four", "Five"];
var el = (t, c, h) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (h != null) e.innerHTML = h;
  return e;
};
var esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
var count = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
var clock = (h) => {
  const t = (22 + h) % 24;
  let a = Math.floor(t), m = Math.round((t - a) * 60);
  if (m === 60) {
    m = 0;
    a = (a + 1) % 24;
  }
  return `${a % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${a < 12 ? "am" : "pm"}`;
};
var when = (at) => at ? `Night ${ROMAN[at.night] || at.night}${at.h ? `, ${clock(at.h)}` : ""}` : "";
var sprite = (id, cls = "") => {
  const a = AT[id];
  return a ? `<i class="sprite ${cls}" style="background-position:${(a[0] / (COLS - 1) * 100).toFixed(2)}% ${(a[1] / (ROWS - 1) * 100).toFixed(2)}%"></i>` : `<i class="sprite none ${cls}"></i>`;
};
var SIGN = {
  fog: "M8 17q7-4 14 0t14 0M28 26q7-4 14 0t10 0M6 35q7-4 14 0t14 0 14 0M14 44q7-4 14 0t12 0M30 13l2-7h4l2 7",
  storm: "M14 6l-7 17M26 4l-9 22M39 5l-9 22M51 6l-9 22M5 40q6-10 13-4-5 0-3 5 7 5 14-2 6-10 13-4-5 0-3 5 7 5 16-3M5 52q12-5 24 0t26 0",
  ice: "M30 5v50M8 17l44 26M52 17L8 43M30 15l-6-5M30 15l6-5M30 45l-6 5M30 45l6 5M17 22l-8 1M17 22l0-8M43 38l8-1M43 38l0 8M43 22l8 1M43 22l0-8M17 38l-8-1M17 38l0 8",
  calm: "M4 34h52M22 34l2 5h13l2-5M30 33V16l8 13h-8M24 45h12M27 50h6M13 42h4M44 43h5",
  dark: "M30 8a22 22 0 1 0 .1 0M16 24l20-14M11 34L43 12M12 42L50 18M17 48L52 27M25 51L50 36",
  double: "M18 40q3-3 3-14 1-10 9-11 8 1 9 11 0 11 3 14zM30 15v-5M26 10h8M24 48v6M36 48v6M20 44h20",
  radio: "M8 22h44v28H8zM14 22L40 6M20 36a7 7 0 1 0 .1 0M20 36l4-4M34 30h12M34 36h12M34 42h7M9 50v4M51 50v4",
  blind: "M30 6a24 24 0 1 0 .1 0M30 6v48M6 30h48M13 13l34 34M47 13L13 47M32 10l12 5-11 12zM47 16l7 11-18 2zM35 32l18-1-7 13z",
  doors: "M16 54V8h26v46M10 54h40M42 8l8 5v44l-8-3M20 27a2 2 0 1 0 .1 0M6 33l12-5 6 3",
  diver: "M30 7q17 1 18 19v12q0 5 6 8v8H6v-8q6-3 6-8V26Q13 8 30 7zM30 19a9 9 0 1 0 .1 0M21 28h18M30 19v18M14 24l4 1M46 24l-4 1M30 7V3",
  shift: "M7 42a23 23 0 1 1 46 0M30 42L43 24M30 42h.1M12 42h4M17 27l3 3M30 20v4M48 42h-4M8 50h44M40 15l6-5",
  dry: "M6 24q6-7 12 0t12 0 12 0 12 0M6 36q6-7 12 0t12 0 12 0 12 0M10 52L50 8",
  hands: "M12 8h36M12 8v6M48 8v6M30 8v9q0 4 0 4M30 21v12q0 10-8 10-7 0-7-7M25 43h-6M12 54h36",
  oil: "M14 10q16-6 32 0v40q-16 6-32 0zM14 10q16 6 32 0M14 22q16 6 32 0M14 36q16 6 32 0M19 42l8 7M27 40l10 10M36 40l8 8",
  list: "M14 5h26l7 8v42H14zM40 5v8h7M20 21h20M20 29h20M20 37h20M20 45h20",
  old: "M10 6h40v48H10zM30 6v48M10 30h40M16 12l7 8 1 10M23 20l7-3M37 36l6 6 6-1M43 42l-3 10M17 42h.1M21 46h.1M15 48h.1M38 14h.1M44 20h.1M36 22h.1"
};
var sign = (id) => `<svg class="sign" viewBox="0 0 60 60" aria-hidden="true"><path d="${SIGN[id] || SIGN.calm}"/></svg>`;
function tally(n) {
  let d = "", x = 6;
  const j = (i) => Math.sin(i * 12.9898) * 43758.5453 % 1 * 3;
  for (let i = 0; i < n; i++) {
    const k = i % 5;
    if (k < 4) {
      d += `M${(x + j(i)).toFixed(1)} ${(5 + Math.abs(j(i + 9))).toFixed(1)}L${(x + j(i + 3)).toFixed(1)} ${(43 - Math.abs(j(i + 5))).toFixed(1)}`;
      x += 9;
    } else {
      d += `M${(x - 43 + j(i)).toFixed(1)} ${33 + j(i + 2)}L${(x + 1).toFixed(1)} ${(13 + j(i)).toFixed(1)}`;
      x += 9;
    }
  }
  return `<svg class="tally" viewBox="0 0 ${Math.max(60, x + 4)} 48" aria-hidden="true"><path d="${d}"/></svg>`;
}
function list(box, items) {
  const u = el("ul", "list");
  for (const [label, fn, o = {}] of items) {
    const b = el("button", "", `<span>${esc(label)}</span>` + (o.sub ? `<small>${esc(o.sub)}</small>` : ""));
    b.onclick = fn;
    if (o.off) b.disabled = true;
    const li = el("li");
    li.append(b);
    u.append(li);
  }
  box.append(u);
  return u;
}
var btn = (t, fn, cls = "") => {
  const b = el("button", "btn " + cls, esc(t));
  b.type = "button";
  b.onclick = fn;
  return b;
};
function sheet(s, cls, html, actions = []) {
  s.classList.add("shade");
  const w = el("div", "desk " + (cls.includes("wide") ? "wide" : "")), p = el("div", "paper " + cls, html), a = el("div", "acts");
  for (const b of actions) a.append(b);
  w.append(p);
  if (actions.length) w.append(a);
  s.append(w);
  const back = a.querySelector(".back");
  if (back) s.dataset.back = ".back";
  return p;
}

// js/ui/ui-menus.js
var pc = (v) => Math.round(v * 100) + "%";
var cap = (w) => w[0].toUpperCase() + w.slice(1);
var MAN = "M-25 62C-25 40-19 32-9 29C-6 28-5 25-6 21C-12 15-12-1 0-2C12-1 12 15 6 21C5 25 6 28 9 29C19 32 25 40 25 62Z";
var grey = (v) => `rgb(${v},${v + 2},${v + 2})`;
var picture = () => `<svg class="men" viewBox="0 0 360 96" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Three men standing in dark water"><defs><filter id="bright" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="gamma" exponent="1"/><feFuncG type="gamma" exponent="1"/><feFuncB type="gamma" exponent="1"/></feComponentTransfer></filter></defs><g filter="url(#bright)"><path fill="${grey(6)}" d="M0 0h360v96H0z"/><path fill="${grey(4)}" d="M0 66q30-5 60 0t60 0 60 0 60 0 60 0 60 0v30H0z"/>${[[60, 9], [180, 15], [300, 30]].map(([x, v]) => `<path transform="translate(${x} 12)" fill="${grey(v)}" d="${MAN}"/>`).join("")}<path fill="${grey(5)}" d="M0 74q30-5 60 0t60 0 60 0 60 0 60 0 60 0v22H0z"/></g></svg>`;
function createMenus(ctx, ui) {
  const { state: S, settings, save } = ctx, night = () => ctx.sys.night, E = () => ctx.sys.endless, go = (f) => () => {
    ui.close();
    ctx.sys.input?.capture?.();
    f();
  }, open = (n, d) => ui.open(n, d);
  const person = (n) => ctx.sys.bodies?.people?.find((p) => p.n === n), playing = () => ["night", "dawn", "opening"].includes(S.mode), score = (q) => `${count(q.nights, "night")}, ${count(q.names, "name")}`;
  const ask = (s, text, yes, label) => {
    const name = ui.openName;
    s.innerHTML = "";
    delete s.dataset.back;
    s.className = "screen plain ask";
    const d = el("div", "col", `<h2>${esc(text)}</h2>`);
    list(d, [[label, yes], ["No. Go back", () => open(name)]]);
    d.querySelector("li:last-child button").classList.add("back");
    s.dataset.back = ".back";
    s.append(d);
    d.querySelector(".back").focus();
  };
  const start = (s, swap) => {
    const r = save.peekRun("run"), f = go(() => night()?.newRun(swap));
    if (r) ask(s, `Start again from Night One? ${when(r.at)} will be lost. Your Book is kept.`, f, "Yes. Start again");
    else f();
  };
  const title = () => {
    ui.leave();
    night()?.toTitle();
  };
  return {
    warning(s, { then }) {
      const p = sheet(s, "notice", `<h2>Before you come ashore</h2><p>This is a horror game. It shows drowned bodies and deep water. There are flashing lights, and a few sudden loud sounds.</p><p>You can turn the flashes off and turn the sudden sounds down in Options.</p><p>Headphones help. So does a dark room.</p>`, [btn("I understand", () => {
        S.perm.seenWarning = true;
        save.savePerm();
        ui.close();
        then?.();
      }, "main"), btn("Options first", () => open("options", { from: "warning", then }))]);
      p.style.maxWidth = "620px";
    },
    title(s) {
      const r = save.peekRun("run"), X = E(), P = S.perm, lw = X?.saved, best = X?.best, d = X?.day, rule = d && X.ruleName?.(d.rule), book = new Set(P.book).size, w = person(X?.weekly);
      s.classList.add("title", "plain");
      const c = el("div", "col", '<header><h1>DEAD<br>TIDE</h1><p class="tag">They only climb in the dark.</p></header>');
      list(c, [
        ...r ? [["Continue", go(() => night()?.continueRun()), { sub: when(r.at) }]] : [],
        [r ? "Start again" : "Begin", () => S.perm.swaps.length ? open("terms") : start(s)],
        ["The Long Watch", () => open("watch"), X?.open ? { sub: lw ? `Night ${X.word?.(lw.n) ?? lw.n}` : best ? `best ${score(best)}` : "nights that do not stop" } : { off: true, sub: "after your first ending" }],
        ...P.openingDone && d ? [["The Daily Tide", () => open("daily"), { sub: rule }]] : [],
        ["The Book of the Forty-One", () => open("book", { from: "title" }), { sub: book ? `${book} named` : "" }],
        ["Options", () => open("options", { from: "title" })],
        ["Benchmark", () => open("bench")]
      ]);
      s.append(c);
      const f = el("footer", "", `<p>${save.blocked ? "This browser will not let the game keep a save. You can still play, but the night is gone when you close the page." : "Your saves stay on this device, in this browser. Nowhere else."}</p>`);
      if (w && P.openingDone) f.append(el("p", "week", d.ninth ? "Tonight is the ninth of November." : `This week the sea gives back ${esc(w.name)}${/^(her|twin|pass)/.test(w.role) ? "" : ", " + esc(w.role)}.`));
      s.append(f);
    },
    terms(s) {
      const M = ctx.sys.money, own = S.perm.swaps, pic = { bat: "bat", oil: "can", flare: "flare", wire: "barbed" };
      const p = sheet(s, "notice", `<h2>What do you bring ashore?</h2><p class="printed">Service Years: <b class="hand">${S.perm.service}</b></p>`, [btn("Back", () => open("title"), "back")]), g = el("div", "terms");
      p.append(g);
      const row = (id, text, fn) => {
        const b = el("button", "term", `${sprite(id)}<span>${esc(text)}</span>`);
        b.onclick = fn;
        g.append(b);
      };
      row("club", "Fifty dollars and a wooden club.", () => start(s));
      for (const q of M?.swaps || []) if (own.includes(q.id)) row(pic[q.id], q.text.replace(/^Start with /, "").replace(/^./, (c) => c.toUpperCase()), () => start(s, q.id));
      const left = (M?.swaps || []).filter((q) => !own.includes(q.id)).length;
      if (left) p.append(el("p", "small", "One more line opens each time you finish."));
    },
    watch(s) {
      const X = E(), lw = X.saved, b = X.best, p = sheet(s, "notice", `<h2>The Long Watch</h2><p>The nights keep coming, nine minutes each. Every one brings two kinds of weather and one kind of trouble. Crowe comes on every fifth night. On every tenth, the eye opens.</p><p>It ends when you sleep.</p><p class="best">${b ? `<span>Your longest</span> <b class="hand">${score(b)}</b>` : "<span>Nobody has signed this page yet.</span>"}</p>`);
      const a = el("div", "acts");
      if (lw) a.append(btn(`Go on from Night ${X.word?.(lw.n) ?? lw.n}`, go(() => X.resume()), "main"));
      a.append(btn(lw ? "Start a new watch" : "Begin the watch", lw ? () => ask(s, `Start from the first night? The watch you left on Night ${X.word?.(lw.n) ?? lw.n} will be lost.`, go(() => X.start()), "Yes. Start a new watch") : go(() => X.start()), lw ? "" : "main"), btn("Back", () => open("title"), "back"));
      s.firstChild.append(a);
      s.dataset.back = ".back";
      void p;
    },
    daily(s) {
      const X = E(), d = X.day, got = S.perm.daily?.[d.key], [y, m, q] = d.key.split("-").map(Number), date = new Date(y, m - 1, q).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
      const p = sheet(s, "notice wide", `<h2>The Daily Tide</h2><p class="hand date">${date}</p><p>One night, worked out from the date. It is the same for everyone who plays today, and gone tomorrow.</p>`, [btn(got ? "Keep it again" : "Keep this night", go(() => X.startDaily()), "main"), btn("Back", () => open("title"), "back")]);
      p.append(cards(X.dayHand()));
      if (got) p.append(el("p", "best", `<span>Today</span> <b class="hand">${got.nights ? `kept, ${count(got.names, "name")}` : "you slept"}</b>`));
    },
    pause(s) {
      s.classList.add("plain");
      const e = S.run.endless, at = S.mode === "night" || S.mode === "dawn" ? `${e ? e.daily ? "The Daily Tide" : `The Long Watch, Night ${E()?.word?.(e.n) ?? e.n}` : `Night ${ROMAN[S.run.night]}`}, ${clock(S.clock.h)}` : "The crossing", b = save.peekRun?.()?.at;
      const c = el("div", "col", `<h2>Paused</h2><p class="tag">${at}</p>`);
      list(c, [["Carry on", () => ui.close()], ["Options", () => open("options", { from: "pause" })], ["Controls", () => open("controls", { from: "pause" })], ["Leave for the title", () => ask(s, e?.daily ? "Leave? Today’s night will not be kept." : b && S.mode !== "opening" ? `Leave? You will come back to ${e ? "the start of this night" : when(b)}.` : "Leave? You will start again from the boat.", title, "Yes. Leave")]]);
      s.append(c);
    },
    controls(s, { from = "pause" }) {
      const touch = ctx.sys.input?.touchActive, pad = ctx.sys.input?.padActive, K = touch ? [["Left thumb", "Walk. Push far to run"], ["Right thumb", "Look"], ["USE", "Use. Some things need holding"], ["HIT", "Swing"], ["LIGHT", "Flashlight"], ["LOCK", "Lock or free the beam"], ["LOW", "Crouch"], ["BOOK", "Logbook"]] : pad ? [["Left stick", "Walk. Press it to run"], ["Right stick", "Look"], ["A", "Use. Some things need holding"], ["B", "Crouch"], ["X", "Swing"], ["Y", "Flashlight"], ["LB", "Lock or free the beam"], ["D-pad", "What you hold"], ["View", "Logbook"], ["Menu", "Pause"]] : [["W A S D", "Walk"], ["Mouse", "Look"], ["Shift", "Run"], ["C", "Crouch"], ["E", "Use. Some things need holding"], ["F", "Flashlight"], ["Click", "Swing"], ["Space", "Lock or free the beam"], ["1 to 4", "What you hold"], ["Tab", "Logbook"], ["Esc", "Pause"]];
      const p = sheet(s, "notice", '<h2>Controls</h2><dl class="keys">' + K.map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join("") + "</dl>", [btn("Back", () => open(from), "back main")]);
      if (!touch && !pad) p.append(el("p", "small", "Click once and the game takes the mouse. If it cannot, hold the left button to look and swing with the right."));
    },
    options(s, { from = "pause", then }) {
      const p = sheet(s, "wide opts", "<h2>Options</h2>", [btn("Back", () => open(from, { then }), "back main")]), cols = el("div", "cols");
      p.append(cols);
      let R = null;
      const group = (t) => {
        R = el("fieldset", "rows", `<legend>${t}</legend>`);
        cols.append(R);
      };
      const row = (label, input, out, tag = "label") => {
        const r = el(tag, "row", `<span class="what">${label}</span>`);
        r.append(input);
        if (out) r.append(out);
        R.append(r);
        return r;
      };
      const range = (k, label, a, b, st, fmt, on) => {
        const i = el("input"), o = el("output", "hand", fmt(settings[k])), fill = () => i.style.setProperty("--at", `${((i.value - a) / (b - a) * 100).toFixed(1)}%`);
        Object.assign(i, { type: "range", min: a, max: b, step: st, value: settings[k], name: k });
        fill();
        i.oninput = () => {
          settings.change(k, +i.value);
          o.textContent = fmt(+i.value);
          fill();
          on?.(+i.value);
        };
        row(label, i, o);
        return i;
      };
      const pick = (k, label, opts, on) => {
        const g = el("div", "pick");
        g.setAttribute("role", "radiogroup");
        g.setAttribute("aria-label", label);
        const draw = () => {
          for (const b of g.children) b.setAttribute("aria-checked", String(b.dataset.v) === String(settings[k]));
        };
        for (const [v, t] of opts) {
          const b = el("button", "", t);
          b.type = "button";
          b.dataset.v = v;
          b.dataset.k = k;
          b.setAttribute("role", "radio");
          b.onclick = () => {
            settings.change(k, v);
            draw();
            on?.(v);
          };
          g.append(b);
        }
        draw();
        row(label, g, null, "div");
      };
      group("Picture");
      pick("quality", "Quality", ["auto", "low", "medium", "high"].map((v) => [v, cap(v)]), (v) => ctx.setQuality(v));
      const show = (v) => {
        for (const f of s.querySelectorAll("#bright [exponent]")) f.setAttribute("exponent", 1 / v);
      };
      range("bright", "Brightness", 0.6, 1.8, 0.05, pc, show);
      R.append(el("figure", "", picture() + "<figcaption>You should see the man on the right, only just see the one in the middle, and not the one on the left.</figcaption>"));
      show(settings.bright);
      range("fov", "View width", 60, 95, 1, (v) => v + "°");
      range("grain", "Film grain", 0, 1, 0.1, pc);
      range("sway", "Head sway", 0, 1, 0.1, pc);
      pick("flashes", "Lightning and flashes", [[true, "On"], [false, "Off"]]);
      group("Sound and words");
      range("master", "Volume", 0, 1, 0.05, pc);
      range("voice", "Voices", 0, 1, 0.05, pc);
      range("scareVol", "Sudden sounds", 0, 1, 0.05, pc);
      pick("subs", "Subtitles and sounds", [[true, "On"], [false, "Off"]]);
      range("textSize", "Text size", 0.8, 1.8, 0.1, pc);
      group("Hands");
      range("sens", "Look speed", 0.3, 2.5, 0.05, pc);
      pick("invert", "Up and down", [[false, "As it is"], [true, "Flipped"]]);
      pick("hold", "Run, crouch and use", [[true, "Hold"], [false, "Tap"]]);
    },
    bench(s) {
      const p = sheet(s, "notice", "<h2>Benchmark</h2><p>For one minute the game flies through its five heaviest places and measures how fast this computer draws them. Then it picks the best quality for you.</p><p>Leave the page open and do not touch anything. Esc stops it.</p>", []), a = el("div", "acts"), out = el("pre"), table = el("div", "results");
      out.hidden = true;
      let text = "";
      const copy = btn("Copy results", async () => {
        try {
          await navigator.clipboard.writeText(text);
          copy.textContent = "Copied";
        } catch {
          out.hidden = false;
          const r = document.createRange();
          r.selectNodeContents(out);
          const g = getSelection();
          g.removeAllRanges();
          g.addRange(r);
          copy.textContent = "Selected. Copy it with the keyboard";
        }
      });
      copy.hidden = true;
      const start2 = btn("Start", () => {
        const G = ctx.sys.governor;
        if (!G?.benchmark) {
          table.textContent = "This build cannot measure itself.";
          return;
        }
        s.classList.add("away");
        const tag = el("p", "running", "Measuring. One minute. Esc stops it.");
        ui.root.append(tag);
        ui.stopBench = G.benchmark({ seconds: ui.benchSeconds, onDone(r) {
          ui.stopBench = null;
          tag.remove();
          s.classList.remove("away");
          if (r.stopped) {
            table.textContent = "Stopped. Nothing was changed.";
            return;
          }
          text = out.textContent = r.text;
          const f = (n) => Math.round(n);
          table.innerHTML = `<p>${esc(r.gpu || "Unknown graphics card")}</p><table><thead><tr><th scope="col">Place</th><th scope="col">Average</th><th scope="col">Lowest 1%</th><th scope="col">Worst frame</th></tr></thead><tbody>${r.scenes.map((q) => `<tr><th scope="row">${esc(q.name)}</th><td>${f(q.avg)}</td><td>${f(q.low1)}</td><td>${f(q.worst)} ms</td></tr>`).join("")}<tr class="sum"><th scope="row">All together</th><td>${f(r.avg)}</td><td>${f(r.low1)}</td><td>${f(r.worst)} ms</td></tr></tbody></table><p>Best quality for this computer: <b class="hand">${esc(cap(r.quality))}</b></p>`;
          for (const q of p.querySelectorAll(":scope>p")) q.hidden = true;
          copy.hidden = false;
          start2.textContent = "Measure again";
          start2.classList.remove("main");
          settings.change("benched", true);
          copy.focus();
        } });
      }, "main");
      p.append(table, out);
      a.append(start2, copy, btn("Back", () => open("title"), "back"));
      s.firstChild.append(a);
      s.dataset.back = ".back";
    },
    dead(s, { text, at }) {
      const e = S.run.endless, X = E(), o = ui.lastWatch;
      s.classList.add("plain", "black");
      const c = el("div", "col");
      if (e) {
        const q = o || X.score(), won = e.won;
        c.innerHTML = `<h2>${won ? "You kept the light." : "You slept."}</h2><p class="score hand">${won ? count(q.names, "name") : score(q)}</p>${e.daily ? '<p class="tag">That was today’s tide. There is another tomorrow.</p>' : `<p class="tag">${q.record ? "Nobody has sat up longer." : q.best ? `Your longest is ${score(q.best)}.` : ""}</p>`}`;
        list(c, [[e.daily ? "Keep it again" : "Start a new watch", go(() => e.daily ? X.startDaily() : X.start())], ["Leave for the title", title]]);
      } else {
        c.innerHTML = `<h2>${esc(text || "The light went out.")}</h2>`;
        list(c, [[`Go back to ${at?.h ? clock(at.h) : "the start of Night " + (ROMAN[at?.night] || "One")}`, go(() => night()?.continueRun())], ["Leave for the title", title]]);
      }
      s.append(c);
    },
    ending(s, { title: title2, text = "" }) {
      s.classList.add("plain", "black", "slow");
      const M = ctx.sys.money, P = S.perm, w = M?.swaps?.find((q) => q.id === P.swaps.at(-1)), first = P.runs === 1, c = el("div", "col", `<h2>${esc(title2)}</h2>${text}`), n = [];
      if (P.swaps.length === P.runs && w) n.push(`Service Years: ${P.service}. Next time you may ${w.text.replace(/^Start/, "start").replace(/\.$/, "")}.`);
      if (first) n.push("The Long Watch is open.");
      n.push(`${count(new Set(P.book).size, "name")} in your Book.`);
      c.append(el("p", "small", n.map(esc).join("<br>")));
      list(c, [["Leave for the title", title2]]);
      s.append(c);
    }
  };
}
function cards(hand) {
  const d = el("div", "hand-of");
  hand.forEach((c, i) => {
    const e = el("div", "tcard " + c.kind, `${sign(c.id)}<b>${esc(c.name)}</b><span>${esc(c.text)}</span>`);
    e.style.setProperty("--i", i);
    d.append(e);
  });
  return d;
}

// js/ui/ui-book.js
var LOOSE = { "page.silas1": "Silas, third night", "page.silas2": "Silas, eleven minutes", "page.dunmore": "R. Dunmore, 1971", "page.voll": "A. Voll, 1988", "page.board": "The Lights Board", "page.elias": "The logbook", "page.nell": "A letter from Nell", "page.joss": "From his boot" };
var GUN = { flare: ["flare", "flare"], harpoon: ["bolt", "bolt"], shotgun: ["shell", "shell"] };
var ARM = { club: "Wooden club", bat: "Baseball bat", gloves: "Boxing gloves", axe: "Axe", flare: "Flare gun", harpoon: "Harpoon gun", shotgun: "Shotgun" };
var prose = (t) => esc(t).split(/\n\s*\n/).map((p) => `<p>${p.replace(/\*(.+?)\*/g, "<em>$1</em>").replace(/\n/g, "<br>")}</p>`).join("");
function createBook(ctx, ui) {
  const { state: S } = ctx, E = () => ctx.sys.endless, snd = (n, g = 0.5) => ctx.sys.audio?.play?.(n, { bus: "ui", gain: g });
  return {
    book(s, { from, tab } = {}) {
      const P = S.perm, r = S.run, M = ctx.sys.money, people = ctx.sys.bodies?.people || [], title = from === "title", got = new Set(title ? P.book : [...P.book, ...r.named]), pages = () => [.../* @__PURE__ */ new Set([...P.pages, ...title ? [] : r.pages])];
      const tabs = [["names", "The Forty-One"], ...title ? [] : [...r.endless ? [["cards", "Tonight"]] : [], ["log", "Log"], ["on", "On you"], ["ships", "Ships"]], ["tapes", "Tapes"], ["pages", "Pages"], ["done", "Achievements"]];
      if (!tabs.some((t) => t[0] === tab)) tab = title ? "names" : ui.lastTab && tabs.some((t) => t[0] === ui.lastTab) ? ui.lastTab : "log";
      s.classList.add("shade");
      const w = el("div", "bookwrap"), B = el("div", "openbook"), L = el("div", "leaf left"), R = el("div", "leaf right"), nav = el("div", "tabs");
      nav.setAttribute("role", "tablist");
      B.append(L, R);
      for (const k of ["l", "r"]) {
        const g = el("i", `grip ${k}${S.player.coat ? " coat" : ""}`);
        g.setAttribute("aria-hidden", "true");
        B.append(g);
      }
      w.append(nav, B);
      let who = r.named?.at(-1) ?? P.book.at(-1) ?? 0, loose = null;
      for (const [id, n] of tabs) {
        const b = el("button", "", n);
        b.type = "button";
        b.dataset.tab = id;
        b.setAttribute("role", "tab");
        b.onclick = () => {
          if (id !== tab) {
            tab = id;
            snd("page");
            draw();
          }
        };
        nav.append(b);
      }
      const h = (box, t) => box.append(el("h2", "", t)), say = (box, t, c) => box.append(el("p", c, t));
      const draws = {
        names() {
          h(L, "The Forty-One");
          say(L, `${got.size} of 41 named`, "lead");
          const u = el("ol", "names");
          for (let i = 1; i <= 41; i++) {
            const q = people.find((x) => x.n === i), li = el("li", "", `<span>${i}</span>`);
            if (got.has(i)) {
              const b = el("button", "hand", esc(q?.name));
              b.type = "button";
              b.setAttribute("aria-pressed", i === who);
              b.onclick = () => {
                who = i;
                snd("tick", 0.3);
                for (const x of u.querySelectorAll("button")) x.setAttribute("aria-pressed", x === b);
                person();
              };
              li.append(b);
            }
            u.append(li);
          }
          L.append(u);
          person();
        },
        cards() {
          const X = E();
          h(L, r.endless?.daily ? "The Daily Tide" : `Night ${X.word?.(X.n) ?? X.n}`);
          say(L, "What the night has brought.", "lead");
          L.append(cards(X.hand()));
          h(R, "The watch so far");
          const q = X.score();
          form(R, [["Nights kept", q.nights], ["Names", q.names], ["Links left on the cellar chain", X.links], ["Your longest", X.best ? count(X.best.nights, "night") : "none yet"]]);
        },
        log() {
          const N = S.run.endless ? `Night ${E()?.word?.(E().n) ?? ""}` : `Night ${ROMAN[r.night]}`, l = r.log?.length ? r.log.slice(-14) : ["They only climb in the dark."];
          h(L, N);
          const d = el("div", "hand lines");
          d.innerHTML = l.map((x) => `<p>${esc(x)}</p>`).join("");
          L.append(d);
          const A = S.lamp, n = A.bulbs.filter(Boolean).length;
          h(R, "State of the light");
          form(R, [["Hour", clock(S.clock.h)], ["Light", Math.round(A.level * 100) + "%"], ["Bulbs burning", `${n} of ${A.bulbs.length}`], ["Spare bulbs", A.spare], ["Oil in the tank", `${Math.round(A.fuel)} litres`], ["Cans in the shed", A.cans], ["Ships seen in", r.shipsGuided], ["Ships refused", r.fakesRefused], ["Laid to rest", r.laid.length], ["Money", `$${r.cash}`]]);
        },
        on() {
          h(L, "On you");
          const it = M?.carry?.() || [];
          if (!it.length) say(L, "Nothing but the keys.", "hand");
          const g = el("div", "kit");
          for (const q of it) {
            const d = el("div", "thing", `${sprite({ bulbs: "bulb", cans: "can", button: "none", wire: "barbed" }[q.id] ?? q.id)}<span><b>${esc(q.name)}</b>${q.n > 1 || q.unit ? ` <i class="hand">${q.n}${q.unit ? " " + (q.n === 1 ? q.unit.replace(/s$/, "") : q.unit) : ""}</i>` : ""}<small>${esc(q.text)}</small></span>`);
            if (q.use) d.append(btn(q.use, (e) => use(q.id, d, e.currentTarget)));
            g.append(d);
          }
          L.append(g);
          h(R, "To hold them off");
          const g2 = el("div", "kit"), own = Object.keys(r.weapons);
          own.forEach((k, i) => {
            const q = r.weapons[k], a2 = GUN[k], n = a2 ? r.ammo[a2[0]] : 0;
            const b = el("button", "thing", `${sprite(k)}<span><b>${ARM[k] ?? k}</b>${q.name ? ` <i class="hand">${esc(q.name)}</i>` : ""}<small>${[`Key ${i + 1}`, q.lvl > 1 ? `mended ${q.lvl === 2 ? "once" : "twice"}` : "", a2 ? count(n, a2[1]) : ""].filter(Boolean).join(", ")}</small></span>`);
            b.type = "button";
            b.setAttribute("aria-pressed", r.weapon === k);
            b.onclick = () => {
              r.weapon = k;
              ctx.sys.body?.draw?.(k);
              snd("cloth");
              draw();
            };
            g2.append(b);
          });
          if (!own.length) say(R, "Nothing. Your hands.", "hand");
          R.append(g2);
        },
        ships() {
          const l = ctx.sys.ships?.juneList?.() || [];
          h(L, "June’s list");
          L.append(el("p", "hand big", l.length ? l.map(esc).join("<br>") : "Nothing due tonight."));
          h(L, "Before you light a ship in");
          L.append(el("ol", "steps", "<li>Is her name on the list?</li><li>Coming at you, green is on your left and red is on your right.</li><li>Sound the horn. A real ship gives an echo.</li><li>Real captains complain. The others ask about your light.</li>"));
          h(R, "Before you lay one down");
          R.append(el("ol", "steps", "<li>Roll him over.</li><li>Eyes. Shine your light in them.</li><li>Mirror, held to the mouth.</li><li>Pulse.</li>"));
          say(R, "If nothing answers, tag him, drag him to the boathouse, log him and lock the door.");
        },
        tapes() {
          h(L, "Elias’s tapes");
          const have = /* @__PURE__ */ new Set([...P.tapes, ...title ? [] : r.tapes]), g = el("div", "kit");
          for (let i = 1; i <= 7; i++) {
            const b = el("button", "thing tape", `<span><b>Tape ${i}</b></span><em>${have.has(i) ? "Play" : "not found"}</em>`);
            b.type = "button";
            b.disabled = !have.has(i);
            b.onclick = () => {
              const t = ctx.sys.voice?.line?.("elias.tape" + i)?.text || "";
              snd("click");
              R.innerHTML = "";
              h(R, `Tape ${i}`);
              R.append(el("div", "hand", prose(t)));
              ctx.sys.voice?.stop?.();
              ctx.sys.voice?.say?.("elias.tape" + i);
            };
            g.append(b);
          }
          L.append(g);
          say(R, have.size ? "Press one to hear it again." : "He left seven, all over the tower.", "lead");
        },
        pages() {
          h(L, "Loose pages");
          const X = E(), all = [...pages().map((id) => [id, LOOSE[id] ?? "A loose page", () => ctx.sys.voice?.line?.(id)?.text ?? ""]), ...(P.weekly || []).map((n) => X?.weeklyPage?.(n) && [`w${n}`, X.weeklyPage(n).name, () => X.weeklyPage(n).text]).filter(Boolean)];
          if (!all.length) {
            say(L, "You have not found any yet.", "lead");
            return;
          }
          if (!all.some((a2) => a2[0] === loose)) loose = all.at(-1)[0];
          const g = el("div", "kit"), put = () => {
            const a2 = all.find((q) => q[0] === loose);
            R.innerHTML = "";
            h(R, esc(a2[1]));
            R.append(el("div", "hand", prose(a2[2]())));
          };
          for (const [id, n] of all) {
            const b = el("button", "thing line", `<span>${esc(n)}</span>`);
            b.type = "button";
            b.setAttribute("aria-pressed", id === loose);
            b.onclick = () => {
              loose = id;
              snd("page", 0.4);
              for (const x of g.children) x.setAttribute("aria-pressed", x === b);
              put();
            };
            g.append(b);
          }
          L.append(g);
          put();
        },
        done() {
          const A = ctx.sys.awards, l = A?.list || [];
          h(L, "Achievements");
          R.append(el("h2", "", "&nbsp;"));
          say(R, "&nbsp;", "lead");
          say(L, `${A?.count ?? 0} of ${l.length}`, "lead");
          l.forEach((a2, i) => {
            (i < 15 ? L : R).append(el("p", "deed" + (a2.got ? " got" : ""), `<b>${esc(a2.name)}</b><span>${esc(a2.how)}</span>`));
          });
        }
      };
      function form(box, rows) {
        const d = el("dl", "table");
        for (const [a2, b] of rows) d.append(el("div", "", `<dt>${a2}</dt><dd class="hand">${esc(b)}</dd>`));
        box.append(d);
      }
      function person() {
        const q = people.find((x) => x.n === who);
        R.innerHTML = "";
        if (!q || !got.has(who)) {
          say(R, "Nobody has written in this book since November 1962.", "lead");
          return;
        }
        h(R, esc(q.name));
        say(R, esc(q.role), "lead");
        say(R, esc(q.detail), "hand big");
        if (!title && r.laid.includes(who)) say(R, "In the boathouse.", "hand");
        const X = E()?.weeklyPage?.(who);
        if (X) R.append(el("div", "hand more", prose(X.text)));
      }
      function use(id, d, b) {
        const why = ["barbed", "oil", "boards", "rattle", "salt"].includes(id) ? M.canPlace(id) : id === "aid" && S.player.hp >= 100 ? "You are not hurt." : null;
        if (id === "photo") {
          const f = M.photo();
          R.innerHTML = "";
          h(R, "A photo of tonight");
          R.append(el("figure", "photo", `${f?.url ? `<img alt="" src="${f.url}">` : ""}<figcaption class="hand">${esc(f?.text || "")}</figcaption>`));
          return;
        }
        if (why) {
          b.textContent = why;
          b.disabled = true;
          return;
        }
        if (M.use(id)) ui.close();
        else b.textContent = "Not now.";
      }
      function draw() {
        ui.lastTab = title ? ui.lastTab : tab;
        L.innerHTML = R.innerHTML = "";
        B.dataset.tab = tab;
        B.scrollTop = L.scrollTop = R.scrollTop = 0;
        for (const b of nav.children) b.setAttribute("aria-selected", b.dataset.tab === tab);
        draws[tab]();
        const on = nav.querySelector("[aria-selected=true]");
        if (on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - 40;
      }
      ui.turn = (d) => {
        const i = tabs.findIndex((t) => t[0] === tab) + d;
        if (tabs[i]) {
          nav.children[i].click();
          nav.children[i].focus();
        }
      };
      draw();
      const a = el("div", "acts");
      a.append(btn(title ? "Back" : "Close the book", () => title ? ui.open("title") : ui.close(), "back"));
      w.append(a);
      s.dataset.back = ".back";
      s.append(w);
      snd("page");
    },
    page(s, { title = "", text, note = "" }) {
      const p = sheet(s, "notice letter", `${title ? `<h2>${esc(title)}</h2>` : ""}<div class="hand">${prose(text)}</div>${note ? `<p class="small">${esc(note)}</p>` : ""}`, [btn("Put it back", () => ui.close(), "back main")]);
      snd("page");
      void p;
    },
    number(s, { title, text, start = 0, max = 24, ok = "Write it down" }) {
      let n = start;
      const p = sheet(s, "notice countsheet", `<h2>${esc(title)}</h2><p>${esc(text || "")}</p>`, [btn(ok, () => ui.close(n), "main"), btn("Not yet", () => ui.close(-1), "back")]), c = el("div", "count"), o = el("output", "hand"), t = el("div", "gates"), set = (d) => {
        const was = n;
        n = Math.max(0, Math.min(max, n + d));
        o.textContent = n;
        t.innerHTML = tally(n);
        if (n !== was) snd("pen", 0.35);
      };
      const a = el("button", "", "−"), b = el("button", "", "+");
      a.setAttribute("aria-label", "One fewer");
      b.setAttribute("aria-label", "One more");
      a.onclick = () => set(-1);
      b.onclick = () => set(1);
      c.append(a, o, b);
      p.append(c, t);
      set(0);
      ui.nudge = set;
    }
  };
}

// js/ui/ui-shop.js
function createShop(ctx, ui) {
  const { state: S } = ctx, M = () => ctx.sys.money, snd = (n, g = 0.6) => ctx.sys.audio?.play?.(n, { bus: "ui", gain: g });
  return {
    shop(s) {
      s.classList.add("shade");
      let sel = null, said = "";
      const w = el("div", "crate"), cloth = el("div", "cloth"), slip = el("div", "slip paper"), foot = el("div", "acts");
      const purse = el("p", "purse");
      w.append(cloth, slip);
      slip.append(purse);
      const body = el("div", "what");
      slip.append(body);
      const tile = /* @__PURE__ */ new Map(), items = () => M()?.list?.() || [];
      const label = (i) => `${i.name}, ${i.owned ? "yours" : i.price ? `$${i.price}` : "not for sale"}`, tag = (i) => i.owned ? "yours" : i.price ? `$${i.price}` : i.id === "smallCoat" ? "" : "no";
      let sec = null, g = null;
      for (const i of items()) {
        if (i.section !== sec) {
          sec = i.section;
          cloth.append(el("h2", "", esc(sec)));
          g = el("div", "laid");
          cloth.append(g);
        }
        const b = el("button", "good", `${sprite(i.id)}<span class="nm"></span><b class="tag hand"></b>`);
        b.type = "button";
        b.onclick = () => {
          sel = i.id;
          said = "";
          snd("cloth", 0.35);
          draw(true);
        };
        b.ondblclick = () => pay();
        g.append(b);
        tile.set(i.id, b);
      }
      function pay() {
        const i = items().find((q) => q.id === sel);
        if (!i) return;
        if (M().buy(sel)) {
          snd("coin");
          said = sel === "care" && S.run.weapons[S.run.weapon]?.lvl >= 3 ? "name" : "paid";
        } else said = "no";
        draw();
      }
      function draw(tell) {
        const L = items(), r = S.run;
        purse.innerHTML = `You have <b class="hand">$${r.cash}</b>`;
        for (const i2 of L) {
          const b2 = tile.get(i2.id);
          b2.querySelector(".nm").textContent = i2.name.replace(/^Weapon care: .*/, "Weapon care");
          b2.querySelector(".tag").textContent = tag(i2);
          b2.setAttribute("aria-label", label(i2));
          b2.setAttribute("aria-pressed", i2.id === sel);
          b2.classList.toggle("far", !i2.ok && !i2.owned);
          b2.classList.toggle("own", i2.owned);
        }
        const i = L.find((q) => q.id === sel);
        body.innerHTML = "";
        if (!i) {
          body.append(el("p", "hand", "It is all damp. The price is the same."), el("p", "small", "Pick something up to look at it."));
          return;
        }
        const wpn = r.weapons[r.weapon];
        body.append(el("div", "held", sprite(i.id, "big")), el("h3", "", esc(i.name)), el("p", "hand", esc(i.text)));
        if (i.n) body.append(el("p", "small", `You have ${i.n}.`));
        if (wpn?.lvl >= 3 && !wpn.name && i.id === "care") {
          body.append(el("p", "", "He will scratch a name in it. Which?"));
          const d = el("div", "acts scratch");
          for (const n of M().names) d.append(btn(n, () => {
            M().nameWeapon(n);
            snd("pen");
            draw();
          }));
          body.append(d);
          return;
        }
        if (i.id === "care" && wpn?.name) body.append(el("p", "cut", esc(wpn.name)));
        const b = btn(i.owned ? "It is yours" : i.price ? `Pay $${i.price}` : "Ask for it", pay, "main");
        b.disabled = !!i.owned || !i.ok && i.id !== "smallCoat" && said === "no";
        body.append(b);
        if (said === "paid") body.append(el("p", "small", "He counts it twice."));
        else if (said === "no" || !i.ok && !i.owned && i.why) body.append(el("p", "small why", i.id === "smallCoat" ? said === "no" ? "“That one’s spoken for.”" : "He does not look at it." : esc(i.why === "Coin first." ? count(i.price - r.cash, "dollar") + " short." : i.why)));
        if (tell && matchMedia("(max-width:760px)").matches) tile.get(sel).scrollIntoView({ block: "nearest" });
      }
      draw();
      foot.append(btn("Step back", () => ui.close(), "back"));
      w.append(foot);
      s.dataset.back = ".back";
      s.append(w);
      snd("creak", 0.5);
    }
  };
}

// js/ui/ui-screens.js
var createScreens = (ctx, ui) => ({ ...createMenus(ctx, ui), ...createBook(ctx, ui), ...createShop(ctx, ui), clock });

// js/ui/ui.js
var NAMES = { june: "June", pell: "Pell", annie: "Girl in the coat", elias: "Elias, on tape", silas: "Below", crowe: "Crowe", passenger: "Visitor", keeper: "You", fake: "Radio", captain_a: "Ship", captain_b: "Ship", captain_c: "Ship", whisperer: "", whisperer_f: "", dead_a: "", dead_b: "", dead_c: "", survivor: "Survivor", newkeeper: "Someone", joss: "Joss" };
var CARRY = { can: "Fuel can, 25 litres", bulb: "Spare bulb", body: "", mirror: "Mirror part" };
var ARM2 = { club: "Club", bat: "Bat", gloves: "Gloves", axe: "Axe", flare: "Flare gun", harpoon: "Harpoon gun", shotgun: "Shotgun" };
var AMMO = { flare: "flare", harpoon: "bolt", shotgun: "shell" };
var PLAY = ["night", "dawn", "opening"];
var STILL = ["pause", "options", "controls"];
var STAY = ["title", "warning", "ending", "dead"];
var D2R = Math.PI / 180;
var arc = (r, a, b) => {
  const p = (d) => `${(Math.sin(d * D2R) * r).toFixed(1)} ${(-Math.cos(d * D2R) * r).toFixed(1)}`;
  return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`;
};
var TURN = (v) => -125 + 250 * v;
var GAUGE = `<svg viewBox="-60 -44 104 88" role="img" aria-label="Light level"><defs><radialGradient id="gf" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#c9cdbf"/><stop offset=".7" stop-color="#9ba294"/><stop offset="1" stop-color="#5d655c"/></radialGradient><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f9a97"/><stop offset=".45" stop-color="#3a4442"/><stop offset="1" stop-color="#171e1d"/></linearGradient><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b211b"/><stop offset=".5" stop-color="#4a3a2e"/><stop offset="1" stop-color="#1c1511"/></linearGradient></defs>
<path d="M-60-17L-20-21V21L-60 17zM20-21L44-19V19L20 21z" fill="url(#gs)"/><path d="M-60-12L-26-15M-60 12L-26 15M27-15L44-14M27 15L44 14" stroke="#8a745a" stroke-width=".9" stroke-dasharray="3 2.4" fill="none"/><circle r="31" fill="url(#gb)"/><circle r="25.5" fill="url(#gf)" stroke="#0c1211" stroke-width="1.4"/><path d="${arc(20, TURN(0), TURN(0.3))}" stroke="#7a3b22" stroke-width="4.4" fill="none"/><path d="${[0, 0.15, 0.3, 0.45, 0.6, 0.8, 1].map((v) => {
  const a = TURN(v) * D2R, r = v === 0.3 || v === 0.6 || !v || v === 1 ? 14.5 : 18;
  return `M${(Math.sin(a) * 22.5).toFixed(1)} ${(-Math.cos(a) * 22.5).toFixed(1)}L${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
}).join("")}" stroke="#141b1c" stroke-width="1.7"/><g class="needle"><path d="M-1.6 7L-.7-19H.7L1.6 7z" fill="#10171a"/></g><circle r="3.4" fill="#232c2b"/><path d="M-19-12Q-8-25 9-22" stroke="#ffffff55" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;
function create(ctx) {
  const { state, bus, settings, save } = ctx, root = document.getElementById("ui"), off = !!ctx.flags.nodraw;
  root.innerHTML = "";
  const add = (c, h) => {
    const e = el("div", c, h);
    root.append(e);
    return e;
  }, lidT = add("lid t"), lidB = add("lid b"), dot = add("dot"), prompt = add("prompt", '<span class="key"><i></i><b>E</b></span><span class="say"></span>'), subs = add("subs"), dial = add("dial", GAUGE), needle = dial.querySelector(".needle"), slots = add("slots"), hint = add("hint"), card = add("card", '<h2></h2><p></p><div class="deal"></div>'), edge = add("edge");
  subs.setAttribute("aria-live", "polite");
  const pKey = prompt.querySelector("b"), pFill = prompt.querySelector("i"), pText = prompt.querySelector(".say"), IN = () => ctx.sys.input, real = () => performance.now() / 1e3;
  let screen = null, screenName = null, resolver = null, chooser = null, cardOff = null, lastP = null, lidsNow = -1, needleNow = null, lastSlot = "", slotUntil = 0, now = [], toasts = [], lvl = -1, dialUntil = 0, hintNow = "", hintUntil = 0, savedOnce = false, savedAt = "", padWas = [], padAt = 0;
  const size = () => {
    const r = document.documentElement.style;
    r.setProperty("--ts", settings.textSize);
    r.setProperty("--tp", 1 + (settings.textSize - 1) * 0.5);
  };
  size();
  bus.on("settings", size);
  const playing = () => PLAY.includes(state.mode), lockOff = () => {
    if (document.pointerLockElement) document.exitPointerLock();
  }, lockOn = () => {
    IN()?.capture?.();
  };
  const show = (html, dur, cls) => {
    if (off || !settings.subs && cls !== "must") return;
    const p = el("p", cls, `<span>${html}</span>`);
    subs.append(p);
    while (subs.children.length > 3) subs.firstChild.remove();
    now.push({ p, t: ctx.time.now + dur });
  };
  bus.on("subtitle", (d) => {
    const who = NAMES[d.speaker] ?? d.speaker ?? "";
    show((who ? `<b>${esc(who)}</b>` : "") + esc(d.text), (d.dur || 3) + 0.5);
  });
  bus.on("sound:key", (d) => show(`<em>${esc(d.text)}</em>`, 2.6));
  function toast(html, cls, s = 6) {
    if (off) return;
    const e = el("div", "slipin " + cls, html);
    toasts.push({ e, s, t: 0 });
  }
  save.onSaved = (at, kept) => {
    const k = [at?.night, at?.h, state.run.endless?.n].join();
    if (off || k === savedAt) return;
    savedAt = k;
    if (!kept) toast("This browser will not keep a save. Close the page and the night is gone.", "warn", 9);
    else toast(savedOnce ? "Saved." : "Saved. It stays on this device, in this browser.", "saved", savedOnce ? 3 : 7);
    savedOnce = true;
  };
  const api = {
    root,
    get el() {
      return screen;
    },
    get choosing() {
      return !!chooser;
    },
    get openName() {
      return screenName;
    },
    lastWatch: null,
    lastTab: null,
    stopBench: null,
    choice(items, { timeout = 12, title } = {}) {
      if (chooser) chooser.end(-1);
      return new Promise((res) => {
        const box = el("div", "choice", title ? `<p>${esc(title)}</p>` : "");
        let cancel;
        const end = (i) => {
          if (!chooser) return;
          chooser = null;
          state.choosing = false;
          root.classList.remove("choosing");
          cancel?.();
          box.remove();
          res(i);
        };
        items.forEach((o, i) => {
          const b = el("button", "", `<span class="key">${i + 1}</span><span>${esc(o.label ?? o)}</span>`);
          b.type = "button";
          b.onclick = () => end(i);
          box.append(b);
        });
        const left = el("i", "left");
        left.style.animationDuration = timeout + "s";
        box.append(left);
        chooser = { n: items.length, end };
        state.choosing = true;
        root.classList.add("choosing");
        root.append(box);
        cancel = ctx.after(off ? 1.2 : timeout, () => end(off ? ctx.bot?.choose?.(items) ?? 0 : -1));
      });
    },
    card(title, sub = "", s = 4) {
      if (off) return;
      card.children[0].textContent = title;
      card.children[1].textContent = sub;
      card.children[2].innerHTML = "";
      card.classList.add("on");
      cardOff?.();
      cardOff = ctx.after(s, () => card.classList.remove("on"));
    },
    note(t, s = 4) {
      show(esc(t), s);
    },
    award(a) {
      toast(`<b class="hand">${esc(a.name)}</b><span>${esc(a.how)}</span>`, "award", 7);
      ctx.sys.audio?.play?.("pen", { bus: "ui", gain: 0.5 });
    },
    open(name, data = {}) {
      if (off) return Promise.resolve(ctx.bot?.screen?.(name, data));
      if (screen) finish(void 0);
      return new Promise((res) => {
        resolver = res;
        screenName = state.menu = name;
        lockOff();
        if (name === "dead" || name === "ending") toasts = toasts.filter((q) => q.t || !q.e.classList.contains("saved"));
        screen = el("div", "screen");
        screen.dataset.name = name;
        screen.setAttribute("role", "dialog");
        screen.setAttribute("aria-modal", "true");
        screen.setAttribute("aria-label", name);
        root.append(screen);
        root.classList.add("menu");
        root.classList.toggle("over", STAY.includes(name));
        screens[name](screen, data);
        (screen.querySelector(".main:not([disabled])") || screen.querySelector(".list button:not([disabled]),[role=tab][aria-selected=true]") || focusables()[0])?.focus({ preventScroll: true });
        if (STILL.includes(name) && playing()) setPause(true);
      });
    },
    close(v) {
      const n = screenName;
      finish(v);
      if (n && !screenName && n !== "title" && n !== "warning") {
        setPause(false);
        lockOn();
      }
    },
    leave() {
      finish();
      setPause(false);
    },
    pause() {
      if (!screenName && playing()) api.open("pause");
    },
    fixed() {
      const I = state.input;
      if (off) return;
      if (chooser && I.slot >= 1 && I.slot <= chooser.n) return chooser.end(I.slot - 1);
      if (I.bookPressed && !screenName && (state.mode === "night" || state.mode === "dawn")) api.open("book");
    },
    update() {
      const t = ctx.time.now;
      for (let i = now.length - 1; i >= 0; i--) if (t > now[i].t) {
        now[i].p.remove();
        now.splice(i, 1);
      }
      const play = playing() && !screenName, touch = !!IN()?.touchActive, padOn = !!IN()?.padActive, it = play ? ctx.sys.interact?.near : null, pk = it ? (typeof it.label === "function" ? it.label() : it.label) || "" : "", kk = pk && (touch ? "USE" : padOn ? "A" : "E") + pk;
      if (kk !== lastP) {
        lastP = kk;
        prompt.classList.toggle("on", !!pk);
        dot.classList.toggle("on", !!pk);
        if (pk) {
          pText.textContent = pk;
          pKey.textContent = touch ? "USE" : padOn ? "A" : "E";
        }
      }
      root.classList.toggle("touch", touch);
      dot.style.display = play && !state.player.frozen ? "" : "none";
      const pr = it?.progress ?? ctx.sys.interact?.progress ?? 0;
      if (pr !== api._pr) {
        api._pr = pr;
        pFill.style.height = (pr * 100).toFixed(0) + "%";
      }
      const lids = Math.round(Math.min(1, state.player.tired || 0) * 100);
      if (lids !== lidsNow) {
        lidsNow = lids;
        lidT.style.transform = `translateY(${lids * 0.95}%)`;
        lidB.style.transform = `translateY(${-lids * 0.95}%)`;
      }
      const L = state.lamp, lv = L.level, P = state.player;
      if (Math.abs(lv - lvl) > 0.05) {
        if (lvl >= 0) dialUntil = t + 4;
        lvl = lv;
      }
      const a = Math.round(TURN(lv));
      if (a !== needleNow) {
        needleNow = a;
        needle.style.transform = `rotate(${a}deg)`;
      }
      dial.classList.toggle("on", play && state.mode !== "opening" && (lv < 0.6 || t < dialUntil || P.pitch < -0.5));
      dial.classList.toggle("low", lv < 0.3);
      const w = !P.carry && P.held !== "flash" ? P.held : null, am = AMMO[w], s = P.carry ? CARRY[P.carry] ?? P.carry : w && ARM2[w] ? ARM2[w] + (am ? `, ${state.run.ammo[am]} ${am}${state.run.ammo[am] === 1 ? "" : "s"}` : "") : "";
      if (s !== lastSlot) {
        lastSlot = s;
        slotUntil = P.carry ? 1e12 : t + 3;
        if (s) slots.textContent = s;
      }
      slots.classList.toggle("on", play && !!s && t < slotUntil);
      const I = IN(), want = play && !touch && !padOn && I && !I.locked && !state.player.frozen ? I.dragMode ? t < hintUntil ? "Hold the left button to look. Swing with the right." : "" : document.hasFocus() || ctx.flags.manual ? "Click to look around" : "" : "";
      if (want !== hintNow) {
        hintNow = want;
        hint.textContent = want;
        hint.classList.toggle("on", !!want);
      }
      const q = toasts[0];
      if (q && screenName && !STAY.includes(screenName)) {
        if (q.t) q.t = real() - 0.7;
      } else if (q) {
        const n = real();
        if (!q.t) {
          q.t = n;
          edge.append(q.e);
        } else if (n - q.t > q.s + 0.6) {
          q.e.remove();
          toasts.shift();
        } else if (n - q.t > q.s) q.e.classList.add("out");
      }
      if (screenName || api.stopBench) pad();
    },
    reset() {
      if (screen && !STAY.includes(screenName)) finish();
      chooser?.end(-1);
      for (const n of now) n.p.remove();
      now = [];
      card.classList.remove("on");
    }
  };
  function setPause(v) {
    if (state.paused === v) return;
    state.paused = v;
    root.classList.toggle("still", v);
    bus.emit("paused", { on: v });
  }
  function finish(v) {
    const r = resolver;
    api.turn = api.nudge = null;
    screen?.remove();
    screen = null;
    screenName = null;
    state.menu = null;
    resolver = null;
    root.classList.remove("menu");
    r?.(v);
  }
  let deaf = null;
  function hush(on) {
    const ac = ctx.sys.audio?.context;
    if (!ac?.suspend) return;
    if (deaf !== ac) {
      deaf = ac;
      ac.addEventListener?.("statechange", () => {
        if (state.paused && ac.state === "running") ac.suspend().catch(() => {
        });
      });
    }
    (on ? ac.suspend() : ac.resume()).catch(() => {
    });
  }
  const screens = createScreens(ctx, api);
  api.screens = screens;
  const focusables = () => screen ? [...screen.querySelectorAll("button:not([disabled]),input")].filter((x) => x.offsetParent) : [];
  function move(dx, dy) {
    const f = focusables(), c = document.activeElement;
    if (!f.length) return;
    if (!f.includes(c)) return f[0].focus();
    const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    let best = null, bs = 1e9;
    for (const q of f) {
      if (q === c) continue;
      const b = q.getBoundingClientRect(), ex = b.left + b.width / 2 - x, ey = b.top + b.height / 2 - y, along = ex * dx + ey * dy, side2 = dx ? Math.max(0, Math.abs(ey) - b.height / 3) : Math.max(0, Math.max(b.left - r.right, r.left - b.right)) + Math.abs(ex) * 0.12;
      if (along < 5) continue;
      const k = along + side2 * 2.6;
      if (k < bs) {
        bs = k;
        best = q;
      }
    }
    if (!best && dy && screen.querySelector(".list")) best = dy > 0 ? f[0] : f.at(-1);
    best?.focus();
    best?.scrollIntoView({ block: "nearest" });
  }
  const press = () => {
    const c = document.activeElement;
    if (c?.tagName === "BUTTON" && screen?.contains(c)) c.click();
  };
  function back() {
    if (api.stopBench) return api.stopBench();
    if (!screen) return;
    const b = screen.dataset.back && screen.querySelector(screen.dataset.back);
    if (b) b.click();
    else if (!STAY.includes(screenName)) api.close();
  }
  function side(d) {
    const c = document.activeElement;
    if (c?.type === "range") {
      d > 0 ? c.stepUp() : c.stepDown();
      c.dispatchEvent(new Event("input"));
    } else if (api.nudge) api.nudge(d);
    else move(d, 0);
  }
  function pad() {
    const g = [...navigator.getGamepads?.() || []].find(Boolean);
    if (!g) return;
    const b = g.buttons, n = real(), ax = g.axes, d = [!!b[12]?.pressed || ax[1] < -0.6, !!b[13]?.pressed || ax[1] > 0.6, !!b[14]?.pressed || ax[0] < -0.6, !!b[15]?.pressed || ax[0] > 0.6, !!b[0]?.pressed, !!b[1]?.pressed, !!b[4]?.pressed, !!b[5]?.pressed], hit = (i) => d[i] && (!padWas[i] || i < 4 && n > padAt);
    const go = d.map((_, i) => hit(i));
    if (go.some(Boolean)) padAt = n + (d.slice(0, 4).some((v, i) => v && padWas[i]) ? 0.13 : 0.38);
    padWas = d;
    if (ax[3] > 0.3 || ax[3] < -0.3) screen?.querySelectorAll(".paper,.leaf,.cloth,.openbook").forEach((e) => {
      e.scrollTop += ax[3] * 14;
    });
    if (go[0]) move(0, -1);
    else if (go[1]) move(0, 1);
    else if (go[2]) side(-1);
    else if (go[3]) side(1);
    if (go[4]) press();
    else if (go[5]) back();
    else if (go[6]) api.turn?.(-1);
    else if (go[7]) api.turn?.(1);
  }
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (api.stopBench) {
      if (e.code === "Escape") api.stopBench();
      return;
    }
    if (!screenName) {
      if (chooser) {
        const n = +e.key;
        if (n >= 1 && n <= chooser.n) {
          e.stopImmediatePropagation();
          e.preventDefault();
          chooser.end(n - 1);
          return;
        }
      }
      if (e.code === "Escape" && !e.repeat) api.pause();
      else if (e.code === "Tab" && ["night", "dawn"].includes(state.mode)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) api.open("book");
      }
      return;
    }
    e.stopImmediatePropagation();
    const range = document.activeElement?.type === "range", k = e.code;
    if (k === "Escape" || k === "Tab" && screenName === "book" && !e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) back();
      return;
    }
    if (k === "ArrowDown" || k === "KeyS") {
      e.preventDefault();
      move(0, 1);
    } else if (k === "ArrowUp" || k === "KeyW") {
      e.preventDefault();
      move(0, -1);
    } else if (!range && (k === "ArrowRight" || k === "KeyD")) {
      e.preventDefault();
      side(1);
    } else if (!range && (k === "ArrowLeft" || k === "KeyA")) {
      e.preventDefault();
      side(-1);
    } else if (k === "KeyE" && !e.repeat) press();
    else if (k === "KeyQ" || k === "PageUp") api.turn?.(-1);
    else if (k === "KeyR" || k === "PageDown") api.turn?.(1);
  }, true);
  addEventListener("keyup", (e) => {
    if (screenName) e.stopImmediatePropagation();
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !ctx.flags.debug) api.pause();
  });
  bus.on("paused", ({ on }) => {
    root.classList.toggle("still", on);
    hush(on);
    if (off) return;
    if (on) {
      if (!screenName && playing()) api.open("pause");
    } else if (screenName === "pause") {
      finish();
      lockOn();
    }
  });
  bus.on("input:drag", () => {
    hintUntil = ctx.time.now + 8;
  });
  bus.on("endless:over", (d) => {
    api.lastWatch = d;
  });
  bus.on("endless:night", () => {
    api.lastWatch = null;
    if (off) return;
    const h = ctx.sys.endless?.hand?.();
    if (!h?.length) return;
    ctx.after(0.1, () => {
      card.children[2].append(cards(h));
      card.classList.add("on");
      cardOff?.();
      cardOff = ctx.after(9, () => card.classList.remove("on"));
    });
  });
  return api;
}
export {
  create as default
};
