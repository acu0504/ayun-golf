/* A smart TV: the arrow keys on its remote move from button to button, OK presses, Back goes one step back. While you aim, the arrows aim and change club as on a keyboard. */
(() => {
  if (!Real.tv) return; const $ = s => document.querySelector(s), dlg = $('#dlg'), shown = e => e && !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  document.documentElement.classList.add('tv');
  const open = () => [...document.querySelectorAll('dialog[open]')].pop(), home = () => !$('#home').hidden;
  const area = () => open() || (home() ? $('#home') : shown($('#card')) && $('#card').querySelector('button') ? $('#card') : null);
  const all = r => [...r.querySelectorAll('button,summary,a[href],input,select')].filter(shown);
  const go = e => { e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); };
  const first = r => { const l = all(r); return l.find(e => e.id === 'bPlay') || l.find(e => e.classList.contains('hot')) || l[0]; };
  function step(r, x, y) {
    const now = document.activeElement, l = all(r); if (!r.contains(now) || now === r) return first(r); const a = now.getBoundingClientRect(); let best = null, low = 1e9;
    for (const e of l) {
      if (e === now) continue; const b = e.getBoundingClientRect(), ahead = x ? x > 0 ? b.left - a.right : a.left - b.right : y > 0 ? b.top - a.bottom : a.top - b.bottom; if (ahead < -6) continue;
      const off = x ? Math.max(0, b.top - a.bottom, a.top - b.bottom) : Math.max(0, b.left - a.right, a.left - b.right), mid = x ? Math.abs(b.top + b.bottom - a.top - a.bottom) / 2 : Math.abs(b.left + b.right - a.left - a.right) / 2, s = Math.max(0, ahead) + off * 3 + mid * .3; if (s < low) { low = s; best = e; }
    }
    return best;
  }
  addEventListener('keydown', e => {
    const k = { 37: [-1, 0], 38: [0, -1], 39: [1, 0], 40: [0, 1] }[e.keyCode], t = document.activeElement, typing = t && t.tagName === 'INPUT' && !/checkbox|radio|button/.test(t.type), r = area();
    if (k) { if (!r || typing && k[0]) return; e.preventDefault(); e.stopImmediatePropagation(); const n = step(r, ...k); if (n) go(n); return; }
    if (e.keyCode !== 13) return; if (r) { if (!r.contains(t) || t === r) { const f = first(r); if (f) { e.preventDefault(); go(f); } } return; }
    if (t && t !== document.body && $('#hud').contains(t) && shown(t)) t.blur(); e.preventDefault(); const b = shown($('#bSkip')) ? $('#bSkip') : $('#bInput'); if (shown(b)) b.click();      // OK skips a flying ball, or opens the ways to swing
  }, true);
  /* the Back button on a remote leaves the page. Take one step back in the game first */
  const guard = () => { try { history.pushState({ tv: 1 }, ''); } catch (e) { } }; guard();
  addEventListener('popstate', () => { const d = open(); if (d) { const x = d.querySelector('[data-a=x],[data-a=n],[data-a=close],[data-a=back]'); if (x) x.click(); else if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); guard(); } else if (!home()) { $('#bQuit').click(); guard(); } else history.back(); });
})();
