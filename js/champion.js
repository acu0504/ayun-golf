/* The champions: who won each month of the weekly tournament, worked out on every device from the same finished boards, so nothing new is stored anywhere.
   A week belongs to the month its last day (Sunday, UTC) falls in. Points for a week by place, the same score is the same place. Most points wins, then most weeks won, then the best round against par, then who played that round first.
   The champion holds the title until a later month has one. There are no accounts: a device is the champion's when it still has one of the very scores that earned the points (js/board.js keeps them 26 weeks).
   Champ.now() past() month(id) race() season(id) mineSeason() are promises, Champ.mine() (is this the champion's device?) and Champ.rank() (1, 2, 3 or 0) answer at once. Event 'champ' on window: that answer changed.
   Gold, silver and bronze: a coat and a crown for the caddie (js/catface.js, js/cats.js) and a ball trail. Each champion carries the whole podium: { n, pts, wins, best, weeks, m, podium: [first, second, third] } */
window.Champ = (() => {
  const PTS = [10, 8, 6, 5, 4, 3, 2], points = place => PTS[place - 1] || 1, KEY = 'truearc.champ', DAY = 864e5, ready = Board.shared;
  const get = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }, put = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...get(), ...o })); } catch (e) { } };
  /* ---------- months and seasons ---------- */
  const two = v => String(v).padStart(2, '0'), monthOf = w => { const d = new Date(Week.ends(w) - 1); return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}`; }, seasonOf = m => `${m.slice(0, 4)}-${Math.ceil(+m.slice(5) / 3)}`, SEASON1 = '2027-1';
  /* the weeks of a month or a season from the first tournament on, also those still to come */
  function weeks(id) {
    const [y, q] = id.split('-').map(Number), long = !/-\d\d$/.test(id), from = Date.UTC(y, long ? q * 3 - 3 : q - 1), to = Date.UTC(y, long ? q * 3 : q), l = []; if (!(from < to)) return l;
    for (let w = Math.max(Week.FIRST, Math.floor((from - Week.ends(0)) / (7 * DAY))); Week.ends(w) - 1 < to; w++) if (Week.ends(w) - 1 >= from) l.push(w); return l;
  }
  const over = id => { const l = weeks(id); return !!l.length && l[l.length - 1] < Week.n(); };
  const name = m => new Date(m + '-15T00:00:00Z').toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const seasonName = id => { const [y, q] = id.split('-'); return ['January to March', 'April to June', 'July to September', 'October to December'][q - 1] + ' ' + y; };
  /* ---------- counting ---------- */
  /* a finished week never changes, unless its owner takes a fake score away. So it is read again after a day while it is new, and after a month when it is old. The running week: ten minutes */
  const busy = {};
  function week(w) {
    const c = (get().w || {})[w], live = w >= Week.n(), age = live ? 6e5 : Week.n() - w < 10 ? DAY : 30 * DAY; if (c && Date.now() - c.at >= 0 && Date.now() - c.at < age && !!c.live === live) return Promise.resolve(c.r);
    return busy[w] || (busy[w] = Board.week(w).then(rows => { const r = rows.map(x => [x.n, x.s, x.p, x.t]), all = get().w || {}; all[w] = { at: Date.now(), r, ...(live ? { live } : {}) }; put({ w: all }); return r; }, e => { if (c && !!c.live === live) return c.r; throw e; }).finally(() => { delete busy[w]; }));
  }
  const count = l => Promise.all(l.map(week)).then(all => {
    const who = {}; all.forEach((rows, i) => rows.forEach(([n, s, p, t]) => { const k = Board.same(n), q = who[k] || (who[k] = { n, pts: 0, wins: 0, best: 999, t: 0, weeks: [] }), place = 1 + rows.filter(x => x[1] < s).length; q.pts += points(place); if (place === 1) q.wins++; if (s - p < q.best || s - p === q.best && t < q.t) { q.best = s - p; q.t = t; } q.weeks.push({ w: l[i], s }); }));
    return Object.values(who).sort((a, b) => b.pts - a.pts || b.wins - a.wins || a.best - b.best || a.t - b.t);
  });
  const champion = async id => { if (!ready || !over(id)) return null; const l = await count(weeks(id)); return l[0] ? { id, ...l[0], podium: l.slice(0, 3) } : null; };
  /* every finished month, newest first */
  const months = () => { const l = []; for (let w = Week.n() - 1; w >= Week.FIRST; w--) { const m = monthOf(w); if (!l.includes(m) && over(m)) l.push(m); } return l; };
  const as = c => c && { ...c, m: c.id };
  async function now() { for (const m of ready ? months() : []) { const c = await champion(m); if (c) return as(c); } return null; }
  const past = async () => (await Promise.all((ready ? months() : []).map(champion))).filter(Boolean).map(as);
  const seasons = () => { const l = [...new Set(months().map(seasonOf))]; return l.filter(s => s >= SEASON1 && over(s)); };
  const season = id => id < SEASON1 ? Promise.resolve(null) : champion(id);
  const proof = c => !!c && c.weeks.some(q => Board.had(q.w, c.n, q.s));
  async function mineSeason() { for (const s of ready ? seasons() : []) if (proof(await season(s))) return s; return null; }
  /* ---------- is it this device? ---------- */
  /* won: a title is kept with its month, so clearing old scores or being offline doesn't take the rewards away before the next champion does */
  let me = ready ? +get().me || 0 : 0, last = null;      // the place: 1, 2, 3, or 0 for none
  async function check() {
    if (!ready) return false; let c; try { c = await now(); } catch (e) { return me === 1; } last = c; const was = get().won, yes = c ? 1 + c.podium.findIndex(q => was && was.m === c.m && was.n === Board.same(q.n) || proof(q)) : 0;
    put(yes ? { me: yes, won: { m: c.m, n: Board.same(c.podium[yes - 1].n) } } : { me: 0 }); if (yes !== me) { me = yes; dispatchEvent(new Event('champ')); } return yes === 1;
  }
  if (ready) { setTimeout(check, 4000); addEventListener('online', check); let w = Week.n(); setInterval(() => { if (Week.n() !== w) { w = Week.n(); setTimeout(check, 5000); } }, 6e4); }

  /* ---------- the Hall of Fame ---------- */
  const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.500l4.700 4L12 4l4.300 7.500 4.700-4L19 18H5z"/><path d="M5 20.500h14"/></svg>', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), many = (n, s) => `${n} ${s}${n === 1 ? '' : 's'}`;
  const line = c => `${many(c.pts, 'point')}${c.wins ? `, ${many(c.wins, 'week')} won` : ''}`;
  const COAT = [, 'Champion\'s gold and crown', 'Silver coat and crown', 'Bronze coat and crown'], TRAIL = [, 'Champion\'s ball trail', 'Silver ball trail', 'Bronze ball trail'], METAL = [, 'gold', 'silver', 'bronze'], WON = [, 'Champion of', 'Second place in', 'Third place in'];
  const others = c => c.podium.slice(1).map((q, i) => `<i class="m${i + 2}">${i + 2}</i>${esc(q.n)}`).join(' ');
  const RULES = 'Every weekly tournament gives points: 10 for first place, then 8, 6, 5, 4, 3 and 2, and 1 for the rest of the top 20. The most points in a month wins the title. The best three are rewarded.';
  /* x: { sheet, dlg, pic, cat (whose golden portrait to show), play } */
  function open(x) {
    const left = id => { const m = window.Mark && Mark.seasons.find(q => q.id === id); return m ? `<small>Move: ${esc(m.move)}</small><small>Hole: ${esc(m.hole)}</small>` : ''; };
    const mark = window.Mark && Mark.open ? '<button class="btn" data-a="mark">Champion\'s prize</button>' : '';
    x.sheet(`<div class="lbh hof"><img src="${x.pic}" alt=""><h2 tabindex="-1" autofocus>Hall of Fame</h2><p>The best three of every month</p></div><div class="lbx hofx"><div id="hof" aria-live="polite" aria-busy="true"><p class="wait">Loading champions...</p></div></div><div class="lbf">${mark}<button class="btn hot" data-a="play">This week's tournament</button><button class="btn" data-a="x">Close</button></div>`, { x: () => x.dlg.close(), play: () => { x.play(); x.dlg.scrollTop = 0; }, mark: () => Mark.open() });
    x.dlg.scrollTop = 0;
    const box = x.dlg.querySelector('#hof'), id = monthOf(Week.n());
    Promise.all([past(), count(weeks(id).filter(w => w <= Week.n())), Promise.all(seasons().map(season))]).then(([l, race, ss]) => {
      if (!box.isConnected) return; box.removeAttribute('aria-busy'); const top = l[0], rest = l.slice(1), you = top && me, pals = CatFace.ids.filter(k => CatFace.kindOf(k) === 'cat' && k !== (x.cat || 'dobby')); check();
      box.innerHTML = `${top ? `<div class="hofc">${CatFace.face(x.cat || 'dobby', 'happy', true)}<div>${CROWN}<b>${esc(top.n)}</b><span>Champion of ${name(top.m)}</span><small>${line(top)}</small></div></div><div class="hof23">${[1, 2].map(i => { const c = top.podium[i]; return `<div class="m${i + 1}">${c ? CatFace.face(pals[i - 1], 'happy', i + 1) : ''}<div><b>${c ? esc(c.n) : 'Free'}</b><span>${i === 1 ? 'Second' : 'Third'} place</span>${c ? `<small>${line(c)}</small>` : ''}</div></div>`; }).join('')}</div>${you ? `<p class="hofy"><b>${you === 1 ? 'You are the champion!' : `You came ${you === 2 ? 'second' : 'third'}!`}</b> The ${METAL[you]} caddie with its crown and the ${METAL[you]} ball trail are yours until the next month is decided. Change them in Settings, under Look.</p>` : '<p class="hofy">The best three play with a crowned caddie and a ball trail in gold, silver or bronze, until the next month is decided.</p>'}` : '<p class="none"><b>No champion yet.</b> The first finished month decides.</p>'}
        ${ss.filter(Boolean).length ? `<h3>Season champions</h3><ol class="hofl">${ss.filter(Boolean).map(c => `<li>${CROWN}<b>${esc(c.n)}</b><span>${seasonName(c.id)}<small>${line(c)}</small>${left(c.id)}</span></li>`).join('')}</ol>` : ''}
        ${rest.length ? `<h3>Past champions</h3><ol class="hofl">${rest.map(c => `<li>${CROWN}<b>${esc(c.n)}</b><span>${name(c.m)}<small>${line(c)}</small></span>${c.podium[1] ? `<em>${others(c)}</em>` : ''}</li>`).join('')}</ol>` : ''}
        <h3>The race for ${name(id)}</h3>${race.length ? `<ol class="hofr">${race.slice(0, 5).map((c, i) => `<li><u class="m${i + 1}">${i + 1}</u><b>${esc(c.n)}</b><span>${many(c.pts, 'point')}</span></li>`).join('')}</ol>` : '<p class="hofn">Nobody has points yet. One finished round puts you in front.</p>'}<p class="hofn">${RULES} This month ends ${Week.when(weeks(id).pop())}, your time.</p>`;
    }, () => { if (box.isConnected) { box.removeAttribute('aria-busy'); box.innerHTML = `<p class="none"><b>The champions can't be reached now.</b> Check your connection and open this again.</p>`; } });
  }
  /* the news, once for each title: true when it was shown */
  function news(x) {
    const won = get().won; if (!me || !won || get().told === won.m) return false; put({ told: won.m });
    x.sheet(`<div class="hofn1">${CatFace.face(x.cat || 'dobby', 'happy', me)}${me === 1 ? CROWN : ''}<h2 tabindex="-1" autofocus>${WON[me]} ${name(won.m)}!</h2><p>You won ${['', 'the most', 'the second most', 'the third most'][me]} points in the weekly tournaments. These are yours until the next month is decided:</p><ul><li><b>A ${METAL[me]} trail</b> behind your ball</li><li><b>A ${METAL[me]} coat and crown</b> for your caddie</li></ul><p>You can turn them off in Settings, under Look.</p><div class="row"><button class="btn" data-a="hall">Hall of Fame</button><button class="btn hot" data-a="x">Great</button></div></div>`, { x: () => x.dlg.close(), hall: () => open(x) }); return true;
  }
  return { ready, now, past, month: m => champion(m).then(as), race: () => count(weeks(monthOf(Week.n())).filter(w => w <= Week.n())), season, mineSeason, check, mine: () => me === 1, rank: () => me, COAT, TRAIL, last: () => last, monthOf, over, weeks, points, open, news, CROWN };
})();
