/* What a season's champion leaves in the game: a name for an ultimate move (js/ultimate.js, crown) and a hole of their own on the champions' course.
   The champion fills in the form here and sends it to the owner as an ordinary message. Nothing goes in before the owner has said yes: approved choices are kept in data/marks.json,
   and the course file data/laurels.json is made from them. The same hole() draws the little map in the form and makes the real hole, so what the champion sees is what they get. */
window.Mark = (() => {
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), COURSE = 'laurels';
  /* ---------- the choices ---------- */
  const PICK = {
    gem: ['What is the crown made of?', { gold: 'Gold', ruby: 'Ruby', sapphire: 'Sapphire', emerald: 'Emerald', amethyst: 'Amethyst' }],
    bend: ['Which way does it bend?', { left: 'Left', straight: 'Straight', right: 'Right' }],
    guard: ['What makes it hard?', { water: 'Water', sand: 'Sand', trees: 'Trees' }],
    green: ['How big is the green?', { small: 'Small', medium: 'Medium', large: 'Large' }],
    thing: ['What stands beside it, in gold?', { cup: 'Trophy', ball: 'Golf ball', cat: 'Cat' }]
  };
  /* the nine places. The par never changes, so old scores on the leaderboard stay fair. x: the line the hole runs along, a and b: tee and green on it, lean: how far the green is off to the side */
  const PLOT = [
    { par: 4, x: -700, a: 250, b: -72, lean: 14, plan: { bend: 'right', guard: 'sand', green: 'medium' } },
    { par: 3, x: -515, a: -130, b: 34, lean: -10, plan: { bend: 'straight', guard: 'water', green: 'medium' } },
    { par: 4, x: -330, a: 120, b: -220, lean: 12, plan: { bend: 'left', guard: 'trees', green: 'large' } },
    { par: 5, x: -145, a: -290, b: 196, lean: -12, plan: { bend: 'right', guard: 'water', green: 'medium' } },
    { par: 4, x: 40, a: 262, b: -84, lean: 10, plan: { bend: 'left', guard: 'sand', green: 'small' } },
    { par: 3, x: 225, a: -150, b: 22, lean: 12, plan: { bend: 'straight', guard: 'sand', green: 'large' } },
    { par: 4, x: 410, a: 110, b: -246, lean: -14, plan: { bend: 'right', guard: 'water', green: 'large' } },
    { par: 5, x: 595, a: -300, b: 206, lean: 10, plan: { bend: 'left', guard: 'trees', green: 'medium' } },
    { par: 4, x: 780, a: 270, b: -90, lean: -12, plan: { bend: 'right', guard: 'water', green: 'small' } }];
  /* ---------- shapes ---------- */
  const spline = (pts, n = 10) => { const o = []; for (let i = 0; i + 1 < pts.length; i++) { const p = k => pts[clamp(k, 0, pts.length - 1)], a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2); for (let k = 0; k < n; k++) { const t = k / n, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); o.push([f(0), f(1)]); } } o.push(pts[pts.length - 1]); return o; };
  const strip = (c, w) => { const l = [], r = []; c.forEach(([x, z], i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, nz = (b[0] - a[0]) / d, t = i / (c.length - 1), e = Math.sqrt(Math.max(.02, Math.sin(Math.PI * clamp(t * .96 + .02)))) ** .7, h = w * e * (.86 + .2 * Math.sin(t * 9 + c[0][0])); l.push([x + nx * h, z + nz * h]); r.push([x - nx * h, z - nz * h]); }); return l.concat(r.reverse()); };
  const blob = (x, z, rx, rz, a = 0, wob = .16, seed = 1, n = 22) => Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832, k = 1 + wob * (Math.sin(2 * t + seed) * .6 + Math.sin(3 * t + seed * 2.3) * .5), u = Math.cos(t) * rx * k, v = Math.sin(t) * rz * k; return [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)]; });
  /* one hole, in metres: no is 0 to 8, q the choices */
  function hole(no, q) {
    const P = PLOT[no], up = Math.sign(P.b - P.a), long = Math.abs(P.b - P.a), g = [P.x + P.lean, P.b], tee = [P.x, P.a], R = { small: [12, 11], medium: [16, 15], large: [21, 19] }[q.green], three = P.par === 3;
    /* looking from the tee, right is x going up when the green lies to the north (z falling) */
    const bend = { left: -1, straight: 0, right: 1 }[q.bend] * -up, off = t => P.lean * t + bend * (three ? 9 : 35) * Math.sin(Math.PI * t) + (bend || three ? 0 : 7 * Math.sin(2 * Math.PI * t)), at = t => [P.x + off(t), P.a + (P.b - P.a) * t], t0 = three ? .7 : 58 / long, t1 = 1 - (R[1] + 17) / long;
    const mid = Array.from({ length: three ? 2 : P.par + 1 }, (_, i, l) => at(t0 + (t1 - t0) * i / ((three ? 2 : P.par + 1) - 1))), line = spline(mid), w = (three ? 9 : P.par === 5 ? 20 : 18) * (q.guard === 'trees' ? .74 : 1), sand = [], water = [], wood = [];
    const beside = (t, s, d) => { const a = at(Math.max(0, t - .02)), b = at(Math.min(1, t + .02)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), c = at(t); return [c[0] - (b[1] - a[1]) / l * d * s, c[1] + (b[0] - a[0]) / l * d * s, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
    const trap = (t, s, k) => { const c = beside(t, s, w + 9); sand.push(blob(c[0], c[1], 9, 5.5, c[2], .2, no + k, 14)); }, ring = (a, k) => { const r = Math.max(...R) + 9; sand.push(blob(g[0] + Math.cos(a) * r, g[1] + Math.sin(a) * r, 7.5, 5, a + 1.57, .2, no * 2 + k, 14)); }, inner = bend || (no % 2 ? 1 : -1), back = up > 0 ? 1.57 : -1.57, side = inner > 0 ? 0 : 3.14;
    if (q.guard === 'water') { if (three) { const c = at(.42); water.push([c[0], c[1], 27, 17, 0]); } else { const c = at(t1 - (P.par === 5 ? .10 : .13)); water.push([c[0] + inner * (w + (P.par === 5 ? 37 : 33)), c[1], 19, 25, 0]); } ring(3.14 - side, 0); ring(back, 1); }
    else if (q.guard === 'sand') { if (!three) { trap(.46, inner > 0 ? -up : up, 0); trap(.6, inner > 0 ? up : -up, 1); trap(.72, inner > 0 ? -up : up, 2); } for (const [k, a] of [side, 3.14 - side, back - .5, back + .6].entries()) ring(a, k + 3); }
    else { ring(3.14 - side, 0); for (const s of [-1, 1]) { const l = [], r = []; for (let i = 0; i <= 8; i++) { const t = .16 + .84 * i / 8, a = at(t); l.push([a[0] + s * 23, a[1]]); r.push([a[0] + s * 58, a[1]]); } wood.push(l.concat(r.reverse())); } }
    if (q.guard !== 'sand' && !three) trap(.5, inner > 0 ? up : -up, 0);
    const post = [g[0] - inner * (R[0] + 24), g[1] + up * 10], sign = [tee[0] + 7.5, tee[1] + up * 9.5];
    const path = [tee, ...mid, g].map(p => p.map(v => +v.toFixed(1))); let len = 0; for (let k = 1; k < path.length; k++) len += Math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]);
    return { par: P.par, len: Math.round(len), path, up, post, sign, fair: strip(line, w), green: blob(...g, ...R, no * .7 % 3, .1, 1.7 + no), tee: blob(...tee, 4.6, 6, 0, 0, 0, 12), sand, water, wood };
  }
  /* ---------- words that may be used ---------- */
  const tidy = (s, n) => String(s || '').normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, n).trim();
  function wrong(s, what) {
    if (!s) return `Give ${what} a name first.`; if (/[^\p{L}\p{M}\p{N} .'&!-]/u.test(s)) return 'Use letters, numbers and spaces only.'; if (!/\p{L}/u.test(s)) return 'Use at least one letter.';
    /* the nickname list looks at 12 letters at a time, so a longer name is read in pieces */
    if (window.Board) for (const w of [...s.split(' '), ...Array.from(s.replace(/\P{L}/gu, '')).map((_, i, l) => l.slice(i, i + 12).join(''))]) if (/friendlier/.test(Board.wrong(w))) return 'Please pick a friendlier name.'; return '';
  }
  const LONG = { move: 22, hole: 22 };
  /* a whole set of choices, checked: what comes back is safe to use, or null */
  function valid(o) {
    if (!o || typeof o !== 'object' || !/^20\d\d-[1-4]$/.test(o.id)) return null; const q = { id: o.id, by: tidy(o.by, 12), move: tidy(o.move, LONG.move), hole: tidy(o.hole, LONG.hole) }; if (!q.by || wrong(q.move, 'x') || wrong(q.hole, 'x')) return null;
    for (const k in PICK) { if (!Object.hasOwn(PICK[k][1], o[k])) return null; q[k] = o[k]; } return q;
  }
  const code = q => { const b = new TextEncoder().encode(JSON.stringify(q)); let s = ''; for (const v of b) s += String.fromCharCode(v); return 'TA1-' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const read = s => { try { const m = /TA1-([\w-]+)/.exec(s), t = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')); return valid(JSON.parse(new TextDecoder().decode(Uint8Array.from(t, c => c.charCodeAt(0))))); } catch (e) { return null; } };
  const api = { COURSE, PICK, PLOT, LONG, hole, valid, code, read, wrong, tidy, seasons: [] };
  if (typeof document === 'undefined') return api;      // the tool that makes the course file only needs the shapes

  /* ---------- what is approved ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), tag = document.querySelector('meta[name=version]'), KEY = 'truearc.mark', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, put = o => { try { localStorage.setItem(KEY, JSON.stringify({ ...get(), ...o })); } catch (e) { } };
  const ready = (async () => {
    let d = window.AYUN_DATA && AYUN_DATA.marks; try { if (!d) d = await (await fetch('data/marks.json' + (tag ? '?v=' + tag.content : ''))).json(); } catch (e) { return; }
    api.seasons = (d.seasons || []).filter(s => valid(s)).slice(0, 60); const named = api.seasons.filter(s => s.move);
    if (named.length && typeof Ultimate !== 'undefined') { Ultimate.CROWNS.splice(0, 99, ...named.map(s => ({ name: s.move, by: s.by, gem: s.gem }))); if (typeof Coach !== 'undefined') Coach.names(Object.fromEntries(named.map((s, i) => ['crown' + (i || ''), s.move + '!']))); }
  })();
  api.ready = ready;
  /* the third hole in a row in par or better, the sixth, and so on */
  api.three = (scores, n, par) => { if (n > par) return false; let k = 1; for (let i = scores.length - 1; i >= 0 && scores[i].n <= scores[i].par; i--) k++; return k % 3 === 0; };
  /* added to what is shown on the tee of a hole that has its champion */
  api.tee = h => h && h.name ? `. ${h.name}, made by ${h.by}` : '';

  /* ---------- the form ---------- */
  const seasonName = id => { const [y, q] = id.split('-'); return ['January to March', 'April to June', 'July to September', 'October to December'][q - 1] + ' ' + y; };
  let dlg = null, q = null, me = null;
  function map(cv) {
    const no = api.seasons.length % 9, h = hole(no, q), W = cv.width, H = cv.height, g = cv.getContext('2d'), P = PLOT[no], z0 = Math.min(P.a, P.b) - 48, z1 = Math.max(P.a, P.b) + 48, k = Math.min(H / (z1 - z0), W / 190), flip = h.up > 0 ? -1 : 1;
    /* the tee is always at the bottom, as the player sees it */
    const X = x => W / 2 + (x - P.x - P.lean / 2) * k * flip, Z = z => H / 2 + (z - (z0 + z1) / 2) * k * flip, area = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, z]) => g.lineTo(X(x), Z(z))); g.closePath(); g.fill(); };
    g.fillStyle = '#3f6b34'; g.fillRect(0, 0, W, H); let s = 7; const R = () => (s = s * 16807 % 2147483647) / 2147483647, dots = (l, n, r) => { g.fillStyle = '#1f4526'; for (let i = 0; i < n; i++) { const a = l(); g.beginPath(); g.arc(X(a[0]), Z(a[1]), r * k * (.7 + .6 * R()), 0, 7); g.fill(); } };
    dots(() => [P.x + (R() < .5 ? -1 : 1) * (72 + R() * 30), z0 + R() * (z1 - z0)], 60, 4.5); for (const p of h.wood) { const n = p.length / 2; dots(() => { const i = Math.floor(R() * n), a = p[i], b = p[p.length - 1 - i], t = R(); return [a[0] + (b[0] - a[0]) * t, a[1] + (R() - .5) * 40]; }, 75, 4.5); }
    area(h.fair, '#8cc152'); area(h.tee, '#b5dc7c'); h.water.forEach((w, i) => area(blob(...w, .13, 2 + no, 26), '#3a94b8')); h.sand.forEach(p => area(p, '#f0dfae')); area(h.green, '#c8f07a');
    const [gx, gz] = h.path[h.path.length - 1]; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(gx), Z(gz)); g.lineTo(X(gx), Z(gz) - 30); g.stroke(); g.fillStyle = '#d8202c'; g.beginPath(); g.moveTo(X(gx), Z(gz) - 30); g.lineTo(X(gx) + 20, Z(gz) - 23); g.lineTo(X(gx), Z(gz) - 16); g.fill();
    g.fillStyle = '#ffce47'; g.strokeStyle = '#6b4a00'; g.lineWidth = 2; g.beginPath(); g.arc(X(h.post[0]), Z(h.post[1]), 7, 0, 7); g.fill(); g.stroke(); cv.setAttribute('aria-label', `Map of hole ${no + 1}: par ${h.par}, ${h.len} metres`); return h;
  }
  const say = () => { const no = api.seasons.length % 9 + 1; return `TrueArc: a champion's choice\nSeason: ${seasonName(q.id)}\nFrom: ${q.by}\nNew ultimate move: ${q.move} (${PICK.gem[1][q.gem].toLowerCase()} crown)\nHole ${no}: ${q.hole}. Bends: ${q.bend}. Guarded by: ${q.guard}. Green: ${q.green}. Beside it: ${PICK.thing[1][q.thing].toLowerCase()}\nCode: ${code(q)}`; };
  async function open() {
    if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'mark'; dlg.setAttribute('aria-label', 'Champion\'s prize'); document.body.append(dlg); } dlg.innerHTML = '<p class="wait">Loading...</p>'; if (!dlg.open) dlg.showModal();
    await ready; let id = null, by = ''; try { id = window.Champ && await Champ.mineSeason(); if (id) by = (await Champ.season(id)).n; } catch (e) { id = null; } if (!dlg.open) return;
    const done = id && api.seasons.find(s => s.id === id); me = id && !done ? { id, by } : null; const old = get(); q = { gem: 'gold', bend: 'left', guard: 'water', green: 'medium', thing: 'cup', move: '', hole: '', ...(old.q || {}), id: me ? me.id : '2027-1', by: me ? me.by : '' };
    for (const k in PICK) if (!Object.hasOwn(PICK[k][1], q[k])) q[k] = Object.keys(PICK[k][1])[0];
    const no = api.seasons.length % 9 + 1, seg = k => `<fieldset class="mk-s"><legend>${PICK[k][0]}</legend><div>${Object.entries(PICK[k][1]).map(([v, t]) => `<label${k === 'gem' ? ` class="g-${v}"` : ''}><input type="radio" name="mk-${k}" value="${v}"${q[k] === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`, word = (k, t, eg) => `<label class="mk-w"><b>${t}</b><input data-k="${k}" maxlength="${LONG[k]}" value="${esc(q[k])}" placeholder="${eg}" autocomplete="off" autocapitalize="words" spellcheck="false"></label>`;
    const top = done ? `<h2 tabindex="-1" autofocus>Your mark is in the game</h2><p><b>${esc(done.move)}</b> is an ultimate move, and <b>${esc(done.hole)}</b> is a hole on the Seri Kembangan Course.</p>` : me ? `<h2 tabindex="-1" autofocus>You won the season, ${esc(by)}!</h2><p>Name an ultimate move and design hole ${no} of the Seri Kembangan Course. Both carry your name for good.</p>` : `<h2 tabindex="-1" autofocus>Champion's prize</h2><p>The season's champion names a new ultimate move and designs a hole that carries their name. A season is three months of weekly tournaments. ${api.seasons.length ? '' : 'The first one runs from January to March 2027.'}</p>`;
    dlg.innerHTML = `<div class="mk-h">${top}</div>${done ? '' : `<div class="mk-b">${me ? '' : '<p class="mk-t">Try it now. You can send it when you win.</p>'}
      <section><h3>The move</h3><p>A crown grows out of the green when a player makes three holes in a row in par or better. The announcer shouts the name you give it.</p>${word('move', 'Name of the move', 'For example, King Maker')}${seg('gem')}</section>
      <section class="mk-m"><h3>The hole</h3><canvas width="300" height="480" role="img"></canvas><div>${word('hole', 'Name of the hole', 'For example, The Last Dance')}${['bend', 'guard', 'green', 'thing'].map(seg).join('')}</div></section></div>`}
      <div class="mk-f"><p role="status"></p><div>${done ? '' : `<button class="btn hot" type="button" data-go${me ? '' : ' disabled'}>${me ? 'Send to the game\'s owner' : 'Only the champion can send'}</button>`}<button class="btn" type="button" data-x>Close</button></div></div>`;
    const cv = dlg.querySelector('canvas'), note = dlg.querySelector('[role=status]'), go = dlg.querySelector('[data-go]'); if (cv) map(cv); if (me && old.sent === me.id) note.textContent = 'You already sent your choice. It goes in once the owner has said yes. Sending again replaces it.'; dlg.scrollTop = 0;
    dlg.querySelector('[data-x]').onclick = () => dlg.close();
    dlg.oninput = e => { const t = e.target; if (t.dataset.k) q[t.dataset.k] = tidy(t.value, LONG[t.dataset.k]); else if (t.name) { q[t.name.slice(3)] = t.value; map(cv); } note.textContent = ''; note.className = ''; put({ q: { ...q, id: undefined, by: undefined } }); };
    if (go) go.onclick = async () => {
      if (!me) return; for (const [k, w] of [['move', 'the move'], ['hole', 'the hole']]) { const bad = wrong(q[k], w); if (bad) { note.textContent = bad; note.className = 'warn'; return dlg.querySelector(`[data-k=${k}]`).focus(); } }
      const text = say(), sent = t => { put({ sent: me.id }); note.className = ''; note.textContent = t; };
      if (navigator.share) try { await navigator.share({ text }); return sent('Thank you! Your choice goes in once the owner has said yes.'); } catch (e) { if (e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); sent('Copied. Paste it into a message to the person who runs the game.'); } catch (e) { note.innerHTML = '<textarea readonly rows="5" aria-label="Your choice"></textarea>'; const a = note.firstChild; a.value = text; a.focus(); a.select(); note.append('Copy this and send it to the person who runs the game.'); }
    };
  }
  api.open = open;
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-mark]')) { e.preventDefault(); open(); } });
  return api;
})();
