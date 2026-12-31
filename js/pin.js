/* Nearest the Pin: five balls each on one par 3, and the closest total wins. This file has the rules and the words; js/main.js plays the shots.
   A ball counts as its distance from the hole. Nothing counts for more than CAP metres, and a ball in the water or out of bounds counts as exactly that, so one bad ball never ends the game.
   Distances are kept to 10 cm, as they are shown, so the totals on the card always add up. */
window.Pin = (() => {
  const N = 5, CAP = 50, KEY = 'ayun.pin', esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const m = d => d.toFixed(1), lost = e => e === 'water' || e === 'out';
  const count = (end, d) => end === 'cup' ? 0 : lost(end) || !(d < CAP) ? CAP : Math.round(d * 10) / 10;
  const total = l => Math.round(l.reduce((a, b) => a + b.m, 0) * 10) / 10, best = l => Math.min(CAP, ...l.map(b => b.m));
  /* fewest metres first. Level totals go to whoever has the single closest ball */
  const order = (a, b) => total(a) - total(b) || best(a) - best(b);
  const say = b => b.end === 'cup' ? 'In the hole! 0 m' : b.end === 'water' ? `In the water, counts as ${CAP} m` : b.end === 'out' ? `Out of bounds, counts as ${CAP} m` : b.m >= CAP ? `Far away, counts as ${CAP} m` : `${m(b.m)} m from the pin`;
  /* the player's own best total for each hole and level */
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
  const own = k => { const v = read()[k]; return Number.isFinite(v) ? v : null; };
  const keep = (k, t) => { const o = read(); o[k] = t; try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { } };
  const cell = b => `<td class="${lost(b.end) ? 'x' : b.m < 5 ? 'n' : ''}">${b.end === 'cup' ? 'In!' : m(b.m)}</td>`;
  /* rows: [{ name, color, balls }], best first */
  const table = rows => `<table class="paper many pin"><tr><th scope="row">Ball</th>${Array.from({ length: N }, (_, i) => `<th scope="col">${i + 1}</th>`).join('')}<th scope="col">Total</th></tr>${rows.map(r => `<tr class="you"><th scope="row">${r.color ? `<i class="chip" style="background:${r.color}"></i>` : ''}${esc(r.name)}</th>${r.balls.map(cell).join('')}<td>${m(total(r.balls))}</td></tr>`).join('')}</table>`;
  const RULE = `Everyone hits ${N} balls at the same flag. Add up how far they stop from the hole, and the smallest total wins. Water, out of bounds or a ball far away counts as ${CAP} m.`;
  return { N, CAP, RULE, m, count, total, best, order, say, own, keep, table };
})();
