/* Challenge a friend: one finished hole, carried by the link itself. No server: everything sits after the # of the address, which browsers never send to a website.
   A link holds the course, hole, level, wind, strokes and a nickname if the player typed one. Anybody can edit a link, so read() checks every part and drops the rest. */
window.Duel = (() => {
  const SITE = 'https://acu0504.github.io/ayun-golf/', KEY = 'ayun.duel.sent', LEVELS = ['easy', 'real', 'tour', 'acu'], TURN = 6284, GALE = 900;      // wind in cm/s, direction in thousandths of a radian
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const plural = n => `${n} stroke${n === 1 ? '' : 's'}`;
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  const un64 = s => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
  /* finds a link that lost a piece on the way. It is no lock: a player who knows how can still write a score they never made */
  const sum = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36).padStart(7, '0').slice(-6); };
  const name = n => { n = Board.tidy(n); return n && !Board.wrong(n) ? n : ''; };

  /* q: { c course, h hole, l level, s wind speed, a wind direction, k strokes, n nickname } */
  function make(q) {
    const a = ((Math.round(q.a * 1000) % TURN) + TURN) % TURN, t = [1, q.c, q.h, q.l, Math.round(q.s * 100), a, q.k, b64(name(q.n))].join('.');
    return `${t}.${sum(t)}`;
  }
  /* the challenge in a link, or null. holes(course) says how many holes that course has, 0 for a course we don't know */
  function read(text, holes) {
    try {
      if (typeof text !== 'string' || text.length > 160) return null;
      const m = text.match(/^(1\.([a-z]{2,16})\.(\d{1,2})\.([a-z]{3,5})\.(\d{1,3})\.(\d{1,4})\.(\d{1,2})\.([\w-]{0,80}))\.([0-9a-z]{6})$/); if (!m || sum(m[1]) !== m[9]) return null;
      const q = { c: m[2], h: +m[3], l: m[4], s: +m[5] / 100, a: +m[6] / 1000, k: +m[7], n: '', id: m[9] };
      if (!(q.h < holes(q.c)) || !LEVELS.includes(q.l) || +m[5] > GALE || +m[6] >= TURN || q.k < 1 || q.k > 14) return null;
      try { q.n = name(un64(m[8])); } catch (e) { }
      q.own = sent().includes(q.id); return q;
    } catch (e) { return null; }
  }
  const sent = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } };
  const note = id => { try { localStorage.setItem(KEY, JSON.stringify([...sent().filter(x => x !== id), id].slice(-60))); } catch (e) { } };
  /* the computer file and the Claude version have no address a friend could open, so their links go to the website */
  const link = p => (/^https?:$/.test(location.protocol) && !window.claude ? location.origin + location.pathname.replace(/index\.html$/, '') : SITE) + '#duel=' + p;

  /* the sending window, over the score card. q as in make(), plus hole and title to show; named(n) keeps the nickname */
  let dlg = null;
  function send(q, nick, named) {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'duel'; dlg.setAttribute('aria-label', 'Challenge a friend'); document.body.append(dlg); }
    const can = !!navigator.share;
    dlg.innerHTML = `<h2>Challenge a friend</h2><p>They play the same hole with the same wind and level, whenever they like, and try to beat your <b>${plural(q.k)}</b>.</p>
      <label for="dun">Your nickname <small>(optional)</small></label><input id="dun" maxlength="12" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(name(nick))}">
      <label for="dul">Your link</label><input id="dul" readonly><p id="dum" role="status"></p>
      <div class="dub">${can ? '<button class="btn hot" type="button" data-b="share">Send link</button>' : ''}<button class="btn${can ? '' : ' hot'}" type="button" data-b="copy">Copy link</button></div><button class="btn wide" type="button" data-b="x">Close</button>`;
    const $ = s => dlg.querySelector(s), box = $('#dun'), out = $('#dul'), msg = $('#dum'), hint = 'Anyone with the link can see your nickname and score.';
    const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'warn' : ''; };
    const show = () => { out.value = link(make({ ...q, n: box.value })); }; show(); say(hint);
    /* false when the nickname can't be used */
    const ready = () => { const n = Board.tidy(box.value), w = n && Board.wrong(n); if (w) { say(w, true); box.focus(); return false; } show(); note(out.value.slice(-6)); if (n) named(n); return true; };
    const words = () => `I took ${plural(q.k)} on ${q.hole.toLowerCase()} at ${q.title} in TrueArc. Same wind, same level. Can you beat me?`;
    box.oninput = () => { const n = Board.tidy(box.value), w = n && Board.wrong(n); show(); say(w || hint, !!w); };
    box.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); box.blur(); } };
    out.onfocus = () => out.select();
    dlg.onclick = async e => {
      const b = e.target.closest('[data-b]'); if (!b) return; if (b.dataset.b === 'x') return dlg.close(); if (!ready()) return;
      if (b.dataset.b === 'share') { try { await navigator.share({ text: words(), url: out.value }); } catch (x) { if (x.name !== 'AbortError') say('Sharing didn\'t open. Copy the link instead.', true); } return; }
      try { await navigator.clipboard.writeText(`${words()} ${out.value}`); say('Copied. Paste it in a message to your friend.'); }
      catch (x) { out.focus(); out.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (y) { } say(ok ? 'Copied. Paste it in a message to your friend.' : 'Press and hold the link, or press Ctrl and C, to copy it.', !ok); }
    };
    dlg.showModal(); $('.dub .btn').focus();
  }

  /* what the friend sees first. v: { pic, title, place, hole, par, len, level, off } */
  const invite = (q, v) => `<div class="su-h"><img src="${v.pic}" alt=""><h2 tabindex="-1" autofocus>${q.own ? 'Your own challenge' : `${esc(q.n || 'A friend')} challenges you`}</h2><p><b>${esc(v.title)}</b>${esc(v.place)}</p></div>
    <div class="su-b"><div class="du-t"><span>${q.own ? 'Beat yourself' : 'Beat'}</span><b>${q.k}</b><span>stroke${q.k === 1 ? '' : 's'} on a par&nbsp;${v.par}</span></div>
    <div class="set">Hole <b>${esc(v.hole)}, ${v.len} m</b></div><div class="set">Wind <b>${(q.s * 3.6).toFixed(0)} km/h</b></div><div class="set">Level <b>${esc(v.level)}, forgives ${v.off}%</b></div>
    <p class="su-l">${q.l === 'acu' ? 'Trainer Acu swears when you make a mistake. You can turn the coach voice off in the settings. ' : ''}You both get the same hole, wind and level. Fewest strokes wins.</p></div>
    <div class="su-f"><button class="btn" data-a="x">Not now</button><button class="btn hot" data-a="go">Accept</button></div>`;

  /* the end of a challenge. k: this player's strokes, tries: how many times they have played it since opening the link */
  function result(q, k, v, tries) {
    const d = k - q.k, who = q.own ? 'Before' : esc(q.n || 'Your friend'), row = (t, n, w) => `<li${w ? ' class="w"' : ''}><span>${t}</span><b>${n}</b></li>`;
    return `<div class="fin${d < 0 ? ' good' : ''}"><div><h2 tabindex="-1" autofocus>${d < 0 ? q.own ? 'You beat yourself!' : 'You win!' : d ? q.own ? 'Not this time' : `${who} wins` : 'All square'}</h2><p>${esc(v.title)}, ${esc(v.hole.toLowerCase())}, ${esc(v.level)}</p></div></div>
      <ol class="du-r">${row('You', k, d < 0)}${row(who, q.k, d > 0)}</ol><p class="du-n">${d < 0 ? `You won by ${plural(-d)}.` : d ? `${plural(d)} too many.` : 'Same score.'} ${tries > 1 ? `That was try ${tries}.` : ''}</p><div id="duelx"></div>
      <div class="row"><button class="btn${d < 0 ? ' hot' : ''} wide" data-a="back">${q.own ? 'Send this score' : 'Send your score back'}</button><button class="btn${d < 0 ? '' : ' hot'} wide" data-a="again">Try again</button><button class="btn wide" data-a="next">Finish</button></div>`;
  }
  const beat = q => dispatchEvent(new CustomEvent('truearc-beat', { detail: { way: 'link', id: q.id, players: 2 } }));
  return { make, read, send, invite, result, beat, plural };
})();
