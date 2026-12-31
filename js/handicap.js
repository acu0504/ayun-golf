/* Handicap: one number that drops as the player gets better, worked out from finished rounds. Kept on this device only.
   main.js reports a finished round; this file keeps it, works out the number, and draws its screen and its line on the score card.
   The idea follows real golf: the best 8 of the last 20 rounds count, and two 9-hole rounds make one of 18. Real golf rates each course; here each level is rated instead */
window.Handicap = (() => {
  const KEY = 'ayun.handicap', KEEP = 80, LAST = 20, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  /* what a score is worth on Intermediate: over par * [0] + [1], for 18 holes. Measured with 270 played-out test rounds by made-up players, so good guesses, not facts */
  const RATE = { easy: [2.7, 21], real: [1, 0], tour: [.6, -9], acu: [.5, -12], cup: [.48, -13] }, NAME = { easy: 'Beginner', real: 'Intermediate', tour: 'Expert', acu: 'Pro Golfer', cup: 'Tournament' };
  const USE = [0, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 7, 8];      // how many of the best count, by how many rounds there are
  const whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, clean = r => r && typeof r === 'object' && whole(r.t, 1, 9e15) && RATE[r.l] && (r.h === 9 || r.h === 18) && whole(r.n, r.h, 400) && whole(r.p, 27, 90) ? { t: r.t, c: String(r.c || '').slice(0, 40), l: r.l, h: r.h, n: r.n, p: r.p, ...(r.two ? { two: 1 } : {}) } : null;
  /* c course, l level, h holes, n strokes, p par, two: the 9 holes that completed a pair */
  const load = () => { let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { } const r = d && Array.isArray(d.r) ? d.r.map(clean).filter(Boolean) : []; return { r, low: d && Number.isFinite(d.low) ? d.low : null }; };
  const worth = r => (r.n - r.p) * RATE[r.l][0] + RATE[r.l][1] * r.h / 18;
  /* rounds of 18, oldest first. alone: 9 holes still waiting for another 9 */
  function pairs(l) { const out = []; let alone = null; for (const r of l) { if (r.h === 18) out.push({ v: worth(r), of: [r] }); else if (!r.two) alone = r; else if (alone) { out.push({ v: worth(alone) + worth(r), of: [alone, r] }); alone = null; } } return { out, alone }; }
  function work(l) { const { out, alone } = pairs(l), last = out.slice(-LAST), best = last.slice().sort((a, b) => a.v - b.v).slice(0, USE[last.length]), raw = best.reduce((a, x) => a + x.v, 0) / best.length; return { v: best.length ? Math.round(Math.max(-10, Math.min(54, raw)) * 10) / 10 : null, best, last, alone }; }
  /* golf writes a player who beats par with a plus */
  const show = v => v == null ? 'None' : v < 0 ? `+${(-v).toFixed(1)}` : v.toFixed(1), over = n => n > 0 ? `${n} over par` : n < 0 ? `${-n} under par` : 'level par';
  let news = null;

  /* a round is finished. scores: every hole of it */
  function round(q) {
    try {
      const sum = k => q.scores.reduce((a, s) => a + s[k], 0), d = load(), was = work(d.r), r = clean({ t: Date.now(), c: q.course, l: q.level, h: q.scores.length, n: sum('n'), p: sum('par') }); if (!r) return;
      if (r.h === 9 && was.alone) r.two = 1; d.r = [...d.r, r].slice(-KEEP); const now = work(d.r); if (now.v != null && (d.low == null || now.v < d.low)) d.low = now.v;
      localStorage.setItem(KEY, JSON.stringify(d)); news = { was: was.v, now: now.v, half: !!now.alone && r.h === 9 };
    } catch (e) { console.warn('handicap', e); }
  }
  /* for the last score card, once. who: player 1's name when several share the screen. Empty when no round was just added */
  function strip(who) {
    const q = news; news = null; if (!q) return ''; const d = q.was == null || q.now == null ? 0 : Math.round((q.now - q.was) * 10) / 10;
    const t = q.half ? q.now == null ? 'Halfway there. Play 9 more holes to get it.' : 'These 9 holes are saved. They count once you play 9 more.' : q.was == null ? 'The first one. Better rounds bring it down.' : d < 0 ? `Down ${(-d).toFixed(1)}. That is real progress.` : d > 0 ? `Up ${d.toFixed(1)}. It follows your best rounds of the last 20.` : 'No change. A better round brings it down.';
    return `<div class="hcs${d < 0 ? ' down' : ''}" role="status"><b>${q.now == null ? '9/18' : show(q.now)}</b><span><strong>${who ? `${esc(who)}’s` : 'Your'} handicap</strong>${t}</span></div>`;
  }

  /* ---------- the screen ---------- */
  const day = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(Date.now() - t > 3e10 ? { year: 'numeric' } : {}) });
  /* the number after each round that changed the count: a falling line is a better player */
  const past = l => { const out = []; l.forEach((r, i) => { if (r.h === 18 || r.two) { const v = work(l.slice(0, i + 1)).v; if (v != null) out.push([r.t, v]); } }); return out.slice(-LAST); };
  const W = 320, H = 120, L = 6, R = 46, T = 20, B = 12;
  const spots = p => { const vs = p.map(x => x[1]), a = Math.min(...vs), b = Math.max(...vs), pad = Math.max(0, 2 - (b - a)) / 2; return p.map((x, i) => [L + (W - L - R) * i / (p.length - 1), T + (H - T - B) * (b + pad - x[1]) / (b - a + 2 * pad)]); };
  function chart(p) {
    if (p.length < 2) return ''; const s = spots(p), e = s[s.length - 1], f = n => n.toFixed(1);
    return `<h3>Your progress</h3><p class="hcr" id="hcr">The line goes down as you get better.</p><svg class="hcg" viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="Handicap over your last ${p.length} rounds, from ${show(p[0][1])} to ${show(p[p.length - 1][1])}"><path class="ax" d="M0 ${H - 1}H${W}"/><path class="cr" d="" /><path class="ln" d="M${s.map(q => q.map(f).join(' ')).join('L')}"/><circle class="pt" cx="${f(e[0])}" cy="${f(e[1])}" r="5"/><text x="${f(e[0] + 10)}" y="${f(e[1] + 5)}">${show(p[p.length - 1][1])}</text></svg>`;
  }
  function follow(dlg, p) {
    const g = dlg.querySelector('.hcg'); if (!g) return; const s = spots(p), out = dlg.querySelector('#hcr'), cr = g.querySelector('.cr'), pt = g.querySelector('.pt'); let at = p.length - 1;
    const go = i => { at = Math.max(0, Math.min(p.length - 1, i)); cr.setAttribute('d', `M${s[at][0]} ${T - 8}V${H - 1}`); pt.setAttribute('cx', s[at][0]); pt.setAttribute('cy', s[at][1]); out.innerHTML = `<b>${show(p[at][1])}</b> after ${day(p[at][0])}`; };
    g.onpointermove = g.onpointerdown = e => { const b = g.getBoundingClientRect(), x = (e.clientX - b.left) * W / b.width; go(s.reduce((k, q, i) => Math.abs(q[0] - x) < Math.abs(s[k][0] - x) ? i : k, 0)); };
    g.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || at + d < 0 || at + d >= p.length) return; e.preventDefault(); e.stopPropagation(); go(at + d); };
  }
  /* sheet, dlg: the game's own dialog. title: a course's name from its id */
  function open({ sheet, dlg, pic, title }) {
    const d = load(), w = work(d.r), p = past(d.r), n = w.last.length, cell = (t, v) => `<span>${t}<b>${v}</b></span>`, on = new Set(w.best.flatMap(x => x.of)), seen = d.r.slice(-40).reverse();
    const head = w.v == null ? w.alone ? 'Halfway there: finish 9 more holes to get your handicap.' : 'Finish 18 holes to get your handicap. Two rounds of 9 count too.' : w.v < 0 ? 'The plus means you play better than par.' : `On a good day you finish 18 holes ${Math.round(w.v) ? `about ${Math.round(w.v)} over` : 'close to'} par.`;
    const row = r => `<li${on.has(r) ? ' class="on"' : ''}><span><b>${esc(title(r.c) || 'Course')}</b><small>${day(r.t)}, ${r.h} holes, ${NAME[r.l]}</small></span><span><b>${over(r.n - r.p)}</b><small>${on.has(r) ? 'Counts now' : r === w.alone ? 'Waits for 9 more' : ''}</small></span></li>`;
    sheet(`<div class="lbh bdh hch"><img src="${esc(pic)}" alt=""><h2 tabindex="-1" autofocus>Handicap</h2><strong>${w.v == null ? w.alone ? '9/18' : '0/18' : show(w.v)}</strong><p>${head}</p></div>
      <div class="hcl">${w.v == null ? '' : `<div class="bdr">${cell('Lowest ever', show(d.low == null ? w.v : Math.min(d.low, w.v)))}${cell('Rounds of 18', n < LAST ? n : `Last ${LAST}`)}</div>`}${chart(p)}<h3>How it works</h3><ul class="hcw"><li>One number for how well you play. The lower, the better.</li><li>${n > 5 ? `It is the average of your best ${USE[n]} rounds out of the last ${n}.` : 'At first your best round sets it. After 20 rounds it is the average of your best 8.'} One bad day does not hurt.</li><li>Harder levels are worth more: the same score on Expert gives a lower number than on Beginner.</li><li>Rounds you leave early do not count.</li></ul>${seen.length ? `<h3>Your rounds</h3><ol class="hcn">${seen.map(row).join('')}</ol>` : ''}<p>Your handicap stays on this device. When friends share one screen, it follows player 1.</p></div><div class="lbf"><button class="btn hot" data-a="x">Close</button></div>`, { x() { dlg.close(); } }); dlg.scrollTop = 0; follow(dlg, p);
  }
  /* the cell on the first screen */
  const cell = () => { const w = work(load().r), v = show(w.v); return `<button data-hc aria-label="Handicap: ${w.v == null ? 'none yet' : v}. Open">Handicap<b>${v}</b></button>`; };
  /* the best round of h holes kept for a course, for a player who finished without adding it to the leaderboard */
  const best = (c, h) => load().r.filter(r => r.h === h && r.c === c).sort((a, b) => a.n - b.n)[0] || null;
  return { round, strip, open, cell, best, get text() { const v = work(load().r).v; return v == null ? '' : show(v); }, get now() { return work(load().r).v; } };
})();
