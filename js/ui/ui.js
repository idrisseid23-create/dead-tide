// What is on the screen: a dot, a prompt, subtitles, tired eyes, the gauge on your wrist, and the paper things you hold. The screens themselves are in ui-screens.js.
// choice(list,{timeout,title}) -> Promise<index or -1>   card(title,sub,seconds)   note(text)   award(a)   open(name,data) -> Promise(result)   close(result)   leave() (close without taking the mouse back)
// pause()   openName   choosing   root   el (the open screen)   Keyboard, controller and touch all work every screen: arrows or the stick to move, E, A or Enter to press, Esc or B to go back.
// 'pause', 'options' and 'controls' stop the game while a night is on. The logbook, the shop and the count do not.
import { createScreens } from './ui-screens.js'; import { el, esc } from './ui-kit.js'; import { cards } from './ui-menus.js';
const NAMES = { june: 'June', pell: 'Pell', annie: 'Girl in the coat', elias: 'Elias, on tape', silas: 'Below', crowe: 'Crowe', passenger: 'Visitor', keeper: 'You', fake: 'Radio', captain_a: 'Ship', captain_b: 'Ship', captain_c: 'Ship', whisperer: '', whisperer_f: '', dead_a: '', dead_b: '', dead_c: '', survivor: 'Survivor', newkeeper: 'Someone', joss: 'Joss' };
const CARRY = { can: 'Fuel can, 25 litres', bulb: 'Spare bulb', body: '', mirror: 'Mirror part' }, ARM = { club: 'Club', bat: 'Bat', gloves: 'Gloves', axe: 'Axe', flare: 'Flare gun', harpoon: 'Harpoon gun', shotgun: 'Shotgun' }, AMMO = { flare: 'flare', harpoon: 'bolt', shotgun: 'shell' };
const PLAY = ['night', 'dawn', 'opening'], STILL = ['pause', 'options', 'controls'], STAY = ['title', 'warning', 'ending', 'dead'], D2R = Math.PI / 180;
// a small pressure gauge on a strap. Ticks at 30 and 60: under 30 the dead stop waiting
const arc = (r, a, b) => { const p = (d) => `${(Math.sin(d * D2R) * r).toFixed(1)} ${(-Math.cos(d * D2R) * r).toFixed(1)}`; return `M${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}`; }, TURN = (v) => -125 + 250 * v;
const GAUGE = `<svg viewBox="-60 -44 104 88" role="img" aria-label="Light level"><defs><radialGradient id="gf" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#c9cdbf"/><stop offset=".7" stop-color="#9ba294"/><stop offset="1" stop-color="#5d655c"/></radialGradient><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f9a97"/><stop offset=".45" stop-color="#3a4442"/><stop offset="1" stop-color="#171e1d"/></linearGradient><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b211b"/><stop offset=".5" stop-color="#4a3a2e"/><stop offset="1" stop-color="#1c1511"/></linearGradient></defs>
<path d="M-60-17L-20-21V21L-60 17zM20-21L44-19V19L20 21z" fill="url(#gs)"/><path d="M-60-12L-26-15M-60 12L-26 15M27-15L44-14M27 15L44 14" stroke="#8a745a" stroke-width=".9" stroke-dasharray="3 2.4" fill="none"/><circle r="31" fill="url(#gb)"/><circle r="25.5" fill="url(#gf)" stroke="#0c1211" stroke-width="1.4"/><path d="${arc(20, TURN(0), TURN(.3))}" stroke="#7a3b22" stroke-width="4.4" fill="none"/><path d="${[0, .15, .3, .45, .6, .8, 1].map(v => { const a = TURN(v) * D2R, r = v === .3 || v === .6 || !v || v === 1 ? 14.5 : 18; return `M${(Math.sin(a) * 22.5).toFixed(1)} ${(-Math.cos(a) * 22.5).toFixed(1)}L${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`; }).join('')}" stroke="#141b1c" stroke-width="1.7"/><g class="needle"><path d="M-1.6 7L-.7-19H.7L1.6 7z" fill="#10171a"/></g><circle r="3.4" fill="#232c2b"/><path d="M-19-12Q-8-25 9-22" stroke="#ffffff55" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>`;

export default function create(ctx) {
  const { state, bus, settings, save } = ctx, root = document.getElementById('ui'), off = !!ctx.flags.nodraw; root.innerHTML = '';
  const add = (c, h) => { const e = el('div', c, h); root.append(e); return e; }, lidT = add('lid t'), lidB = add('lid b'), dot = add('dot'), prompt = add('prompt', '<span class="key"><i></i><b>E</b></span><span class="say"></span>'), subs = add('subs'), dial = add('dial', GAUGE), needle = dial.querySelector('.needle'), slots = add('slots'), hint = add('hint'), card = add('card', '<h2></h2><p></p><div class="deal"></div>'), edge = add('edge'); subs.setAttribute('aria-live', 'polite');
  const pKey = prompt.querySelector('b'), pFill = prompt.querySelector('i'), pText = prompt.querySelector('.say'), IN = () => ctx.sys.input, real = () => performance.now() / 1000;
  let screen = null, screenName = null, resolver = null, chooser = null, cardOff = null, lastP = null, lidsNow = -1, needleNow = null, lastSlot = '', slotUntil = 0, now = [], toasts = [], lvl = -1, dialUntil = 0, hintNow = '', hintUntil = 0, savedOnce = false, savedAt = '', padWas = [], padAt = 0;
  const size = () => { const r = document.documentElement.style; r.setProperty('--ts', settings.textSize); r.setProperty('--tp', 1 + (settings.textSize - 1) * .5); }; size(); bus.on('settings', size);
  const playing = () => PLAY.includes(state.mode), lockOff = () => { if (document.pointerLockElement) document.exitPointerLock(); }, lockOn = () => { IN()?.capture?.(); };
  // ---- subtitles
  const show = (html, dur, cls) => { if (off || !settings.subs && cls !== 'must') return; const p = el('p', cls, `<span>${html}</span>`); subs.append(p); while (subs.children.length > 3) subs.firstChild.remove(); now.push({ p, t: ctx.time.now + dur }); };
  bus.on('subtitle', (d) => { const who = NAMES[d.speaker] ?? d.speaker ?? ''; show((who ? `<b>${esc(who)}</b>` : '') + esc(d.text), (d.dur || 3) + .5); });
  bus.on('sound:key', (d) => show(`<em>${esc(d.text)}</em>`, 2.6));
  // ---- a line at the edge of the screen, in real seconds: an achievement, or that the night was saved
  function toast(html, cls, s = 6) { if (off) return; const e = el('div', 'slipin ' + cls, html); toasts.push({ e, s, t: 0 }); }
  bus.on('run:new', () => { savedAt = ''; });      // a new game says again what becomes of it
  save.onSaved = (at, kept) => { const k = [at?.night, at?.h, state.run.endless?.n].join(); if (off || k === savedAt) return; savedAt = k; /* dying writes the same save again */ if (!kept) toast('This browser will not keep a save. Close the page and the night is gone.', 'warn', 9); else toast(savedOnce ? 'Saved.' : 'Saved. It stays on this device, in this browser.', 'saved', savedOnce ? 3 : 7); savedOnce = true; };
  const api = {
    root, get el() { return screen; }, get choosing() { return !!chooser; }, get openName() { return screenName; }, lastWatch: null, lastTab: null, stopBench: null,
    choice(items, { timeout = 12, title } = {}) { // list of strings or {label}
      if (chooser) chooser.end(-1);
      return new Promise(res => {
        const box = el('div', 'choice', title ? `<p>${esc(title)}</p>` : ''); let cancel; const end = (i) => { if (!chooser) return; chooser = null; state.choosing = false; root.classList.remove('choosing'); cancel?.(); box.remove(); res(i); };
        items.forEach((o, i) => { const b = el('button', '', `<span class="key">${i + 1}</span><span>${esc(o.label ?? o)}</span>`); b.type = 'button'; b.onclick = () => end(i); box.append(b); }); const left = el('i', 'left'); left.style.animationDuration = timeout + 's'; box.append(left);
        chooser = { n: items.length, end }; state.choosing = true; root.classList.add('choosing'); root.append(box); cancel = ctx.after(off ? 1.2 : timeout, () => end(off ? (ctx.bot?.choose?.(items) ?? 0) : -1));
      });
    },
    card(title, sub = '', s = 4) { if (off) return; card.children[0].textContent = title; card.children[1].textContent = sub; card.children[2].innerHTML = ''; card.classList.add('on'); cardOff?.(); cardOff = ctx.after(s, () => card.classList.remove('on')); },
    note(t, s = 4) { show(esc(t), s); },
    award(a) { toast(`<b class="hand">${esc(a.name)}</b><span>${esc(a.how)}</span>`, 'award', 7); ctx.sys.audio?.play?.('pen', { bus: 'ui', gain: .5 }); },
    open(name, data = {}) {
      if (off) return Promise.resolve(ctx.bot?.screen?.(name, data)); if (screen) finish(undefined);
      return new Promise(res => {
        resolver = res; screenName = state.menu = name; lockOff(); if (name === 'dead' || name === 'ending') toasts = toasts.filter(q => q.t || !q.e.classList.contains('saved')); screen = el('div', 'screen'); screen.dataset.name = name; screen.setAttribute('role', 'dialog'); screen.setAttribute('aria-modal', 'true'); screen.setAttribute('aria-label', name); root.append(screen); root.classList.add('menu'); root.classList.toggle('over', STAY.includes(name));
        screens[name](screen, data); (screen.querySelector('.main:not([disabled])') || screen.querySelector('.list button:not([disabled]),[role=tab][aria-selected=true]') || focusables()[0])?.focus({ preventScroll: true }); if (STILL.includes(name) && playing()) setPause(true);
      });
    },
    close(v) { const n = screenName; finish(v); if (n && !screenName && n !== 'title' && n !== 'warning') { setPause(false); lockOn(); } },
    leave() { finish(); setPause(false); },
    pause() { if (!screenName && playing()) api.open('pause'); },
    fixed() { // the same things from a controller or a finger that the keys do below
      const I = state.input; if (off) return; if (chooser && I.slot >= 1 && I.slot <= chooser.n) return chooser.end(I.slot - 1); if (I.bookPressed && !screenName && (state.mode === 'night' || state.mode === 'dawn')) api.open('book');
    },
    update() {
      const t = ctx.time.now; for (let i = now.length - 1; i >= 0; i--) if (t > now[i].t) { now[i].p.remove(); now.splice(i, 1); }
      const play = playing() && !screenName, touch = !!IN()?.touchActive, padOn = !!IN()?.padActive, it = play ? ctx.sys.interact?.near : null, pk = it ? (typeof it.label === 'function' ? it.label() : it.label) || '' : '', kk = pk && (touch ? 'USE' : padOn ? 'A' : 'E') + pk;
      if (kk !== lastP) { lastP = kk; prompt.classList.toggle('on', !!pk); dot.classList.toggle('on', !!pk); if (pk) { pText.textContent = pk; pKey.textContent = touch ? 'USE' : padOn ? 'A' : 'E'; } } root.classList.toggle('touch', touch);
      dot.style.display = play && !state.player.frozen ? '' : 'none'; const pr = it?.progress ?? ctx.sys.interact?.progress ?? 0; if (pr !== api._pr) { api._pr = pr; pFill.style.height = (pr * 100).toFixed(0) + '%'; }
      const lids = Math.round(Math.min(1, state.player.tired || 0) * 100); if (lids !== lidsNow) { lidsNow = lids; lidT.style.transform = `translateY(${lids * .95}%)`; lidB.style.transform = `translateY(${-lids * .95}%)`; }
      // the wrist: you see it when the light moves, when it is low, and when you look down at it
      const L = state.lamp, lv = L.level, P = state.player; if (Math.abs(lv - lvl) > .05) { if (lvl >= 0) dialUntil = t + 4; lvl = lv; } const a = Math.round(TURN(lv)); if (a !== needleNow) { needleNow = a; needle.style.transform = `rotate(${a}deg)`; } dial.classList.toggle('on', play && state.mode !== 'opening' && (lv < .6 || t < dialUntil || P.pitch < -.5)); dial.classList.toggle('low', lv < .3);
      const w = !P.carry && P.held !== 'flash' ? P.held : null, am = AMMO[w], s = P.carry ? CARRY[P.carry] ?? P.carry : w && ARM[w] ? ARM[w] + (am ? `, ${state.run.ammo[am]} ${am}${state.run.ammo[am] === 1 ? '' : 's'}` : '') : ''; if (s !== lastSlot) { lastSlot = s; slotUntil = P.carry ? 1e12 : t + 3; if (s) slots.textContent = s; } slots.classList.toggle('on', play && !!s && t < slotUntil);
      const I = IN(), want = play && !touch && !padOn && I && !I.locked && !state.player.frozen ? (I.dragMode ? (t < hintUntil ? 'Hold the left button to look. Swing with the right.' : '') : document.hasFocus() || ctx.flags.manual ? 'Click to look around' : '') : ''; if (want !== hintNow) { hintNow = want; hint.textContent = want; hint.classList.toggle('on', !!want); }
      const q = toasts[0]; if (q && screenName && !STAY.includes(screenName)) { if (q.t) q.t = real() - .7; } /* it waits until he has put the paper away */ else if (q) { const n = real(); if (!q.t) { q.t = n; edge.append(q.e); } else if (n - q.t > q.s + .6) { q.e.remove(); toasts.shift(); } else if (n - q.t > q.s) q.e.classList.add('out'); }
      if (screenName || api.stopBench) pad();
    },
    reset() { if (screen && !STAY.includes(screenName)) finish(); chooser?.end(-1); for (const n of now) n.p.remove(); now = []; card.classList.remove('on'); },
  };
  function setPause(v) { if (state.paused === v) return; state.paused = v; root.classList.toggle('still', v); bus.emit('paused', { on: v }); }
  function finish(v) { const r = resolver; api.turn = api.nudge = null; screen?.remove(); screen = null; screenName = null; state.menu = null; resolver = null; root.classList.remove('menu'); r?.(v); }
  // stopped means silent too. Any key or click wakes the sound (audio.js), so it is put back to sleep for as long as the game stands still
  let deaf = null; function hush(on) { const ac = ctx.sys.audio?.context; if (!ac?.suspend) return; if (deaf !== ac) { deaf = ac; const up = ac.resume.bind(ac); ac.resume = () => state.paused ? Promise.resolve() : up(); }      // the sound wakes on any key: not while the game is stopped
    (on ? ac.suspend() : ac.resume()).catch(() => {}); }
  const screens = createScreens(ctx, api); api.screens = screens;
  // ---- moving about a screen without a mouse
  const focusables = () => screen ? [...screen.querySelectorAll('button:not([disabled]),input')].filter(x => x.offsetParent) : [];
  function move(dx, dy) {
    const f = focusables(), c = document.activeElement; if (!f.length) return; if (!f.includes(c)) return f[0].focus(); const r = c.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let best = null, bs = 1e9;
    for (const q of f) { if (q === c) continue; const b = q.getBoundingClientRect(), ex = b.left + b.width / 2 - x, ey = b.top + b.height / 2 - y, along = ex * dx + ey * dy, side = dx ? Math.max(0, Math.abs(ey) - b.height / 3) : Math.max(0, Math.max(b.left - r.right, r.left - b.right)) + Math.abs(ex) * .12; if (along < 5) continue; const k = along + side * 2.6; if (k < bs) { bs = k; best = q; } }
    if (!best && dy && screen.querySelector('.list')) best = dy > 0 ? f[0] : f.at(-1); best?.focus(); best?.scrollIntoView({ block: 'nearest' });
  }
  const press = () => { const c = document.activeElement; if (c?.tagName === 'BUTTON' && screen?.contains(c)) c.click(); };
  function back() { if (api.stopBench) return api.stopBench(); if (!screen) return; const b = screen.dataset.back && screen.querySelector(screen.dataset.back); if (b) b.click(); else if (!STAY.includes(screenName)) api.close(); }
  function side(d) { const c = document.activeElement; if (c?.type === 'range') { d > 0 ? c.stepUp() : c.stepDown(); c.dispatchEvent(new Event('input')); } else if (api.nudge) api.nudge(d); else move(d, 0); }
  function pad() { // a controller in the menus. input.js reads it while you play
    const g = [...(navigator.getGamepads?.() || [])].find(Boolean); if (!g) return; const b = g.buttons, n = real(), ax = g.axes, d = [!!b[12]?.pressed || ax[1] < -.6, !!b[13]?.pressed || ax[1] > .6, !!b[14]?.pressed || ax[0] < -.6, !!b[15]?.pressed || ax[0] > .6, !!b[0]?.pressed, !!b[1]?.pressed, !!b[4]?.pressed, !!b[5]?.pressed], hit = (i) => d[i] && (!padWas[i] || i < 4 && n > padAt);
    const go = d.map((_, i) => hit(i)); if (go.some(Boolean)) padAt = n + (d.slice(0, 4).some((v, i) => v && padWas[i]) ? .13 : .38); padWas = d; if (ax[3] > .3 || ax[3] < -.3) screen?.querySelectorAll('.paper,.leaf,.cloth,.openbook').forEach(e => { e.scrollTop += ax[3] * 14; });
    if (go[0]) move(0, -1); else if (go[1]) move(0, 1); else if (go[2]) side(-1); else if (go[3]) side(1); if (go[4]) press(); else if (go[5]) back(); else if (go[6]) api.turn?.(-1); else if (go[7]) api.turn?.(1);
  }
  // menus take the keys first
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return; if (api.stopBench) { if (e.code === 'Escape') api.stopBench(); return; }
    if (!screenName) { if (chooser) { const n = +e.key; if (n >= 1 && n <= chooser.n) { e.stopImmediatePropagation(); e.preventDefault(); chooser.end(n - 1); return; } } if (e.code === 'Escape' && !e.repeat) api.pause(); else if (e.code === 'Tab' && ['night', 'dawn'].includes(state.mode)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) api.open('book'); } return; }
    e.stopImmediatePropagation(); const range = document.activeElement?.type === 'range', k = e.code;
    if (k === 'Escape' || k === 'Tab' && screenName === 'book' && !e.shiftKey) { e.preventDefault(); if (!e.repeat) back(); return; }
    if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); move(0, 1); } else if (k === 'ArrowUp' || k === 'KeyW') { e.preventDefault(); move(0, -1); } else if (!range && (k === 'ArrowRight' || k === 'KeyD')) { e.preventDefault(); side(1); } else if (!range && (k === 'ArrowLeft' || k === 'KeyA')) { e.preventDefault(); side(-1); } else if (k === 'KeyE' && !e.repeat) press(); else if (k === 'KeyQ' || k === 'PageUp') api.turn?.(-1); else if (k === 'KeyR' || k === 'PageDown') api.turn?.(1);
  }, true);
  addEventListener('keyup', (e) => { if (screenName) e.stopImmediatePropagation(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !ctx.flags.debug) api.pause(); });
  // the mouse was let go, the window lost the keyboard, or Menu was pressed on a controller: input.js stops the game, and here is the menu for it
  bus.on('paused', ({ on }) => { root.classList.toggle('still', on); hush(on); if (off) return; if (on) { if (!screenName && playing()) api.open('pause'); } else if (screenName === 'pause') { finish(); lockOn(); } });
  bus.on('input:drag', () => { hintUntil = ctx.time.now + 8; });
  bus.on('endless:over', (d) => { api.lastWatch = d; }); bus.on('endless:night', () => { api.lastWatch = null; if (off) return; const h = ctx.sys.endless?.hand?.(); if (!h?.length) return; ctx.after(.1, () => { card.children[2].append(cards(h)); card.classList.add('on'); cardOff?.(); cardOff = ctx.after(9, () => card.classList.remove('on')); }); });
  return api;
}
