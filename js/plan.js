/* My plan: finds the one thing that costs this player the most, gives a 10-swing drill for it, then compares the swings after it with the ones before.
   Works from the swing history on this device (ayun.log). Nothing here is sent anywhere. main.js tells this file about swings and shows its screens.
   A full swing keeps its raw readings as the fifth value of its log entry: [off the arc (+ above), down against back, how early the speed came, face (+ open), strike (+ high), room].
   They are raw, not marks, so swings made on different levels can be compared. */
window.Plan = (() => {
  const KEY = 'ayun.plan', NEED = 10, LAST = 20, SWINGS = 10, WARM = 4, clamp = Swing.clamp;
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), r1 = v => Math.round(v * 10) / 10, ok = Number.isFinite;
  const mean = a => a.reduce((q, x) => q + x, 0) / a.length, vary = a => { const m = mean(a); return a.length > 1 ? a.reduce((q, x) => q + (x - m) ** 2, 0) / (a.length - 1) : 0; };
  let D = { runs: [] }, run = null; try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.runs)) D.runs = d.runs.filter(x => x && PARTS_OK(x.id) && ok(x.t) && ok(x.b) && x.nb != null && [1, 0, -1, null].includes(x.v)); } catch (e) { }
  function PARTS_OK(id) { return ['plane', 'match', 'tempo', 'release', 'face', 'low'].includes(id); }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const gyro = s => Swing.gyro(s), thumb = s => s === 'stick' || s === 'touch', way = s => s === 'pad' || thumb(s) ? s : s === 'camera' ? 'cam' : 'phone';
  const WITH = { phone: 'your phone', pad: 'your controller', cam: 'the camera', stick: 'the thumbstick', touch: 'your finger or mouse' }, deg = s => gyro(s) ? '°' : '';

  /* what is measured. at: the raw reading in a log entry, 0 = perfect. mark: 0 to 100, always as strict as Intermediate. w: how much of the swing score hangs on it.
     say: that reading in words, for an average */
  const fall = (v, a, b) => 100 * clamp(1 - (Math.abs(v) - a) / (b - a), 0, 1), want = s => gyro(s) ? 3.3 : 3, prof = s => Swing.PROFILE[s] || Swing.PROFILE.motion;
  const PARTS = {
    plane: { name: 'Staying on the arc', aim: 'your arc', w: .42, at: x => x[4][0], mark: (v, x) => fall(v, prof(x[3]).free, prof(x[3]).bad), num: a => Math.round(a), say: s => `${deg(s)} off the arc` },
    match: { name: 'Down matches back', aim: 'your way down', w: .2, at: x => x[4][1], mark: (v, x) => fall(v, prof(x[3]).free * .8, prof(x[3]).bad * .9), num: a => Math.round(a), say: s => `${deg(s)} between back and down` },
    tempo: { name: 'Tempo', aim: 'your tempo', w: .26, at: x => Math.log(Math.max(.1, x[2]) / want(x[3])), mark: (v, x) => 100 * clamp(1 - (Math.abs(v) - (gyro(x[3]) ? .25 : .1)) / .85, 0, 1), num: (a, l) => mean(l.map(x => x[2])).toFixed(1), say: () => ' counts back to one down. Aim for 3' },
    release: { name: 'Speed at the ball', aim: 'your speed at the ball', w: .12, at: x => x[4][2], mark: v => 100 * clamp(1 - (v - .3) / .5, 0, 1), num: a => Math.round(100 - clamp(a, 0, 1) * 100), say: () => '% of the way down, higher is better' },
    face: { name: 'Face at the ball', aim: 'a square face', w: .4, at: x => x[4][3], mark: v => fall(v, 6, 54), num: a => Math.round(a), say: () => '° off square' },
    low: { name: 'Strike', aim: 'your strike', w: .25, at: x => x[4][4], mark: (v, x) => { const z = 1.5 * (x[4][5] || 1); return fall(v, 4 * z, 20 * z); }, num: a => Math.round(a), say: () => '° off your usual strike' }
  };
  /* what is going wrong, and what to feel. [+, -, sometimes one and sometimes the other]; cam and thumb where a body or a thumb needs other words */
  const HELP = {
    plane: { on: [['The club rises above the arc on the way down.', 'Feel the club brush a tilted wall behind you.'], ['The club drops under the arc on the way down.', 'Lift your hands a little higher as you turn.'], ['The club goes above the arc on some swings and under it on others.', 'Swing slower and draw the same ring every time.']],
      cam: [['Your hands move too far from your chest on the way down.', 'Keep your chest over the ball and turn round it.'], ['Your hands pull in on the way down.', 'Keep your lead arm long.'], ['Your hands move out on some swings and in on others.', 'Swing slower and draw the same ring every time.']],
      thumb: [['The club goes outside the ring on the way down.', 'Stay on the ring, a little closer to its middle.'], ['The club cuts inside the ring on the way down.', 'Stay on the ring, a little wider.'], ['The club wanders to both sides of the ring.', 'Go slower and follow the ring all the way.']] },
    match: { on: [['You come over the top: the way down is outside the way back.', 'Start down with your hips and let your arms drop before you turn.'], ['You drop too far inside on the way down.', 'Keep your chest turning so your arms stay in front of you.'], ['You come down on a different path each time.', 'Go back slowly, then come down the same way.']],
      thumb: [['You come down outside the way you went back.', 'Come back down the same side of the ring.'], ['You come down inside the way you went back.', 'Come back down the same side of the ring.'], ['You come down on a different path each time.', 'Go back slowly, then come down the same way.']] },
    tempo: { on: [['Your way back is long and slow next to your way down.', 'Go when you reach the top. Swing down freely.'], ['You rush the way back.', 'Count one, two, three going back, then swing down on one.'], ['Your rhythm changes from swing to swing.', 'Count one, two, three going back, then swing down on one.']] },
    release: { on: Array(3).fill(['You are fastest near the top, so the speed is gone by the ball.', 'Start down gently and speed up through the ball.']) },
    face: { on: [['The face is open at the ball, which bends the shot into a slice.', 'Turn your forearms back to square through the ball.'], ['The face is shut at the ball, which bends the shot into a hook.', 'Keep your wrists quiet through the ball.'], ['The face is open on some swings and shut on others.', 'Hold it the same way each time and keep your wrists quiet.']] },
    low: { on: [['The club comes up before the ball, so you hit it thin.', 'Stay down and keep the same height through the ball.'], ['The club bottoms out before the ball, so you hit the ground first.', 'Keep turning and carry your speed through the ball.'], ['You hit some shots thin and some heavy.', 'Keep your head at one height from start to finish.']] }
  };
  /* the raw readings of a swing, for the log. Half swings and the tempo beat are practice, not a sample of how the player swings, so they get none */
  function detail(r, left) {
    if (r.putt || ![r.rms, r.over, r.release, r.ratio].every(ok)) return null; const face = r.turn == null ? null : Math.round(r.turn * (left ? -1 : 1));
    return [r1(r.rms * (r.worst && r.worst.dev < 0 ? -1 : 1)), r1(r.over), Math.round(clamp(r.release, 0, 1) * 100) / 100, face, r.turn == null || !ok(r.z) ? null : r1(r.z), r.room ? r1(r.room) : 1];
  }
  const good = x => Array.isArray(x) && ok(x[0]) && ok(x[2]) && Array.isArray(x[4]) && [0, 1, 2].every(i => ok(x[4][i]));
  /* everything about one part over a list of swings. err: how far off on average, var: how much that differs from swing to swing */
  function part(id, list) {
    const P = PARTS[id], l = list.filter(x => ok(P.at(x))); if (l.length < Math.min(4, list.length)) return null; const v = l.map(P.at), e = v.map(Math.abs), err = mean(e), lean = err ? mean(v) / err : 0;
    const mark = mean(l.map((x, i) => P.mark(v[i], x))); return { id, n: l.length, err, var: vary(e), mark, cost: P.w * (100 - mark), side: lean > .4 ? 0 : lean < -.4 ? 1 : 2, num: P.num(err, l) };
  }
  /* a drill that worked starts a new page: older swings no longer say how the player swings now.
     the latest full swings with the club in use now. Phone, camera, controller and thumb each measure in their own way, so they are never mixed */
  function look(log, src) {
    const all = log.filter(good), s = src || (all.length ? all[all.length - 1][3] : null), won = D.runs.filter(q => q.src === s && q.v === 1 && q.from).pop(), mine = all.filter(x => x[3] === s), since = won ? mine.filter(x => x[0] >= won.from) : [], list = (since.length >= SWINGS - WARM ? since : mine).slice(-LAST), ready = list.length >= NEED || since.length >= SWINGS - WARM, parts = list.length ? Object.keys(PARTS).map(k => part(k, list)).filter(Boolean).sort((a, b) => b.cost - a.cost) : [];
    return { src: s, n: list.length, list, parts, ready, weak: ready ? parts[0] : null, fine: ready && parts[0].cost < 4 };
  }
  const help = (id, side, src) => { const h = HELP[id]; return (thumb(src) && h.thumb || src === 'camera' && h.cam || h.on)[side]; };
  /* better or worse only when the change is clearly more than the usual difference between one swing and the next */
  function verdict(a, b) { if (!a || !b) return null; const d = a.err - b.err, noise = Math.sqrt(a.var / a.n + b.var / b.n); if (a.mark > 95 && b.mark > 95) return 0; return Math.abs(d) < Math.max(.12 * a.err, 1.8 * noise, .01) ? 0 : d > 0 ? 1 : -1; }

  /* ---------- the ten swings ---------- */
  const warm = () => run && run.id ? WARM : 0;
  const mode = () => !run ? 'full' : run.n < warm() ? run.id === 'tempo' ? 'tempo' : 'half' : 'full';
  function start(id, side, src) { run = { id, side, src: src || null, n: 0, t: Date.now(), got: [] }; }
  const stop = () => { run = null; };
  /* a full swing or a practice swing was made. x: its log entry. Says whether the player changed the way of swinging, which starts the count again */
  function swing(x) {
    if (!run || over()) return false; let again = false; if (run.src && run.src !== x[3]) { again = run.n > 0; run.n = 0; run.got = []; run.t = x[0]; } run.src = x[3];
    if (run.n >= warm()) { if (!good(x)) return again; run.got.push(x); } run.n++; return again;
  }
  const over = () => !!run && run.n >= SWINGS;
  /* the ten are done: compare, remember, and hand the result to the screen */
  function finish(log) {
    const q = run; run = null; if (!q.id) return { check: true }; const before = look(log.filter(x => x && x[0] < q.t), q.src).list, a = before.length >= 5 ? part(q.id, before) : null, b = part(q.id, q.got); if (!b) return { check: true, none: q.id };
    const res = { t: Date.now(), from: q.t, id: q.id, src: q.src, a: a ? a.err : null, b: b.err, na: a ? a.num : null, nb: b.num, v: verdict(a, b) }; D.runs.push(res); D.runs = D.runs.slice(-30); save(); return { ...res, mark: b.mark };
  }
  function strip() {
    if (!run) return ''; const w = warm(), n = Math.min(run.n, SWINGS - 1), m = mode(), what = !run.id ? 'Full swing, the way you always do' : m === 'half' ? 'Easy half swing' : m === 'tempo' ? 'Swing with the beat' : 'Full swing, measured';
    return `<div id="run"><p><b>Swing ${n + 1} of ${SWINGS}</b><span>${what}${run.id ? `. ${esc(help(run.id, run.side, run.src)[1])}` : ''}</span></p><button data-p="stop">Stop</button><i aria-hidden="true">${Array.from({ length: SWINGS }, (_, i) => `<u class="${i < run.n ? 'on' : i === run.n ? 'now' : ''}${i < w ? ' w' : ''}"></u>`).join('')}</i></div>`;
  }

  /* ---------- screens ---------- */
  const when = t => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), WORD = { '1': 'Better', '0': 'About the same', '-1': 'Not better yet' };
  const bars = L => `<h3>Your last ${L.n} full swings<small>with ${WITH[way(L.src)]}</small></h3><div class="bars">${L.parts.map(p => `<span>${PARTS[p.id].name}</span><i class="${p.mark > 72 ? '' : p.mark > 40 ? 'mid' : 'low'}"><u style="width:${Math.max(4, p.mark)}%"></u></i><b>${Math.round(p.mark)}</b>`).join('')}</div>`;
  const past = () => D.runs.length ? `<h3>Your drills</h3><ul class="pl-r">${D.runs.slice(-6).reverse().map(r => `<li><span><b>${PARTS[r.id].name}</b>${when(r.t)}</span><span>${r.na == null ? '' : `${esc(r.na)} to `}${esc(r.nb)}${PARTS[r.id].say(r.src).split(' ')[0]}</span><em class="v${r.v}">${r.v == null ? 'First time' : WORD[r.v]}</em></li>`).join('')}</ul>` : '';
  const page = (top, body, foot) => `<div class="pl-h"><small>My plan</small>${top}</div><div class="pl-b">${body}</div><div class="lbf">${foot}</div>`;
  const btn = (a, t, hot) => `<button class="btn${hot ? ' hot' : ''}" data-a="${a}">${t}</button>`, h2 = t => `<h2 tabindex="-1" autofocus>${t}</h2>`;
  /* o: sheet, log, src (the way of swinging in use, if any), go(id, side, src), close, done (what finish() gave) */
  function open(o) {
    const none = o.done && o.done.none ? `<p>This way of swinging can't measure ${PARTS[o.done.none].aim}, so there is no result for that drill.</p>` : '', L = look(o.log, o.src), R = o.done && !o.done.check ? o.done : null, w = L.weak; let html; const on = { x: o.close };
    if (R) {
      const P = PARTS[R.id], t = R.v == null ? 'First time measured' : R.v > 0 ? 'You got better' : R.v < 0 ? 'Not better yet' : 'About the same', unit = P.say(R.src);
      const p = R.v == null ? 'There were no earlier swings of this kind to compare with. Next time there will be.' : R.v > 0 ? `Your last 6 swings beat the ones before the drill on ${P.aim}.` : R.v < 0 ? 'That happens when you change something. Rest a little, then try the drill again.' : R.mark > 95 ? 'It was good before and it still is.' : 'The change is too small to tell from luck. Do the drill again to find out.';
      on.next = () => open({ ...o, done: null });
      html = page(`${h2(t)}<p>${p}</p>`, `<div class="pl-n">${R.na == null ? '' : `<span><small>Before</small><b>${esc(R.na)}</b></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`}<span class="v${R.v}"><small>After</small><b>${esc(R.nb)}</b></span><p>${P.name}<br>${esc(unit.trim().replace(/^°/, 'degrees').replace(/^%/, 'percent'))}</p></div>${bars(L)}`, btn('next', 'What next', 1) + btn('x', 'Close'));
    } else if (!w) {
      on.next = () => o.go(null); const old = o.log.length > 0 && !o.log.some(good);
      html = page(`${h2('Find your weak point')}<p>Make 10 full swings, the way you always do. TrueArc then picks the one thing that costs you the most.</p>`, `${none}${L.n ? `<p>${L.n} of ${NEED} saved so far${L.src ? ` with ${WITH[way(L.src)]}` : ''}. Full swings in a round count too.</p>` : ''}${old ? '<p>Your older swings kept only a score and a tempo, so they can\'t show it.</p>' : ''}${past()}`, btn('next', 'Start 10 swings', 1) + btn('x', 'Close'));
    } else {
      const [what, feel] = help(w.id, w.side, L.src), P = PARTS[w.id]; on.next = () => o.go(w.id, w.side, L.src);
      html = page(L.fine ? `${h2('No weak point')}<p>Everything is close to ideal. To polish something, take ${P.aim}.</p>` : `${h2(`Work on ${P.aim}`)}<p>${what}</p>`,
        `${none}<div class="pl-f"><small>What to feel</small><b>${feel}</b></div><ol class="pl-s"><li><b>4</b><span>${w.id === 'tempo' ? 'swings with the beat' : 'easy half swings'}</span></li><li><b>6</b><span>full swings, measured against your last ${L.n}</span></li></ol>${bars(L)}${past()}`, btn('next', 'Start 10 swings', 1) + btn('x', 'Close'));
    }
    o.sheet(html, on);
  }
  /* one line under a training swing */
  function line(log, src) { if (run) return ''; const L = look(log, src); return `<button class="btn wide pl-go" data-p="open">${L.weak ? L.fine ? 'No weak point right now. See my plan' : `Weak point: ${PARTS[L.weak.id].name.toLowerCase()}. Start a drill` : `${NEED - L.n} more full swing${NEED - L.n === 1 ? '' : 's'} to find your weak point`}</button>`; }
  return { detail, look, verdict, part, start, stop, swing, over, finish, mode, strip, open, line, get run() { return run; }, get data() { return D; }, PARTS };
})();
