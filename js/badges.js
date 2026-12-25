/* Badges: small rewards for things done while playing. Kept on this device only: nothing here is sent anywhere.
   main.js tells this file what happened (swing, ball, hole, beat); this file decides what was earned, and draws the medals and their screen.
   Other files can report a win over a friend: dispatchEvent(new CustomEvent('truearc-beat', { detail: { way: 'lobby', id: 'match id', players: 3 } })) */
window.Badges = (() => {
  const KEY = 'ayun.badges', DAY = 864e5, esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const LEVEL = { easy: 'Beginner', real: 'Intermediate', tour: 'Expert', acu: 'Trainer Acu', cup: 'Tournament' };

  /* ---------- the medals: [id, name, how, rim (1 bronze, 2 silver, 3 gold), picture, counted (what, how many)] ---------- */
  const GROUPS = [
    ['On the score card', '#c21f2a', '#971520', 'round', [
      ['par', 'First par', 'Make a par or better', 1, '<path class="l" d="M44 72V27"/><path d="M45 27l25 9-25 10z"/><path class="l" d="M32 73h34"/>'],
      ['birdie', 'First birdie', 'Finish a hole one under par', 1, '<path d="M24 60l10-5c0-14 11-22 23-19 4-7 12-8 16-3l8 4-8 4c1 17-9 28-23 28-8 0-13-3-16-7z"/><circle class="h" cx="66" cy="38" r="2.4"/><path class="h" d="M42 55c6 1 13-1 17-7 1 9-7 14-17 7z"/>'],
      ['eagle', 'Eagle', 'Finish a hole two under par', 3, '<path d="M50 45c-7-12-19-17-34-15 1 5 3 9 6 12l-3 1c3 6 7 9 12 11l-3 2c5 4 10 5 15 4l-5 12h24l-5-12c5 1 10 0 15-4l-3-2c5-2 9-5 12-11l-3-1c3-3 5-7 6-12-15-2-27 3-34 15z"/><circle cx="50" cy="36" r="7"/><path class="h" d="M50 37l5 3-5 4z"/>'],
      ['ace', 'Hole in one', 'Straight from the tee into the hole', 3, '<circle cx="50" cy="50" r="24"/><path class="hl" d="M43 43l9-7v28"/>'],
      ['run', 'On fire', 'Three holes in a row under par', 3, '<path d="M52 22c3 12 18 17 18 34 0 13-9 21-20 21s-20-8-20-20c0-8 4-13 8-17 1 5 3 7 6 8-1-10 1-19 8-26z"/><path class="h" d="M51 52c2 5 8 7 8 14 0 5-4 8-9 8s-9-3-9-8c0-6 7-8 10-14z"/>'],
      ['escape', 'Great escape', 'Make par or better after a penalty', 2, '<circle cx="50" cy="50" r="18" fill="none" stroke-width="13" class="w"/><path class="hx" d="M37 37l-9-9M63 37l9-9M37 63l-9 9M63 63l9 9"/>']]],
    ['Swing and long game', '#1b6ca0', '#12507a', 'hex', [
      ['d180', 'Big hitter', 'Hit a tee shot 180 m', 1, '<circle cx="61" cy="45" r="13"/><path class="l" d="M42 42H24M42 53H18M48 64H30"/>', ['drive', 180]],
      ['d220', 'Thunder', 'Hit a tee shot 220 m', 3, '<path d="M57 20L30 55h16l-5 26 29-37H53z"/>', ['drive', 220]],
      ['pure', 'Pure arc', 'Score 95 on a full swing', 2, '<path class="l" d="M30 66a25 25 0 1 1 40 0"/><circle cx="50" cy="70" r="7"/>', ['swing', 95]],
      ['groove', 'In the groove', 'Five swings in a row at 80 or better', 2, '<path class="b" d="M29 66V46M39.500 66V38M50 66V32M60.500 66V38M71 66V46"/>', ['streak', 5]],
      ['s100', 'Warmed up', 'Make 100 full swings', 1, '<circle cx="42" cy="40" r="8"/><circle cx="58" cy="40" r="8"/><circle cx="50" cy="30" r="8"/><path d="M28 46h44l-6 28H34z"/><path class="hl t" d="M35 56h30"/>', ['swings', 100]],
      ['s1000', 'Range regular', 'Make 1,000 full swings', 3, '<path class="l" d="M32 26l32 42M68 26L36 68"/><path d="M61 64l13 2c3 1 3 7 0 8H62c-4 0-5-7-1-10zM39 64l-13 2c-3 1-3 7 0 8h12c4 0 5-7 1-10z"/>', ['swings', 1000]]]],
    ['Around the green', '#2c7a3f', '#1d5a2c', 'shield', [
      ['putt', 'Long putt', 'Hole a putt from 8 m', 2, '<path class="l d" d="M27 66c12-2 14-14 26-14"/><circle cx="26" cy="66" r="6"/><path class="l" d="M64 55V25"/><path d="M64 25l-17 7 17 7z"/><ellipse cx="64" cy="55" rx="9" ry="3.500"/>', ['putt', 8]],
      ['chip', 'Chip in', 'Hole out from off the green', 2, '<path class="l d" d="M24 60c6-34 32-36 38-8"/><circle cx="62" cy="46" r="7"/><path d="M46 60h32l-4 12H50z"/>'],
      ['sand', 'Sand save', 'Out of a bunker and in with one more shot', 2, '<path d="M22 66c10-8 18-3 28-3s18-5 28 3c-6 8-50 8-56 0z"/><circle cx="58" cy="34" r="8"/><path class="l d" d="M36 56l-7-15M44 54l-1-19M51 55l3-9"/>'],
      ['stiff', 'Close to the pin', 'From 50 m or more to within 2 m', 2, '<circle cx="50" cy="48" r="20" fill="none" stroke-width="5" class="w"/><circle cx="50" cy="48" r="7"/><path class="l" d="M50 20v12M50 64v12M22 48h12M66 48h12"/>'],
      ['hot', 'Hot putter', 'One putt on three holes in a row', 2, '<path class="l" d="M60 22L46 60"/><path d="M28 58h22c3 0 3 11 0 11H31c-5 0-7-7-3-11z"/><circle cx="66" cy="63" r="7"/>'],
      ['safe', 'Safe hands', 'A whole round with no three-putts', 2, '<path class="b" d="M31 49l13 13 25-27"/>']]],
    ['Rounds and friends', '#c4741a', '#96540c', 'star', [
      ['round', 'First round', 'Finish a round', 1, '<rect x="33" y="26" width="34" height="46" rx="4"/><path class="hl t" d="M40 38h20M40 48h20M40 58h12"/>'],
      ['full', 'The full 18', 'Finish an 18-hole round', 1, '<text x="50" y="63">18</text>'],
      ['under', 'Under par', 'Finish a round under par', 3, '<path d="M50 74L31 53h12V28h14v25h12z"/>'],
      ['best', 'Better than ever', 'Beat your own best score on a course', 1, '<path d="M27 66l-4-32 15 12 12-20 12 20 15-12-4 32z"/><path class="hl t" d="M33 58h34"/>'],
      ['three', 'Traveller', 'Finish a round on 3 courses', 2, '<path d="M50 76C36 59 31 52 31 43a19 19 0 0 1 38 0c0 9-5 16-19 33z"/><circle class="h" cx="50" cy="43" r="7.500"/>', ['courses', 3]],
      ['every', 'Seen it all', 'Finish a round on every course', 3, '<circle cx="50" cy="50" r="24"/><path class="hl t" d="M26 50h48M50 26c-13 14-13 34 0 48M50 26c13 14 13 34 0 48M31 37h38M31 63h38"/>', ['courses', 14]],
      ['cup', 'Tournament player', 'Finish a weekly tournament round', 2, '<path d="M35 26h30v15c0 10-6 16-15 16s-15-6-15-16z"/><path class="l t" d="M35 31H25c0 9 4 14 11 15M65 31h10c0 9-4 14-11 15"/><path d="M46 56h8v9h8v8H38v-8h8z"/>'],
      ['beat', 'Beat a friend', 'Win a round or a challenge against a friend', 1, '<circle cx="37" cy="45" r="8"/><path d="M22 72c0-22 30-22 30 0z"/><circle cx="65" cy="51" r="7"/><path d="M55 72c-1-6-1-8-2-10 7-7 24-4 25 10z"/><path d="M28 33l-2-12 6 4 5-7 5 7 6-4-2 12z"/>'],
      ['ten', 'Rival', 'Beat friends 10 times', 3, '<text x="50" y="60">10</text><path class="l t" d="M27 30c-10 16-5 34 12 43M73 30c10 16 5 34-12 43"/>', ['wins', 10]]]]
  ];
  const ALL = {}; for (const [, a, b, s, l] of GROUPS) for (const m of l) ALL[m[0]] = { id: m[0], name: m[1], how: m[2], rim: m[3], art: m[4], need: m[5], a, b, s };
  const COUNT = Object.keys(ALL).length;

  /* ---------- what is kept: got { id: [when, level] }, n { totals and records }, fresh: not seen yet ---------- */
  const num = v => Number.isFinite(v) && v > 0 ? v : 0, NUMS = ['drive', 'swing', 'streak', 'swings', 'putt', 'rounds', 'wins'];
  const D = (() => {
    const r = read(KEY, null), d = { got: {}, n: {}, fresh: [] }, o = r && typeof r === 'object' ? r : {}; for (const id in o.got || {}) if (ALL[id] && Array.isArray(o.got[id])) d.got[id] = [num(o.got[id][0]), LEVEL[o.got[id][1]] ? o.got[id][1] : '']; const n = o.n || {};
    for (const k of NUMS) d.n[k] = num(n[k]); for (const k of ['courses', 'ids']) d.n[k] = Array.isArray(n[k]) ? n[k].filter(x => typeof x === 'string') : []; d.fresh = Array.isArray(o.fresh) ? o.fresh.filter(id => d.got[id]) : []; d.isNew = !r; return d;
  })();
  let card = [];      // earned since the last score card
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ got: D.got, n: D.n, fresh: D.fresh })); } catch (e) { } dot(); };
  const have = k => k === 'courses' ? D.n.courses.length : D.n[k];
  function give(id, level, t = Date.now()) { if (D.got[id] || !ALL[id]) return; D.got[id] = [t, level || '']; D.fresh.push(id); if (t) card.push(id); }
  /* the ones that only count something */
  const counted = (level, t) => { for (const id in ALL) { const q = ALL[id].need; if (q && have(q[0]) >= q[1]) give(id, level, t); } };
  /* players who were here before badges: what their saved scores and swings already prove. The time stays empty */
  if (D.isNew) {
    const log = read('ayun.log', []); let run = 0; for (const x of Array.isArray(log) ? log : []) { const s = num(x && x[1]); D.n.swings++; D.n.swing = Math.max(D.n.swing, s); run = s >= 80 ? run + 1 : 0; D.n.streak = Math.max(D.n.streak, run); }
    for (const k of ['best', 'best.real', 'best.tour', 'best.acu', 'best.cup']) for (const r in read('ayun.' + k, {}) || {}) { const [id, a, b] = r.split('.'); if (!D.n.courses.includes(id)) D.n.courses.push(id); give('round', '', 0); if (a === 'r18' && b) give('full', '', 0); if (k === 'best.cup') give('cup', '', 0); }
    counted('', 0);
  }

  /* ---------- what happens in the game. A badge in trouble never stops a round ---------- */
  const safe = f => q => { try { f(q || {}); save(); } catch (e) { console.warn('badges', e); } };
  let run = 0, sand = 0;
  /* a full swing, playing or training */
  const swing = safe(q => { const n = D.n; n.swings++; n.swing = Math.max(n.swing, num(q.score)); run = q.score >= 80 ? run + 1 : 0; n.streak = Math.max(n.streak, run); counted(q.level); });
  /* the ball stopped. n: strokes so far, from/left: metres to the pin before and after, far: how far it went, lie: what it was hit from, end: 'cup', 'water', 'out' or 'rest' */
  const ball = safe(q => {
    if (q.n < 2) sand = 0; const dry = q.end !== 'water' && q.end !== 'out', cup = q.end === 'cup';
    if (q.tee && !q.putt && q.par > 3 && dry) D.n.drive = Math.max(D.n.drive, Math.floor(q.far)); if (q.putt && cup) D.n.putt = Math.max(D.n.putt, Math.floor(q.from * 10) / 10); counted(q.level);
    if (cup && !q.putt && q.n > 1) give('chip', q.level); if (!q.putt && dry && q.from >= 50 && (cup || q.left <= 2)) give('stiff', q.level);
    if (q.lie === 3 && dry) sand = q.n;
  });
  /* a hole is finished. scores: every hole of this round so far, this one last. holes: how many the round has. old: the best score here until now */
  const hole = safe(q => {
    const l = q.scores, s = l[l.length - 1], d = s.n - s.par, last3 = l.slice(-3), g = id => give(id, q.level), up = q.up;
    if (!up) { if (d <= 0) g('par'); if (d <= -1) g('birdie'); if (d <= -2) g('eagle'); if (s.n === 1) g('ace'); if (d <= 0 && s.pens) g('escape'); if (sand && s.n - sand <= 1) g('sand'); }
    sand = 0; if (last3.length === 3 && last3.every(x => x.n < x.par)) g('run'); if (last3.length === 3 && last3.every(x => x.putts === 1)) g('hot');
    if (l.length < q.holes || q.holes < 9) return; const sum = k => l.reduce((a, x) => a + x[k], 0), n = sum('n'), n0 = D.n;
    n0.rounds++; g('round'); if (q.holes >= 18) g('full'); if (n < sum('par')) g('under'); if (q.old && n < q.old) g('best'); if (l.every(x => x.putts < 3)) g('safe'); if (q.cup) g('cup');
    if (q.course && !n0.courses.includes(q.course)) n0.courses.push(q.course); counted(q.level);
  });
  /* won against a friend. id: the same win is only counted once */
  const beat = safe(q => { const id = q.id ? `${q.way || ''}:${q.id}`.slice(0, 80) : ''; if (id && D.n.ids.includes(id)) return; if (id) D.n.ids = [...D.n.ids, id].slice(-60); D.n.wins++; give('beat', q.level); counted(q.level); late(); });
  addEventListener('truearc-beat', e => beat(e.detail));

  /* ---------- drawing ---------- */
  const RIM = { 1: ['#c98a55', '#8f5a2c'], 2: ['#c3ccd2', '#808d96'], 3: ['#f0c044', '#b07f12'] }, OUT = {
    round: 'M50 4a46 46 0 1 1 0 92 46 46 0 0 1 0-92z', hex: 'M50 3l38 21q3 2 3 5v42q0 3-3 5L50 97 12 76q-3-2-3-5V29q0-3 3-5z', shield: 'M50 4c12 7 25 9 38 9 3 0 4 1 4 4 1 40-10 65-42 80C18 82 7 57 8 17c0-3 1-4 4-4 13 0 26-2 38-9z',
    star: Array.from({ length: 24 }, (_, i) => { const a = i * Math.PI / 12, r = i % 2 ? 41 : 48; return `${i ? 'L' : 'M'}${(50 + r * Math.sin(a)).toFixed(1)} ${(50 - r * Math.cos(a)).toFixed(1)}`; }).join('') + 'z' };
  function medal(id) {
    const m = ALL[id], on = !!D.got[id], [r, r2] = on ? RIM[m.rim] : ['#d3dacb', '#c0c9b8'], a = on ? m.a : '#e8edde', b = on ? m.b : '#dde4d2', p = OUT[m.s], at = k => `transform="translate(${50 - 50 * k} ${50 - 50 * k}) scale(${k})"`;
    return `<svg class="mdl${on ? '' : ' off'}" viewBox="0 0 100 104" aria-hidden="true" style="--h:${on ? m.b : '#dde4d2'}"><path d="${p}" fill="${r2}" transform="translate(0 4)" stroke="${r2}" stroke-width="2" stroke-linejoin="round"/><path d="${p}" fill="${r}" stroke="${r}" stroke-width="2" stroke-linejoin="round"/><g ${at(.86)}><path d="${p}" fill="${b}"/></g><g ${at(.8)}><path d="${p}" fill="${a}"/></g><g class="g" ${at(.82)}>${m.art}</g></svg>`;
  }
  const when = ([t, l]) => [t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(Date.now() - t > 300 * DAY ? { year: 'numeric' } : {}) }) : 'Earned earlier', LEVEL[l] || ''].filter(Boolean).join(', ');
  const rows = l => l.slice(0, 3).map(id => `<li>${medal(id)}<span><b>${ALL[id].name}</b>${ALL[id].how}</span></li>`).join('') + (l.length > 3 ? `<li class="more">and ${l.length - 3} more, under Badges on the first screen</li>` : '');
  const order = l => l.slice().sort((a, b) => ALL[b].rim - ALL[a].rim);
  /* for a score card: what was earned since the last one. Empty when nothing was */
  const strip = () => { const l = order(card); card = []; if (!l.length) return ''; D.fresh = D.fresh.filter(id => !l.slice(0, 3).includes(id)); save(); return `<div class="bnew" role="status"><h3>${l.length > 1 ? `${l.length} new badges` : 'New badge'}</h3><ul>${rows(l)}</ul></div>`; };
  /* a win that is reported while the card is already open goes onto it. #duelx: the place kept for it on the card of a challenge (js/duel.js) */
  function late() { const d = document.querySelector('#dlg[open]'), slot = d && d.querySelector('#duelx'), r = slot || d && d.querySelector('.fin') && [...d.querySelectorAll('.row')].pop(); if (!r || !card.length) return; if (slot) return void slot.insertAdjacentHTML('beforeend', strip()); const old = d.querySelector('.bnew'), h = strip(); if (old) old.insertAdjacentHTML('afterend', h); else r.insertAdjacentHTML('beforebegin', h); }
  function dot() { const b = document.querySelector('#bBadge'); if (!b) return; const n = D.fresh.length; b.dataset.n = n || ''; b.setAttribute('aria-label', n ? `Badges, ${n} new` : 'Badges'); }

  /* the screen with all of them. sheet, dlg: the game's own dialog. total: how many courses there are now */
  function open({ sheet, dlg, pic, total }) {
    if (total) { ALL.every.need[1] = total; counted(''); } card = []; const news = new Set(D.fresh), n = D.n, m = v => v ? `${v} m` : 'None yet', cell = (t, v) => `<span>${t}<b>${v}</b></span>`;
    const tile = id => { const b = ALL[id], g = D.got[id], q = b.need, v = q && q[1] > 1 ? Math.min(q[1], have(q[0])) : 0, unit = q && (q[0] === 'drive' || q[0] === 'putt') ? ' m' : ''; return `<li class="${g ? 'on' : ''}">${news.has(id) ? '<em>New</em>' : ''}${medal(id)}<b>${b.name}</b><small>${b.how}</small>${g ? `<i>${when(g)}</i>` : v ? `<u role="img" aria-label="${v} of ${q[1]}${unit}"><s style="width:${Math.max(4, 100 * v / q[1])}%"></s></u><i>${v.toLocaleString('en')} of ${q[1].toLocaleString('en')}${unit}</i>` : '<i class="sr">Not earned yet</i>'}</li>`; };
    sheet(`<div class="lbh bdh"><img src="${esc(pic)}" alt=""><h2 tabindex="-1" autofocus>Badges</h2><p><b>${Object.keys(D.got).length} of ${COUNT}</b> earned</p></div><div class="bdr">${cell('Longest drive', m(n.drive))}${cell('Longest putt', m(n.putt))}${cell('Best swing', n.swing ? `${n.swing}/100` : 'None yet')}${cell('Friends beaten', n.wins)}</div>
      <div class="bdl">${GROUPS.map(([t, , , , l]) => `<h3>${t}<small>${l.filter(x => D.got[x[0]]).length} of ${l.length}</small></h3><ul>${l.map(x => tile(x[0])).join('')}</ul>`).join('')}<p>Badges stay on this device. When friends share one screen, player 1 earns them.</p></div><div class="lbf"><button class="btn hot" data-a="x">Close</button></div>`, { x() { dlg.close(); } }); dlg.scrollTop = 0;
    D.fresh = []; save();
  }
  save();
  return { swing, ball, hole, beat, strip, open, dot, medal, get data() { return D; }, ALL };
})();
