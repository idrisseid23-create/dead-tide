// Small parts every screen is made of: elements, lists, paper, pictures of goods, inked signs for the cards, and tally marks.
// kit(ctx, ui) -> { el, esc, btn, list, paper, sprite, sign, tally, clock, night, when, shell, n }      Printed words are in Fell, anything a keeper wrote is in Hand.
import { COLS, ROWS, AT } from './goods.js';
export const ROMAN = ['', 'One', 'Two', 'Three', 'Four', 'Five'];
export const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const count = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const clock = (h) => { const t = (22 + h) % 24; let a = Math.floor(t), m = Math.round((t - a) * 60); if (m === 60) { m = 0; a = (a + 1) % 24; } return `${a % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${a < 12 ? 'am' : 'pm'}`; };
// where a save goes back to, in words
export const when = (at) => at ? `Night ${ROMAN[at.night] || at.night}${at.h ? `, ${clock(at.h)}` : ''}` : '';
// one of Pell's goods, cut from the sheet
export const sprite = (id, cls = '') => { const a = AT[id]; return a ? `<i class="sprite ${cls}" style="background-position:${(a[0] / (COLS - 1) * 100).toFixed(2)}% ${(a[1] / (ROWS - 1) * 100).toFixed(2)}%"></i>` : `<i class="sprite none ${cls}"></i>`; };
// the signs on the cards. Pen and ink, sixty units square
const SIGN = {
  fog: 'M8 17q7-4 14 0t14 0M28 26q7-4 14 0t10 0M6 35q7-4 14 0t14 0 14 0M14 44q7-4 14 0t12 0M30 13l2-7h4l2 7',
  storm: 'M14 6l-7 17M26 4l-9 22M39 5l-9 22M51 6l-9 22M5 40q6-10 13-4-5 0-3 5 7 5 14-2 6-10 13-4-5 0-3 5 7 5 16-3M5 52q12-5 24 0t26 0',
  ice: 'M30 5v50M8 17l44 26M52 17L8 43M30 15l-6-5M30 15l6-5M30 45l-6 5M30 45l6 5M17 22l-8 1M17 22l0-8M43 38l8-1M43 38l0 8M43 22l8 1M43 22l0-8M17 38l-8-1M17 38l0 8',
  calm: 'M4 34h52M22 34l2 5h13l2-5M30 33V16l8 13h-8M24 45h12M27 50h6M13 42h4M44 43h5',
  dark: 'M30 8a22 22 0 1 0 .1 0M16 24l20-14M11 34L43 12M12 42L50 18M17 48L52 27M25 51L50 36',
  double: 'M18 40q3-3 3-14 1-10 9-11 8 1 9 11 0 11 3 14zM30 15v-5M26 10h8M24 48v6M36 48v6M20 44h20',
  radio: 'M8 22h44v28H8zM14 22L40 6M20 36a7 7 0 1 0 .1 0M20 36l4-4M34 30h12M34 36h12M34 42h7M9 50v4M51 50v4',
  blind: 'M30 6a24 24 0 1 0 .1 0M30 6v48M6 30h48M13 13l34 34M47 13L13 47M32 10l12 5-11 12zM47 16l7 11-18 2zM35 32l18-1-7 13z',
  doors: 'M16 54V8h26v46M10 54h40M42 8l8 5v44l-8-3M20 27a2 2 0 1 0 .1 0M6 33l12-5 6 3',
  diver: 'M30 7q17 1 18 19v12q0 5 6 8v8H6v-8q6-3 6-8V26Q13 8 30 7zM30 19a9 9 0 1 0 .1 0M21 28h18M30 19v18M14 24l4 1M46 24l-4 1M30 7V3',
  shift: 'M7 42a23 23 0 1 1 46 0M30 42L43 24M30 42h.1M12 42h4M17 27l3 3M30 20v4M48 42h-4M8 50h44M40 15l6-5',
  dry: 'M6 24q6-7 12 0t12 0 12 0 12 0M6 36q6-7 12 0t12 0 12 0 12 0M10 52L50 8',
  hands: 'M12 8h36M12 8v6M48 8v6M30 8v9q0 4 0 4M30 21v12q0 10-8 10-7 0-7-7M25 43h-6M12 54h36',
  oil: 'M14 10q16-6 32 0v40q-16 6-32 0zM14 10q16 6 32 0M14 22q16 6 32 0M14 36q16 6 32 0M19 42l8 7M27 40l10 10M36 40l8 8',
  list: 'M14 5h26l7 8v42H14zM40 5v8h7M20 21h20M20 29h20M20 37h20M20 45h20',
  old: 'M10 6h40v48H10zM30 6v48M10 30h40M16 12l7 8 1 10M23 20l7-3M37 36l6 6 6-1M43 42l-3 10M17 42h.1M21 46h.1M15 48h.1M38 14h.1M44 20h.1M36 22h.1',
};
export const sign = (id) => `<svg class="sign" viewBox="0 0 60 60" aria-hidden="true"><path d="${SIGN[id] || SIGN.calm}"/></svg>`;
// five-bar gates, as on the cellar wall. The strokes lean, each its own way
export function tally(n) { let d = '', x = 6; const j = (i) => (Math.sin(i * 12.9898) * 43758.5453 % 1) * 3; for (let i = 0; i < n; i++) { const k = i % 5; if (k < 4) { d += `M${(x + j(i)).toFixed(1)} ${(5 + Math.abs(j(i + 9))).toFixed(1)}L${(x + j(i + 3)).toFixed(1)} ${(43 - Math.abs(j(i + 5))).toFixed(1)}`; x += 9; } else { d += `M${(x - 43 + j(i)).toFixed(1)} ${33 + j(i + 2)}L${(x + 1).toFixed(1)} ${(13 + j(i)).toFixed(1)}`; x += 9; } } return `<svg class="tally" viewBox="0 0 ${Math.max(60, x + 4)} 48" aria-hidden="true"><path d="${d}"/></svg>`; }
export function list(box, items) { // the plain menu: [label, fn, { sub, off }]
  const u = el('ul', 'list'); for (const [label, fn, o = {}] of items) { const b = el('button', '', `<span>${esc(label)}</span>` + (o.sub ? `<small>${esc(o.sub)}</small>` : '')); b.onclick = fn; if (o.off) b.disabled = true; const li = el('li'); li.append(b); u.append(li); } box.append(u); return u;
}
export const btn = (t, fn, cls = '') => { const b = el('button', 'btn ' + cls, esc(t)); b.type = 'button'; b.onclick = fn; return b; };
// a sheet of paper with the lamp on it, and its buttons underneath. Returns the sheet
export function sheet(s, cls, html, actions = []) { s.classList.add('shade'); const w = el('div', 'desk ' + (cls.includes('wide') ? 'wide' : '')), p = el('div', 'paper ' + cls, html), a = el('div', 'acts'); for (const b of actions) a.append(b); w.append(p); if (actions.length) w.append(a); s.append(w); const back = a.querySelector('.back'); if (back) s.dataset.back = '.back'; return p; }
