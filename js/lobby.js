/* Online match: the screens. First screen (nickname, join, open matches), the waiting room, and the standings shown while playing.
   js/live.js does the talking. Everything that came over the network goes through esc(). */
window.Lobby = (() => {
  let X = null, stop = () => { };      // X: what main.js handed over. stop: leaves the screen that is showing now
  const COLOR = ['#d8202c', '#a87800', '#c2470f', '#156b9f'], colour = p => (X.look || COLOR)[p.i] || COLOR[p.i % COLOR.length];
  const $ = s => X.dlg.querySelector(s), esc = s => X.esc(s), chip = p => `<i class="chip" style="background:${colour(p)}"></i>`, face = (p, pet) => Face.of(p.look, p.i, colour(p), pet);
  const MAX = () => Live.MAX || 6, info = id => X.info(id) || {}, level = k => k === 'free' ? FREE : (X.LEVEL[k] || {}).name || '';
  const beep = n => { try { X.sfx && X.sfx(n); } catch (e) { } };
  const vs = v => v === 0 ? 'E' : v > 0 ? '+' + v : '\u2212' + -v, said = v => v === 0 ? 'level par' : v > 0 ? `${v} over par` : `${-v} under par`, holes = q => q.long ? 18 : 9;
  const FREE = 'Free, each player picks';
  const and = l => l.length < 2 ? l[0] || '' : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`;
  /* what went wrong, in plain words */
  const WHY = {
    none: 'No match has that code. Check the letters with your friend.', full: `That match is full. Ask your friend to make a new one.`,
    started: 'That match has already started, so nobody else can join.', offline: 'Can\'t connect right now. Check your internet, then try again.'
  }, why = e => WHY[e && e.why] || WHY.offline;

  /* ping, measured by each player's own device: under 150 ms is green, under 350 yellow */
  const SIG = '<svg viewBox="0 0 16 12" aria-hidden="true"><path d="M1.500 11V9M6 11V6.500M10.500 11V4M15 11V1"/></svg>', ping = (p, mine) => (!p.here && !mine) || p.left ? '' : `<i class="pg ${!p.ping ? 'p0' : p.ping < 150 ? 'p1' : p.ping < 350 ? 'p2' : 'p3'}" title="Ping">${SIG}${p.ping ? `${p.ping} ms` : '...'}</i>`;
  /* Pro Golfer swears, so it is only for friends: a match that anyone can join doesn't offer it */
  const levels = open => Object.entries(X.LEVEL).filter(([k]) => !open || k !== 'acu').map(([k, v]) => [k, v.name]);

  /* changes part of a screen only when it is different, and gives the keyboard focus back to the same button */
  function put(el, html) {
    if (!el || el.was === html) return; const f = document.activeElement, key = f && el.contains(f) && ['a', 's', 'v'].filter(k => f.dataset[k] != null).map(k => `[data-${k}="${CSS.escape(f.dataset[k])}"]`).join('');
    el.innerHTML = el.was = html; if (key) { const n = el.querySelector(key) || el.querySelector('button:not(:disabled)'); n && n.focus({ preventScroll: true }); }
  }
  const tell = (el, text, warn) => { if (!el) return; el.textContent = text || ''; el.classList.toggle('warn', !!(text && warn)); };
  const pickCourse = id => `<label class="lv-c"><span>Course</span><select data-s="course">${X.list().map(c => `<option value="${esc(c.id)}"${c.id === id ? ' selected' : ''}>${esc(c.title)}</option>`).join('')}</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></label>`;
  const seg = (a, now, l) => `<div role="group">${l.map(([v, t]) => `<button data-a="${a}" data-v="${v}" class="${v === now ? 'on' : ''}" aria-pressed="${v === now}">${esc(t)}</button>`).join('')}</div>`;

  /* ---------- the first screen ---------- */
  function open(code, note) {
    stop(); let live = true, busy = false, timer = 0; const root = 'lvo' + Math.random().toString(36).slice(2), on = () => live && X.dlg.open && !!document.getElementById(root); stop = () => { live = false; clearInterval(timer); };
    const pic = X.pic(X.set.course, 'a'), head = `<div class="su-h lv-h" id="${root}"><img src="${pic}" alt=""><h2 tabindex="-1" autofocus>Play online</h2><p>Up to ${MAX()} players, each on their own phone or computer. Everyone plays the same holes at the same time.</p></div>`;
    if (!Live.shared) return X.sheet(`${head}<div class="su-b"><p class="su-l yes">Online matches work on the TrueArc website. Open the game there to play with friends.</p></div><div class="su-f"><button class="btn hot" data-a="x">Got it</button></div>`, { x: () => { stop(); X.dlg.close(); } });
    const mine = Live.seat(), want = code ? Live.tidyCode(code) || String(code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5) : '', nick = Board.tidy(X.set.nick || '');
    X.sheet(`${head}<div class="su-b lv-b">
      <p id="lvm" role="status"></p>
      ${mine ? `<div class="lv-back"><p><b>You're in a match</b>${esc(info(mine.course).title || '')}</p><button class="btn" data-a="back">Go back to it</button></div>` : ''}
      <label class="lv-f"><span>Your nickname</span><input id="lvn" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" placeholder="Nickname" value="${esc(nick)}" aria-describedby="lvm"></label>
      <div class="lv-f"><label for="lvc">Join a friend with a code</label><div class="lv-j"><input id="lvc" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="go" placeholder="5 letters" value="${esc(want)}" aria-describedby="lvm"><button class="btn${want ? ' hot' : ''}" data-a="join">Join</button></div></div>
      <div class="lv-t"><h3 id="lvh">Open matches</h3><button data-a="again">Refresh</button></div><div id="lvl" role="group" aria-labelledby="lvh" aria-busy="true"><p class="lv-none">Looking for matches...</p></div></div>
      <div class="su-f"><button class="btn" data-a="x">Close</button><button class="btn${want ? '' : ' hot'}" data-a="make">Make a match</button></div>`, {
      x() { stop(); X.dlg.close(); }, again: () => fill(true), make: () => go(n => Live.create({ name: n, course: X.set.course, nine: Math.min(X.nines(X.set.course).length - 1, (X.set.nine || {})[X.set.course] || 0), long: !!X.set.long, level: Object.keys(X.LEVEL).includes(X.set.level) ? X.set.level : 'real', open: false }), 'Making your match...'),
      join() { const c = Live.tidyCode($('#lvc').value); if (!c) { tell($('#lvm'), $('#lvc').value.trim() ? 'A match code has 5 letters. Check it and try again.' : 'Type the 5-letter code your friend sent you.', true); return $('#lvc').focus(); } go(n => Live.join(c, n), 'Joining...'); },
      pick(b) { go(n => Live.join(b.dataset.v, n), 'Joining...'); }, back: () => go(() => Live.resume(), 'Going back to your match...', true)
    });
    X.dlg.scrollTop = 0; if (note) tell($('#lvm'), note, true);
    const name = () => { const e = $('#lvn'), n = Board.tidy(e.value), w = Board.wrong(n); if (w) { tell($('#lvm'), w, true); e.focus(); e.scrollIntoView({ block: 'nearest' }); return ''; } X.set.nick = n; X.save(); return n; };
    async function go(f, words, any) {
      if (busy) return; const n = any ? '-' : name(); if (!n) return; busy = true; tell($('#lvm'), words); X.dlg.setAttribute('aria-busy', 'true');
      try { const r = await f(n); if (!on()) { r.leave(); return; } room(r); }
      catch (e) { if (!on()) return; const gone = any && e && e.why && e.why !== 'offline'; if (gone) { const b = $('.lv-back'); b && b.remove(); } tell($('#lvm'), gone ? 'That match is over.' : why(e), true); $('#lvm').scrollIntoView({ block: 'nearest' }); if (!any && e && e.why !== 'offline') fill(); }
      finally { busy = false; X.dlg.removeAttribute('aria-busy'); }
    }
    let asked = 0; async function fill(loud) {
      const k = ++asked, b = $('#lvl'); if (loud) b.setAttribute('aria-busy', 'true'); let html;
      try { const l = (await Live.list()).filter(r => r.n < MAX() && r.level !== 'acu' && info(r.course).title); html = l.length ? l.map(r => `<button class="lv-r" data-a="pick" data-v="${esc(r.code)}"><img src="${X.pic(r.course, 'a_s')}" alt=""><span><b>${esc(r.host)}'s match</b><small>${esc(info(r.course).title)}</small><small>${holes(r)} holes, ${esc(level(r.level))}</small></span><em>${+r.n || 1} of ${MAX()}<small> players</small></em></button>`).join('') : '<p class="lv-none"><b>Nobody is waiting right now.</b> Make a match and send the code to a friend, or let anyone join.</p>'; }
      catch (e) { html = '<p class="lv-none"><b>The list didn\'t load.</b> Check your internet, then press Refresh.</p>'; }
      if (!on() || k !== asked) return; b.removeAttribute('aria-busy'); put(b, html);
    }
    $('#lvc').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('[data-a=join]').click(); } }); $('#lvn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); if (name()) { tell($('#lvm'), ''); $(want ? '[data-a=join]' : '[data-a=make]').focus(); } } });
    fill(); timer = setInterval(() => { if (!on()) stop(); else if (!document.hidden && !busy) fill(); }, 20000);
  }

  /* ---------- the waiting room ---------- */

  /* kept: what the room knew before a visit to the dressing room */
  function room(r, kept) {
    stop(); let live = true, chosen = !!kept, lost = false, gone = false, before = kept ? kept.before : null; const root = 'lvw' + Math.random().toString(36).slice(2), S = () => r.state, on = () => live && X.dlg.open && !!document.getElementById(root);
    const off = () => { live = false; r.off('change', draw); r.off('lost', drop); r.off('back', back); r.off('end', end); }; stop = off;
    const start = () => { off(); beep('go'); X.dlg.close(); X.play(r); };
    if (S().s === 'play') return start();
    const link = `${location.origin}${location.pathname}?join=${encodeURIComponent(r.code)}`, spelled = [...r.code].join(' ');
    X.sheet(`<div class="su-h lv-h lv-w" id="${root}"><img alt=""><div class="lv-m gl"><p id="lvk">Match code</p><button class="lv-cp" data-a="copy"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.500"/><path d="M15 5.500V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h.5"/></svg><span>Copy</span></button><h2 tabindex="-1" autofocus aria-label="Match code ${esc(spelled)}">${esc(r.code)}</h2><div class="lv-i"><button data-a="share">Invite friends</button><p id="lvg" role="status"></p></div><p id="lvs" role="status"></p></div></div>
      <div class="su-b lv-b"><p id="lvm" role="alert"></p><h3 id="lvh">Players</h3><ul id="lvp" aria-labelledby="lvh"></ul><div id="lvq" class="gl"></div></div><div class="su-f" id="lvf"></div>`, {
      share, async copy(b) { const t = b.querySelector('span'), say = w => { t.textContent = w; clearTimeout(share.c); share.c = setTimeout(() => { if (t.isConnected) t.textContent = 'Copy'; }, 2000); }; try { await navigator.clipboard.writeText(r.code); say('Copied'); } catch (e) { say(r.code); } }, async ready() { r.ready(!(me() || {}).ready); }, async start() { const b = $('[data-a=start]'); if (!b || b.disabled) return; b.disabled = true; try { await r.start(); } catch (e) { if (on()) { tell($('#lvm'), why(e), true); b.disabled = false; } } },
      long: b => change({ long: b.dataset.v === '1' }), nine: b => change({ nine: +b.dataset.v }), level: b => change({ level: b.dataset.v }), mode: b => change({ level: b.dataset.v === 'free' ? 'free' : (me() || {}).level || 'real' }), mine: b => r.level(b.dataset.v), open: b => change(b.dataset.v === '1' ? { open: true, ...(S().level === 'acu' ? { level: 'tour' } : {}) } : { open: false }),
      dress, leave() { off(); r.leave(); X.dlg.close(); }
    }, true);
    X.dlg.scrollTop = 0; X.dlg.addEventListener('change', pick);
    const me = () => S().players.find(p => p.id === r.me), host = () => S().hostId === r.me, here = () => S().players.filter(p => !p.left);
    function pick(e) { if (!on()) return X.dlg.removeEventListener('change', pick); if (e.target.dataset.s === 'course') change({ course: e.target.value, nine: 0 }); }
    async function change(q) { try { await r.set(q); } catch (e) { if (on()) { tell($('#lvm'), why(e), true); $('#lvq').was = null; draw(); } } }
    async function share() {
      const text = `Play golf with me on TrueArc. Match code: ${r.code}`, b = $('[data-a=share]'), say = t => { b.textContent = t; clearTimeout(share.t); share.t = setTimeout(() => { if (b.isConnected) b.textContent = 'Invite friends'; }, 2600); };
      if (navigator.share && matchMedia('(pointer:coarse)').matches) try { await navigator.share({ title: 'TrueArc', text, url: link }); return; } catch (e) { if (e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(`${text}\n${link}`); say('Invite copied'); } catch (e) { const s = $('#lvs'); s.textContent = `Send this link: ${link}`; s.classList.add('link'); }
    }
    /* the seat stays taken meanwhile. A match that starts closes the dressing room and keeps the outfit chosen so far */
    async function dress() {
      const kept = { before }; let ended = false, out = false; off();
      const leave = () => { out = true; r.off('change', turn); r.off('end', over); }, turn = () => { if (!out && S().s === 'play') X.shut(); }, over = () => { ended = true; X.shut(); };
      const home = () => { if (out) return; leave(); if (ended) return open('', 'That match has ended. You can make a new one.'); room(r, kept); const b = $('[data-a=dress]'); if (b) b.focus({ preventScroll: true }); };
      stop = leave; r.on('change', turn); r.on('end', over); await X.dress(home); if (out) return; if (!X.dressing()) return home(); if (ended) over(); else turn();
    }
    function news() {
      const s = S(), was = before; before = { host: s.hostId, l: here().map(p => ({ id: p.id, name: p.name, ready: p.ready })) }; if (!was) return;
      const now = before.l, came = now.filter(p => !was.l.some(q => q.id === p.id)), went = was.l.filter(p => !now.some(q => q.id === p.id)), set = now.filter(p => p.ready && was.l.some(q => q.id === p.id && !q.ready)), t = [];
      if (came.length) { t.push(`${and(came.map(p => p.name))} joined.`); beep('join'); } if (went.length) t.push(`${and(went.map(p => p.name))} left.`); if (set.length) { if (now.length > 1 && now.every(p => p.ready || p.id === s.hostId)) beep('ready'); const o = set.filter(p => p.id !== r.me); if (o.length) t.push(`${and(o.map(p => p.name))} ${o.length > 1 ? 'are' : 'is'} ready.`); }
      if (was.host !== s.hostId && host()) t.push('You are the host now.'); if (t.length) { const e = $('#lvs'); e.classList.remove('link'); e.textContent = t.join(' '); }
    }
    function draw() {
      if (!live) return; if (!on()) return off(); const s = S(); if (s.s === 'play') return start(); news();
      const l = here(), h = host(), c = info(s.course), n = X.nines(s.course), q = [n[s.nine] || n[0], n[((s.nine || 0) + 1) % n.length]], img = $('.lv-w img'), src = X.pic(s.course, 'a'); if (img.getAttribute('src') !== src) img.src = src;
      const which = n.length < 2 ? '' : s.long ? `, ${q[0].name} then ${q[1].name}` : `, ${q[0].name}`;
      const mine_ = (me() || {}).level; if (s.free) { const own = X.LEVEL[X.set.level] ? X.set.level : 'real'; if (!chosen) { chosen = true; if (own !== mine_ && !(s.open && own === 'acu')) r.level(own); } if (s.open && mine_ === 'acu') r.level('tour'); }
      const pick_ = `<div class="set lv-l">Your swing level ${seg('mine', mine_, levels(s.open))}</div><p class="lv-x">${esc((X.LEVEL[mine_] || {}).text || '')} Yours alone. The others see which level you play.</p>`;
      put($('#lvp'), l.map(p => `<li class="gl">${face(p, true)}<b>${esc(p.name)}${s.free ? `<small>${esc(level(p.level))}</small>` : ''}</b>${p.id === r.me ? '<u>You</u>' : ''}${p.id === s.hostId ? '<u>Host</u>' : ''}<span class="sp"></span>${ping(p, p.id === r.me)}<em${p.ready && (p.here || p.id === r.me) && p.id !== s.hostId ? ' class="yes"' : p.id === s.hostId || !p.here && p.id !== r.me ? '' : ' class="no"'}>${!p.here && p.id !== r.me ? 'Away' : p.id === s.hostId ? '' : p.ready ? 'Ready' : 'Not ready'}</em></li>`).join('') + (l.length < MAX() ? `<li class="free"><span class="pf" aria-hidden="true"><i></i></span>${l.length < 2 ? 'Nobody else here yet. Send your code to a friend.' : `Room for ${MAX() - l.length} more`}</li>` : ''));
      put($('#lvq'), h ? `<h3>The match</h3>${pickCourse(s.course)}<div class="set">Holes ${seg('long', s.long ? '1' : '0', [['0', '9'], ['1', '18']])}</div>${n.length < 2 ? '' : `<div class="set lv-n">${s.long ? 'Start on' : 'Which nine'} ${seg('nine', String(s.nine || 0), n.map((x, i) => [String(i), x.name]))}</div>`}
        <div class="set lv-l">Difficulty ${seg('mode', s.free ? 'free' : 'same', [['same', 'Same for everyone'], ['free', 'Free, each picks']])}</div>${s.free ? pick_ : `<div class="set lv-l">Swing level ${seg('level', s.level, levels(s.open))}</div><p class="lv-x">${esc((X.LEVEL[s.level] || {}).text || '')} The same for everyone.</p>`}<div class="set lv-l">Who can join ${seg('open', s.open ? '1' : '0', [['0', 'Friends with the code'], ['1', 'Anyone']])}</div>`
        : `<h3>The match</h3><dl><dt>Course</dt><dd>${esc(c.title || '')}</dd><dt>Holes</dt><dd>${holes(s)}${esc(which)}</dd><dt>Swing level</dt><dd>${esc(level(s.level))}<small>${esc((X.LEVEL[s.level] || {}).text || '')}</small></dd></dl>${s.free ? pick_ : ''}`);
      const mine = me() || {}, there = l.filter(p => p.here || p.id === r.me), others = there.filter(p => p.id !== r.me), slow = others.filter(p => !p.ready), chief = s.players.find(p => p.id === s.hostId);
      const f = document.activeElement, had = f && f.dataset.a; put($('#lvf'), `${h ? `<button class="btn hot" data-a="start"${there.length < 2 || lost ? ' disabled' : ''}>${there.length > 1 && slow.length ? 'Start anyway' : 'Start match'}</button>` : `<button class="btn${mine.ready ? '' : ' hot'}" data-a="ready" aria-pressed="${!!mine.ready}">${mine.ready ? 'Not ready after all' : 'Ready to start'}</button>`}<button class="btn" data-a="dress">Change outfit</button><button class="btn" data-a="leave">Leave lobby</button>`); if (had === 'ready' && h) { const b = $('[data-a=start]'); b && b.focus(); }
      const k = h ? there.length < 2 ? 'You need at least 2 players to start.' : slow.length ? `Not ready yet: ${and(slow.map(p => p.name))}.` : 'Everyone is ready.' : mine.ready ? `Waiting for ${chief ? chief.name : 'the host'} to start.` : 'Press Ready to start when you are.'; put($('#lvg'), `${esc(k)}<b>${there.filter(p => p.ready || p.id === s.hostId).length} of ${l.length} ready</b>`);
    }
    function drop() { if (!on()) return; lost = true; tell($('#lvm'), 'Connection lost. Trying to get back in...', true); draw(); }
    function back() { if (!on()) return; lost = false; tell($('#lvm'), ''); draw(); }
    function end() { if (gone) return; gone = true; const was = on(); off(); if (was) open('', 'That match has ended. You can make a new one.'); }
    r.on('change', draw); r.on('lost', drop); r.on('back', back); r.on('end', end); r.look(X.looks()); draw();
  }

  /* ---------- while playing ---------- */
  /* par of every hole, once main.js knows it. Until then only strokes are shown */
  const known = {}; function pars(s) {
    const k = `${s.course}|${s.nine || 0}|${s.long ? 1 : 0}`; if (Array.isArray(known[k])) return known[k]; let v = null; try { v = X.pars && X.pars({ course: s.course, nine: s.nine, long: s.long }); } catch (e) { }
    if (v && v.then) { if (!known[k]) { known[k] = v; v.then(a => { known[k] = Array.isArray(a) ? a : null; }, () => { known[k] = null; }); } return null; } return Array.isArray(v) ? known[k] = v : null;
  }
  /* to: against par over the holes finished. While par is unknown, against four a hole, for the order only */
  function lines(r) {
    const s = r.state, par = pars(s), all = holes(s); return s.players.map(p => { const l = p.scores || [], n = l.reduce((a, x) => a + x, 0), to = l.reduce((a, x, i) => a + x - (par ? par[i] || 0 : 4), 0); return { p, n, to, thru: l.length, par: !!par, all, done: p.done || l.length >= all, out: !!p.left && !p.done, me: p.id === r.me }; });
  }
  const order = (a, b) => a.out - b.out || !a.thru - !b.thru || a.to - b.to || b.thru - a.thru || a.p.i - b.p.i, level_ = (a, b) => a.out === b.out && !a.thru === !b.thru && a.to === b.to;
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  /* watch: the id of the player who stays in the picture, '' for nobody, undefined where that can't be picked */
  function strip(r, watch) {
    const l = lines(r), own = l.find(q => q.me), two = r.state.free && l.filter(q => !q.me).length < 2; return (own ? `<span class="rv own">${face(own.p)}<b>You</b>${own.thru ? `<u aria-label="${own.par ? said(own.to) : `${own.n} strokes`}">${own.par ? vs(own.to) : own.n}</u>` : '<u aria-label="level par">E</u>'}<small><s>${!own.thru ? 'Hole 1' : own.done ? 'Done' : `Hole ${own.thru + 1}`}</s>${ping(own.p, true)}</small></span>` : '') + l.filter(q => !q.me).sort((a, b) => a.p.i - b.p.i).map(q => { const w = q.out ? 'Left' : !q.thru ? 'Hole 1' : q.done ? 'Done' : `Hole ${q.thru + 1}`, sc = q.out ? '' : !q.thru ? 'E' : q.par ? vs(q.to) : String(q.n); const can = watch !== undefined && !q.out, tag = can ? 'button' : 'span'; return `<${tag} class="rv${q.out ? ' out' : ''}"${can ? ` type="button" data-w="${esc(String(q.p.id))}" aria-pressed="${String(q.p.id) === String(watch)}" title="Keep ${esc(q.p.name)} in view"` : ''}>${face(q.p)}<b>${esc(q.p.name)}</b>${can ? EYE : ''}${sc ? `<u aria-label="${q.par || !q.thru ? said(q.thru ? q.to : 0) : `${q.n} strokes`}">${sc}</u>` : ''}<small><s>${w}${two && !q.out ? `, ${esc(level(q.p.level))}` : ''}</s>${q.out ? '' : ping(q.p) || 'Away'}</small></${tag}>`; }).join('');
  }
  function table(r) {
    const l = lines(r).sort(order); return `<div class="rk"><div class="rk-h" aria-hidden="true"><span>Leaderboard</span><b>Score</b><em>To par</em></div><ol class="rank lv-s" aria-label="Standings">${l.map(q => { const place = 1 + l.findIndex(o => level_(o, q)), w = q.out ? 'Left the match' : q.done ? 'Finished' : !q.p.here && !q.me ? 'Away' : q.thru ? `${q.thru} of ${q.all} holes` : 'On hole 1'; return `<li class="${q.me ? 'me' : ''}${q.out ? ' out' : ''}"><u>${q.out || !q.thru ? '' : place}</u>${face(q.p)}<span>${esc(q.p.name)}${q.me ? ' (you)' : ''}<small>${r.state.free ? `${esc(level(q.p.level))}, ${w.replace(/^[A-Z]/, c => c.toLowerCase())}` : w}</small></span><b>${q.thru ? q.n : ''}</b><em${q.par && q.thru ? ` aria-label="${said(q.to)}"` : ''}${q.par && q.thru && q.to < 0 ? ' class="un"' : ''}>${q.par && q.thru ? vs(q.to) : ''}</em></li>`; }).join('')}</ol></div>`;
  }
  /* over: nobody who is still here has holes left. wait: who the others are waiting for */
  function verdict(r, id = r.me) {
    const l = lines(r), still = l.filter(q => !q.done && !q.out && (q.p.here || q.p.id === id)), over = !still.length, wait = still.filter(q => q.p.id !== id).map(q => q.p.name);
    if (!over) { const go = l.filter(q => q.thru && !q.out).sort(order), top = go.filter(q => level_(q, go[0])), i = top.some(q => q.p.id === id), self = l.find(q => q.p.id === id); return { over, win: false, wait, title: self && self.done ? `Waiting for ${and(wait)}` : !go.length ? 'Level start' : top.length > 1 ? i ? 'You share the lead' : `${and(top.map(q => q.p.name))} share the lead` : i ? 'You lead' : `${top[0].p.name} leads` }; }
    const d = l.filter(q => q.done).sort((a, b) => a.n - b.n), top = d.filter(q => q.n === d[0].n), win = top.some(q => q.p.id === id);
    return { over, win, wait, top, title: !d.length ? 'Nobody finished' : top.length > 1 ? win ? `You tie with ${and(top.filter(q => q.p.id !== id).map(q => q.p.name))}` : `${and(top.map(q => q.p.name))} tie` : win ? 'You win!' : `${top[0].p.name} wins!` };
  }
  return { init(x) { X = { ...x, list: typeof x.list === 'function' ? x.list : () => x.list }; if (X.look && Array.isArray(X.look[0])) X.look = X.look.map(l => l[2]); }, open: (c, n) => open(c, n), room, strip, table, verdict, face: p => face(p) };
})();
