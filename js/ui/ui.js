// What is on the screen: a dot, a prompt, subtitles, tired eyes, and the paper things you hold. Screens live in ui-screens.js.
// choice(list,{timeout}) -> Promise<index or -1>; number({label,start,max}) -> Promise<n>; card(title,sub,seconds); open(name,data) -> Promise(result); close(result); note(text)
import { createScreens } from './ui-screens.js';
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const NAMES = { june: 'June', pell: 'Pell', annie: 'Girl in the coat', elias: 'Elias, on tape', silas: 'Below', crowe: 'Crowe', passenger: 'Visitor', keeper: 'You', fake: 'Radio', captain_a: 'Ship', captain_b: 'Ship', captain_c: 'Ship', whisperer: '', whisperer_f: '', dead_a: '', dead_b: '', dead_c: '', survivor: 'Survivor', newkeeper: 'Someone', joss: 'Joss' };
export default function create(ctx) {
  const { state, bus, settings } = ctx, root = document.getElementById('ui'), off = !!ctx.flags.nodraw; root.innerHTML = '';
  const dot = el('div', 'dot'), prompt = el('div', 'prompt', '<span class="key"><i></i><b>E</b></span><span></span>'), subs = el('div', 'subs'), lidT = el('div', 'lid t'), lidB = el('div', 'lid b'), card = el('div', 'card', '<h2></h2><p></p>'), slots = el('div', 'slots');
  const dial = el('div', 'dial', '<svg viewBox="-30 -30 60 60" role="img" aria-label="Lamp power"><circle r="27" fill="#0b1513d0" stroke="#cfd6cd" stroke-width="1.5"/><path d="M-16.5 11A20 20 0 0 1 -10.2 -17" fill="none" stroke="#9c5136" stroke-width="4"/><path d="M-9 -17.6A20 20 0 0 1 9 -17.6" fill="none" stroke="#7c8781" stroke-width="4"/><path d="M10.2 -17A20 20 0 0 1 16.5 11" fill="none" stroke="#fff1c9" stroke-width="4"/><line x1="0" y1="4" x2="0" y2="-19" stroke="#fff" stroke-width="2"/><circle r="3" fill="#fff"/></svg>'), needle = dial.querySelector('line');
  subs.setAttribute('aria-live', 'polite'); root.append(lidT, lidB, dot, prompt, subs, dial, slots, card);
  const pKey = prompt.children[0].querySelector('b'), pFill = prompt.querySelector('i'), pText = prompt.children[1];
  let screen = null, screenName = null, resolver = null, chooser = null, cardOff = null, lastP = '', lidsNow = -1, needleNow = 9, slotT = 0, lastSlot = '', now = [];
  const size = () => { document.documentElement.style.setProperty('--ts', settings.textSize); root.style.filter = ''; }; size(); bus.on('settings', size);
  const lockOff = () => { if (document.pointerLockElement) document.exitPointerLock(); }, lockOn = () => { ctx.sys.input?.capture?.(); };
  // ---- subtitles
  const show = (html, dur, cls) => { if (off || !settings.subs) return; const p = el('p', cls); p.innerHTML = html; subs.append(p); while (subs.children.length > 3) subs.firstChild.remove(); now.push({ p, t: ctx.time.now + dur }); };
  bus.on('subtitle', (d) => { const who = NAMES[d.speaker] ?? d.speaker ?? ''; show((who ? `<b>${who}</b>` : '') + esc(d.text), (d.dur || 3) + .5); });
  bus.on('sound:key', (d) => show(`<em>${esc(d.text)}</em>`, 2.6));
  function esc(s) { return String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  const api = {
    get choosing() { return !!chooser; }, get openName() { return screenName; },
    choice(list, { timeout = 12, title } = {}) { // list of strings or {label}
      if (chooser) chooser.end(-1);
      return new Promise(res => {
        const box = el('div', 'choice'); let cancel; const end = (i) => { if (!chooser) return; chooser = null; state.choosing = false; cancel?.(); box.remove(); res(i); };
        list.forEach((o, i) => { const b = el('button', '', `<span class="key">${i + 1}</span><span>${esc(o.label ?? o)}</span>`); b.onclick = () => end(i); box.append(b); });
        chooser = { n: list.length, end }; state.choosing = true; root.append(box); cancel = ctx.after(off ? 1.2 : timeout, () => end(off ? (ctx.bot?.choose?.(list) ?? 0) : -1));
      });
    },
    card(title, sub = '', s = 4) { if (off) return; card.children[0].textContent = title; card.children[1].textContent = sub; card.classList.add('on'); cardOff?.(); cardOff = ctx.after(s, () => card.classList.remove('on')); },
    note(t, s = 4) { show(esc(t), s); },
    open(name, data = {}) { // pauses nothing by itself except 'pause' and 'options'
      if (off) return Promise.resolve(ctx.bot?.screen?.(name, data)); if (screen) finish(undefined);
      return new Promise(res => { resolver = res; screenName = state.menu = name; lockOff(); screen = el('div', 'screen'); screen.dataset.name = name; screens[name](screen, data); root.append(screen); screen.querySelector('button:not([disabled]),select,input')?.focus({ preventScroll: true }); if (name === 'pause' || name === 'options') setPause(true); });
    },
    close(v) { const n = screenName; finish(v); if (n && !screenName && !['title', 'warning'].includes(n)) { setPause(false); lockOn(); } },
    pause() { if (!screenName && ['night', 'dawn', 'opening'].includes(state.mode)) api.open('pause'); },
    update(dt) {
      for (let i = now.length - 1; i >= 0; i--) { if (ctx.time.now > now[i].t) { now[i].p.remove(); now.splice(i, 1); } }
      const play = ['night', 'dawn', 'opening'].includes(state.mode) && !screenName, it = play ? ctx.sys.interact?.near : null, lab = it ? (typeof it.label === 'function' ? it.label() : it.label) : '', pk = lab || '';
      if (pk !== lastP) { lastP = pk; prompt.classList.toggle('on', !!pk); dot.classList.toggle('on', !!pk); if (pk) { pText.textContent = pk; pKey.textContent = ctx.sys.input?.padActive ? 'A' : 'E'; } }
      dot.style.display = play && !state.player.frozen ? '' : 'none'; const pr = it?.progress ?? ctx.sys.interact?.progress ?? 0; if (pr !== api._pr) { api._pr = pr; pFill.style.height = (pr * 100).toFixed(0) + '%'; }
      const lids = Math.round(Math.min(1, state.player.tired || 0) * 100); if (lids !== lidsNow) { lidsNow = lids; lidT.style.transform = `translateY(${lids * .95}%)`; lidB.style.transform = `translateY(${-lids * .95}%)`; }
      const lv = state.lamp.level, a = Math.round(-112 + 224 * lv); if (a !== needleNow) { needleNow = a; needle.setAttribute('transform', `rotate(${a})`); } const wantDial = play && state.mode !== 'opening' && state.lamp.on !== undefined && (state.player.room !== 'outside' || lv < .6 || state.player.pitch < -.5); dial.classList.toggle('on', wantDial);
      const r = state.run, s = state.player.carry ? { can: 'Fuel can, 25 litres', bulb: 'Spare bulb', body: '', mirror: 'Mirror part' }[state.player.carry] ?? state.player.carry : ''; if (s !== lastSlot) { lastSlot = s; slots.textContent = s; slots.classList.toggle('on', !!s); }
    },
    reset() { if (screen && screenName !== 'title') finish(); chooser?.end(-1); for (const n of now) n.p.remove(); now = []; card.classList.remove('on'); },
  };
  function setPause(v) { if (state.paused === v) return; state.paused = v; bus.emit('paused', { on: v }); }
  function finish(v) { const r = resolver; screen?.remove(); screen = null; screenName = null; state.menu = null; resolver = null; r?.(v); }
  const screens = createScreens(ctx, api, { el, esc });
  api.screens = screens;
  // menus take the keys first
  addEventListener('keydown', (e) => {
    if (chooser) { const n = +e.key; if (n >= 1 && n <= chooser.n) { e.stopImmediatePropagation(); e.preventDefault(); chooser.end(n - 1); return; } }
    if (!screenName) { if (e.code === 'Escape') { api.pause(); } else if (e.code === 'Tab' && ['night', 'dawn'].includes(state.mode)) { e.preventDefault(); e.stopImmediatePropagation(); api.open('book'); } return; }
    e.stopImmediatePropagation(); const s = screen;
    if (e.code === 'Escape' || (e.code === 'Tab' && screenName === 'book')) { e.preventDefault(); if (s.dataset.back) s.querySelector(s.dataset.back)?.click(); else if (!['title', 'warning', 'ending', 'dead'].includes(screenName)) api.close(); return; }
    const f = [...s.querySelectorAll('button:not([disabled]),select,input')].filter(x => x.offsetParent), i = f.indexOf(document.activeElement), typing = /INPUT|SELECT/.test(document.activeElement?.tagName);
    if (['ArrowDown', 'KeyS'].includes(e.code) && !(typing && e.code === 'KeyS')) { e.preventDefault(); f[(i + 1) % f.length]?.focus(); } if (['ArrowUp', 'KeyW'].includes(e.code)) { e.preventDefault(); f[(i - 1 + f.length) % f.length]?.focus(); }
    if (e.code === 'KeyE' && document.activeElement?.tagName === 'BUTTON') document.activeElement.click();
  }, true);
  addEventListener('keyup', (e) => { if (screenName) e.stopImmediatePropagation(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) api.pause(); });
  bus.on('lock:lost', () => { if (!screenName) api.pause(); });
  return api;
}
