// Title, warning, terms (how a run starts), the Long Watch, the daily tide, pause, controls, options, benchmark, the end of a night and the end of a story.
// Each screen is a function (s, data) that fills the empty element s. The printed forms belong to the Lights Board; what you choose is written in by hand.
import { ROMAN, el, esc, btn, list, sheet, sprite, sign, clock, when, count } from './ui-kit.js';
const pc = (v) => Math.round(v * 100) + '%', cap = (w) => w[0].toUpperCase() + w.slice(1);
// three men in the sea, each darker than the last: what you should see of them is how bright the screen should be
const MAN = 'M-25 62C-25 40-19 32-9 29C-6 28-5 25-6 21C-12 15-12-1 0-2C12-1 12 15 6 21C5 25 6 28 9 29C19 32 25 40 25 62Z', grey = (v) => `rgb(${v},${v + 2},${v + 2})`;
const picture = () => `<svg class="men" viewBox="0 0 360 96" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Three men standing in dark water"><defs><filter id="bright" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="gamma" exponent="1"/><feFuncG type="gamma" exponent="1"/><feFuncB type="gamma" exponent="1"/></feComponentTransfer></filter></defs><g filter="url(#bright)"><path fill="${grey(6)}" d="M0 0h360v96H0z"/><path fill="${grey(4)}" d="M0 66q30-5 60 0t60 0 60 0 60 0 60 0 60 0v30H0z"/>${[[60, 9], [180, 15], [300, 30]].map(([x, v]) => `<path transform="translate(${x} 12)" fill="${grey(v)}" d="${MAN}"/>`).join('')}<path fill="${grey(5)}" d="M0 74q30-5 60 0t60 0 60 0 60 0 60 0 60 0v22H0z"/></g></svg>`;

export function createMenus(ctx, ui) {
  const { state: S, settings, save } = ctx, night = () => ctx.sys.night, E = () => ctx.sys.endless, go = (f) => () => { ui.close(); ctx.sys.input?.capture?.(); f(); }, open = (n, d) => ui.open(n, d);
  const person = (n) => ctx.sys.bodies?.people?.find(p => p.n === n), playing = () => ['night', 'dawn', 'opening'].includes(S.mode), score = (q) => `${count(q.nights, 'night')}, ${count(q.names, 'name')}`;
  // a question that covers the screen it was asked on
  const ask = (s, text, yes, label) => { const name = ui.openName; s.innerHTML = ''; delete s.dataset.back; s.className = 'screen plain ask'; const d = el('div', 'col', `<h2>${esc(text)}</h2>`); list(d, [[label, yes], ['No. Go back', () => open(name)]]); d.querySelector('li:last-child button').classList.add('back'); s.dataset.back = '.back'; s.append(d); d.querySelector('.back').focus(); };
  const start = (s, swap) => { const r = save.peekRun('run'), f = go(() => night()?.newRun(swap)); if (r) ask(s, `Start again from Night One? ${when(r.at)} will be lost. Your Book is kept.`, f, 'Yes. Start again'); else f(); };
  const title = () => { ui.leave(); night()?.toTitle(); };

  return {
    warning(s, { then }) {
      const p = sheet(s, 'notice', `<h2>Before you come ashore</h2><p>This is a horror game. It shows drowned bodies and deep water. There are flashing lights, and a few sudden loud sounds.</p><p>You can turn the flashes off and turn the sudden sounds down in Options.</p><p>Headphones help. So does a dark room.</p>`, [btn('I understand', () => { S.perm.seenWarning = true; save.savePerm(); ui.close(); then?.(); }, 'main'), btn('Options first', () => open('options', { from: 'warning', then }))]); p.style.maxWidth = '620px';
    },
    title(s) {
      const r = save.peekRun('run'), X = E(), P = S.perm, lw = X?.saved, best = X?.best, d = X?.day, rule = d && X.ruleName?.(d.rule), book = new Set(P.book).size, w = person(X?.weekly); s.classList.add('title', 'plain');
      const c = el('div', 'col', '<header><h1>DEAD<br>TIDE</h1><p class="tag">They only climb in the dark.</p></header>'); list(c, [
        ...(r ? [['Continue', go(() => night()?.continueRun()), { sub: when(r.at) }]] : []), [r ? 'Start again' : 'Begin', () => S.perm.swaps.length ? open('terms') : start(s)],
        ['The Long Watch', () => open('watch'), X?.open ? { sub: lw ? `Night ${X.word?.(lw.n) ?? lw.n}` : best ? `best ${score(best)}` : 'nights that do not stop' } : { off: true, sub: 'after your first ending' }],
        ...(P.openingDone && d ? [['The Daily Tide', () => open('daily'), { sub: rule }]] : []), ['The Book of the Forty-One', () => open('book', { from: 'title' }), { sub: book ? `${book} named` : '' }], ['Options', () => open('options', { from: 'title' })], ['Benchmark', () => open('bench')],
      ]); s.append(c);
      const f = el('footer', '', `<p>${save.blocked ? 'This browser will not let the game keep a save. You can still play, but the night is gone when you close the page.' : 'Your saves stay on this device, in this browser. Nowhere else.'}</p>`); if (w && P.openingDone) f.append(el('p', 'week', d.ninth ? 'Tonight is the ninth of November.' : `This week the sea gives back ${esc(w.name)}${/^(her|twin|pass)/.test(w.role) ? '' : ', ' + esc(w.role)}.`)); s.append(f);
    },
    terms(s) { // what you bring ashore. One more line opens after each finished run
      const M = ctx.sys.money, own = S.perm.swaps, pic = { bat: 'bat', oil: 'can', flare: 'flare', wire: 'barbed' }; const p = sheet(s, 'notice', `<h2>What do you bring ashore?</h2><p class="printed">Service Years: <b class="hand">${S.perm.service}</b></p>`, [btn('Back', () => open('title'), 'back')]), g = el('div', 'terms'); p.append(g);
      const row = (id, text, fn) => { const b = el('button', 'term', `${sprite(id)}<span>${esc(text)}</span>`); b.onclick = fn; g.append(b); }; row('club', 'Fifty dollars and a wooden club.', () => start(s)); for (const q of M?.swaps || []) if (own.includes(q.id)) row(pic[q.id], q.text.replace(/^Start with /, '').replace(/^./, c => c.toUpperCase()), () => start(s, q.id));
      const left = (M?.swaps || []).filter(q => !own.includes(q.id)).length; if (left) p.append(el('p', 'small', 'One more line opens each time you finish.'));
    },
    watch(s) { // Endless
      const X = E(), lw = X.saved, b = X.best, p = sheet(s, 'notice', `<h2>The Long Watch</h2><p>The nights keep coming, nine minutes each. Every one brings two kinds of weather and one kind of trouble. Crowe comes on every fifth night. On every tenth, the eye opens.</p><p>It ends when you sleep.</p><p class="best">${b ? `<span>Your longest</span> <b class="hand">${score(b)}</b>` : '<span>Nobody has signed this page yet.</span>'}</p>`);
      const a = el('div', 'acts'); if (lw) a.append(btn(`Go on from Night ${X.word?.(lw.n) ?? lw.n}`, go(() => X.resume()), 'main')); a.append(btn(lw ? 'Start a new watch' : 'Begin the watch', lw ? () => ask(s, `Start from the first night? The watch you left on Night ${X.word?.(lw.n) ?? lw.n} will be lost.`, go(() => X.start()), 'Yes. Start a new watch') : go(() => X.start()), lw ? '' : 'main'), btn('Back', () => open('title'), 'back')); s.firstChild.append(a); s.dataset.back = '.back'; void p;
    },
    daily(s) {
      const X = E(), d = X.day, got = S.perm.daily?.[d.key], [y, m, q] = d.key.split('-').map(Number), date = new Date(y, m - 1, q).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
      const p = sheet(s, 'notice wide', `<h2>The Daily Tide</h2><p class="hand date">${date}</p><p>One night, worked out from the date. It is the same for everyone who plays today, and gone tomorrow.</p>`, [btn(got ? 'Keep it again' : 'Keep this night', go(() => X.startDaily()), 'main'), btn('Back', () => open('title'), 'back')]); p.append(cards(X.dayHand()));
      if (got) p.append(el('p', 'best', `<span>Today</span> <b class="hand">${got.nights ? `kept, ${count(got.names, 'name')}` : 'you slept'}</b>`));
    },
    pause(s) {
      s.classList.add('plain'); const e = S.run.endless, at = S.mode === 'night' || S.mode === 'dawn' ? `${e ? (e.daily ? 'The Daily Tide' : `The Long Watch, Night ${E()?.word?.(e.n) ?? e.n}`) : `Night ${ROMAN[S.run.night]}`}, ${clock(S.clock.h)}` : 'The crossing', b = save.peekRun?.()?.at;
      const c = el('div', 'col', `<h2>Paused</h2><p class="tag">${at}</p>`); list(c, [['Carry on', () => ui.close()], ['Options', () => open('options', { from: 'pause' })], ['Controls', () => open('controls', { from: 'pause' })], ['Leave for the title', () => ask(s, e?.daily ? 'Leave? Today’s night will not be kept.' : b && S.mode !== 'opening' ? `Leave? You will come back to ${e ? 'the start of this night' : when(b)}.` : 'Leave? You will start again from the boat.', title, 'Yes. Leave')]]); s.append(c);
    },
    controls(s, { from = 'pause' }) {
      const touch = ctx.sys.input?.touchActive, pad = ctx.sys.input?.padActive, K = touch ? [['Left thumb', 'Walk. Push far to run'], ['Right thumb', 'Look'], ['USE', 'Use. Some things need holding'], ['HIT', 'Swing'], ['LIGHT', 'Flashlight'], ['LOCK', 'Lock or free the beam'], ['LOW', 'Crouch'], ['BOOK', 'Logbook']]
        : pad ? [['Left stick', 'Walk. Press it to run'], ['Right stick', 'Look'], ['A', 'Use. Some things need holding'], ['B', 'Crouch'], ['X', 'Swing'], ['Y', 'Flashlight'], ['LB', 'Lock or free the beam'], ['D-pad', 'What you hold'], ['View', 'Logbook'], ['Menu', 'Pause']]
          : [['W A S D', 'Walk'], ['Mouse', 'Look'], ['Shift', 'Run'], ['C', 'Crouch'], ['E', 'Use. Some things need holding'], ['F', 'Flashlight'], ['Click', 'Swing'], ['Space', 'Lock or free the beam'], ['1 to 4', 'What you hold'], ['Tab', 'Logbook'], ['Esc', 'Pause']];
      const p = sheet(s, 'notice', '<h2>Controls</h2><dl class="keys">' + K.map(([a, b]) => `<dt><kbd>${a}</kbd></dt><dd>${b}</dd>`).join('') + '</dl>', [btn('Back', () => open(from), 'back main')]); if (!touch && !pad) p.append(el('p', 'small', 'Click once and the game takes the mouse. If it cannot, hold the left button to look and swing with the right.'));
    },
    options(s, { from = 'pause', then }) {
      const p = sheet(s, 'wide opts', '<h2>Options</h2>', [btn('Back', () => open(from, { then }), 'back main')]), cols = el('div', 'cols'); p.append(cols); let R = null; const group = (t) => { R = el('fieldset', 'rows', `<legend>${t}</legend>`); cols.append(R); };
      const row = (label, input, out, tag = 'label') => { const r = el(tag, 'row', `<span class="what">${label}</span>`); r.append(input); if (out) r.append(out); R.append(r); return r; };
      const range = (k, label, a, b, st, fmt, on) => { const i = el('input'), o = el('output', 'hand', fmt(settings[k])), fill = () => i.style.setProperty('--at', `${((i.value - a) / (b - a) * 100).toFixed(1)}%`); Object.assign(i, { type: 'range', min: a, max: b, step: st, value: settings[k], name: k }); fill(); i.oninput = () => { settings.change(k, +i.value); o.textContent = fmt(+i.value); fill(); on?.(+i.value); }; row(label, i, o); return i; };
      const pick = (k, label, opts, on) => { const g = el('div', 'pick'); g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-label', label); const draw = () => { for (const b of g.children) b.setAttribute('aria-checked', String(b.dataset.v) === String(settings[k])); }; for (const [v, t] of opts) { const b = el('button', '', t); b.type = 'button'; b.dataset.v = v; b.dataset.k = k; b.setAttribute('role', 'radio'); b.onclick = () => { settings.change(k, v); draw(); on?.(v); }; g.append(b); } draw(); row(label, g, null, 'div'); };
      group('Picture'); pick('quality', 'Quality', ['auto', 'low', 'medium', 'high'].map(v => [v, cap(v)]), v => ctx.setQuality(v)); const show = (v) => { for (const f of s.querySelectorAll('#bright [exponent]')) f.setAttribute('exponent', 1 / v); };
      range('bright', 'Brightness', .6, 1.8, .05, pc, show); R.append(el('figure', '', picture() + '<figcaption>You should see the man on the right, only just see the one in the middle, and not the one on the left.</figcaption>')); show(settings.bright);
      range('fov', 'View width', 60, 95, 1, v => v + '°'); range('grain', 'Film grain', 0, 1, .1, pc); range('sway', 'Head sway', 0, 1, .1, pc); pick('flashes', 'Lightning and flashes', [[true, 'On'], [false, 'Off']]);
      group('Sound and words'); range('master', 'Volume', 0, 1, .05, pc); range('voice', 'Voices', 0, 1, .05, pc); range('scareVol', 'Sudden sounds', 0, 1, .05, pc); pick('subs', 'Subtitles and sounds', [[true, 'On'], [false, 'Off']]); range('textSize', 'Text size', .8, 1.8, .1, pc);
      group('Hands'); range('sens', 'Look speed', .3, 2.5, .05, pc); pick('invert', 'Up and down', [[false, 'As it is'], [true, 'Flipped']]); pick('hold', 'Run, crouch and use', [[true, 'Hold'], [false, 'Tap']]);
    },
    bench(s) {
      const p = sheet(s, 'notice', '<h2>Benchmark</h2><p>For one minute the game flies through its five heaviest places and measures how fast this computer draws them. Then it picks the best quality for you.</p><p>Leave the page open and do not touch anything. Esc stops it.</p>', []), a = el('div', 'acts'), out = el('pre'), table = el('div', 'results'); out.hidden = true; let text = '';
      const copy = btn('Copy results', async () => { try { await navigator.clipboard.writeText(text); copy.textContent = 'Copied'; } catch { out.hidden = false; const r = document.createRange(); r.selectNodeContents(out); const g = getSelection(); g.removeAllRanges(); g.addRange(r); copy.textContent = 'Selected. Copy it with the keyboard'; } }); copy.hidden = true;
      const start = btn('Start', () => { const G = ctx.sys.governor; if (!G?.benchmark) { table.textContent = 'This build cannot measure itself.'; return; } s.classList.add('away'); const tag = el('p', 'running', 'Measuring. One minute. Esc stops it.'); ui.root.append(tag);
        ui.stopBench = G.benchmark({ seconds: ui.benchSeconds, onDone(r) { ui.stopBench = null; tag.remove(); s.classList.remove('away'); if (r.stopped) { table.textContent = 'Stopped. Nothing was changed.'; return; } text = out.textContent = r.text; const f = (n) => Math.round(n); table.innerHTML = `<p>${esc(r.gpu || 'Unknown graphics card')}</p><table><thead><tr><th scope="col">Place</th><th scope="col">Average</th><th scope="col">Lowest 1%</th><th scope="col">Worst frame</th></tr></thead><tbody>${r.scenes.map(q => `<tr><th scope="row">${esc(q.name)}</th><td>${f(q.avg)}</td><td>${f(q.low1)}</td><td>${f(q.worst)} ms</td></tr>`).join('')}<tr class="sum"><th scope="row">All together</th><td>${f(r.avg)}</td><td>${f(r.low1)}</td><td>${f(r.worst)} ms</td></tr></tbody></table><p>Best quality for this computer: <b class="hand">${esc(cap(r.quality))}</b></p>`; for (const q of p.querySelectorAll(':scope>p')) q.hidden = true; copy.hidden = false; start.textContent = 'Measure again'; start.classList.remove('main'); settings.change('benched', true); copy.focus(); } }); }, 'main');
      p.append(table, out); a.append(start, copy, btn('Back', () => open('title'), 'back')); s.firstChild.append(a); s.dataset.back = '.back';
    },
    dead(s, { text, at }) {
      const e = S.run.endless, X = E(), o = ui.lastWatch; s.classList.add('plain', 'black'); const c = el('div', 'col');
      if (e) { const q = o || X.score(), won = e.won; c.innerHTML = `<h2>${won ? 'You kept the light.' : 'You slept.'}</h2><p class="score hand">${won ? count(q.names, 'name') : score(q)}</p>${e.daily ? '<p class="tag">That was today’s tide. There is another tomorrow.</p>' : `<p class="tag">${q.record ? 'Nobody has sat up longer.' : q.best ? `Your longest is ${score(q.best)}.` : ''}</p>`}`; list(c, [[e.daily ? 'Keep it again' : 'Start a new watch', go(() => e.daily ? X.startDaily() : X.start())], ['Leave for the title', title]]); }
      else { c.innerHTML = `<h2>${esc(text || 'The light went out.')}</h2>`; list(c, [[`Go back to ${at?.h ? clock(at.h) : 'the start of Night ' + (ROMAN[at?.night] || 'One')}`, go(() => night()?.continueRun())], ['Leave for the title', title]]); } s.append(c);
    },
    ending(s, { title, text = '' }) {
      s.classList.add('plain', 'black', 'slow'); const M = ctx.sys.money, P = S.perm, w = M?.swaps?.find(q => q.id === P.swaps.at(-1)), first = P.runs === 1, c = el('div', 'col', `<h2>${esc(title)}</h2>${text}`), n = []; if (P.swaps.length === P.runs && w) n.push(`Service Years: ${P.service}. Next time you may ${w.text.replace(/^Start/, 'start').replace(/\.$/, '')}.`); if (first) n.push('The Long Watch is open.'); n.push(`${count(new Set(P.book).size, 'name')} in your Book.`); c.append(el('p', 'small', n.map(esc).join('<br>'))); list(c, [['Leave for the title', title]]); s.append(c);
    },
  };
}
// the cards of a night, face up
export function cards(hand) { const d = el('div', 'hand-of'); hand.forEach((c, i) => { const e = el('div', 'tcard ' + c.kind, `${sign(c.id)}<b>${esc(c.name)}</b><span>${esc(c.text)}</span>`); e.style.setProperty('--i', i); d.append(e); }); return d; }
