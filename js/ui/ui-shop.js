// Pell's fish crate: a white tablecloth, everything on it damp, and a slip of paper where he has written what the thing is.
// Pick a thing up to read about it, then pay. Prices, rules and effects are all in game/money.js.
import { el, esc, btn, sprite, count } from './ui-kit.js';
export function createShop(ctx, ui) {
  const { state: S } = ctx, M = () => ctx.sys.money, snd = (n, g = .6) => ctx.sys.audio?.play?.(n, { bus: 'ui', gain: g });
  return {
    shop(s) {
      s.classList.add('shade'); let sel = null, said = ''; const w = el('div', 'crate'), cloth = el('div', 'cloth'), slip = el('div', 'slip paper'), foot = el('div', 'acts');
      const purse = el('p', 'purse'); w.append(cloth, slip); slip.append(purse); const body = el('div', 'what'); slip.append(body);
      const tile = new Map(), items = () => M()?.list?.() || [];
      const label = (i) => `${i.name}, ${i.owned ? 'yours' : i.price ? `$${i.price}` : 'not for sale'}`, tag = (i) => i.owned ? 'yours' : i.price ? `$${i.price}` : i.id === 'smallCoat' ? '' : 'no';
      let sec = null, g = null; for (const i of items()) { if (i.section !== sec) { sec = i.section; cloth.append(el('h2', '', esc(sec))); g = el('div', 'laid'); cloth.append(g); } const b = el('button', 'good', `${sprite(i.id)}<span class="nm"></span><b class="tag hand"></b>`); b.type = 'button'; b.onclick = () => { sel = i.id; said = ''; snd('cloth', .35); draw(true); }; b.ondblclick = () => pay(); g.append(b); tile.set(i.id, b); }
      function pay() { const i = items().find(q => q.id === sel); if (!i) return; if (M().buy(sel)) { snd('coin'); said = sel === 'care' && S.run.weapons[S.run.weapon]?.lvl >= 3 ? 'name' : 'paid'; } else said = 'no'; draw(); }
      function draw(tell) {
        const L = items(), r = S.run; purse.innerHTML = `You have <b class="hand">$${r.cash}</b>`; for (const i of L) { const b = tile.get(i.id); b.querySelector('.nm').textContent = i.name.replace(/^Weapon care: .*/, 'Weapon care'); b.querySelector('.tag').textContent = tag(i); b.setAttribute('aria-label', label(i)); b.setAttribute('aria-pressed', i.id === sel); b.classList.toggle('far', !i.ok && !i.owned); b.classList.toggle('own', i.owned); }
        const i = L.find(q => q.id === sel); body.innerHTML = ''; if (!i) { body.append(el('p', 'hand', 'It is all damp. The price is the same.'), el('p', 'small', 'Pick something up to look at it.')); return; }
        const wpn = r.weapons[r.weapon]; body.append(el('div', 'held', sprite(i.id, 'big')), el('h3', '', esc(i.name)), el('p', 'hand', esc(i.text))); if (i.n) body.append(el('p', 'small', `You have ${i.n}.`));
        if (wpn?.lvl >= 3 && !wpn.name && i.id === 'care') { body.append(el('p', '', 'He will scratch a name in it. Which?')); const d = el('div', 'acts scratch'); for (const n of M().names) d.append(btn(n, () => { M().nameWeapon(n); snd('pen'); draw(); })); body.append(d); return; }
        if (i.id === 'care' && wpn?.name) body.append(el('p', 'cut', esc(wpn.name)));
        const b = btn(i.owned ? 'It is yours' : i.price ? `Pay $${i.price}` : 'Ask for it', pay, 'main'); b.disabled = !!i.owned || (!i.ok && i.id !== 'smallCoat' && said === 'no'); body.append(b); if (said === 'paid') body.append(el('p', 'small', 'He counts it twice.')); else if (said === 'no' || !i.ok && !i.owned && i.why) body.append(el('p', 'small why', i.id === 'smallCoat' ? said === 'no' ? '“That one’s spoken for.”' : 'He does not look at it.' : esc(i.why === 'Coin first.' ? count(i.price - r.cash, 'dollar') + ' short.' : i.why)));
        if (tell && matchMedia('(max-width:760px)').matches) tile.get(sel).scrollIntoView({ block: 'nearest' });
      }
      draw(); foot.append(btn('Step back', () => ui.close(), 'back')); w.append(foot); s.dataset.back = '.back'; s.append(w); snd('creak', .5);
    },
  };
}
